import { imageReady } from '../renderer/image-ready';

const TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export function fittedImageRect(
  width: number, height: number,
  naturalWidth: number, naturalHeight: number,
  fit: string, positionX: number, positionY: number,
) {
  const scale = fit === 'cover'
    ? Math.max(width / naturalWidth, height / naturalHeight)
    : Math.min(width / naturalWidth, height / naturalHeight);
  const drawnWidth = naturalWidth * scale;
  const drawnHeight = naturalHeight * scale;
  return {
    x: (width - drawnWidth) * positionX,
    y: (height - drawnHeight) * positionY,
    width: drawnWidth,
    height: drawnHeight,
  };
}

async function readableImage(image: HTMLImageElement): Promise<HTMLImageElement> {
  const url = new URL(image.currentSrc || image.src);
  if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== location.origin) {
    // The preview can display cross-origin images even without permission to read their pixels.
    const copy = new Image();
    copy.crossOrigin = 'anonymous';
    copy.alt = image.alt;
    copy.src = url.href;
    try {
      await imageReady(copy);
    } catch {
      throw new Error(`无法读取远程图片用于导出：${image.alt || '未命名图片'}。请检查图片链接及跨域访问权限。`);
    }
    return copy;
  }
  await imageReady(image);
  return image;
}

export async function renderWithCardImages(
  card: HTMLElement,
  render: () => Promise<HTMLCanvasElement>,
): Promise<HTMLCanvasElement> {
  const images = Array.from(card.querySelectorAll('img'));
  if (!images.length) return render();

  const bounds = card.getBoundingClientRect();
  // The preview scales the entire card with CSS; the PNG uses unscaled card coordinates.
  const scaleX = bounds.width / card.offsetWidth;
  const scaleY = bounds.height / card.offsetHeight;
  const layers = images.map(image => {
    const rect = image.getBoundingClientRect();
    const style = getComputedStyle(image);
    const width = rect.width / scaleX;
    const height = rect.height / scaleY;
    if (!(width > 0 && height > 0)) throw new Error(`无法确定图片的导出尺寸：${image.alt}`);
    const [positionX, positionY] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
    return {
      image, width, height,
      x: (rect.left - bounds.left) / scaleX,
      y: (rect.top - bounds.top) / scaleY,
      draw: fittedImageRect(width, height, image.naturalWidth, image.naturalHeight,
        style.objectFit, positionX, positionY),
      circular: image.classList.contains('author-avatar-photo'),
      source: image.getAttribute('src'),
      style: image.getAttribute('style'),
    };
  });

  let canvas: HTMLCanvasElement;
  try {
    // Keep the space and CSS background, but keep actual image pixels out of the
    // SVG foreignObject. Its rasterizer can omit nested images after successful decode.
    for (const { image, width, height } of layers) {
      image.style.width = `${width}px`;
      image.style.height = `${height}px`;
      image.src = TRANSPARENT_PIXEL;
    }
    canvas = await render();
  } finally {
    for (const { image, source, style } of layers) {
      if (image.getAttribute('src') === TRANSPARENT_PIXEL) {
        if (source === null) image.removeAttribute('src');
        else image.setAttribute('src', source);
      }
      if (style === null) image.removeAttribute('style');
      else image.setAttribute('style', style);
    }
  }

  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('无法绘制卡片图片。');
    context.scale(canvas.width / card.offsetWidth, canvas.height / card.offsetHeight);
    context.imageSmoothingQuality = 'high';
    for (const { image, x, y, width, height, draw, circular, source } of layers) {
      const decoded = await readableImage(image);
      if (image.getAttribute('src') !== source) throw new Error('导出时图片已变化，请重试。');
      context.save();
      context.beginPath();
      if (circular) context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
      else context.rect(x, y, width, height);
      context.clip();
      context.drawImage(decoded, x + draw.x, y + draw.y, draw.width, draw.height);
      context.restore();
    }
    return canvas;
  } catch (error) {
    canvas.width = 0;
    throw error;
  }
}
