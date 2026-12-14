import { useEffect, type RefObject } from "react";

export default function useOnClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  callback: (e: Event) => void,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;

    function listener(e: Event) {
      const target = e.target;

      if (!ref.current || !(target instanceof Node) || ref.current.contains(target)) {
        return;
      }

      callback(e);
    }

    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);

    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref, callback, enabled]);
}