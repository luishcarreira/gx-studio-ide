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
use tokio::sync::{Mutex, watch};

#[derive(Serialize, Deserialize)]
pub struct Paths {
    gateway: PathBuf,
    genexus: PathBuf,
    kb: PathBuf,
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
pub fn load_preferences(app: AppHandle) -> Result<Option<Paths>, AppError> {
    match fs::read(config_dir(&app)?.join("preferences.json")) {
        Ok(bytes) => serde_json::from_slice(&bytes)
            .map(Some)
            .map_err(|_| preferences_error()),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(_) => Err(preferences_error()),
    }
}

#[tauri::command]
pub async fn open_session(
    app: AppHandle,
    state: State<'_, Runtime>,
    paths: Paths,
) -> Result<SessionInfo, AppError> {
    let _guard = state.transition.lock().await;
    let mut stopping = state.stopping.subscribe();
    let interrupted = || AppError::new(ErrorKind::Startup, "O GX Studio está encerrando.");
    if *stopping.borrow() {
        return Err(interrupted());
    }
    // Invalidate the previous session before closing its Worker or opening a different KB.
    state.sessions.close(None).await?;
    let directory = config_dir(&app)?;
    let paths = validate_paths(paths)?;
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
    if let Err(error) = write_json(
        &directory.join("preferences.json"),
        &serde_json::json!({
            "gateway": paths.gateway, "genexus": paths.genexus, "kb": paths.kb,
            "gatewayVersion": gateway.version, "genexusVersion": gateway.genexus_version,
            "environment": gateway.environment, "environmentVersion": gateway.environment_version,
        }),
    ) {
        gateway.shutdown().await;
        return Err(error);
    }
    Ok(state.sessions.replace(gateway).await)
}

fn validate_paths(paths: Paths) -> Result<Paths, AppError> {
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
    let gateway = local_gateway_path(&paths.gateway).ok_or_else(invalid_gateway)?;
    if !gateway.is_file()
        || !gateway
            .parent()
            .is_some_and(|parent| parent.join("worker").join("GxMcp.Worker.exe").is_file())
    {
        return Err(invalid_gateway());
    }
    let genexus = dunce::canonicalize(paths.genexus)
        .ok()
        .filter(|path| path.join("GeneXus.exe").is_file())
        .ok_or_else(|| {
            AppError::new(
                ErrorKind::InvalidInput,
                "Selecione a pasta que contém GeneXus.exe.",
            )
        })?;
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
pub async fn close_session(state: State<'_, Runtime>, session_id: u32) -> Result<(), AppError> {
    let _guard = state.transition.lock().await;
    state.sessions.close(Some(session_id)).await
}
