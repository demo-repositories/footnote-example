import { extract } from "@sanity/mutator";
import type { SanityRichTextProps } from "@/types";

export type Footnote = {
  text: string;
  _key: string;
};

/**
 * Extracts all footnotes from a RichText array using @sanity/mutator
 * @param richText - The RichText array to extract footnotes from
 * @returns Array of unique footnote objects with text and _key, in order of first appearance
 */
export function extractFootnotes(
  richText: SanityRichTextProps | null | undefined
): Footnote[] {
  if (!richText || !Array.isArray(richText)) {
    return [];
  }

  try {
    // Extract all footnote markDefs recursively
    const footnotes = extract(
      '..[_type == "footnote"]',
      richText
    ) as Array<{ text?: string; _key?: string; _type: "footnote" }>;

    // Filter and map to Footnote type, then deduplicate by _key
    const seenKeys = new Set<string>();
    const uniqueFootnotes: Footnote[] = [];

    for (const fn of footnotes) {
      if (fn.text && fn._key && !seenKeys.has(fn._key)) {
        seenKeys.add(fn._key);
        uniqueFootnotes.push({
          text: fn.text,
          _key: fn._key,
        });
      }
    }

    return uniqueFootnotes;
  } catch (error) {
    console.error("Error extracting footnotes:", error);
    return [];
  }
}

/**
 * Extracts footnotes from multiple RichText arrays and combines them
 * @param richTextArrays - Array of RichText arrays to extract from
 * @returns Combined array of unique footnotes in order of first appearance
 */
export function extractFootnotesFromMultiple(
  ...richTextArrays: Array<SanityRichTextProps | null | undefined>
): Footnote[] {
  const seenKeys = new Set<string>();
  const allFootnotes: Footnote[] = [];
  
  for (const richText of richTextArrays) {
    const footnotes = extractFootnotes(richText);
    for (const footnote of footnotes) {
      if (!seenKeys.has(footnote._key)) {
        seenKeys.add(footnote._key);
        allFootnotes.push(footnote);
      }
    }
  }
  
  return allFootnotes;
}
