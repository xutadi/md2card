import { avatarStyle } from './AuthorAvatar';
import type { LayoutConfig } from '../domain/document';
import { canvasHeight, cardBottomPadding, cardContentWidth, contentCapacity, authorHeight } from '../domain/card-metrics';

export { canvasHeight, cardBottomPadding, cardContentWidth };

function headingSizes(config: LayoutConfig): { h2: number; h3: number } {
  if (config.density === 'relaxed') return { h2: 50, h3: 38 };
  if (config.density === 'compact') return { h2: 43, h3: 32 };
  if (config.density === 'balanced') return { h2: 48, h3: 36 };
  return { h2: Math.round(config.bodyFontSize * 1.6), h3: Math.round(config.bodyFontSize * 1.2) };
}

export function cardStyle(config: LayoutConfig): Record<string, string> {
  const headings = headingSizes(config);
  return {
    ...avatarStyle(config),
    '--author-height': `${authorHeight(config)}px`,
    '--reader-font': config.bodyFont === 'serif' ? '"Songti SC", "Noto Serif CJK SC", serif' : config.bodyFont === 'sans' ? '"PingFang SC", "Noto Sans SC Variable", sans-serif' : '"Times New Roman", "Nimbus Roman No9 L", "Liberation Serif", "Noto Sans SC Variable", "Noto Sans SC", "Microsoft YaHei", serif',
    '--heading-weight': String(config.headingWeight),
    '--heading-after': `${config.headingAfterSpacing}px`,
    '--image-width': `${config.imageWidthPercent}%`,
    '--image-spacing': `${config.imageSpacing}px`,
    '--image-fit': config.imageFit,
    ...(config.textColor ? { '--theme-on-surface': config.textColor } : {}),
    ...(config.backgroundColor ? { '--theme-surface': config.backgroundColor, 'background-color': config.backgroundColor, 'background-image': 'none' } : {}),
    '--card-height': `${canvasHeight(config.ratio)}px`,
    '--card-horizontal-padding': `${config.cardHorizontalPadding}px`,
    '--card-top-padding': `${config.cardVerticalPadding}px`,
    '--card-bottom-padding': `${cardBottomPadding(config)}px`,
    '--body-size': `${config.bodyFontSize}px`,
    '--body-line-height': String(config.bodyLineHeight),
    '--block-gap': `${config.blockGap}px`,
    '--heading-2': `${config.headingFontSize || headings.h2}px`,
    '--heading-3': `${config.headingFontSize ? Math.round(config.headingFontSize * .8) : headings.h3}px`,
    '--heading-2-before-space': `${config.headingH2BeforeSpacing}px`,
    '--heading-3-before-space': `${config.headingH3BeforeSpacing}px`,
    '--code-size': `${config.codeFontSize}px`,
    '--table-font-size': `${config.tableFontSize}px`,
    '--image-max-height': `${Math.max(80, Math.min(contentCapacity(config) - 180 - config.imageSpacing * 2, Math.round(canvasHeight(config.ratio) * config.imageMaxHeightPercent / 100)))}px`,
  };
}
