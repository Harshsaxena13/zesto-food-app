import { useEffect, useEffectEvent } from "react";

/** Calls `handler` on Cmd+`key` (macOS) or Ctrl+`key` (elsewhere), overriding the browser's own shortcut. */
export function useHotkey(key: string, handler: () => void) {
  const onHotkey = useEffectEvent(handler);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === key) {
        event.preventDefault();
        onHotkey();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [key]);
}
