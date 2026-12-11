import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { describeError, listObjects, type AppError, type GXObject, type Page } from "./api";

export const objectKey = (object: GXObject) => object.path
  ? JSON.stringify([object.kind.toLowerCase(), object.path.toLowerCase()])
  : JSON.stringify(object.id);

export const parentPath = (object: GXObject) => object.parentPath
  ?? (object.module || object.path?.split(/[\\/]/).slice(0, -1).join("/") || "");

const normalize = (path: string) => path.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").toLowerCase();
const isContainer = (object: GXObject) => ["module", "folder"].includes(object.kind.toLowerCase());

type ExplorerProps = {
  sessionId: number;
  selected: string | null;
  onOpen: (object: GXObject) => void;
  onDisconnect: (error: AppError) => void;
};

function useListing(sessionId: number, path: string | null, modulesOnly: boolean, enabled: boolean,
  onDisconnect: ExplorerProps["onDisconnect"]) {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const live = useRef(true);

  async function load(offset = 0) {
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    setError(null);
    try {
      const next = await listObjects(sessionId, path, modulesOnly, offset);
      if (live.current) {
        setPage((previous) => ({
          ...next,
          objects: offset && previous
            ? [...new Map([...previous.objects, ...next.objects].map((entry) => [objectKey(entry), entry])).values()]
            : next.objects,
        }));
      }
    } catch (cause) {
      const issue = describeError(cause);
      if (live.current) {
        if (issue.kind === "disconnected") onDisconnect(issue);
        else setError(issue);
      }
    } finally {
      pending.current = false;
      if (live.current) setLoading(false);
    }
  }

  useEffect(() => {
    live.current = true;
    return () => { live.current = false; };
  }, []);
  useEffect(() => {
    if (enabled && !page && !error) void load();
  }, [enabled]);

  return { page, error, loading, load };
}

function ListingFeedback({ listing, moreLabel }: { listing: ReturnType<typeof useListing>; moreLabel: string }) {
  const offset = listing.page?.nextOffset ?? null;
  return (
    <>
      {listing.loading && <p className="branch-status" role="status">Carregando…</p>}
      {listing.error && <div className="branch-status">
        <span role="alert">{listing.error.message}</span>
        <button onClick={() => void listing.load(offset ?? 0)}>Tentar novamente</button>
      </div>}
      {offset !== null && !listing.error && <button className="branch-more" disabled={listing.loading}
        onClick={() => void listing.load(offset)}>{moreLabel}</button>}
    </>
  );
}

type BranchProps = ExplorerProps & { path: string | null; catalog: GXObject[]; enabled: boolean };

function Branch({ path, catalog, enabled, ...props }: BranchProps) {
  const listing = useListing(props.sessionId, path, false, enabled, props.onDisconnect);
  const here = normalize(path ?? "");
  const children = [
    ...catalog.filter((object) => normalize(parentPath(object)) === here),
    ...(listing.page?.objects ?? []).filter((object) => normalize(parentPath(object)) === here),
  ];
  const entries = [...new Map(children.map((object) => [objectKey(object), object])).values()]
    .sort((left, right) => Number(isContainer(right)) - Number(isContainer(left)) || left.name.localeCompare(right.name));

  return (
    <div className="branch-children" aria-busy={listing.loading}>
      {entries.map((entry) => isContainer(entry) ? (
        <Folder key={objectKey(entry)} entry={entry} catalog={catalog} {...props} />
      ) : (
        <button type="button" key={objectKey(entry)} className="tree-row object" data-tree-node
          aria-current={props.selected === objectKey(entry) ? "true" : undefined}
          onClick={() => props.onOpen(entry)}>
          <span className="object-icon" data-kind={entry.kind.toLowerCase()} aria-hidden="true" />
          <span className="object-name" title={entry.name}>{entry.name}</span>
          <small>{entry.kind}</small>
        </button>
      ))}
      {listing.page && !entries.length && listing.page.nextOffset === null && <p className="branch-status">Sem objetos.</p>}
      <ListingFeedback listing={listing} moreLabel="Carregar mais objetos" />
    </div>
  );
}

function Folder({ entry, ...props }: ExplorerProps & { entry: GXObject; catalog: GXObject[] }) {
  const [open, setOpen] = useState(false);
  const path = entry.path || [parentPath(entry), entry.name].filter(Boolean).join("/");
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="tree-row" data-tree-node>
        <span className="folder-icon" aria-hidden="true" /><span className="object-name" title={entry.name}>{entry.name}</span>
      </summary>
      <Branch path={path} enabled={open} {...props} />
    </details>
  );
}

export function Explorer(props: ExplorerProps) {
  const modules = useListing(props.sessionId, null, true, true, props.onDisconnect);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLElement) || !event.target.matches("[data-tree-node]")) return;
    const target = event.target;
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-tree-node]"))
      .filter((node) => node.getClientRects().length);
    const index = nodes.indexOf(target);
    const folder = target.parentElement;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      nodes[index + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
    } else if (event.key === "ArrowRight" && folder instanceof HTMLDetailsElement) {
      if (folder.open && folder.contains(nodes[index + 1])) nodes[index + 1]?.focus();
      else folder.open = true;
    } else if (event.key === "ArrowLeft") {
      if (folder instanceof HTMLDetailsElement && folder.open) folder.open = false;
      else target.parentElement?.parentElement?.closest("details")?.querySelector("summary")?.focus();
    } else {
      return;
    }
    event.preventDefault();
  }

  return (
    <div className="explorer-scroll" aria-label="Árvore de objetos" onKeyDown={navigate}>
      <Branch path={null} enabled catalog={modules.page?.objects ?? []} {...props} />
      <ListingFeedback listing={modules} moreLabel="Carregar mais módulos" />
    </div>
  );
}
