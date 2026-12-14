import { useEffect, useState } from 'preact/hooks';
import type { LayoutConfig } from '../domain/document';
import { bakeAvatarCircle } from './avatar-image';

export function avatarStyle(config: LayoutConfig): Record<string, string> {
  return {
    '--avatar-size': `${config.avatarSize}px`,
    '--avatar-zoom': String(config.avatarZoom / 100),
    '--avatar-x': `${config.avatarPositionX}%`,
    '--avatar-y': `${config.avatarPositionY}%`,
  };
}

function avatarKey(config: LayoutConfig): string {
  return [config.authorAvatar, config.avatarSize, config.avatarZoom, config.avatarPositionX, config.avatarPositionY].join('|');
}

/**
 * 同一份头像会被每张卡片各渲染一次，烘焙结果按参数缓存，避免重复画 canvas。
 * 缓存只保留少量条目，滑动滑杆时旧参数会被自然淘汰。
 */
const bakedAvatars = new Map<string, Promise<string>>();

export function bakedAvatar(config: LayoutConfig): Promise<string> {
  if (!config.authorAvatar) return Promise.resolve('');
  const key = avatarKey(config);
  const cached = bakedAvatars.get(key);
  if (cached) return cached;
  const job = bakeAvatarCircle(config.authorAvatar, {
    size: config.avatarSize,
    zoom: config.avatarZoom,
    positionX: config.avatarPositionX,
    positionY: config.avatarPositionY,
  }).catch(() => config.authorAvatar);
  bakedAvatars.set(key, job);
  if (bakedAvatars.size > 12) {
    const oldest = bakedAvatars.keys().next();
    if (!oldest.done) bakedAvatars.delete(oldest.value);
  }
  return job;
}

/**
 * 卡片、预览与导出共用同一位图：圆形裁剪在 canvas 里完成，
 * 导出的 SVG 里只剩一张方图，iOS 生成 PNG 时不会再丢头像。
 */
export function useBakedAvatar(config: LayoutConfig): string | undefined {
  const [baked, setBaked] = useState<string>();
  const key = config.authorAvatar ? avatarKey(config) : '';
  useEffect(() => {
    if (!key) { setBaked(undefined); return; }
    let live = true;
    void bakedAvatar(config).then((url) => { if (live) setBaked(url); });
    return () => { live = false; };
  }, [key]);
  return baked;
}

/** The editor, preview and exported card share the same clipping and framing. */
export function AuthorAvatar({ config }: { config: LayoutConfig }) {
  const baked = useBakedAvatar(config);
  return <span class={`author-avatar${config.authorAvatar ? '' : ' avatar-placeholder'}`}>
    {config.authorAvatar
      ? <img class="author-avatar-photo" src={baked || config.authorAvatar} alt="作者头像" />
      : config.authorName.slice(0, 1) || '徐'}
  </span>;
}
