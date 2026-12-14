import { expect, it } from 'vitest';
import { LEGACY_STARTER_MARKDOWN, PROMO_V1_MARKDOWN, STARTER_MARKDOWN, upgradeStarterMarkdown } from '../../src/data/starter-markdown';
import { parseMarkdown } from '../../src/parser/parse-markdown';

it('内置示例的四个历史版本都会升级为当前的开场稿', () => {
  expect(upgradeStarterMarkdown(LEGACY_STARTER_MARKDOWN)).toBe(STARTER_MARKDOWN);
  expect(upgradeStarterMarkdown(LEGACY_STARTER_MARKDOWN.replaceAll('Md2Card', '徐塔迪 MD2CARD'))).toBe(STARTER_MARKDOWN);
  expect(upgradeStarterMarkdown(LEGACY_STARTER_MARKDOWN.replaceAll('Md2Card', 'XUTadiMD2card'))).toBe(STARTER_MARKDOWN);
  expect(upgradeStarterMarkdown(PROMO_V1_MARKDOWN)).toBe(STARTER_MARKDOWN);
});

it('当前默认示例以徐塔迪的自述开场，四行各自成行', () => {
  expect(STARTER_MARKDOWN).toContain('我是徐塔迪，一个写小说的工程师');
  expect(STARTER_MARKDOWN).toContain('全平台同名');
  expect(STARTER_MARKDOWN).toContain('欢迎关注我');
  const article = parseMarkdown(STARTER_MARKDOWN);
  const quote = article.blocks.find(block => block.kind === 'blockquote');
  if (!quote || quote.kind !== 'blockquote') throw new Error('测试前提：首屏应有引用块');
  const lines = quote.children.flatMap(child => child.kind === 'paragraph' ? child.children : []);
  expect(lines.filter(inline => inline.kind === 'break')).toHaveLength(3);
  // 开场已经自报姓名，正文不应再重复一次「我是徐塔迪」。
  expect(STARTER_MARKDOWN.match(/我是徐塔迪/g)).toHaveLength(1);
});

it('当前默认示例既要宣传徐塔迪，也要演示编辑器功能', () => {
  expect(STARTER_MARKDOWN.startsWith('# 把一篇笔记')).toBe(true);
  expect(STARTER_MARKDOWN).not.toContain('Md2Card');
  for (const channel of ['小红书', '公众号', '抖音', '徐塔迪']) expect(STARTER_MARKDOWN).toContain(channel);
  // 功能演示：表格、公式、代码、引用、手动分页、有序列表
  expect(STARTER_MARKDOWN).toContain('| 你可能担心的 |');
  expect(STARTER_MARKDOWN).toContain('$$');
  expect(STARTER_MARKDOWN).toContain('```ts');
  expect(STARTER_MARKDOWN).toContain('> 我的顺序');
  expect(STARTER_MARKDOWN).toContain('<!-- md2card:break -->');
  expect(STARTER_MARKDOWN).toContain('1. 左边直接写');
});

it('用户编辑过的文章保持原样，包括用户自己写的旧名称', () => {
  const edited = LEGACY_STARTER_MARKDOWN + '\n这是我自己加的笔记。';
  expect(upgradeStarterMarkdown(edited)).toBe(edited);
  expect(upgradeStarterMarkdown('我的 Md2Card 使用感受')).toBe('我的 Md2Card 使用感受');
  expect(upgradeStarterMarkdown('')).toBe('');
});
