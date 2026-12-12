import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import styles from "./AssistantPanel.module.css";

// The markdown Zesto AI writes: paragraphs, line breaks, bullet and numbered lists, **bold**,
// *italic*, `code` and [links](…). Rendered as React elements (never as HTML), so a reply can't
// inject markup. Headings are shown as bold lines. Half-written syntax mid-stream shows as typed.

type Block = { type: "p"; lines: string[] } | { type: "ul" | "ol"; items: string[] };

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;

function blocks(text: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const last = out.at(-1);
    const bullet = BULLET.exec(raw);
    const numbered = bullet ? null : NUMBERED.exec(raw);
    if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";
      const item = (bullet ?? numbered)![1]!;
      if (last?.type === type) last.items.push(item);
      else out.push({ type, items: [item] });
    } else if (raw.trim() === "") {
      out.push({ type: "p", lines: [] }); // a paragraph break
    } else {
      const line = HEADING.exec(raw)?.[1] ? `**${HEADING.exec(raw)![1]}**` : raw;
      if (last?.type === "p") last.lines.push(line);
      else out.push({ type: "p", lines: [line] });
    }
  }
  return out.filter((b) => (b.type === "p" ? b.lines.length > 0 : b.items.length > 0));
}

// Bold, italic, code, links. No lookbehind (Safari before 16.4 can't parse it): whether an `_`
// sits inside a word (snake_case, not italics) is checked in code instead.
const INLINE = /(\*\*|__)(\S(?:.*?\S)?)\1|([*_])(\S(?:.*?\S)?)\3|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
const WORD = /[\p{L}\p{N}_]/u;

function safeHref(href: string): { internal: string } | { external: string } | null {
  if (href.startsWith("/") && !href.startsWith("//")) return { internal: href };
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "mailto:" ? { external: url.href } : null;
  } catch {
    return null;
  }
}

function inline(text: string, onNavigate?: () => void): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(INLINE.source, "g");
  let at = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    const [whole, , bold, mark, italic, code, label, href] = match;
    const end = match.index + whole.length;
    if (italic !== undefined && mark === "_" && (WORD.test(text[match.index - 1] ?? "") || WORD.test(text[end] ?? ""))) {
      pattern.lastIndex = match.index + 1; // inside a word: plain text
      continue;
    }
    if (match.index > at) nodes.push(text.slice(at, match.index));
    const key = match.index;
    if (bold !== undefined) nodes.push(<strong key={key}>{inline(bold, onNavigate)}</strong>);
    else if (italic !== undefined) nodes.push(<em key={key}>{inline(italic, onNavigate)}</em>);
    else if (code !== undefined) nodes.push(<code key={key}>{code}</code>);
    else {
      const target = safeHref(href!);
      if (!target) nodes.push(label);
      else if ("internal" in target) {
        nodes.push(
          <Link key={key} to={target.internal} onClick={onNavigate}>
            {inline(label!, onNavigate)}
          </Link>,
        );
      } else {
        nodes.push(
          <a key={key} href={target.external} target="_blank" rel="noopener noreferrer">
            {inline(label!, onNavigate)}
          </a>,
        );
      }
    }
    at = end;
  }
  if (at < text.length) nodes.push(text.slice(at));
  return nodes;
}

export default function Markdown({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  return (
    <div className={styles.markdown}>
      {blocks(text).map((block, i) =>
        block.type === "p" ? (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(line, onNavigate)}
              </Fragment>
            ))}
          </p>
        ) : block.type === "ul" ? (
          <ul key={i}>
            {block.items.map((item, j) => (
              <li key={j}>{inline(item, onNavigate)}</li>
            ))}
          </ul>
        ) : (
          <ol key={i}>
            {block.items.map((item, j) => (
              <li key={j}>{inline(item, onNavigate)}</li>
            ))}
          </ol>
        ),
      )}
    </div>
  );
}
