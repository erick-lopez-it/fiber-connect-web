type VisibilityListener = () => void;

const listeners = new Set<VisibilityListener>();
let isListening = false;

function handleVisibilityChange() {
  if (typeof document === "undefined") return;
  if (document.visibilityState !== "visible") return;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeVisibilityRefresh(
  listener: VisibilityListener,
): () => void {
  if (typeof document === "undefined") return () => {};

  listeners.add(listener);
  if (!isListening) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    isListening = true;
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && isListening) {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      isListening = false;
    }
  };
}
