use gx_studio::{
    mcp::{AppError, ErrorKind, Gateway, ObjectId, Page},
    session::{SessionInfo, Sessions},
};
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::{self, BufWriter, Write},
    path::{Path, PathBuf},
};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tokio::sync::{Mutex, watch};

#[derive(Clone, Serialize, Deserialize)]
pub struct Paths {
    gateway: PathBuf,
    genexus: PathBuf,
    kb: PathBuf,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Preferences {
    #[serde(flatten)]
    paths: Paths,
    #[serde(default)]
    recent_projects: Vec<Paths>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PathField {
    Gateway,
    Genexus,
    Kb,
}

#[tauri::command]
pub async fn pick_path(
    app: AppHandle,
    window: tauri::Window,
    field: PathField,
    current: PathBuf,
) -> Result<Option<PathBuf>, AppError> {
    let (sender, receiver) = tokio::sync::oneshot::channel();
    let mut dialog = app.dialog().file().set_parent(&window);
    if let Some(directory) = current
        .ancestors()
        .find(|path| path.is_absolute() && path.is_dir())
    {
        dialog = dialog.set_directory(directory);
    }
    let finish = move |selected| {
        let _ = sender.send(selected);
    };
    match field {
        PathField::Gateway => dialog
            .set_title("Selecionar o executável do Gateway MCP")
            .add_filter("Executável", &["exe"])
            .pick_file(finish),
        PathField::Genexus => dialog
            .set_title("Selecionar a pasta que contém GeneXus.exe")
            .pick_folder(finish),
        PathField::Kb => dialog
            .set_title("Selecionar a pasta da KB")
            .pick_folder(finish),
    }
    receiver
        .await
        .map_err(|_| preferences_error())?
        .map(|path| path.into_path().map_err(|_| preferences_error()))
        .transpose()
}

pub struct Runtime {
    sessions: Sessions,
    transition: Mutex<()>,
    stopping: watch::Sender<bool>,
}

impl Default for Runtime {
    fn default() -> Self {
        Self {
            sessions: Sessions::default(),
            transition: Mutex::new(()),
            stopping: watch::channel(false).0,
        }
    }
}

impl Runtime {
    pub fn request_shutdown(&self) -> bool {
        !self.stopping.send_replace(true)
    }

    pub async fn shutdown(&self) {
        let _guard = self.transition.lock().await;
        let _ = self.sessions.close(None).await;
    }
}

fn config_dir(app: &AppHandle) -> Result<PathBuf, AppError> {
    app.path().app_config_dir().map_err(|_| preferences_error())
}

fn preferences_error() -> AppError {
    AppError::new(
        ErrorKind::Preferences,
        "Não foi possível acessar a configuração local do GX Studio.",
    )
}

fn write_json(path: &Path, value: &impl Serialize) -> Result<(), AppError> {
    let parent = path.parent().ok_or_else(preferences_error)?;
    fs::create_dir_all(parent).map_err(|_| preferences_error())?;
    let mut file = tempfile::NamedTempFile::new_in(parent).map_err(|_| preferences_error())?;
    {
        let mut writer = BufWriter::new(file.as_file_mut());
        serde_json::to_writer_pretty(&mut writer, value).map_err(|_| preferences_error())?;
        writer.flush().map_err(|_| preferences_error())?;
    }
    file.persist(path).map_err(|_| preferences_error())?;
    Ok(())
}

#[tauri::command]
pub fn load_preferences(app: AppHandle) -> Result<Option<Preferences>, AppError> {
    read_preferences(&config_dir(&app)?.join("preferences.json"))
}

fn read_preferences(path: &Path) -> Result<Option<Preferences>, AppError> {
    match fs::read(path) {
        Ok(bytes) => {
            let mut saved: Preferences =
                serde_json::from_slice(&bytes).map_err(|_| preferences_error())?;
            if saved.recent_projects.is_empty() && !saved.paths.kb.as_os_str().is_empty() {
                saved.recent_projects.push(saved.paths.clone());
            }
            Ok(Some(saved))
        }
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(_) => Err(preferences_error()),
    }
}

#[tauri::command]
pub async fn save_installations(
    app: AppHandle,
    state: State<'_, Runtime>,
    genexus: PathBuf,
    gateway: PathBuf,
) -> Result<Preferences, AppError> {
    let _guard = state.transition.lock().await;
    let file = config_dir(&app)?.join("preferences.json");
    let (gateway, genexus) = validate_installations(gateway, genexus)?;
    let mut saved = read_preferences(&file)?.unwrap_or(Preferences {
        paths: Paths {
            gateway: PathBuf::new(),
            genexus: PathBuf::new(),
            kb: PathBuf::new(),
        },
        recent_projects: Vec::new(),
    });
    saved.paths.gateway = gateway;
    saved.paths.genexus = genexus;
    write_json(&file, &saved)?;
    Ok(saved)
}

#[tauri::command]
pub async fn open_session(
    app: AppHandle,
    state: State<'_, Runtime>,
    paths: Paths,
) -> Result<OpenedSession, AppError> {
    let _guard = state.transition.lock().await;
    let mut stopping = state.stopping.subscribe();
    let interrupted = || AppError::new(ErrorKind::Startup, "O GX Studio está encerrando.");
    if *stopping.borrow() {
        return Err(interrupted());
    }
    state.sessions.close(None).await?;
    let directory = config_dir(&app)?;
    let paths = validate_paths(paths)?;
    let preferences_path = directory.join("preferences.json");
    let mut recent_projects = read_preferences(&preferences_path)?
        .map(|saved| saved.recent_projects)
        .unwrap_or_default();
    let launch_config = directory.join("gateway.json");
    let gateway_dir = paths.gateway.parent().ok_or_else(preferences_error)?;
    write_json(
        &launch_config,
        &serde_json::json!({
            "ConfigSchemaVersion": 2,
            "GatewayMode": "stdio-isolated",
            "GeneXus": {
                "InstallationPath": paths.genexus,
                "WorkerExecutable": gateway_dir.join("worker").join("GxMcp.Worker.exe"),
            },
            "Server": {
                "HttpPort": 0, "McpStdio": true, "BindAddress": "127.0.0.1",
                "WorkerSharingMode": "isolated", "MaxOpenKbs": 1,
            },
            "Environment": { "ResolutionPolicy": "strict" },
            "Engine": { "Backend": "sdk" },
        }),
    )?;

    let mut command = tokio::process::Command::new(&paths.gateway);
    command
        .current_dir(gateway_dir)
        .env("GX_CONFIG_PATH", launch_config)
        .env("GXMCP_VERBOSE_LOGS", "0");
    // The Gateway rejects inherited structural overrides when ConfigSchemaVersion is set.
    for key in [
        "GXMCP_SHARED_GATEWAY",
        "GX_MCP_SHARED_GATEWAY",
        "GXMCP_PROFILE",
        "GXMCP_NO_STRUCTURED_CONTENT",
        "GXMCP_EMIT_STRUCTURED_CONTENT",
        "GXMCP_TERSE",
        "GXMCP_ENGINE_BACKEND",
        "GXMCP_ENGINE_FALLBACK",
        "GXMCP_ENGINE_EXE",
        "GXMCP_ENGINE_TIMEOUT_SECONDS",
        "GX_MCP_PORT",
        "GX_MCP_STDIO",
    ] {
        command.env_remove(key);
    }
    #[cfg(windows)]
    command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    let gateway = tokio::select! {
        biased;
        _ = stopping.wait_for(|stopping| *stopping) => return Err(interrupted()),
        gateway = Gateway::connect(command, &paths.kb) => gateway?,
    };
    recent_projects.retain(|project| {
        project.kb.to_string_lossy().to_lowercase() != paths.kb.to_string_lossy().to_lowercase()
    });
    recent_projects.insert(0, paths.clone());
    recent_projects.truncate(10);
    if let Err(error) = write_json(
        &preferences_path,
        &serde_json::json!({
            "gateway": paths.gateway, "genexus": paths.genexus, "kb": paths.kb,
            "gatewayVersion": gateway.version, "genexusVersion": gateway.genexus_version,
            "environment": gateway.environment, "environmentVersion": gateway.environment_version,
            "recentProjects": recent_projects,
        }),
    ) {
        gateway.shutdown().await;
        return Err(error);
    }
    Ok(OpenedSession {
        session: state.sessions.replace(gateway).await,
        preferences: Preferences {
            paths,
            recent_projects,
        },
    })
}

#[derive(Serialize)]
pub struct OpenedSession {
    session: SessionInfo,
    preferences: Preferences,
}

fn validate_paths(paths: Paths) -> Result<Paths, AppError> {
    let (gateway, genexus) = validate_installations(paths.gateway, paths.genexus)?;
    let kb = dunce::canonicalize(paths.kb)
        .ok()
        .filter(|path| path.is_dir())
        .ok_or_else(|| {
            AppError::new(
                ErrorKind::InvalidInput,
                "Selecione uma pasta de KB existente.",
            )
        })?;
    Ok(Paths {
        gateway,
        genexus,
        kb,
    })
}

fn validate_installations(gateway: PathBuf, genexus: PathBuf) -> Result<(PathBuf, PathBuf), AppError> {
    if !cfg!(target_os = "windows") {
        return Err(AppError::new(
            ErrorKind::Startup,
            "O Gateway GeneXus precisa ser aberto pelo GX Studio no Windows.",
        ));
    }
    let invalid_gateway = || {
        AppError::new(
            ErrorKind::InvalidInput,
            "Informe o caminho local de GxMcp.Gateway.exe com a pasta worker ao lado.",
        )
    };
    let gateway = local_gateway_path(&gateway).ok_or_else(invalid_gateway)?;
    if !gateway.is_file()
        || !gateway
            .parent()
            .is_some_and(|parent| parent.join("worker").join("GxMcp.Worker.exe").is_file())
    {
        return Err(invalid_gateway());
    }
    let genexus = dunce::canonicalize(genexus)
        .ok()
        .filter(|path| path.join("GeneXus.exe").is_file())
        .ok_or_else(|| {
            AppError::new(
                ErrorKind::InvalidInput,
                "Selecione a pasta que contém GeneXus.exe.",
            )
        })?;
    Ok((gateway, genexus))
}

#[cfg(windows)]
fn local_gateway_path(path: &Path) -> Option<PathBuf> {
    use std::path::{Component, Prefix};
    let disk_path = |path: &Path| {
        path.is_absolute()
            && matches!(
                path.components().next(),
                Some(Component::Prefix(prefix)) if matches!(prefix.kind(), Prefix::Disk(_) | Prefix::VerbatimDisk(_))
            )
    };
    if !disk_path(path) {
        return None;
    }
    let canonical = dunce::canonicalize(path).ok()?;
    (disk_path(&canonical)
        && canonical
            .file_name()?
            .to_str()?
            .eq_ignore_ascii_case("GxMcp.Gateway.exe"))
    .then_some(canonical)
}

#[cfg(not(windows))]
fn local_gateway_path(_: &Path) -> Option<PathBuf> {
    None
}

#[tauri::command]
pub async fn list_objects(
    state: State<'_, Runtime>,
    session_id: u32,
    module: Option<String>,
    modules_only: bool,
    offset: u32,
) -> Result<Page, AppError> {
    state
        .sessions
        .list(session_id, module.as_deref(), modules_only, offset)
        .await
}

#[tauri::command]
pub async fn search_objects(
    state: State<'_, Runtime>,
    session_id: u32,
    term: String,
    cursor: Option<String>,
) -> Result<Page, AppError> {
    let term = term.trim();
    if term.is_empty() || term.len() > 512 {
        return Err(AppError::new(
            ErrorKind::InvalidInput,
            "Informe um termo de busca de até 512 bytes.",
        ));
    }
    state
        .sessions
        .search(session_id, term, cursor.as_deref())
        .await
}

#[tauri::command]
pub async fn read_object_part(
    state: State<'_, Runtime>,
    session_id: u32,
    object: ObjectId,
    part: String,
) -> Result<String, AppError> {
    if part != "Source" {
        return Err(AppError::new(
            ErrorKind::InvalidInput,
            "A leitura disponível é Source de Procedure.",
        ));
    }
    state.sessions.read(session_id, &object).await
}

#[tauri::command]
pub async fn read_procedure_draft(
    state: State<'_, Runtime>, session_id: u32, object: ObjectId,
) -> Result<gx_studio::mcp::SourceDraft, AppError> {
    state.sessions.read_draft(session_id, &object).await
}

#[tauri::command]
pub async fn read_transaction_structure(
    state: State<'_, Runtime>,
    session_id: u32,
    object: ObjectId,
) -> Result<gx_studio::mcp::TransactionStructure, AppError> {
    state.sessions.read_transaction_structure(session_id, &object).await
}

#[tauri::command]
pub async fn create_procedure(
    state: State<'_, Runtime>, session_id: u32, name: String,
) -> Result<gx_studio::mcp::GxObject, AppError> {
    state.sessions.create_procedure(session_id, &name).await
}

#[tauri::command]
pub async fn save_procedure_source(
    state: State<'_, Runtime>, session_id: u32, object: ObjectId,
    base: gx_studio::mcp::SourceDraft, source: String,
) -> Result<gx_studio::mcp::SourceDraft, AppError> {
    state.sessions.save_source(session_id, &object, &base, &source).await
}

#[tauri::command]
pub async fn close_session(state: State<'_, Runtime>, session_id: u32) -> Result<(), AppError> {
    let _guard = state.transition.lock().await;
    state.sessions.close(Some(session_id)).await
}

#[cfg(test)]
mod preferences_tests {
    use super::*;

    #[test]
    fn previous_connection_becomes_a_recent_project() {
        let directory = tempfile::tempdir().unwrap();
        let file = directory.path().join("preferences.json");
        write_json(&file, &serde_json::json!({
            "gateway": "C:\\MCP\\GxMcp.Gateway.exe",
            "genexus": "C:\\GeneXus18",
            "kb": "C:\\KBs\\Teste",
            "environment": "Default",
        })).unwrap();

        let saved = read_preferences(&file).unwrap().unwrap();
        assert_eq!(saved.recent_projects.len(), 1);
        assert_eq!(saved.recent_projects[0].kb, saved.paths.kb);
        assert_eq!(saved.recent_projects[0].genexus, saved.paths.genexus);
        assert_eq!(saved.recent_projects[0].gateway, saved.paths.gateway);
    }
}
