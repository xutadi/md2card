export type InlineStyle = {
  size?: number;
  font?: 'serif' | 'sans';
};

export const INLINE_FONTS = {
  serif: '"Songti SC", "Noto Serif CJK SC", serif',
  sans: '"PingFang SC", "Noto Sans SC Variable", sans-serif',
};

export function readInlineStyle(tag: string): InlineStyle | undefined {
  const match = /^<span data-md2card-style="(\d{0,2}):(serif|sans)?">$/.exec(tag);
  if (!match) return;
  const size = match[1] ? Number(match[1]) : undefined;
  if (size !== undefined && (size < 20 || size > 72)) return;
  return { size, font: match[2] as InlineStyle['font'] };
}

export function writeInlineStyle(text: string, style: InlineStyle): string {
  if (!style.size && !style.font) return text;
  return `<span data-md2card-style="${style.size ?? ''}:${style.font ?? ''}">${text}</span>`;
}
