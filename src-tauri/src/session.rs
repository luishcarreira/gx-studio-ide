use crate::mcp::{AppError, ErrorKind, Gateway, ObjectId, Page};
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
}

#[derive(Default)]
pub struct Sessions {
    active: Mutex<Option<(u32, Arc<Gateway>)>>,
    sequence: AtomicU32,
}

impl Sessions {
    pub async fn replace(&self, gateway: Gateway) -> SessionInfo {
        let id = self.sequence.fetch_add(1, Ordering::Relaxed) + 1;
        let info = SessionInfo {
            id,
            environment: gateway.environment.clone(),
            environment_version: gateway.environment_version.clone(),
            gateway_version: gateway.version.clone(),
            genexus_version: gateway.genexus_version.clone(),
        };
        let previous = self.active.lock().await.replace((id, Arc::new(gateway)));
        if let Some((_, previous)) = previous {
            previous.shutdown().await;
        }
        info
    }

    pub async fn close(&self, expected: Option<u32>) -> Result<(), AppError> {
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
