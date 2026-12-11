import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };

type Document = { key: string; source: string; editable: boolean; label: string };
type Props = {
  sessionId: number;
  active: Document | null;
  openKeys: string[];
  onPosition: (position: string) => void;
  onChange: (key: string, source: string) => void;
};

export default function SourceEditor({ sessionId, active, openKeys, onPosition, onChange }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const models = useRef(new Map<string, monaco.editor.ITextModel>());
  const views = useRef(new Map<string, monaco.editor.ICodeEditorViewState | null>());
  const current = useRef<string | null>(null);
  const updating = useRef(false);

  useEffect(() => {
    if (!container.current) return;
    const palette = getComputedStyle(container.current);
    const color = (name: string) => palette.getPropertyValue(name).trim();
    monaco.editor.defineTheme("gx-studio", {
      base: "vs-dark",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": color("--canvas"),
        "editor.foreground": color("--text"),
        "editorLineNumber.foreground": color("--muted"),
        "editorLineNumber.activeForeground": color("--accent"),
        "editorCursor.foreground": color("--accent"),
        "editor.lineHighlightBackground": color("--surface"),
        "editor.selectionBackground": color("--selected"),
        "editor.inactiveSelectionBackground": color("--hover"),
        "editorWidget.background": color("--chrome"),
        "editorWidget.border": color("--border-strong"),
        focusBorder: color("--accent"),
      },
    });
    const instance = monaco.editor.create(container.current, {
      model: null, theme: "gx-studio", readOnly: true, domReadOnly: true,
      automaticLayout: true, minimap: { enabled: false }, scrollBeyondLastLine: false,
      fontFamily: "Consolas, monospace", fontSize: 14, padding: { top: 12 },
    });
    editor.current = instance;
    const position = instance.onDidChangeCursorPosition(({ position }) => {
      onPosition(`Ln ${position.lineNumber}, Col ${position.column}`);
    });
    return () => {
      position.dispose();
      instance.dispose();
      for (const model of models.current.values()) model.dispose();
      models.current.clear();
      views.current.clear();
      current.current = null;
      editor.current = null;
    };
  }, [onPosition]);

  useEffect(() => {
    const change = editor.current?.onDidChangeModelContent(() => {
      const model = editor.current?.getModel();
      if (!updating.current && current.current && model) onChange(current.current, model.getValue());
    });
    return () => change?.dispose();
  }, [onChange]);

  useEffect(() => {
    editor.current?.updateOptions({ readOnly: !active?.editable, domReadOnly: !active?.editable, ariaLabel: active?.label ?? "Source" });
  }, [active?.editable, active?.label]);

  useEffect(() => {
    const instance = editor.current;
    if (!instance) return;
    if (current.current === (active?.key ?? null)) {
      const model = instance.getModel();
      if (active && model && model.getValue() !== active.source) {
        // Monaco represents line endings uniformly. Preserve the exact KB text until a user edit.
        const text = active.source.replace(/\r\n|\r|\n/g, model.getEOL());
        if (model.getValue() !== text) {
          const view = instance.saveViewState();
          updating.current = true;
          model.setValue(active.source);
          updating.current = false;
          if (view) instance.restoreViewState(view);
        }
      }
      return;
    }
    if (current.current) views.current.set(current.current, instance.saveViewState());
    if (!active) {
      current.current = null;
      instance.setModel(null);
      onPosition("");
      return;
    }
    let model = models.current.get(active.key);
    if (!model) {
      const uri = monaco.Uri.from({ scheme: "gx", authority: String(sessionId), path: `/${active.key}/Source` });
      model = monaco.editor.createModel(active.source, "plaintext", uri);
      models.current.set(active.key, model);
    }
    current.current = active.key;
    updating.current = true;
    instance.setModel(model);
    updating.current = false;
    const state = views.current.get(active.key);
    if (state) instance.restoreViewState(state);
    const position = instance.getPosition();
    onPosition(position ? `Ln ${position.lineNumber}, Col ${position.column}` : "");
  }, [active, onPosition, sessionId]);

  useEffect(() => {
    for (const [key, model] of models.current) {
      if (openKeys.includes(key)) continue;
      model.dispose();
      models.current.delete(key);
      views.current.delete(key);
    }
  }, [openKeys]);

  return <div className="editor" ref={container} hidden={!active} />;
}
