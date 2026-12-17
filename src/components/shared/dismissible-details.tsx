"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function DismissibleDetails({ className, label, trigger, children }: {
  className: string;
  label: string;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (ref.current?.open && event.target instanceof Node && !ref.current.contains(event.target)) {
        ref.current.open = false;
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return <details ref={ref} className={className} onClick={event => {
    if (event.target instanceof Element && event.target.closest("a, button")) {
      if (ref.current) ref.current.open = false;
    }
  }}>
    <summary aria-label={label}>{trigger}</summary>
    {children}
  </details>;
}
