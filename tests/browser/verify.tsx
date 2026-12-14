import { unzipSync } from 'fflate';
import { render } from 'preact';
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import '@fontsource-variable/noto-sans-sc/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import 'katex/dist/katex.min.css';
import '../../src/styles/app.css';
import '../../src/styles/cards/base.css';
import '../../src/styles/cards/code-appearance.css';
import '../../src/styles/cards/theme-picker.css';
import '../../src/styles/workbench.css';
import '../../src/styles/cards/themes/xutadi.css';
import { parseMarkdown, inlineText } from '../../src/parser/parse-markdown';
import { createPagePlan } from '../../src/layout/paginate';
import { CardPage } from '../../src/renderer/CardPage';
import { MeasureStage } from '../../src/renderer/MeasureStage';
import { readDraft, saveDraft } from '../../src/storage/draft-store';
import { templateDefaults, restoreConfig } from '../../src/domain/reading-config';
import { DEFAULT_CONFIG, type LayoutConfig } from '../../src/domain/document';
import { buildImageResourceIndex } from '../../src/resources/image-resources';
import { exportCards } from '../../src/export/export-cards';
import { checkCards } from '../../src/export/check-cards';
import { imageReady } from '../../src/renderer/image-ready';

const results: string[] = [];
const log = (message: string) => { results.push(message); document.querySelector('#results')!.replaceChildren(...results.map(text => { const line = document.createElement('div'); line.textContent = text; return line; })); };
const assets = ['landscape', 'square', 'portrait'];
const images = await Promise.all(assets.map(async name => ({ id: name, name: `${name}.svg`, paths: [`assets/${name}.svg`], blob: await (await fetch(`/examples/xutadi/assets/${name}.svg`)).blob() })));
const urls = Object.fromEntries(images.map(image => [image.id, URL.createObjectURL(image.blob)]));
const resources = buildImageResourceIndex(images, urls, {});
let exportNodes: HTMLElement[] = [];
let avatarExportNodes: HTMLElement[] = [];

