import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { createProcedure, describeError, readDraft, readTransactionStructure, saveSource, type AppError, type GXObject, type Session, type SourceDraft, type StructureNode, type TransactionStructure } from "./api";
import { Explorer, objectKey, parentPath } from "./Explorer";
import { QuickOpen } from "./QuickOpen";

const SourceEditor = lazy(() => import("./SourceEditor"));
const MIN_WIDTH = 188;
const MAX_WIDTH = 430;

type Tab = {
  key: string;
  object: GXObject;
  base?: SourceDraft;
  draft?: string;
  remote?: SourceDraft;
  busy?: boolean;
  saved?: boolean;
  error?: AppError;
  structure?: TransactionStructure;
  showStructureSource?: boolean;
};

function StructureNodes({ nodes }: { nodes: StructureNode[] }) {
  return <ul>{nodes.map((node, index) => (
    <li key={index}>
      {node.kind === "level" ? <><strong>{node.name}</strong><StructureNodes nodes={node.children} /></>
        : <>{node.name}{node.isKey && <span className="structure-key">Chave</span>}</>}
    </li>
  ))}</ul>;
}

export type LocalDraft = { base: SourceDraft; source: string };

type WorkspaceProps = {
  session: Session;
  kbName: string;
  onSettings: () => void;
  onDisconnect: (error: AppError) => void;
  drafts: Map<string, LocalDraft>;
  draftScope: string;
};

