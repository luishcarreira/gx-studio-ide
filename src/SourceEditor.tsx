import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };

export default function SourceEditor({ source }: { source: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const model = monaco.editor.createModel(source, "plaintext");
    const editor = monaco.editor.create(container.current!, {
      model, theme: "vs-dark", readOnly: true, domReadOnly: true,
      automaticLayout: true, minimap: { enabled: false }, scrollBeyondLastLine: false,
      fontSize: 14, padding: { top: 16 }, ariaLabel: "Source da Procedure",
    });
    return () => { editor.dispose(); model.dispose(); };
  }, [source]);

  return <div className="editor" ref={container} />;
}
