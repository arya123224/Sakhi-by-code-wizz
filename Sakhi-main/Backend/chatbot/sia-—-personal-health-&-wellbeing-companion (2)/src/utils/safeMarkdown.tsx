import React from 'react';

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#2D6A5E] underline underline-offset-2 hover:text-[#23544B]"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }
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
  let inCodeBlock = false;
  let codeLang = '';
  let codeLines: string[] = [];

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

  const flushCode = (keyPrefix: string) => {
    if (codeLines.length === 0 && !inCodeBlock) return;
    blocks.push(
      <div
        key={`${keyPrefix}-code`}
        className="my-2.5 overflow-x-auto rounded-xl border border-stone-200 bg-[#1C1917] p-3.5 text-stone-100"
      >
        {codeLang && (
          <div className="mb-1.5 font-mono text-[11px] text-stone-400">
            {codeLang}
          </div>
        )}
        <pre className="font-mono text-[13px] leading-relaxed">
          <code>{codeLines.join('\n')}</code>
        </pre>
      </div>
    );
    codeLines = [];
    codeLang = '';
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      flushList(`c-${index}`);
      if (inCodeBlock) {
        flushCode(`c-${index}`);
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
        codeLang = trimmed.slice(3).trim();
      }
      return;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      return;
    }

    if (!trimmed) {
      flushList(`b-${index}`);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);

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

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4 key={`h3-${index}`} className="mt-3 mb-1 text-sm font-semibold text-[#1C1917]">
          {renderInlineFormatting(trimmed.slice(4))}
        </h4>
      );
    } else if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3 key={`h2-${index}`} className="mt-3.5 mb-1.5 text-[15px] font-semibold text-[#1C1917]">
          {renderInlineFormatting(trimmed.slice(3))}
        </h3>
      );
    } else {
      blocks.push(
        <p key={`p-${index}`} className="my-1.5 text-[15px] leading-[1.65] text-[#292524]">
          {renderInlineFormatting(trimmed)}
        </p>
      );
    }
  });

  flushList('end');
  if (inCodeBlock) {
    flushCode('end');
  }

  return <div>{blocks}</div>;
}
