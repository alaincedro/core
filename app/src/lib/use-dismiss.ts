import { useEffect, useRef, type RefObject } from "react";

/** Closes an open menu when the person clicks elsewhere or presses Escape. */
export function useDismiss(open: boolean, close: () => void): RefObject<HTMLDivElement | null> {
  const shell = useRef<HTMLDivElement>(null);
  const onClose = useRef(close);
  onClose.current = close;
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !shell.current?.contains(event.target)) onClose.current();
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose.current(); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  return shell;
}
