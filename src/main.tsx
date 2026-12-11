import { useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { TitleBar } from "./TitleBar";
import { Workspace, type LocalDraft } from "./Workspace";
import {
  closeSession, describeError, openSession, pickPath, preferences, saveInstallations,
  type AppError, type Paths, type Session,
} from "./api";
import "./style.css";

const emptyPaths: Paths = { gateway: "", genexus: "", kb: "" };
const pathFields: [keyof Paths, string, string][] = [
  ["genexus", "Instalação GeneXus 18", "C:\\Program Files (x86)\\GeneXus\\GeneXus18"],
  ["gateway", "Executável do Gateway MCP", "C:\\Tools\\GenexusMCP\\GxMcp.Gateway.exe"],
];
const kbField: (typeof pathFields)[number] = ["kb", "Pasta da KB", "C:\\KBs\\MinhaKB"];
const projectName = (path: string) => path.split(/[\\/]/).filter(Boolean).at(-1) ?? path;

function App() {
  const [paths, setPaths] = useState(emptyPaths);
  const [recentProjects, setRecentProjects] = useState<Paths[]>([]);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedInstallations, setSavedInstallations] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [connectedPaths, setConnectedPaths] = useState<Paths | null>(null);
  const [showSettings, setShowSettings] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<AppError | null>(null);
  const [restoring, setRestoring] = useState(true);
  const drafts = useRef(new Map<string, LocalDraft>());
  const busy = connecting || restoring || picking || saving;

  useEffect(() => {
    preferences().then((saved) => {
      if (saved) {
        const { recentProjects, ...savedPaths } = saved;
        setPaths(savedPaths);
        setRecentProjects(recentProjects);
      }
    }).catch((error) => setConnectionError(describeError(error)))
      .finally(() => setRestoring(false));
  }, []);

  function submitProject(event: FormEvent) {
    event.preventDefault();
    void connect(paths);
  }

  async function browse(field: keyof Paths) {
    setPicking(true);
    try {
      const selected = await pickPath(field, paths[field].trim());
      if (selected !== null) {
        setPaths((current) => ({ ...current, [field]: selected }));
        if (field !== "kb") setSavedInstallations(false);
        setConnectionError(null);
      }
    } catch (error) {
      setConnectionError(describeError(error));
    } finally {
      setPicking(false);
    }
  }

  async function saveToolPaths() {
    setSaving(true);
    setConnectionError(null);
    setSavedInstallations(false);
    try {
      const { genexus, gateway } = await saveInstallations(paths.genexus.trim(), paths.gateway.trim());
      setPaths((current) => ({ ...current, genexus, gateway }));
      setSavedInstallations(true);
    } catch (error) {
      setConnectionError(describeError(error));
    } finally {
      setSaving(false);
    }
  }

  async function connect(project: Paths) {
    setPaths(project);
    setSavedInstallations(false);
    setConnecting(true);
    setConnectionError(null);
    setSession(null);
    try {
      const opened = await openSession({
        gateway: project.gateway.trim(), genexus: project.genexus.trim(), kb: project.kb.trim(),
      });
      const { recentProjects, ...savedPaths } = opened.preferences;
      setPaths(savedPaths);
      setRecentProjects(recentProjects);
      setConnectedPaths(savedPaths);
      setSession(opened.session);
      setShowSettings(false);
    } catch (error) {
      setConnectionError(describeError(error));
    } finally {
      setConnecting(false);
    }
  }

  async function disconnect() {
    if (!session) return;
    setConnectionError(null);
    try {
      await closeSession(session.id);
    } catch (error) {
      setConnectionError(describeError(error));
    } finally {
      setSession(null);
      setShowSettings(true);
    }
  }

  function lostConnection(error: AppError) {
    setSession(null);
    setPaths(connectedPaths ?? paths);
    setShowSettings(true);
    setConnectionError(error);
  }

  function pathField([key, label, example]: (typeof pathFields)[number]) {
    return (
      <div className="path-field" key={key}>
        <label htmlFor={key}>{label}</label>
        <div className="path-input">
          <input id={key} required disabled={busy} value={paths[key]} placeholder={example}
            onInvalid={(event) => {
              const details = event.currentTarget.closest("details");
              if (details) details.open = true;
            }}
            onChange={(event) => {
              setPaths({ ...paths, [key]: event.target.value });
              if (key !== "kb") setSavedInstallations(false);
            }} spellCheck={false} />
          <button type="button" disabled={busy} aria-label={`Selecionar ${label}`}
            onClick={() => void browse(key)}>Selecionar…</button>
        </div>
      </div>
    );
  }

  const kbName = connectedPaths && projectName(connectedPaths.kb);
  return (
    <div className="app">
      <TitleBar />
      {showSettings && <header className="topbar">
        <span className={session ? "status online" : "status"}>
          <i aria-hidden="true" />{connecting ? "Conectando" : session ? "Conectado" : "Desconectado"}
        </span>
        <div className="spacer" />
        {session && <button type="button" disabled={busy} onClick={() => setShowSettings(false)}>
          Voltar à IDE
        </button>}
      </header>}
      {showSettings && (
        <main className="setup">
          <div className="project-setup">
            <section className="settings" aria-labelledby="open-project">
              <h1 id="open-project">Abrir uma KB</h1>
              {session && <p className="connection-details">
                {kbName} / {session.environment} · GeneXus {session.genexusVersion ?? "18"} · MCP {session.gatewayVersion}
              </p>}
              <form onSubmit={submitProject}>
                {pathField(kbField)}
                <details className="connection-settings" open={!restoring && (recentProjects.length === 0 || !!connectionError)}>
                  <summary>Instalações do GeneXus e do MCP</summary>
                  {pathFields.map(pathField)}
                  <div className="installation-actions">
                    <button type="button" disabled={busy || !paths.genexus.trim() || !paths.gateway.trim()}
                      onClick={() => void saveToolPaths()}>{saving ? "Salvando…" : "Salvar instalações"}</button>
                    <span role="status">{savedInstallations && "Instalações salvas."}</span>
                  </div>
                </details>
                {connectionError && <p className="error" role="alert">{connectionError.message}</p>}
                <div className="actions">
                  <button className="primary" disabled={busy}>
                    {connecting ? "Abrindo KB…" : connectionError?.kind === "disconnected" ? "Reconectar" : "Abrir KB"}
                  </button>
                  {session && <button type="button" onClick={disconnect} disabled={busy}>Desconectar</button>}
                </div>
              </form>
            </section>
            <section className="settings recent-projects" aria-labelledby="recent-projects">
              <h2 id="recent-projects">Projetos recentes</h2>
              {restoring ? <p>Carregando…</p> : recentProjects.length === 0 ? <p>Nenhuma KB aberta ainda.</p> : (
                <ul>
                  {recentProjects.map((project) => (
                    <li key={project.kb}>
                      <button type="button" disabled={busy} title={project.kb} onClick={() => void connect(project)}>
                        <strong>{projectName(project.kb)}</strong>
                        <span>{project.kb}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </main>
      )}
      {session && connectedPaths && (
        <div className="workspace-shell" hidden={showSettings}>
          <Workspace key={session.id} session={session} onDisconnect={lostConnection}
            kbName={kbName ?? "KB"} onSettings={() => setShowSettings(true)}
            drafts={drafts.current}
            draftScope={JSON.stringify([connectedPaths.kb.trim().toLowerCase(), session.environment, session.environmentVersion])} />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