async function check(label: string, markdown: string, config: LayoutConfig, keep = false, expectMissing = false) {
  const article = parseMarkdown(markdown);
  const cover = config.coverMode === 'none' ? undefined : { id: 'test-cover', mode: config.coverMode, title: article.title || '验收封面', kicker: config.coverKicker, subtitle: config.coverSubtitle };
  const host = document.createElement('div'); host.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;margin:16px';
  document.querySelector('#cases')!.append(host);
  await new Promise<void>((resolve, reject) => {
    let done = false;
    const timeout = setTimeout(() => { if (!done) reject(new Error(`${label}: 测量超时`)); }, 20000);
    function Test() {
      const [measurements, setMeasurements] = useState<Record<string, number>>({});
      const plan = useMemo(() => createPagePlan(article, config, measurements, cover), [measurements]);
      const measured = useCallback((next: Record<string, number>) => setMeasurements(old => JSON.stringify(old) === JSON.stringify(next) ? old : next), []);
      useEffect(() => {
        if (!Object.keys(measurements).length) return;
        const timer = setTimeout(async () => {
          if (done) return;
          try {
            const cards = [...host.querySelectorAll<HTMLElement>('.card-page')];
            const missing = cards.some(card => card.querySelector('.image-missing'));
            if (missing !== expectMissing) throw new Error('图片绑定状态不符');
            let blocked = false;
            try { await checkCards(cards); } catch (error) { if (!expectMissing) throw error; blocked = true; }
            if (expectMissing && !blocked) throw new Error('缺失 / 损坏图片没有阻止导出');
            await Promise.all(cards.flatMap(card => [...card.querySelectorAll('img')].map(imageReady)));
            for (const card of cards) {
              const content = card.querySelector<HTMLElement>('.card-content')!;
              if (content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1) throw new Error(`第 ${card.dataset.cardPage} 页溢出`);
              const body = content.getBoundingClientRect();
              const author = card.querySelector('.card-author')?.getBoundingClientRect();
              const footer = card.querySelector('.card-footer')?.getBoundingClientRect();
              if (author && author.bottom > body.top + 1) throw new Error('作者栏重叠');
              if (footer && footer.top < body.bottom - 1) throw new Error('页码重叠');
              for (const image of card.querySelectorAll<HTMLImageElement>('.image-card img')) {
                if (!image.complete || !image.naturalWidth) throw new Error('图片未加载');
                if (getComputedStyle(image).objectFit !== 'contain') throw new Error('图片不完整显示');
              }
            }
            const expected = article.blocks.filter(b => b.kind === 'paragraph').map(b => b.kind === 'paragraph' ? inlineText(b.children) : '').join('');
            const actual = plan.pages.flatMap(p => p.fragments).filter(f => f.block.kind === 'paragraph').map(f => f.block.kind === 'paragraph' ? inlineText(f.block.children) : '').join('');
            if (expected.replace(/\s/g, '') !== actual.replace(/\s/g, '')) throw new Error('正文遗漏或重复');
            const order = plan.pages.flatMap(p => p.fragments).map(f => f.sourceId).filter((id,i,all) => i === 0 || all[i-1] !== id);
            if (JSON.stringify(order) !== JSON.stringify(article.blocks.filter(b => b.kind !== 'pageBreak').map(b => b.id))) throw new Error('图文交替顺序错误');
            for (const page of plan.pages.slice(0, -1)) if (page.fragments.at(-1)?.block.kind === 'heading') throw new Error('标题孤立在页尾');
            const expectedImages = article.blocks.filter(b => b.kind === 'image').map(b => b.kind === 'image' ? b.url : '');
            const actualImages = plan.pages.flatMap(p => p.fragments).filter(f => f.block.kind === 'image').map(f => f.block.kind === 'image' ? f.block.url : '');
            if (JSON.stringify(expectedImages) !== JSON.stringify(actualImages)) throw new Error('图片顺序错误');
            if (!cards.every((c,i) => c.querySelector('.page-number')?.textContent?.replace(/\s/g,'') === `${String(i+1).padStart(2,'0')}/${String(cards.length).padStart(2,'0')}`)) throw new Error('页码不正确');
            if (config.cornerLabel && !cards.every(card => card.querySelector('.card-corner-label')?.textContent === config.cornerLabel)) throw new Error('右上标签缺失');
            if (config.cornerLabel && config.showAuthor && !cards.every(card => card.querySelector('.card-author .card-corner-label'))) throw new Error('分类标签没有跟作者栏同一行');
            if (config.cornerLabel && !config.showAuthor && config.pageNumberPosition === 'top') for (const card of cards) {
              const tag = card.querySelector('.card-corner-label')!.getBoundingClientRect();
              const number = card.querySelector('.card-top-number .page-number')!.getBoundingClientRect();
              if (tag.right > number.left) throw new Error('分类标签和页码重叠');
            }
            if (keep) { if (config.cornerLabel) avatarExportNodes = cards; else exportNodes = cards; }
            log(`PASS ${label}: ${cards.length} 页；文字顺序、图片、页码与边界通过`);
            done = true; clearTimeout(timeout); resolve();
          } catch(error) { done = true; clearTimeout(timeout); reject(error); }
        }, 600);
        return () => clearTimeout(timer);
      }, [measurements, plan]);
      return <><MeasureStage article={article} config={config} cover={cover} pagePlan={plan} resources={resources} onMeasure={measured} />{plan.pages.map(page => <div style="width:324px;height:432px;overflow:hidden"><div style="transform:scale(.3);transform-origin:top left"><CardPage page={page} totalPages={plan.pages.length} config={config} resources={resources} /></div></div>)}</>;
    }
    render(<Test />, host);
  });
  if (!keep) { render(null, host); host.remove(); }
}
try {
  const a = await (await fetch('/examples/xutadi/A-图文长文.md')).text();
  await check('A 三张本地 SVG 与约 1800 中文字', a, templateDefaults('reading'), true);
  await check('B 页尾横图与长图注', '前文。'.repeat(155) + '\n\n![横图](assets/landscape.svg "图 1：横图与这句说明必须留在同一页")\n\n后文。', templateDefaults('reading'));
  await check('C 超长段落与高竖图', await (await fetch('/examples/xutadi/C-超长段落.md')).text(), templateDefaults('reading'));
  await check('D G 中英文、标题、列表、分隔线与手动分页', await (await fetch('/examples/xutadi/D-混排.md')).text(), templateDefaults('reading'));
  for (const theme of ['reading', 'xutadi-tech'] as const) for (const showAvatar of [false, true]) for (const pageNumberPosition of ['top', 'bottom'] as const) {
    await check(`E ${theme} 头像=${showAvatar} 页码=${pageNumberPosition}`, '## 阅读笔记\n\n文字与图片的自然穿插。\n\n![横图](assets/landscape.svg)', { ...templateDefaults(theme), showAvatar, pageNumberPosition, authorDate: showAvatar ? '2026-11-03' : '', authorAvatar: showAvatar ? urls.square : '' });
  }
  for (const mode of ['none', 'integrated', 'standalone'] as const) await check(`E 首卡模式 ${mode}`, '# 我的阅读记录\n\n## 第一个想法\n\n封面与正文相互独立，正文顺序保持完整。', { ...templateDefaults('reading'), coverMode: mode });
  await check('F 旧版配置默认回退几何', '旧草稿正文。\n\n## 原有标题\n\n继续阅读。', { ...DEFAULT_CONFIG, ...{ cardTheme: 'reading', bodyFontSize: 30 } });
  await check('H 损坏图片明确显示错误', '损坏图片\n\n![损坏](data:image/png;base64,YnJva2Vu)', templateDefaults('reading'), false, true);
  await check('H 缺图明确显示错误', '缺失图片\n\n![未找到](assets/missing.png)', templateDefaults('reading'), false, true);
  await check('头像调整与右上标签导出', '# 头像与标签验收\n\n这是一张包含头像构图调整和右上分类的测试卡片。\n\n![横图](assets/landscape.svg)', { ...templateDefaults('reading'), showAvatar: true, authorAvatar: urls.square, avatarSize: 112, avatarZoom: 200, avatarPositionX: 20, avatarPositionY: 80, cornerLabel: 'AI 工具 · 文章分类', pageNumberPosition: 'top', authorDate: '2026-11-03' }, true);
  await check('右下页码与独立分类标签', '## 阅读笔记\n\n分类与页码各自预留空间。', { ...templateDefaults('reading'), cornerLabel: '阅读笔记', pageNumberPosition: 'bottom' });
  const database = `xutadi-test-${Date.now()}`;
  const savedConfig = { ...templateDefaults('reading'), authorName: '徐塔迪', authorDate: '2026-11-03', authorAvatar: urls.square, imageWidthPercent: 80, avatarSize: 96, avatarZoom: 180, avatarPositionX: 20, avatarPositionY: 80, cornerLabel: 'AI 工具' };
  await saveDraft({ markdown: a, config: savedConfig, images, imageBindingOverrides: { 'assets/square.svg': 'square' }, updatedAt: Date.now() }, database);
  const saved = await readDraft(database);
  if (saved?.markdown !== a || saved?.config.imageWidthPercent !== 80 || saved?.images?.length !== 3 || saved.config.avatarZoom !== 180 || saved.config.avatarPositionY !== 80 || saved.config.cornerLabel !== 'AI 工具' || saved.imageBindingOverrides?.['assets/square.svg'] !== 'square') throw new Error('F 草稿往返失败');
  if (restoreConfig({ cardTheme: 'reading', bodyFontSize: 29 }).authorName !== '徐塔迪') throw new Error('F 旧草稿回退失败');
  log('PASS F: IndexedDB 文字、三张图片 Blob、作者配置和显式绑定往返恢复；旧配置回退通过（隔离测试库）。');
  log('全部布局与存储验收完成。');
  document.querySelector<HTMLButtonElement>('#export')!.disabled = false;
  document.querySelector<HTMLButtonElement>('#export-avatar')!.disabled = false;
} catch (error) { log(`FAIL ${String(error)}`); }
async function verifyDownloadedPngs(cards: HTMLElement[], filename: string, pixelRatio: 1 | 2) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const pixel = (source: CanvasImageSource, x: number, y: number) => {
    context.clearRect(0, 0, 1, 1);
    context.drawImage(source, x, y, 1, 1, 0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data;
  };
  const samples = cards.map(card => {
    const bounds = card.getBoundingClientRect();
    return [...card.querySelectorAll('img')].map(image => {
      const rect = image.getBoundingClientRect();
      return {
        x: Math.floor((rect.left + rect.width / 2 - bounds.left) / bounds.width * card.offsetWidth * pixelRatio),
        y: Math.floor((rect.top + rect.height / 2 - bounds.top) / bounds.height * card.offsetHeight * pixelRatio),
        color: pixel(image, Math.floor(image.naturalWidth / 2), Math.floor(image.naturalHeight / 2)),
        alt: image.alt,
      };
    });
  });
  let archive: Blob | undefined;
  const createURL = URL.createObjectURL;
  URL.createObjectURL = (blob) => {
    if (blob instanceof Blob && blob.type === 'application/zip') archive = blob;
    return createURL(blob);
  };
  try {
    await exportCards({ cards, filename, pixelRatio, onProgress: () => {} });
  } finally {
    URL.createObjectURL = createURL;
  }
  if (!archive) throw new Error('未生成 ZIP');
  const files = unzipSync(new Uint8Array(await archive.arrayBuffer()));
  for (const [index, card] of cards.entries()) {
    const bytes = files[`${String(index + 1).padStart(2, '0')}.png`];
    if (!bytes) throw new Error(`ZIP 缺少第 ${index + 1} 张 PNG`);
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }));
    try {
      if (bitmap.width !== card.offsetWidth * pixelRatio || bitmap.height !== card.offsetHeight * pixelRatio) throw new Error('PNG 尺寸错误');
      for (const { x, y, color, alt } of samples[index]) {
        if (pixel(bitmap, x, y).some((channel, i) => Math.abs(channel - color[i]) > 6)) {
          throw new Error(`第 ${index + 1} 张 PNG 的图片像素与预览不符：${alt}`);
        }
      }
    } finally {
      bitmap.close();
    }
  }
  log(`PASS PNG ZIP：${cards.length} 张 PNG 尺寸正确，${samples.flat().length} 个图片中心像素与原图一致（${pixelRatio}×）。`);
}

document.querySelector('#export')!.addEventListener('click', async () => {
  try {
    await verifyDownloadedPngs(exportNodes, '徐塔迪-用例A-验收', 1);
  } catch(error) { log(`EXPORT FAIL ${String(error)}`); }
});

document.querySelector('#export-avatar')!.addEventListener('click', async () => {
  try {
    await verifyDownloadedPngs(avatarExportNodes, '徐塔迪-头像与分类验收', 2);
  } catch(error) { log(`EXPORT FAIL ${String(error)}`); }
});
