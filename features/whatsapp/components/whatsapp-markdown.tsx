"use client";

import { parseWhatsAppSegments } from "../whatsapp.utils";

export function renderWhatsAppMarkdown(text: string) {
  const lines = text.split("\n");
  const lineCounts = new Map<string, number>();

  return lines.map((line) => {
    const lineOccurrence = (lineCounts.get(line) ?? 0) + 1;
    lineCounts.set(line, lineOccurrence);
    const lineKey = `l-${line.slice(0, 16)}-${lineOccurrence}`;

    const segments = parseWhatsAppSegments(line);
    const segCounts = new Map<string, number>();

    return (
      <span key={lineKey} className="block min-h-4">
        {segments.map((seg) => {
          const tokenId = `${seg.type}:${seg.value}`;
          const segOccurrence = (segCounts.get(tokenId) ?? 0) + 1;
          segCounts.set(tokenId, segOccurrence);
          const key = `${lineKey}-${tokenId}-${segOccurrence}`;

          if (seg.type === "bold")
            return <strong key={key}>{seg.value}</strong>;
          if (seg.type === "italic") return <em key={key}>{seg.value}</em>;
          if (seg.type === "strike") return <s key={key}>{seg.value}</s>;
          if (seg.type === "code") {
            return (
              <code
                key={key}
                className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[12px]"
              >
                {seg.value}
              </code>
            );
          }
          return <span key={key}>{seg.value}</span>;
        })}
      </span>
    );
  });
}
