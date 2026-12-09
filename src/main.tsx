import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  closeSession, describeError, listObjects, openSession, preferences, readSource, searchObjects,
  type AppError, type GXObject, type Page, type Paths, type Session,
} from "./api";
import "./style.css";

const SourceEditor = lazy(() => import("./SourceEditor"));
const emptyPaths: Paths = { gateway: "", genexus: "", kb: "" };
const emptyPage: Page = { objects: [], nextOffset: null, nextCursor: null };
const pathFields: [keyof Paths, string, string][] = [
  ["gateway", "Executável do Gateway", "C:\\Tools\\GenexusMCP\\GxMcp.Gateway.exe"],
  ["genexus", "Instalação GeneXus 18", "C:\\Program Files (x86)\\GeneXus\\GeneXus18"],
  ["kb", "Pasta da Knowledge Base", "C:\\KBs\\MinhaKB"],
];

function App() {
  const [paths, setPaths] = useState(emptyPaths);
  const [session, setSession] = useState<Session | null>(null);
  const [connectedPaths, setConnectedPaths] = useState<Paths | null>(null);
  const [showSettings, setShowSettings] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<AppError | null>(null);
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    preferences().then((saved) => {
      if (saved) setPaths(saved);
    }).catch((error) => setConnectionError(describeError(error)))
      .finally(() => setRestoring(false));
  }, []);

  async function connect(event: FormEvent) {
    event.preventDefault();
    setConnecting(true);
    setConnectionError(null);
    setSession(null);
    try {
      const opened = await openSession(paths);
      setConnectedPaths(paths);
      setSession(opened);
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

  const kbName = connectedPaths?.kb.split(/[\\/]/).filter(Boolean).at(-1);
  return (
    <div className="app">
      <header className="topbar">
        <span className="brand"><span className="mark" aria-hidden="true">GX</span>GX Studio</span>
        <span className={session ? "status online" : "status"}>
          <i aria-hidden="true" />{connecting ? "Conectando" : session ? "Conectado" : "Desconectado"}
        </span>
        <div className="spacer" />
        {session && <span className="environment">{kbName} / {session.environment}</span>}
        {session && <button type="button" onClick={() => setShowSettings(!showSettings)}>
          {showSettings ? "Voltar ao explorador" : "Conexão"}
        </button>}
      </header>
      {showSettings && (
        <main className="setup">
          <section className="settings">
            <h1>Conexão com GeneXus</h1>
            <p>Use o Gateway instalado nesta máquina Windows para abrir uma KB.</p>
            <form onSubmit={connect}>
              {pathFields.map(([key, label, example]) => (
                <label key={key}>{label}
                  <input required disabled={connecting || restoring} value={paths[key]} placeholder={example}
                    onChange={(event) => setPaths({ ...paths, [key]: event.target.value })} spellCheck={false} />
                </label>
              ))}
              {connectionError && <p className="error" role="alert">{connectionError.message}</p>}
              <div className="actions">
                <button className="primary" disabled={connecting || restoring}>
                  {connecting ? "Abrindo KB…" : connectionError?.kind === "disconnected" ? "Reconectar" : "Abrir KB"}
                </button>
                {session && <button type="button" onClick={disconnect} disabled={connecting}>Desconectar</button>}
              </div>
            </form>
          </section>
        </main>
      )}
      {session && (
        <div className="workspace-shell" hidden={showSettings}>
          <Workspace key={session.id} session={session} onDisconnect={lostConnection} />
        </div>
      )}
      <footer><span>{session?.genexusVersion ? `GeneXus ${session.genexusVersion}` : "GeneXus 18"}</span><span>{session ? `MCP ${session.gatewayVersion} · Somente leitura` : "MCP local"}</span></footer>
    </div>
  );
}

function Workspace({ session, onDisconnect }: { session: Session; onDisconnect: (error: AppError) => void }) {
  const [view, setView] = useState({ module: null as string | null, term: "" });
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState<Page>(emptyPage);
  const [modules, setModules] = useState<Page>(emptyPage);
  const [loading, setLoading] = useState(false);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [listError, setListError] = useState<AppError | null>(null);
  const [moduleError, setModuleError] = useState<AppError | null>(null);
  const [object, setObject] = useState<GXObject | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState<AppError | null>(null);
  const listRequest = useRef(0);
  const sourceRequest = useRef(0);
  const live = useRef(true);

  function report(error: unknown, display: (error: AppError) => void) {
    const details = describeError(error);
    if (details.kind === "disconnected") onDisconnect(details);
    else display(details);
  }

  async function loadModules(offset = 0) {
    setModulesLoading(true);
    setModuleError(null);
    try {
      const result = await listObjects(session.id, null, true, offset);
      if (live.current) setModules((previous) => offset ? append(previous, result) : result);
    } catch (error) {
      if (live.current) report(error, setModuleError);
    } finally {
      if (live.current) setModulesLoading(false);
    }
  }

  async function loadObjects(filter = view, next?: Page) {
    const request = ++listRequest.current;
    if (!next) setPage(emptyPage);
    setLoading(true);
    setListError(null);
    try {
      const result = filter.term
        ? await searchObjects(session.id, filter.term, next?.nextCursor ?? null)
        : await listObjects(session.id, filter.module, false, next?.nextOffset ?? 0);
      if (live.current && request === listRequest.current) setPage(next ? append(next, result) : result);
    } catch (error) {
      if (live.current && request === listRequest.current) report(error, setListError);
    } finally {
      if (live.current && request === listRequest.current) setLoading(false);
    }
  }

  useEffect(() => {
    live.current = true;
    void loadModules();
    void loadObjects();
    return () => { live.current = false; };
  }, []);

  async function openObject(entry: GXObject) {
    const request = ++sourceRequest.current;
    setObject(entry);
    setSource(null);
    setSourceError(null);
    if (entry.kind.toLowerCase() !== "procedure") return;
    try {
      const result = await readSource(session.id, entry.id);
      if (live.current && request === sourceRequest.current) setSource(result);
    } catch (error) {
      if (live.current && request === sourceRequest.current) report(error, setSourceError);
    }
  }

  function selectModule(module: string | null) {
    const filter = { module, term: "" };
    setView(filter);
    setSearchInput("");
    void loadObjects(filter);
  }

  function search(event: FormEvent) {
    event.preventDefault();
    const filter = { module: view.module, term: searchInput.trim() };
    setView(filter);
    void loadObjects(filter);
  }

  return (
    <main className="workspace">
      <aside className="explorer" aria-label="Explorador da Knowledge Base">
        <form className="search" onSubmit={search}>
          <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Nome do objeto" aria-label="Nome do objeto" type="search" />
          <button>Buscar</button>
        </form>
        <label className="module-filter">Módulo
          <select aria-label="Módulo" value={view.term ? "" : view.module ?? ""} onChange={(event) => selectModule(event.target.value || null)}>
            <option value="">Todos os módulos</option>
            {modules.objects.filter((item) => item.path).map((item) =>
              <option key={objectKey(item)} value={item.path}>{item.path}</option>
            )}
          </select>
        </label>
        {modules.nextOffset !== null && <button className="more" disabled={modulesLoading}
          onClick={() => void loadModules(modules.nextOffset!)}>Carregar mais módulos</button>}
        {moduleError && <div className="feedback"><p className="error" role="alert">{moduleError.message}</p>
          <button onClick={() => void loadModules()}>Recarregar módulos</button></div>}
        <div className="list-heading">
          <span>{view.term ? `Busca por “${view.term}”` : "Objetos"}</span>
          {view.term && <button onClick={() => selectModule(view.module)}>Limpar busca</button>}
        </div>
        <ul className="objects" aria-busy={loading}>
          {page.objects.map((entry) => (
            <li key={objectKey(entry)}>
              <button className="object" aria-current={object && objectKey(object) === objectKey(entry) ? "true" : undefined}
                onClick={() => void openObject(entry)}>
                <span>{entry.name}</span><small>{entry.module || "Raiz"} · {entry.kind}</small>
              </button>
            </li>
          ))}
        </ul>
        {loading && <p className="feedback" role="status">Carregando objetos…</p>}
        {listError && <div className="feedback"><p className="error" role="alert">{listError.message}</p>
          <button onClick={() => void loadObjects()}>Tentar novamente</button></div>}
        {!loading && !listError && !page.objects.length && page.nextOffset === null && <p className="feedback">Nenhum objeto encontrado.</p>}
        {(page.nextOffset !== null || page.nextCursor !== null) && <button className="more" disabled={loading}
          onClick={() => void loadObjects(view, page)}>Carregar mais objetos</button>}
      </aside>
      <section className="source-pane" aria-label="Código-fonte">
        {object ? (
          <>
            <header className="tab">{object.module || "Raiz"} / <strong>{object.name}</strong>
              {object.kind.toLowerCase() === "procedure" && <span>Source</span>}
            </header>
            {object.kind.toLowerCase() !== "procedure" ? <p className="placeholder">Selecione uma Procedure para ler o Source.</p>
              : sourceError ? <div className="placeholder"><p className="error" role="alert">{sourceError.message}</p>
                <button onClick={() => void openObject(object)}>Tentar novamente</button></div>
              : source === null ? <p className="placeholder" role="status">Carregando Source…</p>
              : <Suspense fallback={<p className="placeholder">Abrindo editor…</p>}><SourceEditor source={source} /></Suspense>}
          </>
        ) : <p className="placeholder">Abra uma Procedure no explorador para ler o Source.</p>}
      </section>
    </main>
  );
}

function objectKey(entry: GXObject) {
  return "guid" in entry.id ? entry.id.guid : `${entry.kind}:${entry.id.path}`;
}

function append(previous: Page, next: Page): Page {
  const objects = new Map([...previous.objects, ...next.objects].map((entry) => [objectKey(entry), entry]));
  return { ...next, objects: [...objects.values()] };
}

createRoot(document.getElementById("root")!).render(<App />);
