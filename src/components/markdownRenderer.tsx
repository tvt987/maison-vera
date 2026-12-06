import React from 'react';

export interface MarkdownSectionAnchor {
  readonly id: string;
  readonly title: string;
}

function slugifyHeading(raw: string, fallbackIndex: number): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `doc-sec-${normalized || fallbackIndex}`;
}

export function extractSectionAnchors(markdown: string): MarkdownSectionAnchor[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const anchors: MarkdownSectionAnchor[] = [];
  let inCodeFence = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    if (trimmed.startsWith('## ')) {
      const title = trimmed.slice(3).trim();
      anchors.push({
        id: slugifyHeading(title, anchors.length + 1),
        title,
      });
    }
  }
  return anchors;
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('#')) {
    return true;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return true;
  }
  return false;
}

function renderInlineSegments(text: string, prefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null = pattern.exec(text);
  let segIdx = 0;

  while (match !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }

    const segment = match[0];
    const nodeId = `${prefix}-${segIdx++}`;

    if (segment.startsWith('`') && segment.endsWith('`')) {
      nodes.push(
        <code
          key={nodeId}
          className="border border-[#DFC082]/25 bg-[#1F1B16] px-1.5 py-0.5 font-mono-tech text-[11.5px] text-[#F4D99E]"
        >
          {segment.slice(1, -1)}
        </code>
      );
    } else if (segment.startsWith('**') && segment.endsWith('**')) {
      nodes.push(
        <strong key={nodeId} className="font-semibold text-[#FAF7F2]">
          {renderInlineSegments(segment.slice(2, -2), `${nodeId}-b`)}
        </strong>
      );
    } else if (segment.startsWith('*') && segment.endsWith('*')) {
      nodes.push(
        <em key={nodeId} className="italic text-[#EDE5D8]">
          {segment.slice(1, -1)}
        </em>
      );
    } else if (segment.startsWith('[')) {
      const splitIdx = segment.indexOf('](');
      if (splitIdx > 0 && segment.endsWith(')')) {
        const label = segment.slice(1, splitIdx);
        const href = segment.slice(splitIdx + 2, -1);
        if (isSafeHref(href)) {
          const isExternal = href.startsWith('http://') || href.startsWith('https://');
          nodes.push(
            <a
              key={nodeId}
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="text-[#E5C98E] underline decoration-[#E5C98E]/50 underline-offset-2 hover:text-[#FAF7F2]"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(segment);
      }
    } else {
      nodes.push(segment);
    }

    lastIdx = match.index + segment.length;
    match = pattern.exec(text);
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes;
}

function splitTableRow(rowLine: string): string[] {
  const trimmed = rowLine.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableAlignments(sepLine: string): Array<'left' | 'center' | 'right'> {
  return splitTableRow(sepLine).map((cell) => {
    const starts = cell.startsWith(':');
    const ends = cell.endsWith(':');
    if (starts && ends) return 'center';
    if (ends) return 'right';
    return 'left';
  });
}

export function renderMarkdownDocument(markdown: string, docId: string): React.ReactNode[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let sectionCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        <div
          key={`${docId}-code-${i}`}
          className="my-4 overflow-hidden border border-[#DFC082]/25 bg-[#0C0B0A]"
        >
          {lang && (
            <div className="border-b border-white/10 bg-[#171411] px-3 py-1 font-mono-tech text-[9.5px] uppercase tracking-[0.16em] text-[#E5C98E]">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3.5 font-mono-tech text-[11.5px] leading-relaxed text-[#E9E2D6]">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      blocks.push(<hr key={`${docId}-hr-${i}`} className="my-5 border-t border-[#DFC082]/22" />);
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1
          key={`${docId}-h1-${i}`}
          className="mb-3 font-serif-editorial text-2xl font-medium tracking-wide text-[#FAF7F2] sm:text-3xl"
        >
          {renderInlineSegments(trimmed.slice(2).trim(), `${docId}-h1-${i}`)}
        </h1>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      sectionCounter += 1;
      const headingText = trimmed.slice(3).trim();
      const anchorId = slugifyHeading(headingText, sectionCounter);
      blocks.push(
        <h2
          id={anchorId}
          key={`${docId}-h2-${i}`}
          className="mb-2.5 mt-7 scroll-mt-4 border-b border-[#DFC082]/28 pb-1.5 font-serif-editorial text-xl font-medium tracking-wide text-[#F3D79A] sm:text-2xl"
        >
          {renderInlineSegments(headingText, `${docId}-h2-${i}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={`${docId}-h3-${i}`}
          className="mb-2 mt-5 font-mono-tech text-xs font-semibold uppercase tracking-[0.16em] text-[#E5C98E]"
        >
          {renderInlineSegments(trimmed.slice(4).trim(), `${docId}-h3-${i}`)}
        </h3>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('#### ')) {
      blocks.push(
        <h4
          key={`${docId}-h4-${i}`}
          className="mb-1.5 mt-4 text-sm font-semibold text-[#FAF7F2]"
        >
          {renderInlineSegments(trimmed.slice(5).trim(), `${docId}-h4-${i}`)}
        </h4>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`${docId}-bq-${i}`}
          className="my-3.5 border-l-2 border-[#E5C98E] bg-[#1C1813] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#E7DFD2]"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-1' : ''}>
              {renderInlineSegments(ql, `${docId}-bq-${i}-${idx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headerCells = splitTableRow(lines[i]);
      const aligns = parseTableAlignments(lines[i + 1]);
      const bodyRows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().length > 0) {
        bodyRows.push(splitTableRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`${docId}-tbl-${i}`}
          className="my-4 overflow-x-auto border border-white/14 bg-[#14110E]"
        >
          <table className="w-full min-w-[520px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#DFC082]/35 bg-[#1D1813]">
                {headerCells.map((cell, ci) => (
                  <th
                    key={ci}
                    className={`px-3 py-2 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E5C98E] ${
                      aligns[ci] === 'center'
                        ? 'text-center'
                        : aligns[ci] === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    {renderInlineSegments(cell, `${docId}-th-${i}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {bodyRows.map((row, ri) => (
                <tr key={ri} className="hover:bg-white/[0.03]">
                  {headerCells.map((_, ci) => (
                    <td
                      key={ci}
                      className={`px-3 py-2 align-top leading-relaxed text-[#E8E1D5] ${
                        aligns[ci] === 'center'
                          ? 'text-center'
                          : aligns[ci] === 'right'
                          ? 'text-right'
                          : 'text-left'
                      }`}
                    >
                      {renderInlineSegments(row[ci] ?? '', `${docId}-td-${i}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: Array<{ text: string; indented: boolean }> = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const leadingSpaces = lines[i].length - lines[i].trimStart().length;
        items.push({
          text: lines[i].trim().replace(/^[-*]\s+/, ''),
          indented: leadingSpaces >= 2,
        });
        i += 1;
      }
      blocks.push(
        <ul key={`${docId}-ul-${i}`} className="my-3 space-y-1.5 text-[13px] leading-relaxed text-[#E7E0D4]">
          {items.map((item, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2 ${item.indented ? 'pl-5 text-[12.5px] text-[#D8D0C3]' : ''}`}
            >
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5C98E]"
              />
              <span className="min-w-0 flex-1">
                {renderInlineSegments(item.text, `${docId}-ul-${i}-${idx}`)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const m = lines[i].trim().match(/^(\d+)\.\s+(.*)$/);
        if (m) {
          items.push({ num: m[1], text: m[2] });
        }
        i += 1;
      }
      blocks.push(
        <ol key={`${docId}-ol-${i}`} className="my-3 space-y-2 text-[13px] leading-relaxed text-[#E7E0D4]">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0 font-mono-tech text-[11px] font-semibold text-[#E5C98E]">
                {item.num.padStart(2, '0')}.
              </span>
              <span className="min-w-0 flex-1">
                {renderInlineSegments(item.text, `${docId}-ol-${i}-${idx}`)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('> ') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^---+$/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    if (paraLines.length > 0) {
      blocks.push(
        <p key={`${docId}-p-${i}`} className="my-2.5 text-[13.5px] leading-[1.7] text-[#E6DFD3]">
          {renderInlineSegments(paraLines.join(' '), `${docId}-p-${i}`)}
        </p>
      );
    } else {
      i += 1;
    }
  }

  return blocks;
}
