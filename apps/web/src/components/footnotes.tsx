"use client";

import { useFootnotes } from "./footnotes-context";

/**
 * Component that displays all footnotes at the bottom of the page.
 * Footnotes are numbered sequentially (1-indexed) and styled to match prose.
 */
export function Footnotes() {
  const { allFootnotes, footnotes } = useFootnotes();

  if (allFootnotes.length === 0) {
    return null;
  }

  // Deduplicate by _key to ensure no duplicates are displayed
  const seenKeys = new Set<string>();
  const uniqueFootnotes = allFootnotes.filter((footnote) => {
    if (seenKeys.has(footnote._key)) {
      return false;
    }
    seenKeys.add(footnote._key);
    return true;
  });

  return (
    <section
      id="footnotes"
      className="mt-16 border-t border-zinc-200 pt-8 dark:border-zinc-800"
    >
      <h2 className="mb-6 font-semibold text-2xl text-zinc-900 dark:text-zinc-100">
        Footnotes
      </h2>
      <ol className="list-decimal space-y-4 pl-6">
        {uniqueFootnotes.map((footnote) => {
          const number = footnotes.get(footnote._key);
          if (!number) {
            return null;
          }

          return (
            <li
              key={footnote._key}
              id={`footnote-${number}`}
              className="scroll-m-24 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
            >
              {footnote.text}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
