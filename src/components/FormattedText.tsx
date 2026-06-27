import React from "react";

interface FormattedTextProps {
  text: string;
}

export default function FormattedText({ text }: FormattedTextProps) {
  if (!text) return null;

  // Split text by lines to parse structure
  const lines = text.split("\n");

  const parseInline = (chunk: string): React.ReactNode[] => {
    // Regex for bold text (**bold**) and inline code (`code`)
    const tokens: React.ReactNode[] = [];
    let currentText = chunk;
    let keyIndex = 0;

    // A simple regex matching **...** or `...`
    const pattern = /(\*\*.*?\*\*|`.*?`)/;

    while (currentText.length > 0) {
      const match = currentText.match(pattern);
      if (!match) {
        tokens.push(<span key={keyIndex++}>{currentText}</span>);
        break;
      }

      const matchIndex = match.index || 0;
      if (matchIndex > 0) {
        tokens.push(<span key={keyIndex++}>{currentText.substring(0, matchIndex)}</span>);
      }

      const matchedString = match[0];
      if (matchedString.startsWith("**") && matchedString.endsWith("**")) {
        const content = matchedString.slice(2, -2);
        tokens.push(
          <strong key={keyIndex++} className="font-extrabold text-slate-900">
            {content}
          </strong>
        );
      } else if (matchedString.startsWith("`") && matchedString.endsWith("`")) {
        const content = matchedString.slice(1, -1);
        tokens.push(
          <code key={keyIndex++} className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold border border-indigo-100/50">
            {content}
          </code>
        );
      }

      currentText = currentText.substring(matchIndex + matchedString.length);
    }

    return tokens;
  };

  return (
    <div className="space-y-1.5 leading-relaxed font-medium">
      {lines.map((line, lineIdx) => {
        const trimmedLine = line.trim();
        
        // Handle headers: ### Header or ## Header
        if (trimmedLine.startsWith("### ")) {
          return (
            <h5 key={lineIdx} className="text-xs font-bold text-indigo-900 uppercase tracking-wider pt-2.5 pb-0.5 flex items-center gap-1">
              {parseInline(trimmedLine.slice(4))}
            </h5>
          );
        }
        if (trimmedLine.startsWith("## ")) {
          return (
            <h4 key={lineIdx} className="text-xs font-extrabold text-indigo-950 uppercase tracking-wider pt-3 pb-1 flex items-center gap-1">
              {parseInline(trimmedLine.slice(3))}
            </h4>
          );
        }

        // Handle list item starting with "- " or "* "
        if (trimmedLine.startsWith("- ") || trimmedLine.startsWith("* ")) {
          // Check if it's nested or has bullet
          return (
            <div key={lineIdx} className="flex gap-2 pl-3 items-start text-slate-700">
              <span className="text-indigo-500 font-bold select-none">•</span>
              <span className="flex-1">{parseInline(trimmedLine.substring(2))}</span>
            </div>
          );
        }

        // Empty line
        if (trimmedLine === "") {
          return <div key={lineIdx} className="h-1.5" />;
        }

        // Regular line
        return (
          <p key={lineIdx} className="text-slate-700">
            {parseInline(line)}
          </p>
        );
      })}
    </div>
  );
}