export function Workspace({ session, kbName, onSettings, onDisconnect, drafts, draftScope }: WorkspaceProps) {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [width, setWidth] = useState(270);
  const [position, setPosition] = useState("");
  const [newName, setNewName] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<AppError>();
  const [explorerRevision, setExplorerRevision] = useState(0);
  const operations = useRef(new Map<string, symbol>());
  const drag = useRef<{ x: number; width: number } | null>(null);
  const workspace = useRef<HTMLElement>(null);
  const active = tabs.find((tab) => tab.key === activeKey);
  const source = active?.draft ?? active?.base?.source;
  const transaction = active?.object.kind.toLowerCase() === "transaction" ? active : undefined;
  const structure = transaction?.structure;
  const editorSource = transaction?.showStructureSource && structure?.nodes.length ? structure.source : source;
  const canEdit = Boolean(session.canWriteProcedures && active?.base?.versionToken && "guid" in active.object.id);
  const location = active && (active.object.module || parentPath(active.object) || "Raiz");

  useEffect(() => {
    const requests = operations.current;
    return () => requests.clear();
  }, []);

  function updateTab(key: string, changes: Partial<Tab>) {
    setTabs((previous) => previous.map((tab) => tab.key === key ? { ...tab, ...changes } : tab));
  }

  function draftKey(key: string) {
    return JSON.stringify([draftScope, key]);
  }

  function changeSource(key: string, text: string) {
    const tab = tabs.find((item) => item.key === key);
    if (!tab?.base) return;
    const draft = text === tab.base.source ? undefined : text;
    if (draft === undefined) drafts.delete(draftKey(key));
    else drafts.set(draftKey(key), { base: tab.base, source: draft });
    updateTab(key, { draft, saved: false });
  }

  async function load(tab: Tab) {
    if (operations.current.has(tab.key)) return;
    const request = Symbol();
    operations.current.set(tab.key, request);
    updateTab(tab.key, { error: undefined });
    try {
      if (tab.object.kind.toLowerCase() === "transaction") {
        const structure = await readTransactionStructure(session.id, tab.object.id);
        if (operations.current.get(tab.key) === request) updateTab(tab.key, { structure });
        return;
      }
      const remote = await readDraft(session.id, tab.object.id);
      if (operations.current.get(tab.key) !== request) return;
      const local = drafts.get(draftKey(tab.key));
      const conflict = local && (local.base.versionToken !== remote.versionToken || local.base.source !== remote.source);
      updateTab(tab.key, { base: local?.base ?? remote, draft: local?.source, remote: conflict ? remote : undefined });
    } catch (cause) {
      if (operations.current.get(tab.key) !== request) return;
      const error = describeError(cause);
      if (error.kind === "disconnected") onDisconnect(error);
      else updateTab(tab.key, { error });
    } finally {
      if (operations.current.get(tab.key) === request) operations.current.delete(tab.key);
    }
  }

  async function save(tab: Tab) {
    if (!tab.base || tab.draft === undefined || tab.remote || operations.current.has(tab.key)) return;
    const request = Symbol();
    operations.current.set(tab.key, request);
    updateTab(tab.key, { busy: true, error: undefined, saved: false });
    try {
      const base = await saveSource(session.id, tab.object.id, tab.base, tab.draft);
      if (operations.current.get(tab.key) !== request) return;
      drafts.delete(draftKey(tab.key));
      updateTab(tab.key, { base, draft: undefined, saved: true });
    } catch (cause) {
      if (operations.current.get(tab.key) !== request) return;
      const error = describeError(cause);
      if (error.kind === "disconnected") onDisconnect(error);
      else {
        updateTab(tab.key, { error });
        if (error.kind === "conflict" || error.kind === "unconfirmedWrite") {
          try {
            const remote = await readDraft(session.id, tab.object.id);
            if (operations.current.get(tab.key) === request) updateTab(tab.key, { remote });
          } catch {
            // Keep the draft and the write result if the current Source cannot be read.
          }
        }
      }
    } finally {
      if (operations.current.get(tab.key) === request) {
        operations.current.delete(tab.key);
        updateTab(tab.key, { busy: false });
      }
    }
  }

  function resolveConflict(tab: Tab, keepDraft: boolean) {
    if (!tab.remote) return;
    const draft = keepDraft && tab.draft !== tab.remote.source ? tab.draft : undefined;
    if (draft === undefined) drafts.delete(draftKey(tab.key));
    else drafts.set(draftKey(tab.key), { base: tab.remote, source: draft });
    updateTab(tab.key, { base: tab.remote, draft, remote: undefined, error: undefined });
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!newName?.trim() || creating) return;
    setCreating(true);
    setCreateError(undefined);
    try {
      const object = await createProcedure(session.id, newName);
      setNewName(null);
      setExplorerRevision((revision) => revision + 1);
      openObject(object);
    } catch (cause) {
      const error = describeError(cause);
      if (error.kind === "disconnected") onDisconnect(error);
      else setCreateError(error);
    } finally {
      setCreating(false);
    }
  }

  function openObject(object: GXObject) {
    const key = objectKey(object);
    setActiveKey(key);
    if (tabs.some((tab) => tab.key === key)) return;
    const tab = { key, object };
    setTabs((previous) => previous.some((item) => item.key === key) ? previous : [...previous, tab]);
    if (["procedure", "transaction"].includes(object.kind.toLowerCase())) void load(tab);
  }

  function closeTab(key: string) {
    const index = tabs.findIndex((tab) => tab.key === key);
    if (index < 0) return;
    if (tabs[index].busy) return;
    operations.current.delete(key);
    setTabs((previous) => previous.filter((tab) => tab.key !== key));
    if (key === activeKey) setActiveKey(tabs[index + 1]?.key ?? tabs[index - 1]?.key ?? null);
  }

  useEffect(() => {
    function shortcuts(event: globalThis.KeyboardEvent) {
      if (!workspace.current?.getClientRects().length || !event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() === "p") {
        event.preventDefault();
        setQuickOpen(true);
      } else if (event.key.toLowerCase() === "w" && activeKey && !quickOpen) {
        event.preventDefault();
        closeTab(activeKey);
      } else if (event.key.toLowerCase() === "s" && active && !quickOpen) {
        event.preventDefault();
        if (canEdit) void save(active);
      }
    }
    window.addEventListener("keydown", shortcuts, true);
    return () => window.removeEventListener("keydown", shortcuts, true);
  });

  function resize(next: number) {
    const available = (workspace.current?.clientWidth ?? 800) - 360;
    setWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.min(available, next))));
  }

  return (
    <main className={explorerOpen ? "ide-workspace" : "ide-workspace explorer-hidden"}
      style={{ "--explorer-width": `${width}px` } as CSSProperties} ref={workspace}>
      <header className="workspace-toolbar">
        <button className="toolbar-action" onClick={() => setExplorerOpen(!explorerOpen)} aria-pressed={explorerOpen}
          aria-controls="workspace-explorer">Explorador</button>
        <span className="workspace-context" title={`${kbName} / ${session.environment}`}>{kbName} <span>/ {session.environment}</span></span>
        <button className="quick-trigger" onClick={() => setQuickOpen(true)}>
          <span>Abrir objeto…</span><kbd>Ctrl+P</kbd>
        </button>
        <button className="toolbar-action" onClick={onSettings}>Conexão</button>
      </header>
      {newName !== null && <form className="procedure-form" onSubmit={create}>
        <label>Nome da Procedure na raiz <input autoFocus value={newName} required disabled={creating}
          onChange={(event) => setNewName(event.target.value)} /></label>
        <button className="primary" disabled={creating}>{creating ? "Criando…" : "Criar"}</button>
        <button type="button" disabled={creating} onClick={() => setNewName(null)}>Cancelar</button>
        {createError && <p className="error" role="alert">{createError.message}</p>}
      </form>}
      <div className="ide-split">
        <aside className="explorer" id="workspace-explorer" aria-label="Explorador da Knowledge Base" hidden={!explorerOpen}>
          <div className="explorer-heading">
            <h2>Explorador</h2>
            {session.canWriteProcedures && <button className="toolbar-action" onClick={() => { setCreateError(undefined); setNewName(""); }}
              disabled={newName !== null}>Nova Procedure</button>}
          </div>
          <Explorer key={explorerRevision} sessionId={session.id} selected={activeKey} onOpen={openObject} onDisconnect={onDisconnect} />
        </aside>
        {explorerOpen && <div className="splitter" role="separator" aria-label="Largura do explorador"
          aria-orientation="vertical" aria-valuemin={MIN_WIDTH} aria-valuemax={MAX_WIDTH} aria-valuenow={width}
          tabIndex={0}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            drag.current = { x: event.clientX, width };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (drag.current) resize(drag.current.width + event.clientX - drag.current.x);
          }}
          onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            resize(width + (event.key === "ArrowRight" ? 16 : -16));
          }} />}
        <section className="source-pane" aria-label="Editor de objetos">
          {tabs.length > 0 && <div className="editor-tabs" aria-label="Documentos abertos">
            {tabs.map((tab) => (
              <div className="editor-tab" data-active={tab.key === activeKey} key={tab.key}>
                <button className="tab-select" aria-current={tab.key === activeKey ? "true" : undefined}
                  onClick={() => setActiveKey(tab.key)}>
                  <span className="object-icon" data-kind={tab.object.kind.toLowerCase()} aria-hidden="true" />
                  <span className="tab-label" title={`${tab.object.name} · ${tab.object.module || parentPath(tab.object) || "Raiz"} · ${tab.object.kind}`}>
                    {tab.object.name}
                    {tabs.some((other) => other.key !== tab.key && other.object.name.toLowerCase() === tab.object.name.toLowerCase()) &&
                      <small> · {tab.object.module || parentPath(tab.object) || "Raiz"} · {tab.object.kind}</small>}
                  </span>
                  {tab.draft !== undefined && <span className="draft-dot" role="img" aria-label="Rascunho" />}
                </button>
                <button className="tab-close" onClick={() => closeTab(tab.key)} disabled={tab.busy}
                  aria-label={`Fechar ${tab.object.name} (${tab.object.module || parentPath(tab.object) || "Raiz"})`}>×</button>
              </div>
            ))}
          </div>}
          {active && <header className="breadcrumbs">
            <span>{location}</span><span aria-hidden="true">›</span><strong>{active.object.name}</strong>
            {active.object.kind.toLowerCase() === "procedure" && <><span aria-hidden="true">›</span><span>Source</span></>}
            {canEdit && <button className="toolbar-action save-action" title="Ctrl+S"
              disabled={active.draft === undefined || active.busy || Boolean(active.remote)}
              onClick={() => void save(active)}>Salvar</button>}
          </header>}
          {!active && <div className="workspace-empty">
            <h1>Abra um objeto</h1>
            <button onClick={() => setQuickOpen(true)}>Buscar na KB <kbd>Ctrl+P</kbd></button>
          </div>}
          {transaction && <>
            <div className="structure-views" role="group" aria-label="Visualização da estrutura">
              <button className="toolbar-action" aria-pressed={!transaction.showStructureSource}
                onClick={() => updateTab(transaction.key, { showStructureSource: false })}>Atributos</button>
              <button className="toolbar-action" aria-pressed={Boolean(transaction.showStructureSource)}
                onClick={() => updateTab(transaction.key, { showStructureSource: true })}>Source</button>
            </div>
            {transaction.error ? <div className="placeholder">
              <p className="error" role="alert">{transaction.error.message}</p>
              {transaction.error.kind !== "structureUnavailable" &&
                <button onClick={() => void load(transaction)}>Tentar novamente</button>}
            </div> : !transaction.structure ? <p className="placeholder" role="status">Carregando estrutura…</p>
              : transaction.structure.nodes.length === 0 ? <p className="placeholder">A estrutura está vazia.</p>
              : transaction.showStructureSource ? <p className="structure-caption">Representação da estrutura</p>
              : <div className="structure-tree" aria-label="Atributos da Transaction" tabIndex={0}>
                <StructureNodes nodes={transaction.structure.nodes} />
              </div>}
          </>}
          {active && !transaction && source === undefined && (
            active.object.kind.toLowerCase() !== "procedure" ? <p className="placeholder">Visualização indisponível para este tipo de objeto.</p>
              : active.error ? <div className="placeholder"><p className="error" role="alert">{active.error.message}</p>
                <button onClick={() => void load(active)}>Tentar novamente</button></div>
              : <p className="placeholder" role="status">Carregando Source…</p>
          )}
          {tabs.some((tab) => tab.base !== undefined || tab.structure?.nodes.length) && (
            <Suspense fallback={editorSource !== undefined ? <p className="placeholder">Abrindo editor…</p> : null}>
              <SourceEditor sessionId={session.id}
                active={active && editorSource !== undefined ? { key: active.key, source: editorSource, editable: canEdit && !active.busy,
                  label: transaction ? "Source da estrutura da Transaction" : "Source da Procedure" } : null}
                openKeys={tabs.map((tab) => tab.key)} onPosition={setPosition} onChange={changeSource} />
            </Suspense>
          )}
          {active && source !== undefined && <>
            {active.error && <p className="editor-notice error" role="alert">{active.error.message}</p>}
            {active.remote && <section className="source-conflict" aria-label="Revisão de conflito">
              <strong>Source atual da KB</strong>
              <pre tabIndex={0}>{active.remote.source}</pre>
              <button onClick={() => resolveConflict(active, true)}>Manter rascunho sobre esta versão</button>
              <button onClick={() => resolveConflict(active, false)}>Usar Source da KB</button>
            </section>}
          </>}
        </section>
      </div>
      <footer className="workspace-status">
        <span className="status online"><i aria-hidden="true" />Conectado</span>
        {transaction?.structure && <span role="status">Somente leitura</span>}
        {transaction && editorSource !== undefined && <span>{position}</span>}
        {active && source !== undefined && <>
          <span role="status">{active.busy ? "Salvando…" : active.saved ? "Salvo e conferido na KB" :
            active.draft !== undefined ? "Rascunho" : !canEdit ? "Somente leitura" : ""}</span>
          <span>{position}</span>
        </>}
      </footer>
      {quickOpen && <QuickOpen sessionId={session.id} onClose={() => setQuickOpen(false)}
        onOpen={(object) => {
          openObject(object);
          requestAnimationFrame(() => workspace.current?.querySelector<HTMLElement>('.tab-select[aria-current="true"]')?.focus());
        }} onDisconnect={onDisconnect} />}
    </main>
  );
}
