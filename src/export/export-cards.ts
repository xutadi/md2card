import { zipSync, strToU8 } from 'fflate';
import { checkCards } from './check-cards';
import { renderWithCardImages } from './export-images';
import { getFontEmbedCSS, toCanvas } from 'html-to-image';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function isPng(bytes: Uint8Array): boolean {
  return PNG_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export async function renderCardFiles({
  cards,
  pixelRatio,
  onProgress,
}: {
  cards: HTMLElement[];
  pixelRatio: 1 | 2;
  onProgress: (completed: number, total: number) => void;
}): Promise<File[]> {
  await checkCards(cards);

  // Font discovery/data-URL conversion is expensive for a CJK font. Do it
  // once, then give every page the exact same embedded CSS.
  const fontEmbedCSS = await getFontEmbedCSS(cards[0]);
  const files: File[] = [];
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    const canvas = await renderWithCardImages(card, () => toCanvas(card, {
      cacheBust: false,
      fontEmbedCSS,
      pixelRatio,
      backgroundColor: getComputedStyle(card).backgroundColor,
      width: card.offsetWidth,
      height: card.offsetHeight,
    }));
    let blob: Blob | null;
    try {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    } finally {
      canvas.width = 0;
    }
    if (!blob || blob.type !== 'image/png') throw new Error(`第 ${index + 1} 张卡片没有生成真实 PNG。`);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (!isPng(bytes)) throw new Error(`第 ${index + 1} 张卡片的文件头不是 PNG，已取消下载。`);
    files.push(new File([blob], `${String(index + 1).padStart(2, '0')}.png`, { type: 'image/png' }));
    onProgress(index + 1, cards.length);
    // Yield after each bitmap so a long article keeps the page responsive.
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  }

  return files;
}

export async function downloadCardFiles(images: File[], filename: string): Promise<void> {
  const files = Object.fromEntries(await Promise.all(images.map(async image =>
    [image.name, new Uint8Array(await image.arrayBuffer())] as const,
  )));
  files['README.txt'] = strToU8('由徐塔迪图文排版工作台（基于 MIT Md2Card）在本地浏览器生成。每个 .png 已通过 PNG 文件头校验。\n');
  const archive = zipSync(files, { level: 6 });
  download(new Blob([archive], { type: 'application/zip' }), `${filename || 'md2card-cards'}.zip`);
}

export async function exportCards(options: Parameters<typeof renderCardFiles>[0] & { filename: string }): Promise<void> {
  await downloadCardFiles(await renderCardFiles(options), options.filename);
}
