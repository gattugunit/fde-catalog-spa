"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsHydrated } from "@/hooks/useLocalStorage";

/**
 * Renders children into <body> instead of where the component sits in the
 * tree. Overlays need this: a parent with `overflow: hidden/auto`, a
 * `transform`, or its own z-index would otherwise clip or bury them.
 * (Android analogy: a Dialog/PopupWindow gets its own window, not a View
 * inside your layout.) React events and context still flow through the
 * React tree, so a portalled button still sees its providers.
 *
 * `document` doesn't exist during server rendering, so render nothing until
 * the client has hydrated.
 */
export function Portal({ children }: { children: ReactNode }) {
  const isHydrated = useIsHydrated();
  if (!isHydrated) return null;
  return createPortal(children, document.body);
}
