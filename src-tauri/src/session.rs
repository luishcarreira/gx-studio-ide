use crate::mcp::{AppError, ErrorKind, Gateway, GxObject, ObjectId, Page, SourceDraft, TransactionStructure, source_for_save};
use serde::Serialize;
use std::sync::{
    Arc,
    atomic::{AtomicU32, Ordering},
};
use tokio::sync::Mutex;

const PAGE_SIZE: u32 = 60;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionInfo {
    pub id: u32,
    pub environment: String,
    pub environment_version: Option<String>,
    pub gateway_version: String,
    pub genexus_version: Option<String>,
    pub can_write_procedures: bool,
}

#[derive(Default)]
pub struct Sessions {
    active: Mutex<Option<(u32, Arc<Gateway>)>>,
    writes: Mutex<()>,
    sequence: AtomicU32,
}

impl Sessions {
    pub async fn replace(&self, gateway: Gateway) -> SessionInfo {
        let _write = self.writes.lock().await;
        let id = self.sequence.fetch_add(1, Ordering::Relaxed) + 1;
        let info = SessionInfo {
            id,
            environment: gateway.environment.clone(),
            environment_version: gateway.environment_version.clone(),
            gateway_version: gateway.version.clone(),
            genexus_version: gateway.genexus_version.clone(),
            can_write_procedures: gateway.can_write_procedures,
        };
        let previous = self.active.lock().await.replace((id, Arc::new(gateway)));
        if let Some((_, previous)) = previous {
            previous.shutdown().await;
        }
        info
    }

    pub async fn close(&self, expected: Option<u32>) -> Result<(), AppError> {
        let _write = self.writes.lock().await;
        let previous = {
            let mut active = self.active.lock().await;
            if expected
                .is_some_and(|id| active.as_ref().map(|(active_id, _)| *active_id) != Some(id))
            {
                return Err(Self::stale());
            }
            active.take()
        };
        if let Some((_, gateway)) = previous {
            gateway.shutdown().await;
        }
        Ok(())
    }

    pub async fn list(
        &self,
        id: u32,
        module: Option<&str>,
        modules_only: bool,
        offset: u32,
    ) -> Result<Page, AppError> {
        let result = self
            .gateway(id)
            .await?
            .list(module, modules_only, offset, PAGE_SIZE)
            .await;
        self.current_result(id, result).await
    }

    pub async fn search(
        &self,
        id: u32,
        term: &str,
        cursor: Option<&str>,
    ) -> Result<Page, AppError> {
        let result = self
            .gateway(id)
            .await?
            .search(term, cursor, PAGE_SIZE)
            .await;
        self.current_result(id, result).await
    }

    pub async fn read(&self, id: u32, object: &ObjectId) -> Result<String, AppError> {
        let result = self.gateway(id).await?.read(object).await;
        self.current_result(id, result).await
    }

    pub async fn read_draft(&self, id: u32, object: &ObjectId) -> Result<SourceDraft, AppError> {
        let result = self.gateway(id).await?.read_draft(object, true).await;
        self.current_result(id, result).await
    }

    pub async fn read_transaction_structure(
        &self,
        id: u32,
        object: &ObjectId,
    ) -> Result<TransactionStructure, AppError> {
        let result = self.gateway(id).await?.read_transaction_structure(object).await;
        self.current_result(id, result).await
    }

    pub async fn create_procedure(&self, id: u32, name: &str) -> Result<GxObject, AppError> {
        let name = name.trim();
        if !name.starts_with(|c: char| c.is_ascii_alphabetic())
            || !name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
        {
            return Err(AppError::new(ErrorKind::InvalidInput,
                "Use um nome iniciado por letra, com letras, números ou sublinhado."));
        }
        let _write = self.writes.lock().await;
        let gateway = self.gateway(id).await?;
        let object = gateway.create_procedure(name).await?;
        gateway.read_draft(&object.id, true).await.map_err(|_| AppError::new(
            ErrorKind::UnconfirmedWrite,
            "O Gateway retornou a Procedure criada, mas a releitura falhou. Consulte a KB antes de criar novamente.",
        ))?;
        Ok(object)
    }

    pub async fn save_source(
        &self, id: u32, object: &ObjectId, base: &SourceDraft, source: &str,
    ) -> Result<SourceDraft, AppError> {
        let _write = self.writes.lock().await;
        let gateway = self.gateway(id).await?;
        let version = base.version_token.as_deref().filter(|token| !token.is_empty())
            .ok_or_else(|| AppError::new(ErrorKind::InvalidInput, "A leitura da KB não forneceu uma versão para salvar."))?;
        let remote = gateway.read_draft(object, true).await?;
        if remote.version_token != base.version_token || remote.source != base.source {
            return Err(AppError::new(ErrorKind::Conflict,
                "A Procedure mudou na KB. Revise o Source atual antes de salvar."));
        }
        let source = source_for_save(source);
        if remote.source == source {
            return Ok(remote);
        }
        gateway.write_source(object, version, &source).await?;
        match gateway.read_draft(object, true).await {
            Ok(confirmed) if confirmed.source == source => Ok(confirmed),
            _ => Err(AppError::new(ErrorKind::UnconfirmedWrite,
                "A releitura não confirmou o Source solicitado. Revise o conteúdo da KB antes de tentar novamente.")),
        }
    }

    async fn gateway(&self, id: u32) -> Result<Arc<Gateway>, AppError> {
        self.active
            .lock()
            .await
            .as_ref()
            .filter(|(active, _)| *active == id)
            .map(|(_, gateway)| Arc::clone(gateway))
            .ok_or_else(Self::stale)
    }

    async fn current_result<T>(&self, id: u32, result: Result<T, AppError>) -> Result<T, AppError> {
        self.gateway(id).await?;
        result
    }

    fn stale() -> AppError {
        AppError::new(
            ErrorKind::StaleSession,
            "A sessão mudou. Abra o objeto na KB atual.",
        )
    }
}
