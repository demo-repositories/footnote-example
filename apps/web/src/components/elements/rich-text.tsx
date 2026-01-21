"use client";

import { Logger } from "@workspace/logger";
import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import { PortableText, type PortableTextReactComponents } from "next-sanity";
import { useMemo } from "react";

import type { SanityRichTextProps } from "@/types";
import { parseChildrenToSlug } from "@/utils";
import { useFootnotes } from "../footnotes-context";
import { SanityImage } from "./sanity-image";

const logger = new Logger("RichText");

// Footnote mark component that uses context
function FootnoteMark({
  children,
  value,
}: {
  children: React.ReactNode;
  value: { _key?: string; text?: string };
}) {
  try {
    const { registerFootnote, getFootnoteNumber } = useFootnotes();
    const key = value._key;

    if (!key) {
      return <>{children}</>;
    }

    // Register the footnote and get its number
    const number = registerFootnote(key);

    return (
      <>
        {children}
        <sup>
          <a
            href={`#footnote-${number}`}
            className="ml-1 text-xs font-medium text-blue-600 no-underline hover:underline dark:text-blue-400"
            aria-label={`Footnote ${number}`}
          >
            {number}
          </a>
        </sup>
      </>
    );
  } catch {
    // Context not available, render without footnote link
    return <>{children}</>;
  }
}

export function RichText<T extends SanityRichTextProps>({
  richText,
  className,
}: {
  richText?: T | null;
  className?: string;
}) {
  const components = useMemo<Partial<PortableTextReactComponents>>(
    () => ({
      block: {
        h2: ({ children, value }) => {
          const slug = parseChildrenToSlug(value.children);
          return (
            <h2
              className="scroll-m-20 border-b pb-2 font-semibold text-3xl first:mt-0"
              id={slug}
            >
              {children}
            </h2>
          );
        },
        h3: ({ children, value }) => {
          const slug = parseChildrenToSlug(value.children);
          return (
            <h3 className="scroll-m-20 font-semibold text-2xl" id={slug}>
              {children}
            </h3>
          );
        },
        h4: ({ children, value }) => {
          const slug = parseChildrenToSlug(value.children);
          return (
            <h4 className="scroll-m-20 font-semibold text-xl" id={slug}>
              {children}
            </h4>
          );
        },
        h5: ({ children, value }) => {
          const slug = parseChildrenToSlug(value.children);
          return (
            <h5 className="scroll-m-20 font-semibold text-lg" id={slug}>
              {children}
            </h5>
          );
        },
        h6: ({ children, value }) => {
          const slug = parseChildrenToSlug(value.children);
          return (
            <h6 className="scroll-m-20 font-semibold text-base" id={slug}>
              {children}
            </h6>
          );
        },
      },
      marks: {
        code: ({ children }) => (
          <code className="rounded-md border border-white/10 bg-opacity-5 p-1 text-sm lg:whitespace-nowrap">
            {children}
          </code>
        ),
        customLink: ({ children, value }) => {
          if (!value.href || value.href === "#") {
            return (
              <span className="underline decoration-dotted underline-offset-2">
                Link Broken
              </span>
            );
          }
          return (
            <Link
              aria-label={`Link to ${value?.href}`}
              className="underline decoration-dotted underline-offset-2"
              href={value.href}
              prefetch={false}
              target={value.openInNewTab ? "_blank" : "_self"}
            >
              {children}
            </Link>
          );
        },
        footnote: ({ children, value }) => (
          <FootnoteMark value={value}>{children}</FootnoteMark>
        ),
      },
      types: {
        image: ({ value }) => {
          if (!value?.id) {
            return null;
          }
          return (
            <figure className="my-4">
              <SanityImage
                className="h-auto w-full rounded-lg"
                height={900}
                image={value}
                width={1600}
              />
              {value?.caption && (
                <figcaption className="mt-2 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  {value.caption}
                </figcaption>
              )}
            </figure>
          );
        },
      },
      hardBreak: () => <br />,
    }),
    []
  );

  if (!richText) {
    return null;
  }

  return (
    <div
      className={cn(
        "prose prose-zinc dark:prose-invert max-w-none prose-headings:scroll-m-24 prose-h2:border-b prose-h2:pb-2 prose-h2:font-semibold prose-h2:text-3xl prose-headings:text-opacity-90 prose-ol:text-opacity-80 prose-p:text-opacity-80 prose-ul:text-opacity-80 prose-a:decoration-dotted prose-h2:first:mt-0",
        className
      )}
    >
      <PortableText
        components={components}
        onMissingComponent={(_, { nodeType, type }) => {
          logger.warn(`Missing component: ${nodeType} for type: ${type}`);
        }}
        value={richText}
      />
    </div>
  );
}
