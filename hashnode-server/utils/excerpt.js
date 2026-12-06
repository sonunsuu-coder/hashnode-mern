/**
 * Derives a plain-text feed excerpt from a Markdown body when the client does
 * not supply one.
 *
 * Strategy: take the first real paragraph (skipping headings, code fences,
 * quotes, lists, tables and images) and strip inline markup. If the post has no
 * paragraph at all, fall back to the whole document with code removed. That
 * keeps feed cards readable instead of gluing a heading onto the first
 * sentence.
 */

const stripInline = (text) =>
  String(text)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> link text
    .replace(/`([^`]*)`/g, '$1') // inline code
    .replace(/(\*\*|__)(.*?)\1/g, '$2') // bold
    .replace(/(\*|_)(.*?)\1/g, '$2') // italic
    .replace(/~~(.*?)~~/g, '$1') // strikethrough
    .replace(/\s+/g, ' ')
    .trim();

const isSkippableBlock = (block) => {
  const trimmed = block.trim();
  if (!trimmed) return true;
  if (/^(#{1,6}\s|```|~~~|>|\s*([-*+]|\d+\.)\s|\|)/.test(trimmed)) return true;
  if (/^!\[/.test(trimmed)) return true;
  return stripInline(trimmed).length === 0;
};

const toExcerpt = (markdown = '', max = 200) => {
  const blocks = String(markdown).split(/\n{2,}/);
  const paragraph = blocks.find((block) => !isSkippableBlock(block));

  const source = paragraph || String(markdown).replace(/```[\s\S]*?```/g, ' ');
  const text = stripInline(source);

  if (!text) return '';
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

module.exports = toExcerpt;
