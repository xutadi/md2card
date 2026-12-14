import type { LayoutConfig } from './document';

export const canvasHeight = (ratio: LayoutConfig['ratio']) => (ratio === '3:4' ? 1440 : 1620);

export function cardBottomPadding(config: LayoutConfig): number {
  // Reserve a little less at the bottom because the optional page number lives
  // there. Keep a safe minimum when the user chooses the smallest value.
  return Math.max(35, config.cardVerticalPadding - 12);
}

export function cardContentWidth(config: LayoutConfig): number {
  return 1080 - config.cardHorizontalPadding * 2;
}

export function authorHeight(config: LayoutConfig): number {
  return config.showAuthor ? Math.max(112, config.showAvatar ? config.avatarSize + 28 : 0) : 0;
}
export function contentCapacity(config: LayoutConfig): number {
  return canvasHeight(config.ratio) - config.cardVerticalPadding - cardBottomPadding(config)
    - authorHeight(config) - (config.showPageNumber ? 35 : 0)
    // 有作者栏时分类标签与头像同处一行，不再额外占一行高度。
    - (config.cornerLabel.trim() && !config.showAuthor && !(config.showPageNumber && config.pageNumberPosition === 'top') ? 35 : 0) - 53;
}
