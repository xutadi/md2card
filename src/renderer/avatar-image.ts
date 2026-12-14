/**
 * 头像在卡片上只占 72–112px，但导出时整张原图会被内联进 SVG。原图越大，
 * iOS 等设备在生成 PNG 时越容易在首张图上丢资源，所以上传后先压到 512px 内。
 */
export const AVATAR_MAX_EDGE = 512;

/** 圆形头像预先烘成位图，导出时只剩一张普通 <img>，不再依赖裁剪与 transform。 */
export const AVATAR_BAKE_SCALE = 2;

export type AvatarCrop = { size: number; zoom: number; positionX: number; positionY: number };
export type AvatarRect = { x: number; y: number; width: number; height: number };

/**
 * 复刻 CSS 的 object-fit: cover + object-position + transform: scale()：
 * 缩放原点是 object-position 对应的那个点，cover 之外的区域由画布裁掉。
 */
export function avatarCropRect(naturalWidth: number, naturalHeight: number, crop: AvatarCrop): AvatarRect {
  const box = Math.max(1, crop.size);
  const width = Math.max(1, naturalWidth || 1);
  const height = Math.max(1, naturalHeight || 1);
  const cover = Math.max(box / width, box / height);
  const zoom = Math.max(1, crop.zoom / 100);
  const ratioX = Math.min(1, Math.max(0, crop.positionX / 100));
  const ratioY = Math.min(1, Math.max(0, crop.positionY / 100));
  const coveredWidth = width * cover;
  const coveredHeight = height * cover;
  const originX = box * ratioX;
  const originY = box * ratioY;
  return {
    x: originX + ((box - coveredWidth) * ratioX - originX) * zoom,
    y: originY + ((box - coveredHeight) * ratioY - originY) * zoom,
    width: coveredWidth * zoom,
    height: coveredHeight * zoom,
  };
}

/**
 * 把头像裁成圆内一块带透明边角的方块 PNG。图与框都是正方形，
 * 所以卡片上不再需要 object-fit、transform 或父级遮挡。
 */
export async function bakeAvatarCircle(source: string, crop: AvatarCrop, scale = AVATAR_BAKE_SCALE): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const pixels = Math.max(24, Math.round(crop.size * scale));
  const canvas = document.createElement('canvas');
  canvas.width = pixels;
  canvas.height = pixels;
  const context = canvas.getContext('2d');
  if (!context) return source;
  const rect = avatarCropRect(image.naturalWidth, image.naturalHeight, { ...crop, size: pixels });
  context.save();
  context.beginPath();
  context.arc(pixels / 2, pixels / 2, pixels / 2, 0, Math.PI * 2);
  context.clip();
  context.drawImage(image, rect.x, rect.y, rect.width, rect.height);
  context.restore();
  return canvas.toDataURL('image/png');
}

/** 超过这个体积才重编码，小图保持原样，避免无意义的二次压缩。 */
export const AVATAR_COMPRESS_BYTES = 160 * 1024;

export function avatarScale(width: number, height: number, maxEdge = AVATAR_MAX_EDGE): number {
  const longest = Math.max(width, height);
  return Number.isFinite(longest) && longest > maxEdge ? maxEdge / longest : 1;
}

/**
 * PNG 保留透明通道，其余格式按 JPEG 重编码（先铺白底，避免透明区域变黑）。
 * 压缩后反而更大的话仍返回原图，绝不把头像越压越糊。
 */
export async function compressAvatar(source: string, type: string): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = avatarScale(image.naturalWidth, image.naturalHeight);
  if (scale >= 1) return source;
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return source;
  const keepAlpha = type === 'image/png';
  if (!keepAlpha) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(image, 0, 0, width, height);
  const compressed = canvas.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.9);
  return compressed.length < source.length ? compressed : source;
}
