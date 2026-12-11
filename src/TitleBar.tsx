import { useEffect, useMemo, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

export function TitleBar() {
  const appWindow = useMemo(() => {
    return isTauri() && navigator.userAgent.includes("Windows") ? getCurrentWindow() : null;
  }, []);
  const [maximized, setMaximized] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!appWindow) return;
    let active = true;
    let unlisten: (() => void) | undefined;

    const syncMaximized = async () => {
      try {
        const value = await appWindow.isMaximized();
        if (active) setMaximized(value);
      } catch {
        if (active) setError("Não foi possível consultar o estado da janela.");
      }
    };

    appWindow.onResized(syncMaximized).then((removeListener) => {
      if (active) {
        unlisten = removeListener;
        void syncMaximized();
      } else {
        removeListener();
      }
    }).catch(() => {
      if (active) {
        setError("Não foi possível acompanhar o estado da janela.");
        void syncMaximized();
      }
    });

    return () => {
      active = false;
      unlisten?.();
    };
  }, [appWindow]);

  async function run(action: string, operation: () => Promise<void>) {
    setError("");
    try {
      await operation();
    } catch {
      setError(`Não foi possível ${action.toLowerCase()} a janela.`);
    }
  }

  const maximizeLabel = maximized ? "Restaurar" : "Maximizar";
  return (
    <header className="titlebar">
      <div className="titlebar-drag" data-tauri-drag-region>
        <span className="brand"><span className="mark" aria-hidden="true">GX</span>GX Studio</span>
      </div>
      {error && <span className="titlebar-error error" role="alert">{error}</span>}
      {appWindow && (
        <div className="window-controls" role="group" aria-label="Controles da janela">
          <button type="button" aria-label="Minimizar" title="Minimizar"
            onClick={() => void run("Minimizar", () => appWindow.minimize())}>
            <span aria-hidden="true" className="window-icon minimize" />
          </button>
          <button type="button" aria-label={maximizeLabel} title={maximizeLabel}
            onClick={() => void run(maximizeLabel, () => appWindow.toggleMaximize())}>
            <span aria-hidden="true" className={`window-icon ${maximized ? "restore" : "maximize"}`} />
          </button>
          <button type="button" className="window-close" aria-label="Fechar" title="Fechar"
            onClick={() => void run("Fechar", () => appWindow.close())}>
            <span aria-hidden="true" className="window-icon close" />
          </button>
        </div>
      )}
    </header>
  );
}
