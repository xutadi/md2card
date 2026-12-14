import type { InlineStyle } from './inline-style';

export type Inline =
  | { kind: 'text'; value: string }
  | { kind: 'styled'; style: InlineStyle; children: Inline[] }
  | { kind: 'strong'; children: Inline[] }
  | { kind: 'emphasis'; children: Inline[] }
  | { kind: 'delete'; children: Inline[] }
  | { kind: 'link'; url: string; children: Inline[] }
  | { kind: 'inlineCode'; value: string }
  | { kind: 'inlineMath'; value: string }
  | { kind: 'break' };

export type Block =
  | { id: string; kind: 'heading'; depth: number; children: Inline[] }
  | { id: string; kind: 'paragraph'; children: Inline[] }
  | { id: string; kind: 'list'; ordered: boolean; start: number; items: Block[][] }
  | { id: string; kind: 'blockquote'; children: Block[] }
  | { id: string; kind: 'code'; value: string; language: string }
  | { id: string; kind: 'math'; value: string }
  | { id: string; kind: 'image'; url: string; alt: string; caption?: string }
  | { id: string; kind: 'table'; align: Array<'left' | 'center' | 'right' | null>; rows: Inline[][][]; caption?: string }
  | { id: string; kind: 'thematicBreak' }
  | { id: string; kind: 'pageBreak' };

export interface Diagnostic {
  level: 'info' | 'warning' | 'error';
  message: string;
  blockId?: string;
}

export interface ArticleDocument {
  title: string;
  blocks: Block[];
  diagnostics: Diagnostic[];
}

export type Density = 'relaxed' | 'balanced' | 'compact' | 'custom';
export type CanvasRatio = '3:4' | '2:3';
export type CardTheme = 'reading' | 'xutadi-tech';

/** 目前开放的两套卡片主题；顺序即设置面板中的显示顺序。 */
export const CARD_THEMES: readonly CardTheme[] = ['reading', 'xutadi-tech'];
export const DEFAULT_CARD_THEME: CardTheme = 'reading';

/**
 * 已下线的主题统一回落到「极简长文」。
 * 旧草稿、旧配置文件、旧主题别名都从这里过一遍，保证打开时不会出现无样式的裸排版。
 */
export const RETIRED_THEMES: Record<string, CardTheme> = {
  minimal: 'reading',
  editorial: 'reading',
  notebook: 'reading',
  research: 'reading',
  paper: 'reading',
  ink: 'reading',
  mono: 'reading',
  apricot: 'reading',
  obsidian: 'reading',
  sage: 'reading',
  blueprint: 'reading',
};

/** 已下线主题的中文名，用于导入旧配置文件时给出人类可读的提示。 */
export const RETIRED_THEME_NAMES: Record<string, string> = {
  minimal: '纯净排版',
  editorial: '柔光浅紫',
  notebook: '雾松笔记',
  research: '雾蓝实验室',
};

export function isCardTheme(value: unknown): value is CardTheme {
  return typeof value === 'string' && (CARD_THEMES as readonly string[]).includes(value);
}

/** 已下线主题与旧别名都换算成现役主题；无法识别时回落到默认主题。 */
export function resolveCardTheme(value: unknown): CardTheme {
  if (isCardTheme(value)) return value;
  return (typeof value === 'string' ? RETIRED_THEMES[value] : undefined) ?? DEFAULT_CARD_THEME;
}
export type CodeBlockAppearance = 'theme' | 'macos';
export type CoverMode = 'none' | 'integrated' | 'standalone';

export interface PageCover {
  id: string;
  mode: Exclude<CoverMode, 'none'>;
  title: string;
  plain?: boolean;
  kicker?: string;
  subtitle?: string;
}

