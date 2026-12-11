use base64::{Engine, engine::general_purpose::STANDARD};
use rmcp::{
    RoleClient, ServiceExt,
    model::{CallToolRequestParams, CallToolResult, ClientConfig, ProtocolVersion},
    service::{Peer, RunningService, ServiceError},
    transport::TokioChildProcess,
};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use serde_json::{Value, json};
use std::{path::Path, process::Stdio, time::Duration};
use tokio::{process::Command, sync::Mutex, time::timeout};

const KB: &str = "gx-studio";
const TOOLS: [&str; 4] = [
    "genexus_kb",
    "genexus_list_objects",
    "genexus_query",
    "genexus_read",
];
const REQUEST_TIMEOUT: Duration = Duration::from_secs(40);
const READ_MARKER: &str =
    "\n\n// ... [CONTENT TRUNCATED. USE PAGINATION (offset/limit) TO READ FURTHER] ... //\n";

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ErrorKind {
    Startup,
    ToolMissing,
    GeneXus,
    Disconnected,
    InvalidResponse,
    StaleSession,
    Timeout,
    Preferences,
    InvalidInput,
    Conflict,
    UnconfirmedWrite,
    StructureUnavailable,
}

#[derive(Debug, Serialize)]
pub struct AppError {
    pub kind: ErrorKind,
    pub message: String,
}

impl AppError {
    pub fn new(kind: ErrorKind, message: impl Into<String>) -> Self {
        Self {
            kind,
            message: message.into(),
        }
    }

    fn invalid_response() -> Self {
        Self::new(
            ErrorKind::InvalidResponse,
            "O Gateway retornou uma resposta incompatível.",
        )
    }

