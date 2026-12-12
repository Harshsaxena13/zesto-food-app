import { useSyncExternalStore } from "react";

const subscribe = (listener: () => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

/** Whether the browser thinks it's online. (It can say yes on a network with no internet; never a false no.) */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine);
