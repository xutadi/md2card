import { expect, it } from 'vitest';
import { AVATAR_MAX_EDGE, AVATAR_BAKE_SCALE, avatarCropRect, avatarScale } from '../../src/renderer/avatar-image';

it('头像超过 512px 时按最长边等比缩小，小图保持原样', () => {
  expect(AVATAR_MAX_EDGE).toBe(512);
  expect(avatarScale(512, 512)).toBe(1);
  expect(avatarScale(400, 300)).toBe(1);
  expect(avatarScale(2048, 1024)).toBe(AVATAR_MAX_EDGE / 2048);
  expect(avatarScale(1024, 2048)).toBe(AVATAR_MAX_EDGE / 2048);
  expect(avatarScale(0, 0)).toBe(1);
});

it('圆形头像的裁剪区域复刻 cover + object-position', () => {
  // 正方形原图正好铺满，不需要位移。
  expect(avatarCropRect(512, 512, { size: 72, zoom: 100, positionX: 50, positionY: 50 }))
    .toEqual({ x: 0, y: 0, width: 72, height: 72 });
  // 横图按高度铺满，左右各裁掉一半，居中时向左偏移。
  expect(avatarCropRect(512, 256, { size: 72, zoom: 100, positionX: 50, positionY: 50 }))
    .toEqual({ x: -36, y: 0, width: 144, height: 72 });
  // 位置 0% 贴左、100% 贴右。
  expect(avatarCropRect(512, 256, { size: 72, zoom: 100, positionX: 0, positionY: 50 }).x).toBe(0);
  expect(avatarCropRect(512, 256, { size: 72, zoom: 100, positionX: 100, positionY: 50 }).x).toBe(-72);
});

it('放大以 object-position 为原点展开，小于 100% 的缩放被忽略', () => {
  expect(avatarCropRect(512, 512, { size: 72, zoom: 200, positionX: 50, positionY: 50 }))
    .toEqual({ x: -36, y: -36, width: 144, height: 144 });
  expect(avatarCropRect(512, 512, { size: 72, zoom: 200, positionX: 0, positionY: 0 }))
    .toEqual({ x: 0, y: 0, width: 144, height: 144 });
  expect(avatarCropRect(512, 512, { size: 72, zoom: 50, positionX: 50, positionY: 50 }))
    .toEqual(avatarCropRect(512, 512, { size: 72, zoom: 100, positionX: 50, positionY: 50 }));
});

it('位置百分比与画布尺寸都被夹在合法区间内', () => {
  expect(avatarCropRect(512, 512, { size: 72, zoom: 100, positionX: 400, positionY: -80 }))
    .toEqual(avatarCropRect(512, 512, { size: 72, zoom: 100, positionX: 100, positionY: 0 }));
  // 未知尺寸的图片也不能算出 NaN，按 1px 兜底。
  expect(Number.isFinite(avatarCropRect(0, 0, { size: 72, zoom: 100, positionX: 50, positionY: 50 }).width)).toBe(true);
  expect(AVATAR_BAKE_SCALE).toBe(2);
});
