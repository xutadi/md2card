import { afterEach, expect, it, vi } from 'vitest';
import { toCanvas } from 'html-to-image';
import { exportCards, renderCardFiles } from '../../src/export/export-cards';

vi.mock('../../src/export/check-cards', () => ({ checkCards: vi.fn() }));
vi.mock('html-to-image', () => ({ getFontEmbedCSS: vi.fn().mockResolvedValue(''), toCanvas: vi.fn() }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('PNG 使用当前卡片的实际背景色，避免覆盖用户所选颜色', async () => {
  const anchor = { click: vi.fn(), href: '', download: '' };
  vi.stubGlobal('document', { createElement: () => anchor });
  vi.stubGlobal('window', { setTimeout: (callback: () => void) => { callback(); return 0; } });
  vi.stubGlobal('getComputedStyle', () => ({ backgroundColor: 'rgb(250, 250, 246)' }));
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-export');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const png = new Blob([new Uint8Array([137,80,78,71,13,10,26,10])], { type: 'image/png' });
  vi.mocked(toCanvas).mockResolvedValue({ toBlob: (done: BlobCallback) => done(png) } as HTMLCanvasElement);
  const card = { offsetWidth: 1080, offsetHeight: 1440, querySelectorAll: () => [] } as unknown as HTMLElement;
  await exportCards({ cards: [card], filename: '背景验收', pixelRatio: 1, onProgress: vi.fn() });
  expect(toCanvas).toHaveBeenCalledWith(card, expect.objectContaining({ backgroundColor: 'rgb(250, 250, 246)', width: 1080, height: 1440 }));
  expect(anchor.click).toHaveBeenCalledOnce();
  expect(anchor.download).toBe('背景验收.zip');
});

it('PNG 编码失败时不下载不完整的 ZIP', async () => {
  const downloadUrl = vi.spyOn(URL, 'createObjectURL');
  vi.stubGlobal('getComputedStyle', () => ({ backgroundColor: 'rgb(250, 250, 246)' }));
  vi.mocked(toCanvas).mockResolvedValue({ toBlob: (done: BlobCallback) => done(null) } as HTMLCanvasElement);
  const card = { offsetWidth: 1080, offsetHeight: 1440, querySelectorAll: () => [] } as unknown as HTMLElement;
  await expect(exportCards({ cards: [card], filename: '编码验收', pixelRatio: 1, onProgress: vi.fn() }))
    .rejects.toThrow('第 1 张卡片没有生成真实 PNG');
  expect(downloadUrl).not.toHaveBeenCalled();
});

it('相册分享取得按页码命名的 PNG 文件，不触发 ZIP 下载', async () => {
  const downloadUrl = vi.spyOn(URL, 'createObjectURL');
  vi.stubGlobal('getComputedStyle', () => ({ backgroundColor: 'rgb(250, 250, 246)' }));
  vi.stubGlobal('window', { setTimeout: (callback: () => void) => { callback(); return 0; } });
  const bytes = new Uint8Array([137,80,78,71,13,10,26,10]);
  const png = new Blob([bytes], { type: 'image/png' });
  vi.mocked(toCanvas).mockImplementation(async () => ({ toBlob: (done: BlobCallback) => done(png) } as HTMLCanvasElement));
  const card = { offsetWidth: 1080, offsetHeight: 1440, querySelectorAll: () => [] } as unknown as HTMLElement;
  const files = await renderCardFiles({ cards: [card, card], pixelRatio: 1, onProgress: vi.fn() });
  expect(files.map(file => [file.name, file.type])).toEqual([['01.png', 'image/png'], ['02.png', 'image/png']]);
  expect(new Uint8Array(await files[1].arrayBuffer())).toEqual(bytes);
  expect(downloadUrl).not.toHaveBeenCalled();
});
