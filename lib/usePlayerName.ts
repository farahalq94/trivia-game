"use client";

import { useEffect, useState } from "react";

const KEY = "arcade-quiz-player-name";

/** The player's name, remembered in this browser between visits. */
export function usePlayerName() {
  const [name, setName] = useState("");

  // Read after mount so the prerendered page and the first client render match.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setName(saved);
    } catch {
      // Storage unavailable: the player just types their name each visit.
    }
  }, []);

  const update = (next: string) => {
    setName(next);
    try {
      if (next.trim()) localStorage.setItem(KEY, next.trim());
      else localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
  };

  return [name, update] as const;
}