    fn timeout() -> Self {
        Self::new(
            ErrorKind::Timeout,
            "O Gateway demorou a responder. Tente novamente.",
        )
    }
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ObjectId {
    Guid(String),
    Path(String),
}

#[derive(Debug, Serialize)]
pub struct GxObject {
    pub id: ObjectId,
    pub name: String,
    pub kind: String,
    pub module: String,
    pub path: Option<String>,
    #[serde(rename = "parentPath")]
    pub parent_path: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Page {
    pub objects: Vec<GxObject>,
    pub next_offset: Option<u32>,
    pub next_cursor: Option<String>,
}

#[derive(Deserialize)]
struct WireObject {
    guid: Option<String>,
    name: String,
    #[serde(rename = "type")]
    kind: String,
    module: Option<String>,
    path: Option<String>,
    #[serde(rename = "parentPath")]
    parent_path: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct WirePage {
    results: Vec<WireObject>,
    has_more: bool,
    next_offset: Option<u32>,
    next_cursor: Option<String>,
}

#[derive(Deserialize)]
struct Environment {
    environment: String,
    version: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SourcePart {
    source: String,
    #[serde(default)]
    is_base64: bool,
    #[serde(default)]
    truncated: bool,
    suggested_next_offset: Option<u32>,
    version_token: Option<String>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceDraft {
    pub source: String,
    pub version_token: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct TransactionStructure {
    nodes: Vec<StructureNode>,
    source: String,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase", rename_all_fields = "camelCase")]
enum StructureNode {
    Level { name: String, children: Vec<StructureNode> },
    Attribute { name: String, is_key: bool },
}

fn structure_nodes<'a>(
    lines: &mut impl Iterator<Item = &'a str>,
    depth: usize,
) -> Result<Vec<StructureNode>, AppError> {
    if depth > 128 {
        return Err(AppError::invalid_response());
    }
    let mut nodes = Vec::new();
    while let Some(line) = lines.next() {
        if line == "}" && depth > 0 {
            return Ok(nodes);
        }
        let node = if let Some((name, _)) = line.split_once(':') {
            let name = name.trim();
            let key_name = name.strip_suffix('*');
            StructureNode::Attribute {
                name: structure_name(key_name.unwrap_or(name))?,
                is_key: key_name.is_some(),
            }
        } else {
            let name = structure_name(line)?;
            if lines.next() != Some("{") {
                return Err(AppError::invalid_response());
            }
            let children = structure_nodes(lines, depth + 1)?;
            StructureNode::Level { name, children }
        };
        nodes.push(node);
    }
    if depth > 0 {
        return Err(AppError::invalid_response());
    }
    Ok(nodes)
}

fn structure_name(name: &str) -> Result<String, AppError> {
    let name = name.trim();
    if name.is_empty() || name.contains(|c: char| c.is_whitespace() || matches!(c, '{' | '}' | '*')) {
        return Err(AppError::invalid_response());
    }
    Ok(name.to_owned())
}

pub(crate) fn source_for_save(source: &str) -> String {
    let mut text = source.replace("\r\n", "\n").replace('\r', "\n");
    if !text.is_empty() && !text.ends_with('\n') {
        text.push('\n');
    }
    text
}

pub struct Gateway {
    service: Mutex<Option<RunningService<RoleClient, ClientConfig>>>,
    peer: Peer<RoleClient>,
    pub environment: String,
    pub environment_version: Option<String>,
    pub genexus_version: Option<String>,
    pub version: String,
    pub can_write_procedures: bool,
}

impl Gateway {
    pub async fn connect(mut command: Command, kb_path: &Path) -> Result<Self, AppError> {
        command.kill_on_drop(true);
        timeout(Duration::from_secs(90), Self::initialize(command, kb_path))
            .await
            .map_err(|_| {
                AppError::new(
                    ErrorKind::Startup,
                    "Tempo esgotado ao abrir a KB pelo Gateway.",
                )
            })?
    }

    async fn initialize(command: Command, kb_path: &Path) -> Result<Self, AppError> {
        let startup_error = || {
            AppError::new(
                ErrorKind::Startup,
                "Não foi possível iniciar o Gateway MCP. Confira a instalação e a versão do executável.",
            )
        };
        let (transport, _) = TokioChildProcess::builder(command)
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| startup_error())?;
        // Genexus18MCP 4.8.0 supports initialize with the November 2025 revision.
        let client = ClientConfig::default().with_protocol_version(ProtocolVersion::V_2025_11_25);
        let mut service = client.serve(transport).await.map_err(|_| startup_error())?;
        let peer = service.peer().clone();
        let version = peer
            .peer_info()
            .and_then(|info| {
                info.server_info
                    .as_ref()
                    .map(|server| server.version.clone())
            })
            .unwrap_or_else(|| "desconhecida".into());
        let setup = async {
            let tools = peer.list_all_tools().await.map_err(service_error)?;
            for name in TOOLS {
                if !tools.iter().any(|tool| tool.name == name) {
                    return Err(AppError::new(ErrorKind::ToolMissing, format!("Ferramenta MCP ausente: {name}. Confira a versão e o perfil do Gateway.")));
                }
            }

            let opened = call(&peer, "genexus_kb", json!({
                "action": "open", "path": kb_path, "alias": KB, "major": "18", "persist": false
            })).await?;
            if opened["opened"].as_str() != Some(KB) {
                return Err(AppError::invalid_response());
            }
            let selected = call(&peer, "genexus_kb", json!({
                "action": "select", "alias": KB
            })).await?;
            if selected["selectedKb"].as_str() != Some(KB) {
                return Err(AppError::invalid_response());
            }
            let environment = call(&peer, "genexus_kb", json!({
                "action": "get_environment", "kb": KB
            })).await?;
            let environment = parse::<Environment>(environment)?;
            let genexus_version = if tools.iter().any(|tool| tool.name == "genexus_whoami") {
                timeout(Duration::from_secs(3), call(&peer, "genexus_whoami", json!({ "kb": KB })))
                    .await.ok().and_then(Result::ok)
                    .and_then(|data| data["geneXus"]["version"].as_str().map(str::to_owned))
            } else {
                None
            };
            let can_write_procedures = version == "4.8.0"
                && ["genexus_create", "genexus_edit"].iter()
                    .all(|name| tools.iter().any(|tool| tool.name == *name));
            Ok((environment, genexus_version, can_write_procedures))
        }.await;

        match setup {
            Ok((environment, genexus_version, can_write_procedures)) => Ok(Self {
                service: Mutex::new(Some(service)),
                peer,
                environment: environment.environment,
                environment_version: environment.version,
                genexus_version,
                version,
                can_write_procedures,
            }),
            Err(error) => {
                let _ = service.close().await;
                Err(error)
            }
        }
    }

    pub async fn shutdown(&self) {
        if let Some(mut service) = self.service.lock().await.take() {
            let _ = service.close().await;
        }
    }

    pub async fn list(
        &self,
        module: Option<&str>,
        modules_only: bool,
        offset: u32,
        limit: u32,
    ) -> Result<Page, AppError> {
        let mut args = json!({ "kb": KB, "verbose": true, "offset": offset, "limit": limit });
        if modules_only {
            args["typeFilter"] = json!("Module");
        }
        if let Some(module) = module {
            args["pathPrefix"] = json!(module);
        }
        let page = call_page(&self.peer, "genexus_list_objects", args, limit, false).await?;
        if page.next_offset.is_some_and(|next| next <= offset) {
            return Err(AppError::invalid_response());
        }
        Ok(page)
    }

    pub async fn search(
        &self,
        term: &str,
        cursor: Option<&str>,
        limit: u32,
    ) -> Result<Page, AppError> {
        let mut args = json!({ "kb": KB, "query": term, "sort": "lastUpdate", "limit": limit,
            "fields": ["guid", "name", "type", "module", "path", "parentPath"] });
        if let Some(cursor) = cursor {
            args["cursor"] = json!(cursor);
        }
        let page = call_page(&self.peer, "genexus_query", args, limit, true).await?;
        if page.next_cursor.is_some() && page.next_cursor.as_deref() == cursor {
            return Err(AppError::invalid_response());
        }
        Ok(page)
    }

    pub async fn read(&self, object: &ObjectId) -> Result<String, AppError> {
        Ok(self.read_draft(object, false).await?.source)
    }

    pub async fn read_transaction_structure(
        &self,
        object: &ObjectId,
    ) -> Result<TransactionStructure, AppError> {
        let mut args = json!({ "kb": KB, "type": "Transaction", "part": "Structure", "limit": 0 });
        match object {
            ObjectId::Guid(id) => args["guid"] = json!(id),
            ObjectId::Path(path) => args["path"] = json!(path),
        }
        let value = call(&self.peer, "genexus_read", args).await?;
        if gateway_truncated(&value) || value["truncated"] == true {
            return Err(AppError::new(
                ErrorKind::StructureUnavailable,
                "A estrutura excede o limite de resposta do Gateway.",
            ));
        }
        if value["part"] != "Structure" {
            return Err(AppError::invalid_response());
        }
        let empty = value["isEmpty"].as_bool();
        let part: SourcePart = parse(value)?;
        let source = if part.is_base64 {
            STANDARD
                .decode(&part.source)
                .ok()
                .and_then(|bytes| String::from_utf8(bytes).ok())
                .ok_or_else(AppError::invalid_response)?
        } else {
            part.source
        };
        let mut lines = source.lines().map(str::trim).filter(|line| !line.is_empty());
        let nodes = structure_nodes(&mut lines, 0)?;
        if empty != Some(nodes.is_empty()) {
            return Err(AppError::invalid_response());
        }
        Ok(TransactionStructure { nodes, source })
    }

    pub async fn read_draft(&self, object: &ObjectId, refresh: bool) -> Result<SourceDraft, AppError> {
        let mut args = json!({ "kb": KB, "type": "Procedure", "part": "Source", "refresh": refresh });
        match object {
            ObjectId::Guid(id) => args["guid"] = json!(id),
            ObjectId::Path(path) => args["path"] = json!(path),
        }
        let mut source = String::new();
        let mut offset = 0;
        let mut first_version = None;
        let mut limit = 0;
        loop {
            args["limit"] = json!(limit);
            let value = call(&self.peer, "genexus_read", args.clone()).await?;
            if gateway_truncated(&value) {
                // Retry the same offset so a cut cannot silently omit lines.
                limit = match limit {
                    0 => 100,
                    1 => {
                        return Err(AppError::new(
                            ErrorKind::GeneXus,
                            "Uma linha do Source excede o limite de resposta do Gateway.",
                        ));
                    }
                    _ => limit / 2,
                };
                continue;
            }
            let page: SourcePart = parse(value)?;
            if offset == 0 {
                first_version = page.version_token.clone();
            } else if first_version.is_some() && page.version_token != first_version {
                return Err(AppError::new(
                    ErrorKind::GeneXus,
                    "O Source mudou durante a leitura. Abra a Procedure novamente.",
                ));
            }
            let fragment = if page.is_base64 {
                STANDARD
                    .decode(&page.source)
                    .ok()
                    .and_then(|bytes| String::from_utf8(bytes).ok())
                    .ok_or_else(AppError::invalid_response)?
            } else {
                page.source
            };
            if !page.truncated {
                source.push_str(&fragment);
                return Ok(SourceDraft {
                    source,
                    version_token: first_version,
                });
            }
            source.push_str(
                fragment
                    .strip_suffix(READ_MARKER)
                    .ok_or_else(AppError::invalid_response)?,
            );
            offset = page
                .suggested_next_offset
                .filter(|next| *next > offset)
                .ok_or_else(AppError::invalid_response)?;
            args["offset"] = json!(offset);
            if limit == 0 {
                limit = 100;
            }
        }
    }

    pub async fn create_procedure(&self, name: &str) -> Result<GxObject, AppError> {
        self.require_write_support()?;
        let result = call(&self.peer, "genexus_create", json!({
            "kb": KB, "action": "object", "type": "Procedure", "name": name,
        })).await.map_err(|error| match error.kind {
            ErrorKind::Timeout | ErrorKind::Disconnected | ErrorKind::InvalidResponse =>
                AppError::new(ErrorKind::UnconfirmedWrite,
                    "O resultado da criação é desconhecido. Consulte a KB antes de criar novamente."),
            _ => error,
        })?;
        let unconfirmed = || AppError::new(ErrorKind::UnconfirmedWrite,
            "A criação não pôde ser confirmada. Consulte a KB antes de criar novamente.");
        let id = result["id"].as_str().filter(|id| !id.is_empty()).ok_or_else(unconfirmed)?;
        if result["type"] != "Procedure" || result["name"] != name {
            return Err(unconfirmed());
        }
        // Create returns the SDK entity ID. Resolve the GUID through the public object read.
        let path = format!("Root Module/{name}");
        let object = call(&self.peer, "genexus_read", json!({
            "kb": KB, "type": "Procedure", "path": path,
        })).await.map_err(|_| unconfirmed())?;
        let identity = &object["identity"];
        let guid = identity["guid"].as_str().filter(|guid| !guid.is_empty()).ok_or_else(unconfirmed)?;
        let matches_entity_id = id.parse::<i64>().is_ok_and(|id| identity["entityId"].as_i64() == Some(id));
        if object["name"] != name || (!guid.eq_ignore_ascii_case(id) && !matches_entity_id) {
            return Err(unconfirmed());
        }
        Ok(GxObject {
            id: ObjectId::Guid(guid.into()),
            name: name.into(),
            kind: "Procedure".into(),
            module: String::new(),
            path: Some(path),
            parent_path: Some("Root Module".into()),
        })
    }

    pub async fn write_source(&self, object: &ObjectId, version: &str, source: &str) -> Result<(), AppError> {
        self.require_write_support()?;
        let ObjectId::Guid(target) = object else {
            return Err(AppError::new(ErrorKind::InvalidInput, "A gravação exige o GUID da Procedure."));
        };
        let result = call_envelope(&self.peer, "genexus_edit", json!({
            "kb": KB, "name": target, "type": "Procedure", "part": "Source",
            "mode": "full", "content": source, "expectedVersion": version,
            "verifyMode": "exact", "requireObjectSave": true, "confirm": true,
        })).await.map_err(|error| {
            if error.kind == ErrorKind::Conflict {
                return error;
            }
            AppError::new(ErrorKind::UnconfirmedWrite, format!(
                "O Gateway não confirmou o Source salvo. Revise o conteúdo da KB antes de tentar novamente. {}",
                error.message
            ))
        })?;
        if result["saved"] == true && result["verified"] == true {
            Ok(())
        } else {
            Err(AppError::new(ErrorKind::UnconfirmedWrite,
                "O Gateway não confirmou o Source salvo. Revise o conteúdo da KB antes de tentar novamente."))
        }
    }

    fn require_write_support(&self) -> Result<(), AppError> {
        if self.can_write_procedures {
            Ok(())
        } else {
            Err(AppError::new(ErrorKind::ToolMissing,
                "A escrita de Procedures requer Genexus18MCP 4.8.0 com as ferramentas de criação e edição disponíveis."))
        }
    }
}

fn parse<T: DeserializeOwned>(value: Value) -> Result<T, AppError> {
    serde_json::from_value(value).map_err(|_| AppError::invalid_response())
}

fn gateway_truncated(value: &Value) -> bool {
    value["isTruncated"] == true
        || value["meta"]["truncated"] == true
        || value["_meta"]["truncated"].is_object()
}

async fn call_page(
    peer: &Peer<RoleClient>,
    tool: &str,
    mut args: Value,
    mut limit: u32,
    cursor: bool,
) -> Result<Page, AppError> {
    loop {
        args["limit"] = json!(limit);
        let value = call(peer, tool, args.clone()).await?;
        if !gateway_truncated(&value) {
            return parse_page(value, cursor);
        }
        if limit <= 1 {
            return Err(AppError::new(
                ErrorKind::GeneXus,
                "Um resultado excede o limite de resposta do Gateway.",
            ));
        }
        limit /= 2;
    }
}

fn parse_page(value: Value, cursor: bool) -> Result<Page, AppError> {
    let page: WirePage = parse(value)?;
    let objects = page
        .results
        .into_iter()
        .map(|object| {
            let id = object
                .guid
                .filter(|guid| !guid.is_empty())
                .map(ObjectId::Guid)
                .or_else(|| {
                    object
                        .path
                        .as_ref()
                        .filter(|path| !path.is_empty())
                        .cloned()
                        .map(ObjectId::Path)
                })
                .ok_or_else(AppError::invalid_response)?;
            Ok(GxObject {
                id,
                name: object.name,
                kind: object.kind,
                module: object.module.or_else(|| object.parent_path.clone()).unwrap_or_default(),
                path: object.path,
                parent_path: object.parent_path,
            })
        })
        .collect::<Result<Vec<_>, AppError>>()?;
    let mut result = Page {
        objects,
        next_offset: None,
        next_cursor: None,
    };
    if page.has_more {
        if cursor {
            result.next_cursor = Some(
                page.next_cursor
                    .filter(|next| !next.is_empty())
                    .ok_or_else(AppError::invalid_response)?,
            );
        } else {
            result.next_offset = Some(page.next_offset.ok_or_else(AppError::invalid_response)?);
        }
    }
    Ok(result)
}

async fn call(peer: &Peer<RoleClient>, name: &str, args: Value) -> Result<Value, AppError> {
    let mut value = call_envelope(peer, name, args).await?;
    if matches!(value["status"].as_str(), Some("ok" | "partial")) && value["result"].is_object() {
        value = value["result"].take();
    }
    Ok(value)
}

async fn call_envelope(peer: &Peer<RoleClient>, name: &str, args: Value) -> Result<Value, AppError> {
    let request = CallToolRequestParams::new(name.to_owned()).with_arguments(
        args.as_object()
            .cloned()
            .ok_or_else(AppError::invalid_response)?,
    );
    let response = timeout(REQUEST_TIMEOUT, peer.call_tool(request))
        .await
        .map_err(|_| AppError::timeout())?
        .map_err(service_error)?;
    payload(response)
}

fn payload(response: CallToolResult) -> Result<Value, AppError> {
    let parsed = response.structured_content.or_else(|| {
        response
            .content
            .iter()
            .find_map(|item| item.as_text())
            .and_then(|text| serde_json::from_str(&text.text).ok())
    });
    let failed = response.is_error == Some(true)
        || parsed.as_ref().is_some_and(|value| {
            value["status"]
                .as_str()
                .is_some_and(|s| s.eq_ignore_ascii_case("error"))
                || value["code"] == "IndexNotReady"
                || value["success"] == false
                || (!value["error"].is_null() && value["error"] != false)
        });
    if failed {
        let value = parsed.unwrap_or_default();
        let code = value["error"]["code"]
            .as_str()
            .or_else(|| value["code"].as_str());
        let code = code.filter(|code| {
            code.len() <= 64 && code.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
        });
        if code == Some("StaleObject") {
            return Err(AppError::new(ErrorKind::Conflict,
                "A Procedure mudou na KB. Revise o Source atual antes de salvar."));
        }
        let message = match code {
            Some("IndexNotReady") => {
                "O GeneXus ainda está indexando a KB. Tente novamente em instantes.".into()
            }
            Some(code) => format!("O GeneXus recusou a operação ({code})."),
            None => "O GeneXus recusou a operação.".into(),
        };
        return Err(AppError::new(ErrorKind::GeneXus, message));
    }
    parsed
        .filter(Value::is_object)
        .ok_or_else(AppError::invalid_response)
}

fn service_error(error: ServiceError) -> AppError {
    match error {
        ServiceError::TransportClosed
        | ServiceError::TransportSend(_)
        | ServiceError::Cancelled { .. } => AppError::new(
            ErrorKind::Disconnected,
            "O Gateway foi desconectado. Reconecte para abrir a KB.",
        ),
        ServiceError::Timeout { .. } => AppError::timeout(),
        ServiceError::McpError(_) => {
            AppError::new(ErrorKind::GeneXus, "O Gateway recusou a chamada MCP.")
        }
        _ => AppError::invalid_response(),
    }
}
