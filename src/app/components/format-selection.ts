import { readInlineStyle, writeInlineStyle, type InlineStyle } from '../../domain/inline-style';

export type FormatAction = 'bold' | 'heading' | 'subheading' | 'paragraph' | Partial<InlineStyle>;

export function formatSelection(markdown: string, start: number, end: number, action: FormatAction) {
  if (action === 'heading' || action === 'subheading' || action === 'paragraph') {
    const lineStart = markdown.lastIndexOf('\n', start - 1) + 1;
    const nextBreak = markdown.indexOf('\n', end > start && markdown[end - 1] === '\n' ? end - 1 : end);
    const lineEnd = nextBreak < 0 ? markdown.length : nextBreak;
    const prefix = action === 'heading' ? '## ' : action === 'subheading' ? '### ' : '';
    const text = markdown.slice(lineStart, lineEnd).split('\n').map(line => {
      const content = line.replace(/^ {0,3}#{1,6}(?:[ \t]+|$)/, '');
      return content.trim() ? prefix + content : content;
    }).join('\n');
    return { start: lineStart, end: lineEnd, text };
  }

  const selection = markdown.slice(start, end);
  if (!selection.trim() || /[\r\n]/.test(selection)) return;
  const openingTag = selection.match(/^<span [^>]+>/)?.[0];
  const existing = openingTag && selection.endsWith('</span>') ? readInlineStyle(openingTag) : undefined;
  const content = existing ? selection.slice(openingTag!.length, -7) : selection;
  const text = action === 'bold'
    ? writeInlineStyle(content.replace(/^(\s*)(.*?)(\s*)$/, (_, before, body, after) =>
      before + (body.startsWith('**') && body.endsWith('**') ? body.slice(2, -2) : `**${body}**`) + after), existing ?? {})
    : writeInlineStyle(content, { ...existing, ...action });

  return { start, end, text };
}
