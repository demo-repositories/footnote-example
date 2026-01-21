"use client";

import { createContext, useContext, useMemo, useState, useCallback, useEffect, useRef } from "react";
import type { Footnote } from "@/utils/footnotes";

type FootnotesContextType = {
  footnotes: Map<string, number>; // Maps footnote _key to its number
  registerFootnote: (key: string) => number;
  getFootnoteNumber: (key: string) => number | null;
  allFootnotes: Footnote[];
};

const FootnotesContext = createContext<FootnotesContextType | null>(null);

export function useFootnotes() {
  const context = useContext(FootnotesContext);
  if (!context) {
    throw new Error("useFootnotes must be used within FootnotesProvider");
  }
  return context;
}

type FootnotesProviderProps = {
  children: React.ReactNode;
  initialFootnotes: Footnote[];
};

/**
 * Provider component that manages footnotes state across the page.
 * Ensures sequential numbering (1-indexed) of footnotes based on order of first appearance during rendering.
 */
export function FootnotesProvider({
  children,
  initialFootnotes,
}: FootnotesProviderProps) {
  // Track the order of first appearance during rendering
  const [footnoteMap, setFootnoteMap] = useState<Map<string, number>>(new Map());
  const [registrationOrder, setRegistrationOrder] = useState<string[]>([]);
  const nextNumberRef = useRef(1);
  // Track current map state in ref to avoid stale closures
  const footnoteMapRef = useRef<Map<string, number>>(new Map());
  // Track registrations in current render to prevent duplicates
  const pendingRegistrationsRef = useRef<Map<string, number>>(new Map());

  // Create a lookup map for footnote text by key
  const footnoteTextMap = useMemo(() => {
    const map = new Map<string, string>();
    initialFootnotes.forEach((fn) => {
      map.set(fn._key, fn.text);
    });
    return map;
  }, [initialFootnotes]);

  // Keep ref in sync with state
  useEffect(() => {
    footnoteMapRef.current = footnoteMap;
  }, [footnoteMap]);

  // Reset when initialFootnotes changes (e.g., content reordered)
  useEffect(() => {
    const newMap = new Map();
    setFootnoteMap(newMap);
    footnoteMapRef.current = newMap;
    setRegistrationOrder([]);
    nextNumberRef.current = 1;
    pendingRegistrationsRef.current = new Map();
  }, [initialFootnotes]);

  // Register a footnote and return its number based on order of first appearance
  const registerFootnote = useCallback(
    (key: string): number => {
      // Check if already registered in this render cycle (prevents duplicate registrations)
      const pending = pendingRegistrationsRef.current.get(key);
      if (pending !== undefined) {
        return pending;
      }

      // Check if already in the current map
      const existing = footnoteMapRef.current.get(key);
      if (existing !== undefined) {
        return existing;
      }

      // Register new footnote
      const number = nextNumberRef.current;
      pendingRegistrationsRef.current.set(key, number);
      nextNumberRef.current += 1;

      // Update ref immediately
      const newMap = new Map(footnoteMapRef.current);
      newMap.set(key, number);
      footnoteMapRef.current = newMap;

      // Batch state updates
      setFootnoteMap(newMap);

      setRegistrationOrder((prevOrder) => {
        if (prevOrder.includes(key)) {
          return prevOrder;
        }
        return [...prevOrder, key];
      });

      return number;
    },
    [] // No dependencies - uses refs and functional updates
  );

  // Get the number for a footnote key
  const getFootnoteNumber = useCallback(
    (key: string): number | null => {
      return footnoteMap.get(key) ?? null;
    },
    [footnoteMap]
  );

  // Reorder allFootnotes based on registration order
  const orderedFootnotes = useMemo(() => {
    if (registrationOrder.length === 0) {
      return initialFootnotes;
    }
    
    // Create ordered array based on registration order
    const ordered: Footnote[] = [];
    const seen = new Set<string>();
    
    // First, add footnotes in registration order
    for (const key of registrationOrder) {
      const text = footnoteTextMap.get(key);
      if (text && !seen.has(key)) {
        ordered.push({ _key: key, text });
        seen.add(key);
      }
    }
    
    // Then add any remaining footnotes that weren't registered yet
    for (const fn of initialFootnotes) {
      if (!seen.has(fn._key)) {
        ordered.push(fn);
      }
    }
    
    return ordered;
  }, [initialFootnotes, footnoteTextMap, registrationOrder]);

  const value = useMemo(
    () => ({
      footnotes: footnoteMap,
      registerFootnote,
      getFootnoteNumber,
      allFootnotes: orderedFootnotes,
    }),
    [footnoteMap, registerFootnote, getFootnoteNumber, orderedFootnotes]
  );

  return (
    <FootnotesContext.Provider value={value}>
      {children}
    </FootnotesContext.Provider>
  );
}
