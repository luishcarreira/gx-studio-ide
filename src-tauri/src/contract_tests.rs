use crate::{
    mcp::{ErrorKind, Gateway, ObjectId},
    session::Sessions,
};
use std::path::Path;
use tokio::process::Command;

async fn connect(scenario: &str) -> Result<Gateway, crate::mcp::AppError> {
    Gateway::connect(launcher(scenario), Path::new("test-kb")).await
}

fn launcher(scenario: &str) -> Command {
    let mut launcher = Command::new("node");
    launcher
        .arg(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/tests/mock-gateway.mjs"
        ))
        .arg(scenario);
    launcher
}

#[tokio::test]
async fn opens_pages_and_reads_a_disambiguated_object() {
    let gateway = connect("normal").await.unwrap();
    assert_eq!(gateway.environment, "Development");
    assert_eq!(gateway.genexus_version.as_deref(), Some("18 U16"));
    let first = gateway.list(None, false, 0, 1).await.unwrap();
    let second = gateway
        .list(None, false, first.next_offset.unwrap(), 1)
        .await
        .unwrap();
    assert_eq!(first.objects[0].name, second.objects[0].name);
    assert_ne!(first.objects[0].id, second.objects[0].id);
    assert_eq!(
        gateway
            .list(Some("Sales"), false, 0, 10)
            .await
            .unwrap()
            .objects[0]
            .module,
        "Sales"
    );
    assert_eq!(
        gateway.list(None, true, 0, 10).await.unwrap().objects[0].kind,
        "Module"
    );
    let query = gateway.search("Calculate", None, 2).await.unwrap();
    assert_eq!(query.next_cursor.as_deref(), Some("next-page"));
    let next = gateway
        .search("Calculate", query.next_cursor.as_deref(), 2)
        .await
        .unwrap();
    assert_eq!(next.objects[0].module, "Sales");
    assert_eq!(
        gateway.read(&next.objects[0].id).await.unwrap(),
        "Print Sales"
    );
    gateway.shutdown().await;
}

#[tokio::test]
async fn classifies_gateway_failures_and_keeps_payloads_private() {
    assert_eq!(
        connect("missing").await.err().unwrap().kind,
        ErrorKind::ToolMissing
    );
    for (scenario, kind) in [
        ("invalid", ErrorKind::InvalidResponse),
        ("offline", ErrorKind::Disconnected),
        ("backend-error", ErrorKind::GeneXus),
    ] {
        let gateway = connect(scenario).await.unwrap();
        let error = gateway.list(None, false, 0, 10).await.err().unwrap();
        assert_eq!(error.kind, kind);
        assert!(!error.message.contains("/private/KB"));
        gateway.shutdown().await;
    }
}

#[tokio::test]
async fn invalidates_in_flight_reads_when_the_kb_is_replaced() {
    let sessions = Sessions::default();
    let first = sessions.replace(connect("slow").await.unwrap()).await;
    let object = ObjectId::Guid("guid-b".into());
    let pending = async { sessions.read(first.id, &object).await.unwrap_err().kind };
    let replace = async {
        tokio::time::sleep(std::time::Duration::from_millis(75)).await;
        sessions.replace(connect("normal").await.unwrap()).await
    };
    let (error, second) = tokio::join!(pending, replace);
    assert_eq!(error, ErrorKind::StaleSession);
    assert_eq!(
        sessions.read(second.id, &object).await.unwrap(),
        "Print Sales"
    );
    sessions.close(Some(second.id)).await.unwrap();
    assert_eq!(
        sessions.read(second.id, &object).await.unwrap_err().kind,
        ErrorKind::StaleSession
    );
}

#[tokio::test]
async fn joins_source_pages_and_waits_for_the_gateway_to_exit() {
    let directory = tempfile::tempdir().unwrap();
    let exit_marker = directory.path().join("exited");
    let mut command = launcher("paged-source");
    command.arg(&exit_marker);
    let gateway = Gateway::connect(command, Path::new("test-kb"))
        .await
        .unwrap();
    assert_eq!(
        gateway
            .read(&ObjectId::Guid("guid-b".into()))
            .await
            .unwrap(),
        "// first line\r\nPrint Sales",
    );
    gateway.shutdown().await;
    assert_eq!(std::fs::read_to_string(exit_marker).unwrap(), "exited");
}
