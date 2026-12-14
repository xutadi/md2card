import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG, type CardTheme } from '../../src/domain/document';
import { READING_CONFIG, templateDefaults, restoreConfig } from '../../src/domain/reading-config';
import { contentCapacity } from '../../src/domain/card-metrics';
import { createPagePlan } from '../../src/layout/paginate';
import { inlineText, parseMarkdown } from '../../src/parser/parse-markdown';
import { cardStyle } from '../../src/renderer/card-style';

describe('徐塔迪阅读模板', () => {
  it('主题精简为两套，默认回落到极简长文', () => {
    expect(DEFAULT_CONFIG.cardTheme).toBe('reading');
    expect(DEFAULT_CONFIG.showAuthor).toBe(false);
    expect(READING_CONFIG.coverMode).toBe('none');
    expect(READING_CONFIG.bodyFontSize).toBe(40);
    expect(templateDefaults('xutadi-tech').bodyFont).toBe('sans');
    expect(templateDefaults('reading').bodyFont).toBe('serif');
    expect({ ...DEFAULT_CONFIG, cardTheme: 'xutadi-tech' }.imageWidthPercent).toBe(100);
  });
  it('旧草稿补齐新字段并保留现役主题与代码外观', () => {
    const restored = restoreConfig({ cardTheme: 'xutadi-tech', bodyFontSize: 29, codeBlockAppearance: 'theme' });
    expect(restored.cardTheme).toBe('xutadi-tech');
    expect(restored.bodyFontSize).toBe(29);
    expect(restored.showAuthor).toBe(false);
    expect(restored.codeBlockAppearance).toBe('theme');
    expect(restoreConfig({ cardTheme: 'reading' }).cardTheme).toBe('reading');
  });
  it('已下线主题与旧别名统一回落为极简长文', () => {
    const retired = ['minimal', 'editorial', 'notebook', 'research', 'paper', 'ink', 'obsidian', 'sage'];
    for (const theme of retired) {
      expect(restoreConfig({ cardTheme: theme as CardTheme }).cardTheme).toBe('reading');
    }
  });
  it('作者栏与上下页码均预留相同真实高度', () => {
    expect(contentCapacity(READING_CONFIG)).toBe(contentCapacity({ ...READING_CONFIG, showAuthor: false }) - 112);
    expect(contentCapacity({ ...READING_CONFIG, pageNumberPosition: 'top' })).toBe(contentCapacity(READING_CONFIG));
    expect(contentCapacity({ ...READING_CONFIG, showPageNumber: false })).toBe(contentCapacity(READING_CONFIG) + 35);
  });
  it('长段落续页保留每个空格、标点和 emoji，不丢字重字', () => {
    const text = '在本地写作。  Preserve spaces, punctuation! 中文与 emoji 🌱。'.repeat(200);
    const article = parseMarkdown(text);
    const block = article.blocks[0];
    const plan = createPagePlan(article, READING_CONFIG, { [block.id]: 30000 });
    const parts = plan.pages.flatMap(p => p.fragments).map(f => f.block).filter(b => b.kind === 'paragraph');
    expect(parts.length).toBeGreaterThan(5);
    expect(parts.map(b => b.kind === 'paragraph' ? b.children.map(n => 'value' in n ? n.value : '').join('') : '').join('')).toBe(text);
    expect(plan.pages.every(p => p.estimatedHeight <= contentCapacity(READING_CONFIG))).toBe(true);
  });
  it('图片、图注和正文顺序一致，页尾不够时图片图注整体移走', () => {
    const article = parseMarkdown('开场正文\n\n![横图](assets/a.svg)\n\n图 1：横图说明\n\n结束正文');
    const [first, image, last] = article.blocks;
    expect(image.kind).toBe('image');
    if (image.kind === 'image') expect(image.caption).toContain('横图说明');
    const plan = createPagePlan(article, READING_CONFIG, { [first.id]: 900, [image.id]: 550, [last.id]: 100 });
    expect(plan.pages[0].fragments.map(f => f.sourceId)).toEqual([first.id]);
    expect(plan.pages[1].fragments.map(f => f.sourceId)).toEqual([image.id, last.id]);
  });
  it('超高图片最大高度小于含作者栏的可用高度', () => {
    const style = cardStyle({ ...READING_CONFIG, imageMaxHeightPercent: 100, imageSpacing: 60 });
    expect(parseInt(style['--image-max-height'])).toBeLessThan(contentCapacity(READING_CONFIG) - 180);
  });
  it('手动分页有效，分隔线不是分页符', () => {
    const article = parseMarkdown('第一页\n\n---\n\n仍在第一页\n\n<!-- md2card:break -->\n\n第二页');
    const plan = createPagePlan(article, READING_CONFIG, Object.fromEntries(article.blocks.map(b => [b.id, 60])));
    expect(plan.pages).toHaveLength(2);
    expect(plan.pages[0].fragments.some(f => f.block.kind === 'thematicBreak')).toBe(true);
  });
  it('两套新主题支持作者头像、日期、上下页码组合', () => {
    const article = parseMarkdown('## 标题\n\n中英混排 **Markdown**\n\n- 第一项\n- 第二项');
    for (const theme of ['reading', 'xutadi-tech'] as const) for (const showAvatar of [false, true]) for (const pageNumberPosition of ['top', 'bottom'] as const) {
      const config = { ...templateDefaults(theme), showAvatar, authorDate: '2026-11-03', pageNumberPosition };
      expect(createPagePlan(article, config, {}).pages).toHaveLength(1);
    }
  });
});

