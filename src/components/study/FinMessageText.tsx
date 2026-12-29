import React from 'react';

/**
 * Tiny, dependency-free renderer for the light markdown Fin replies with
 * (paragraphs, **bold**, *italic*, `code`, "-" lists and "1." lists).
 * It builds React elements directly, so no HTML is ever injected.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re =
    /(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>"')]+)/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyPrefix}-${i++}`;

    if (tok.startsWith('**')) {
      out.push(
        <strong key={key} className="font-semibold text-foreground">
          {tok.slice(2, -2)}
        </strong>,
      );
    } else if (tok.startsWith('`')) {
      out.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-black/5 dark:bg-white/10 text-[0.92em] font-mono"
        >
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith('[')) {
      const md = tok.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (md) {
        out.push(
          <a
            key={key}
            href={md[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-2 hover:opacity-80 break-all"
          >
            {md[1]}
          </a>,
        );
      } else {
        out.push(tok);
      }
    } else if (tok.startsWith('http://') || tok.startsWith('https://')) {
      const trimmed = tok.replace(/[.,;:!?]+$/, '');
      const trailing = tok.slice(trimmed.length);
      out.push(
        <a
          key={key}
          href={trimmed}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2 hover:opacity-80 break-all"
        >
          {trimmed}
        </a>,
      );
      if (trailing) out.push(trailing);
    } else {
      out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    }

    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function FinMessageText({ text, className = 'space-y-3' }: { text: string; className?: string }) {
  const lines = text.replace(/\r/g, '').split('\n');
  const blocks: React.ReactNode[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushPara = () => {
    if (!para.length) return;
    const k = `p${blocks.length}`;
    blocks.push(<p key={k}>{renderInline(para.join(' '), k)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const k = `l${blocks.length}`;
    const items = list.items.map((it, idx) => <li key={idx}>{renderInline(it, `${k}-${idx}`)}</li>);
    blocks.push(
      list.ordered
        ? <ol key={k} className="list-decimal pl-5 space-y-1.5 marker:text-muted-foreground">{items}</ol>
        : <ul key={k} className="list-disc pl-5 space-y-1.5 marker:text-muted-foreground">{items}</ul>,
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }

    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,4}\s+(.*)$/);

    if (bullet || numbered) {
      flushPara();
      const ordered = !!numbered;
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
    } else if (heading) {
      flushPara(); flushList();
      const k = `h${blocks.length}`;
      blocks.push(<p key={k} className="font-semibold text-foreground">{renderInline(heading[1], k)}</p>);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();

  return <div className={className}>{blocks}</div>;
}