export interface LayoutConfig {
  bodyFont: 'original' | 'serif' | 'sans';
  headingFontSize: number;
  headingWeight: number;
  headingAfterSpacing: number;
  textColor: string;
  backgroundColor: string;
  imageWidthPercent: number;
  imageSpacing: number;
  imageFit: 'contain' | 'cover';
  showAuthor: boolean;
  authorName: string;
  showAvatar: boolean;
  authorAvatar: string;
  avatarSize: number;
  avatarZoom: number;
  avatarPositionX: number;
  avatarPositionY: number;
  cornerLabel: string;
  authorDate: string;
  pageNumberPosition: 'top' | 'bottom';
  ratio: CanvasRatio;
  density: Density;
  bodyFontSize: number;
  bodyLineHeight: number;
  blockGap: number;
  headingH2BeforeSpacing: number;
  headingH3BeforeSpacing: number;
  codeFontSize: number;
  tableFontSize: number;
  mathScale: number;
  headingH2TailPercent: number;
  headingH3TailPercent: number;
  headingH4TailPercent: number;
  codeLineNumbers: boolean;
  codeBlockAppearance: CodeBlockAppearance;
  cardHorizontalPadding: number;
  cardVerticalPadding: number;
  imageMaxHeightPercent: number;
  showPageNumber: boolean;
  cardTheme: CardTheme;
  coverMode: CoverMode;
  coverKicker: string;
  coverSubtitle: string;
  exportScale: 1 | 2;
}

export const DEFAULT_CONFIG: LayoutConfig = {
  bodyFont: 'original', headingFontSize: 0, headingWeight: 740,
  headingAfterSpacing: 0, textColor: '', backgroundColor: '',
  imageWidthPercent: 100, imageSpacing: 0, imageFit: 'contain',
  showAuthor: false, authorName: '徐塔迪', showAvatar: false,
  avatarSize: 72, avatarZoom: 100, avatarPositionX: 50, avatarPositionY: 50, cornerLabel: '',
  authorAvatar: '', authorDate: '', pageNumberPosition: 'bottom',
  ratio: '3:4',
  density: 'balanced',
  bodyFontSize: 30,
  bodyLineHeight: 1.62,
  blockGap: 16,
  headingH2BeforeSpacing: 32,
  headingH3BeforeSpacing: 20,
  codeFontSize: 23,
  tableFontSize: 23,
  mathScale: 1,
  headingH2TailPercent: 22,
  headingH3TailPercent: 11,
  headingH4TailPercent: 6,
  codeLineNumbers: false,
  codeBlockAppearance: 'macos',
  cardHorizontalPadding: 76,
  cardVerticalPadding: 67,
  imageMaxHeightPercent: 53,
  showPageNumber: true,
  cardTheme: DEFAULT_CARD_THEME,
  coverMode: 'integrated',
  coverKicker: '',
  coverSubtitle: '',
  exportScale: 1,
};

export const DENSITY_PRESETS: Record<Exclude<Density, 'custom'>, Pick<LayoutConfig,
  'bodyFontSize' | 'bodyLineHeight' | 'blockGap' | 'headingH2BeforeSpacing' | 'headingH3BeforeSpacing' | 'codeFontSize'
>> = {
  relaxed: {
    bodyFontSize: 32,
    bodyLineHeight: 1.68,
    blockGap: 21,
    headingH2BeforeSpacing: 40,
    headingH3BeforeSpacing: 24,
    codeFontSize: 24,
  },
  balanced: {
    bodyFontSize: 30,
    bodyLineHeight: 1.62,
    blockGap: 16,
    headingH2BeforeSpacing: 32,
    headingH3BeforeSpacing: 20,
    codeFontSize: 23,
  },
  compact: {
    bodyFontSize: 27,
    bodyLineHeight: 1.54,
    blockGap: 11,
    headingH2BeforeSpacing: 24,
    headingH3BeforeSpacing: 14,
    codeFontSize: 21,
  },
};

export interface PageFragment {
  id: string;
  sourceId: string;
  block: Block;
  beforeSpacing?: number;
  fittedImageHeight?: number;
  continuation?: { index: number; total: number; label?: string };
}

export interface PagePlanPage {
  id: string;
  index: number;
  section: string;
  cover?: PageCover;
  fragments: PageFragment[];
  estimatedHeight: number;
}

export interface PagePlan {
  pages: PagePlanPage[];
  diagnostics: Diagnostic[];
}
