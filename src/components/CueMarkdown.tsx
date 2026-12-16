import React from "react";

interface CueMarkdownProps {
  content: string;
  compact?: boolean;
  dark?: boolean;
}

type BlockSegment =
  | { kind: "code"; lang: string; text: string }
  | { kind: "markdown"; text: string };

function splitCodeBlocks(content: string): BlockSegment[] {
  const segments: BlockSegment[] = [];
  const regex = /```([^\n`]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        kind: "markdown",
        text: content.slice(lastIndex, match.index),
      });
    }
    segments.push({
      kind: "code",
      lang: (match[1] || "").trim(),
      text: match[2].replace(/\n$/, ""),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < content.length) {
    const rest = content.slice(lastIndex);
    // Gracefully handle an unclosed streaming code block while tokens arrive
    const openFence = rest.match(/```([^\n`]*)\n([\s\S]*)$/);
    if (openFence && openFence.index !== undefined) {
      if (openFence.index > 0) {
        segments.push({
          kind: "markdown",
          text: rest.slice(0, openFence.index),
        });
      }
      segments.push({
        kind: "code",
        lang: (openFence[1] || "").trim(),
        text: openFence[2],
      });
    } else {
      segments.push({ kind: "markdown", text: rest });
    }
  }

  return segments;
}

export const CueMarkdown: React.FC<CueMarkdownProps> = ({
  content,
  compact = false,
  dark = false,
}) => {
  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong
            key={idx}
            className={
              dark
                ? "font-semibold text-[#FAF7F2]"
                : "font-semibold text-[#231B15] dark:text-[#FAF7F2]"
            }
          >
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={idx}
            className={`px-1 py-0.5 rounded font-mono text-[0.9em] ${
              dark
                ? "bg-[#33271E] text-[#E5C6A0]"
                : "bg-[#EFE7DA] dark:bg-[#2E241C] text-[#6E462A] dark:text-[#E5C6A0]"
            }`}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const segments = splitCodeBlocks(content);

  return (
    <div
      className={
        compact
          ? "space-y-1.5 text-xs leading-relaxed"
          : "space-y-2.5 text-sm leading-relaxed"
      }
    >
      {segments.map((seg, sIdx) => {
        if (seg.kind === "code") {
          return (
            <pre
              key={`code-${sIdx}`}
              className={`rounded-lg border px-3 py-2 overflow-x-auto font-mono ${
                compact ? "text-[11px]" : "text-xs"
              } leading-relaxed ${
                dark
                  ? "bg-[#14100D] border-[#3E3125] text-[#F5EFE6]"
                  : "bg-[#231B15] border-[#3A2D22] text-[#FAF7F2]"
              }`}
            >
              {seg.lang && (
                <div className="text-[10px] uppercase tracking-wider text-[#C89F72] mb-1">
                  {seg.lang}
                </div>
              )}
              <code>{seg.text}</code>
            </pre>
          );
        }

        const lines = seg.text.split("\n");
        return (
          <React.Fragment key={`md-${sIdx}`}>
            {lines.map((line, i) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={i} className="h-1" />;

              if (trimmed.startsWith("### ") || trimmed.startsWith("## ")) {
                const title = trimmed.replace(/^#{2,3}\s+/, "");
                return (
                  <h4
                    key={i}
                    className={`font-semibold pt-1 ${
                      dark
                        ? "text-[#D6B892]"
                        : "text-[#231B15] dark:text-[#D6B892]"
                    } ${compact ? "text-xs" : "text-sm"}`}
                  >
                    {title}
                  </h4>
                );
              }

              if (
                trimmed.startsWith("- ") ||
                trimmed.startsWith("* ") ||
                trimmed.startsWith("• ")
              ) {
                const item = trimmed.replace(/^[-*•]\s+/, "");
                return (
                  <div key={i} className="flex items-start gap-2 pl-1">
                    <span
                      aria-hidden="true"
                      className={`mt-2 w-1 h-1 rounded-full shrink-0 ${
                        dark
                          ? "bg-[#C89F72]"
                          : "bg-[#8C5E3C] dark:bg-[#C89F72]"
                      }`}
                    />
                    <span
                      className={
                        dark
                          ? "text-[#EFE7DA]"
                          : "text-[#3B2E24] dark:text-[#EFE7DA]"
                      }
                    >
                      {renderInline(item)}
                    </span>
                  </div>
                );
              }

              return (
                <p
                  key={i}
                  className={
                    dark
                      ? "text-[#EFE7DA]"
                      : "text-[#3B2E24] dark:text-[#EFE7DA]"
                  }
                >
                  {renderInline(trimmed)}
                </p>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};
