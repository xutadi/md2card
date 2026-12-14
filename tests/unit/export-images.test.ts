import { expect, it } from 'vitest';
import { fittedImageRect } from '../../src/export/export-images';

it('完整显示竖图时按原比例居中，保留两侧留白', () => {
  expect(fittedImageRect(800, 600, 400, 1200, 'contain', 0.5, 0.5))
    .toEqual({ x: 300, y: 0, width: 200, height: 600 });
});

it('填满时按预览指定的位置裁切', () => {
  expect(fittedImageRect(100, 100, 200, 100, 'cover', 0.2, 0.8))
    .toEqual({ x: -20, y: 0, width: 200, height: 100 });
});
