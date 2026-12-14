import { afterEach, expect, it, vi } from 'vitest';
import { renderWithCardImages } from '../../src/export/export-images';

function fixture() {
  const original = 'height: 300px; width: auto;';
  const style = { cssText: original, width: '', height: '' };
  const image = {
    src: 'blob:test-photo',
    style,
    naturalWidth: 400,
    naturalHeight: 600,
    complete: true,
    decode: vi.fn().mockResolvedValue(undefined),
    classList: { contains: () => false },
    getAttribute: (name: string) => name === 'src' ? image.src : style.cssText,
    setAttribute: (name: string, value: string) => {
      if (name === 'src') image.src = value;
      else style.cssText = value;
    },
    getBoundingClientRect: () => ({ left: 60, top: 140, width: 100, height: 150 }),
  };
  const card = {
    offsetWidth: 1080,
    offsetHeight: 1440,
    querySelectorAll: () => [image],
    getBoundingClientRect: () => ({ left: 10, top: 40, width: 540, height: 720 }),
  } as unknown as HTMLElement;
  const context = {
    scale: vi.fn(), save: vi.fn(), beginPath: vi.fn(), rect: vi.fn(),
    clip: vi.fn(), drawImage: vi.fn(), restore: vi.fn(),
  };
  const canvas = { width: 2160, height: 2880, getContext: () => context } as unknown as HTMLCanvasElement;
  vi.stubGlobal('getComputedStyle', () => ({ objectFit: 'contain', objectPosition: '50% 50%' }));
  return { card, image, canvas, context, original };
}

afterEach(() => vi.unstubAllGlobals());

it('SVG 只保留占位，真实图片按未缩放的卡片位置绘入高清画布', async () => {
  const { card, image, canvas, context } = fixture();
  await renderWithCardImages(card, async () => {
    expect(image.src).toMatch(/^data:image\/gif/);
    expect(image.style).toMatchObject({ width: '200px', height: '300px' });
    return canvas;
  });
  expect(image.src).toBe('blob:test-photo');
  expect(context.scale).toHaveBeenCalledWith(2, 2);
  expect(context.drawImage).toHaveBeenCalledWith(image, 100, 200, 200, 300);
});

it('卡片渲染失败时恢复预览中的原图和样式', async () => {
  const { card, image, original } = fixture();
  await expect(renderWithCardImages(card, async () => { throw new Error('渲染失败'); }))
    .rejects.toThrow('渲染失败');
  expect(image.src).toBe('blob:test-photo');
  expect(image.style.cssText).toBe(original);
});

it('原图重新解码失败时中止并释放画布', async () => {
  const { card, image, canvas, context } = fixture();
  image.decode.mockRejectedValue(new Error('decode failed'));
  await expect(renderWithCardImages(card, async () => canvas)).rejects.toThrow('图片损坏或无法解码');
  expect(context.drawImage).not.toHaveBeenCalled();
  expect(canvas.width).toBe(0);
});
