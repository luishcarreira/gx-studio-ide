import { useEffect, useRef, useState } from "react";
import { describeError, searchObjects, type AppError, type GXObject, type Page } from "./api";
import { objectKey, parentPath } from "./Explorer";

type Props = {
  sessionId: number;
  onClose: () => void;
  onOpen: (object: GXObject) => void;
  onDisconnect: (error: AppError) => void;
};

export function QuickOpen({ sessionId, onClose, onOpen, onDisconnect }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<Page | null>(null);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const results = page?.objects ?? [];

  useEffect(() => {
    const dialog = modal.current;
    const previous = document.activeElement;
    dialog?.showModal();
    input.current?.focus();
    return () => {
      request.current++;
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  async function search(term: string, previous?: Page) {
    const serial = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const next = await searchObjects(sessionId, term, previous?.nextCursor ?? null);
      if (serial !== request.current) return;
      setPage(previous ? {
        ...next,
        objects: [...new Map([...previous.objects, ...next.objects].map((item) => [objectKey(item), item])).values()],
      } : next);
    } catch (cause) {
      if (serial !== request.current) return;
      const issue = describeError(cause);
      if (issue.kind === "disconnected") onDisconnect(issue);
      else setError(issue);
    } finally {
      if (serial === request.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (!query.trim()) return;
    const timer = window.setTimeout(() => void search(query.trim()), 160);
    return () => window.clearTimeout(timer);
  }, [query]);

  function choose(object: GXObject) {
    onClose();
    onOpen(object);
  }

  return (
    <dialog className="quick-open" ref={modal} aria-labelledby="quick-open-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (results[selected]) choose(results[selected]);
      }}>
        <label id="quick-open-title" htmlFor="quick-open-query">Abrir objeto</label>
        <div className="quick-input">
          <input id="quick-open-query" ref={input} autoComplete="off" spellCheck={false}
            placeholder="Nome do objeto" value={query} role="combobox" aria-controls="quick-open-results"
            aria-expanded={results.length > 0} aria-autocomplete="list"
            aria-activedescendant={results[selected] ? `quick-result-${selected}` : undefined}
            onChange={(event) => {
              request.current++;
              setQuery(event.target.value);
              setPage(null);
              setError(null);
              setSelected(0);
              setLoading(Boolean(event.target.value.trim()));
            }}
            onKeyDown={(event) => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              if (!results.length) return;
              const next = Math.min(results.length - 1, Math.max(0, selected + (event.key === "ArrowDown" ? 1 : -1)));
              setSelected(next);
              document.getElementById(`quick-result-${next}`)?.scrollIntoView({ block: "nearest" });
            }} />
          <button type="button" onClick={onClose} aria-label="Fechar busca">Esc</button>
        </div>
        <ul id="quick-open-results" role="listbox" aria-label="Resultados" hidden={!results.length}>
          {results.map((object, index) => (
            <li id={`quick-result-${index}`} role="option" aria-selected={index === selected}
              key={objectKey(object)} onClick={() => choose(object)}>
              <span className="object-icon" data-kind={object.kind.toLowerCase()} aria-hidden="true" />
              <span>{object.name}</span><small>{object.module || parentPath(object) || "Raiz"} · {object.kind}</small>
            </li>
          ))}
        </ul>
        {loading && <p role="status">Buscando…</p>}
        {error && <p role="alert" className="error">{error.message}</p>}
        {page && !results.length && !loading && !page.nextCursor && <p role="status">Nenhum objeto encontrado.</p>}
        {page?.nextCursor && <button type="button" disabled={loading}
          onClick={() => void search(query.trim(), page)}>Carregar mais resultados</button>}
      </form>
    </dialog>
  );
}