describe('头像微调与右上标签', () => {
  it('旧草稿获得默认头像构图与空标签', () => {
    const config = restoreConfig({ authorAvatar: 'data:image/png;base64,test', showAvatar: true });
    expect(config.avatarSize).toBe(72);
    expect(config.avatarZoom).toBe(100);
    expect(config.avatarPositionX).toBe(50);
    expect(config.avatarPositionY).toBe(50);
    expect(config.cornerLabel).toBe('');
  });
  it('放大头像会相应减少正文容量，隐藏头像后还原', () => {
    const larger = { ...READING_CONFIG, showAvatar: true, avatarSize: 112 };
    expect(contentCapacity(larger)).toBe(contentCapacity(READING_CONFIG) - 28);
    expect(contentCapacity({ ...larger, showAvatar: false })).toBe(contentCapacity(READING_CONFIG));
    expect(cardStyle(larger)['--author-height']).toBe('140px');
  });
  it('标签与头像同处一行，没有作者栏时才单独预留一行', () => {
    // 有作者栏：标签贴着头像/日期右端，不额外吃正文高度。
    expect(contentCapacity({ ...READING_CONFIG, cornerLabel: '阅读笔记' })).toBe(contentCapacity(READING_CONFIG));
    // 没有作者栏：标签退回顶部独立一行。
    const noAuthor = { ...READING_CONFIG, showAuthor: false };
    expect(contentCapacity({ ...noAuthor, cornerLabel: '阅读笔记' })).toBe(contentCapacity(noAuthor) - 35);
    const top = { ...READING_CONFIG, pageNumberPosition: 'top' as const };
    expect(contentCapacity({ ...top, cornerLabel: 'AI 工具' })).toBe(contentCapacity(top));
    expect(contentCapacity({ ...READING_CONFIG, cornerLabel: '   ' })).toBe(contentCapacity(READING_CONFIG));
  });
  it('头像构图参数与标签可以完整恢复', () => {
    const config = restoreConfig({ avatarSize: 96, avatarZoom: 180, avatarPositionX: 25, avatarPositionY: 80, cornerLabel: 'AI 工具' });
    expect(config.cornerLabel).toBe('AI 工具');
    expect(cardStyle(config)).toMatchObject({ '--avatar-size': '96px', '--avatar-zoom': '1.8', '--avatar-x': '25%', '--avatar-y': '80%' });
  });
});

it('正文相邻段落留一行空白，并在计算分页时预留它', () => {
  const article = parseMarkdown('第一段。\n\n第二段。');
  const config = { ...READING_CONFIG, bodyFontSize: 40, bodyLineHeight: 1.75 };
  const [first, second] = article.blocks;
  const fits = createPagePlan(article, config, { [first.id]: 200, [second.id]: 200 });
  expect(fits.pages[0].fragments[1].beforeSpacing).toBe(70);
  expect(fits.pages[0].estimatedHeight).toBe(470);

  const wraps = createPagePlan(article, config, { [first.id]: contentCapacity(config) - 220, [second.id]: 200 });
  expect(wraps.pages).toHaveLength(2);
  expect(wraps.pages[1].fragments[0].beforeSpacing).toBeUndefined();
});

it('缩小图片以共享卡片，并给图注保留完整高度', () => {
  const article = parseMarkdown('前文。\n\n![照片](photo.jpg "说明")\n\n后文。');
  const capacity = contentCapacity(READING_CONFIG);
  const [before, image, after] = article.blocks;
  const heights = { [before.id]: capacity - 390, [image.id]: 450, [`${image.id}:image`]: 400, [after.id]: 200 };
  const plan = createPagePlan(article, READING_CONFIG, heights);
  const photo = plan.pages[0].fragments[1];
  expect(photo.block.kind).toBe('image');
  expect(photo.fittedImageHeight).toBe(298);
  expect(plan.pages[0].estimatedHeight).toBe(capacity - 2);
});

it('前页空间太小时移图，并为下一段文字留位置', () => {
  const article = parseMarkdown('前文。\n\n![](photo.jpg)\n\n后文。');
  const capacity = contentCapacity(READING_CONFIG);
  const [before, image, after] = article.blocks;
  const plan = createPagePlan(article, READING_CONFIG, {
    [before.id]: capacity - 100, [image.id]: 520, [`${image.id}:image`]: 500, [after.id]: capacity - 410,
  });
  expect(plan.pages[0].fragments.map(fragment => fragment.block.kind)).toEqual(['paragraph']);
  expect(plan.pages[1].fragments.map(fragment => fragment.block.kind)).toEqual(['image', 'paragraph']);
  expect(plan.pages[1].fragments[0].fittedImageHeight).toBe(348);
});

describe('引用块纸面底色', () => {
  it('两套主题的引用块不再叠加灰白底，直接沿用卡片米白', () => {
    const css = readFileSync(new URL('../../src/styles/cards/themes/xutadi.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.theme-reading blockquote, \.theme-xutadi-tech blockquote \{ background: transparent; \}/);
    expect(css).not.toMatch(/\.theme-reading blockquote[^{]*background:\s*#f/);
  });
});
