import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkCards } from '../../src/export/check-cards';
import { imageReady } from '../../src/renderer/image-ready';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

function card({ missing = false, overflow = false, horizontal = false, authorOverlap = false, footerOverlap = false } = {}) {
  const body = { scrollHeight: overflow ? 1200 : 1000, clientHeight: 1000, scrollWidth: horizontal ? 1000 : 936, clientWidth: 936,
    getBoundingClientRect: () => ({ top: 180, bottom: 1180 }), lastElementChild: { getBoundingClientRect: () => ({ bottom: 1100 }) } };
  return { offsetWidth: 1080, getBoundingClientRect: () => ({ width: 1080 }), querySelectorAll: () => [],
    querySelector: (selector: string) => {
      if (selector === '.image-missing') return missing ? {} : null;
      if (selector === '.card-content') return body;
      if (selector === '.card-author') return { getBoundingClientRect: () => ({ bottom: authorOverlap ? 200 : 180 }) };
      if (selector === '.card-footer') return { getBoundingClientRect: () => ({ top: footerOverlap ? 1100 : 1180 }) };
      return null;
    },
  } as unknown as HTMLElement;
}

describe('导出阻断检查', () => {
  it('缺失图片不能作为白块导出', async () => {
    await expect(checkCards([card({ missing: true })])).rejects.toThrow('图片');
  });
  it('损坏图片无法通过解码', async () => {
    const image = { complete: true, alt: '损坏样例', decode: () => Promise.reject(new Error('decode')) } as unknown as HTMLImageElement;
    await expect(imageReady(image)).rejects.toThrow('损坏');
  });
  it('失败图片事件不会一直挂起分页', async () => {
    const image = Object.assign(new EventTarget(), { complete: false, alt: '失败样例', decode: () => Promise.resolve() });
    const waiting = imageReady(image as unknown as HTMLImageElement);
    image.dispatchEvent(new Event('error'));
    await expect(waiting).rejects.toThrow('无法加载');
  });
  it('十秒内没有结果的图片明确超时', async () => {
    vi.useFakeTimers();
    const image = Object.assign(new EventTarget(), { complete: false, alt: '超时样例', decode: () => Promise.resolve() });
    const waiting = imageReady(image as unknown as HTMLImageElement);
    const assertion = expect(waiting).rejects.toThrow('超时');
    await vi.advanceTimersByTimeAsync(10000);
    await assertion;
  });
  it('正文横纵溢出、页眉页脚重叠均阻止下载', async () => {
    vi.stubGlobal('document', {});
    for (const options of [{ overflow: true }, { horizontal: true }, { authorOverlap: true }, { footerOverlap: true }]) {
      await expect(checkCards([card(options)])).rejects.toThrow('溢出');
    }
  });
  it('安全边界通过才允许导出', async () => {
    vi.stubGlobal('document', {});
    await expect(checkCards([card()])).resolves.toBeUndefined();
  });
});
