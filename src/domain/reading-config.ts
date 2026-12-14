import { DEFAULT_CONFIG, resolveCardTheme, type CardTheme, type LayoutConfig } from './document';

/** 现役两套主题各自的默认几何；切换主题时会整体套用。 */
export function templateDefaults(theme: CardTheme): LayoutConfig {
  return { ...DEFAULT_CONFIG, cardTheme: theme, density: 'custom', coverMode: 'none',
    bodyFont: theme === 'reading' ? 'serif' : 'sans', bodyFontSize: 40,
    bodyLineHeight: 1.75, blockGap: 40, cardHorizontalPadding: 72, cardVerticalPadding: 72,
    headingFontSize: 52, headingWeight: 700, headingAfterSpacing: 12,
    headingH2BeforeSpacing: 44, headingH3BeforeSpacing: 32,
    backgroundColor: '#fafaf6', textColor: '#222420', imageSpacing: 12,
    showAuthor: true };
}
export const READING_CONFIG = templateDefaults('reading');

/** Missing fields in old IndexedDB drafts always inherit the upstream defaults. */
export function restoreConfig(saved?: Partial<LayoutConfig>): LayoutConfig {
  return { ...DEFAULT_CONFIG, ...saved, cardTheme: resolveCardTheme(saved?.cardTheme),
    codeBlockAppearance: saved?.codeBlockAppearance === 'theme' ? 'theme' : DEFAULT_CONFIG.codeBlockAppearance };
}
