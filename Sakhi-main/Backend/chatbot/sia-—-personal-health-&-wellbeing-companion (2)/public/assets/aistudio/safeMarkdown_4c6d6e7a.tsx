import React from 'react';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#1C1917]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[13px] text-stone-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function SafeMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      blocks.push(
        <ol
          key={`${keyPrefix}-ol`}
          className="my-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#292524]"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="my-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#292524]"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`b-${index}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);

    if (bulletMatch) {
      if (listItems.length > 0 && listOrdered) flushList(`b-${index}`);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      return;
    }

    if (orderedMatch) {
      if (listItems.length > 0 && !listOrdered) flushList(`b-${index}`);
      listOrdered = true;
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(`b-${index}`);

    if (line.startsWith('### ')) {
      blocks.push(
        <h4 key={`h-${index}`} className="mt-3 mb-1 text-sm font-semibold text-[#1C1917]">
          {renderInlineFormatting(line.slice(4))}
        </h4>
      );
    } else {
      blocks.push(
        <p key={`p-${index}`} className="my-1.5 text-[15px] leading-[1.65] text-[#292524]">
          {renderInlineFormatting(line)}
        </p>
      );
    }
  });

  flushList('end');
  return <div>{blocks}</div>;
}
