import { expect, it } from 'vitest';
import { formatSelection } from '../../src/app/components/format-selection';
import { createPagePlan } from '../../src/layout/paginate';
import { parseMarkdown } from '../../src/parser/parse-markdown';
import { DEFAULT_CONFIG } from '../../src/domain/document';

it('选区的字号、字体和粗体可叠加，并保留相邻正文', () => {
  const size = formatSelection('前重点后', 1, 3, { size: 48 })!.text;
  const font = formatSelection(size, 0, size.length, { font: 'serif' })!.text;
  const bold = formatSelection(font, 0, font.length, 'bold')!.text;
  expect(parseMarkdown(`前${bold}后`).blocks[0]).toMatchObject({
    kind: 'paragraph',
    children: [
      { kind: 'text', value: '前' },
      { kind: 'styled', style: { size: 48, font: 'serif' }, children: [
        { kind: 'strong', children: [{ kind: 'text', value: '重点' }] },
      ] },
      { kind: 'text', value: '后' },
    ],
  });
});

it('超长段落分页后保留局部字号和字体', () => {
  const article = parseMarkdown(`<span data-md2card-style="48:serif">${'文字'.repeat(500)}</span>`);
  const plan = createPagePlan(article, DEFAULT_CONFIG, { 'block-0': 8000 });
  const blocks = plan.pages.flatMap(page => page.fragments).map(fragment => fragment.block);
  expect(blocks.length).toBeGreaterThan(1);
  expect(blocks.every(block => block.kind === 'paragraph' && block.children.every(node =>
    node.kind === 'styled' && node.style.size === 48 && node.style.font === 'serif'))).toBe(true);
});

it('格式标签仅接受限定字体和字号', () => {
  const article = parseMarkdown('前 <span data-md2card-style="99:sans" onclick="alert(1)">文字</span> 后');
  expect(article.blocks[0]).toMatchObject({ kind: 'paragraph', children: [
    { kind: 'text', value: '前 ' }, { kind: 'text', value: '文字' }, { kind: 'text', value: ' 后' },
  ] });
});

it('同页的长段落续片合成一段，真正的下一段保持独立', async () => {
  const { joinParagraphContinuations } = await import('../../src/renderer/CardPage');
  const [block, next] = parseMarkdown('这句话原本继续。\n\n下一段。').blocks;
  if (block.kind !== 'paragraph') throw new Error('预期正文段落');
  const first = { ...block, children: [{ kind: 'text' as const, value: '这句话原本' }] };
  const second = { ...block, children: [{ kind: 'text' as const, value: '继续。' }] };
  const fragments = joinParagraphContinuations([
    { id: 'first', sourceId: block.id, block: first },
    { id: 'second', sourceId: block.id, block: second },
    { id: next.id, sourceId: next.id, block: next, beforeSpacing: 70 },
  ]);
  expect(fragments).toHaveLength(2);
  expect(fragments[0].block).toEqual({ ...block, children: [...first.children, ...second.children] });
  expect(fragments[1].beforeSpacing).toBe(70);
  expect(first.children).toHaveLength(1);
});
