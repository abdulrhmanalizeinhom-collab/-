import React from 'react';

interface AiRichTextProps {
  text: string;
}

/**
 * Safely renders AI Arabic responses with clean typography:
 * supports **bold** emphasis, bullet points, and numbered lines
 * using pure React nodes (zero raw HTML injection).
 */
function renderInlineBold(line: string, lineKey: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${lineKey}-b-${idx}`} className="font-extrabold text-inherit">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${lineKey}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export const AiRichText: React.FC<AiRichTextProps> = ({ text }) => {
  const lines = text.split('\n');

  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${idx}`} className="h-1" aria-hidden="true" />;
        }

        const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <p key={`hd-${idx}`} className="font-extrabold text-[1.03em] pt-1 text-[#0B5D47] dark:text-[#F5D996]">
              {renderInlineBold(headingMatch[1], `hd-${idx}`)}
            </p>
          );
        }

        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={`bl-${idx}`} className="flex items-start gap-2 ps-1">
              <span
                aria-hidden="true"
                className="mt-2 w-1.5 h-1.5 rounded-full bg-[#D4AF5A] shrink-0"
              />
              <span className="flex-1">{renderInlineBold(bulletMatch[1], `bl-${idx}`)}</span>
            </div>
          );
        }

        const numberedMatch = line.match(/^([0-9٠-٩]+)[.)]\s+(.+)$/);
        if (numberedMatch) {
          return (
            <div key={`nm-${idx}`} className="flex items-start gap-2 ps-0.5">
              <span className="font-extrabold text-[#0B5D47] dark:text-[#F5D996] tabular-nums shrink-0">
                {numberedMatch[1]}.
              </span>
              <span className="flex-1">{renderInlineBold(numberedMatch[2], `nm-${idx}`)}</span>
            </div>
          );
        }

        return <p key={`ln-${idx}`}>{renderInlineBold(line, `ln-${idx}`)}</p>;
      })}
    </div>
  );
};
