import { CARD_THEMES, DEFAULT_CONFIG, RETIRED_THEMES, RETIRED_THEME_NAMES, isCardTheme, type LayoutConfig } from './document';

/**
 * 排版配置的备份文件格式与严格校验。
 *
 * 设计要点：
 * - 只做纯数据转换与校验，不接触 DOM、不发请求，导入导出全部在本机完成。
 * - 校验采用"整份通过或整份拒绝"：任何一个字段不合法都不改动当前设置。
 * - 旧文件缺少字段时用默认值补齐，但已有的合法值必须原样保留。
 */

export const CONFIG_FILE_KIND = 'layout-config';
export const CONFIG_FILE_VERSION = 1;
/** 整个配置文件的上限。头像本身另受 5MB 限制，Base64 膨胀后仍留有充足余量。 */
export const MAX_CONFIG_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const THEMES = CARD_THEMES;
/** 旧配置文件可能还带着已下线的主题名：允许读入，但会换成现役主题并给出提示。 */
const isThemeOrRetired = (value: unknown): boolean =>
  isCardTheme(value) || (typeof value === 'string' && value in RETIRED_THEMES);

type Check = (value: unknown) => boolean;

const isBoolean: Check = (value) => typeof value === 'boolean';
const isText = (maxLength: number): Check => (value) =>
  typeof value === 'string' && value.length <= maxLength;
const isNumberIn = (min: number, max: number): Check => (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const isOneOf = (options: readonly string[]): Check => (value) =>
  typeof value === 'string' && options.includes(value);
const isColor: Check = (value) =>
  typeof value === 'string' && (value === '' || /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value));
const isDate: Check = (value) =>
  typeof value === 'string' && (value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value));
const isAvatar: Check = (value) => {
  if (value === '') return true;
  if (typeof value !== 'string') return false;
  if (!/^data:image\/(png|jpeg|webp);base64,/i.test(value)) return false;
  const base64 = value.slice(value.indexOf(',') + 1);
  return Math.floor((base64.length * 3) / 4) <= MAX_AVATAR_BYTES;
};

/**
 * 每个配置项的校验规则与中文说明。
 * 数值范围取各设置面板滑块的最小并集，保证界面能产生的值一定能被导入。
 */
const FIELD_RULES: Record<keyof LayoutConfig, { label: string; hint: string; check: Check }> = {
  bodyFont: { label: '正文字体', hint: 'original / serif / sans 之一', check: isOneOf(['original', 'serif', 'sans']) },
  headingFontSize: { label: '标题字号', hint: '0–80 之间的数字', check: isNumberIn(0, 80) },
  headingWeight: { label: '标题粗细', hint: '400–900 之间的数字', check: isNumberIn(400, 900) },
  headingAfterSpacing: { label: '标题后间距', hint: '0–60 之间的数字', check: isNumberIn(0, 60) },
  textColor: { label: '文字颜色', hint: '留空或 #RGB / #RRGGBB 色值', check: isColor },
  backgroundColor: { label: '背景颜色', hint: '留空或 #RGB / #RRGGBB 色值', check: isColor },
  imageWidthPercent: { label: '图片宽度', hint: '30–100 之间的数字', check: isNumberIn(30, 100) },
  imageSpacing: { label: '图片上下间距', hint: '0–60 之间的数字', check: isNumberIn(0, 60) },
  imageFit: { label: '图片填充方式', hint: 'contain / cover 之一', check: isOneOf(['contain', 'cover']) },
  showAuthor: { label: '显示作者栏', hint: 'true 或 false', check: isBoolean },
  authorName: { label: '作者昵称', hint: '不超过 24 个字符的文字', check: isText(24) },
  showAvatar: { label: '显示头像', hint: 'true 或 false', check: isBoolean },
  authorAvatar: { label: '作者头像', hint: '留空或 5MB 以内的 PNG / JPG / WebP 图片数据', check: isAvatar },
  avatarSize: { label: '头像大小', hint: '40–112 之间的数字', check: isNumberIn(40, 112) },
  avatarZoom: { label: '头像缩放', hint: '100–300 之间的数字', check: isNumberIn(100, 300) },
  avatarPositionX: { label: '头像左右位置', hint: '0–100 之间的数字', check: isNumberIn(0, 100) },
  avatarPositionY: { label: '头像上下位置', hint: '0–100 之间的数字', check: isNumberIn(0, 100) },
  cornerLabel: { label: '右上角标签', hint: '不超过 20 个字符的文字', check: isText(20) },
  authorDate: { label: '作者日期', hint: '留空或 YYYY-MM-DD 格式', check: isDate },
  pageNumberPosition: { label: '页码位置', hint: 'top / bottom 之一', check: isOneOf(['top', 'bottom']) },
  ratio: { label: '画布比例', hint: '3:4 或 2:3', check: isOneOf(['3:4', '2:3']) },
  density: { label: '内容密度', hint: 'relaxed / balanced / compact / custom 之一', check: isOneOf(['relaxed', 'balanced', 'compact', 'custom']) },
  bodyFontSize: { label: '正文字号', hint: '22–56 之间的数字', check: isNumberIn(22, 56) },
  bodyLineHeight: { label: '正文行距', hint: '1.3–2.2 之间的数字', check: isNumberIn(1.3, 2.2) },
  blockGap: { label: '块间距', hint: '0–80 之间的数字', check: isNumberIn(0, 80) },
  headingH2BeforeSpacing: { label: 'H2 章节前留白', hint: '0–80 之间的数字', check: isNumberIn(0, 80) },
  headingH3BeforeSpacing: { label: 'H3 小节前留白', hint: '0–60 之间的数字', check: isNumberIn(0, 60) },
  codeFontSize: { label: '代码字号', hint: '20–26 之间的数字', check: isNumberIn(20, 26) },
  tableFontSize: { label: '表格字号', hint: '20–25 之间的数字', check: isNumberIn(20, 25) },
  mathScale: { label: '公式缩放', hint: '0.72–1 之间的数字', check: isNumberIn(0.72, 1) },
  headingH2TailPercent: { label: 'H2 页尾安全区', hint: '10–35 之间的数字', check: isNumberIn(10, 35) },
  headingH3TailPercent: { label: 'H3 页尾安全区', hint: '4–22 之间的数字', check: isNumberIn(4, 22) },
  headingH4TailPercent: { label: 'H4 页尾安全区', hint: '0–14 之间的数字', check: isNumberIn(0, 14) },
  codeLineNumbers: { label: '代码行号', hint: 'true 或 false', check: isBoolean },
  codeBlockAppearance: { label: '代码外观', hint: 'theme / macos 之一', check: isOneOf(['theme', 'macos']) },
  cardHorizontalPadding: { label: '左右安全边距', hint: '36–160 之间的数字', check: isNumberIn(36, 160) },
  cardVerticalPadding: { label: '上下安全留白', hint: '40–150 之间的数字', check: isNumberIn(40, 150) },
  imageMaxHeightPercent: { label: '图片最大页高', hint: '35–68 之间的数字', check: isNumberIn(35, 68) },
  showPageNumber: { label: '显示页码', hint: 'true 或 false', check: isBoolean },
  cardTheme: { label: '主题', hint: `${THEMES.join(' / ')} 之一`, check: isThemeOrRetired },
  coverMode: { label: '首卡封面', hint: 'none / integrated / standalone 之一', check: isOneOf(['none', 'integrated', 'standalone']) },
  coverKicker: { label: '封面标签', hint: '不超过 60 个字符的文字', check: isText(60) },
  coverSubtitle: { label: '封面副标题', hint: '不超过 120 个字符的文字', check: isText(120) },
  exportScale: { label: '导出倍率', hint: '1 或 2', check: (value) => value === 1 || value === 2 },
};

export const CONFIG_KEYS = Object.keys(FIELD_RULES) as Array<keyof LayoutConfig>;

export type ConfigParseResult =
  | { ok: true; config: LayoutConfig; filledKeys: Array<keyof LayoutConfig>; replacedTheme?: string }
  | { ok: false; error: string };

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 形如 md2card-layout-20261107-2335.json，带时间方便区分多份备份。 */
export function configFileName(at: Date = new Date()): string {
  return `md2card-layout-${at.getFullYear()}${pad(at.getMonth() + 1)}${pad(at.getDate())}-${pad(at.getHours())}${pad(at.getMinutes())}.json`;
}

export function buildConfigFile(config: LayoutConfig, exportedAt: Date = new Date()): string {
  const payload = {
    app: 'md2card',
    kind: CONFIG_FILE_KIND,
    version: CONFIG_FILE_VERSION,
    exportedAt: exportedAt.toISOString(),
    config,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 解析并严格校验配置文件。
 * 返回 ok:false 时调用方不得改动任何现有设置。
 */
export function parseConfigFile(
  text: string,
  options: { byteLength?: number } = {},
): ConfigParseResult {
  const byteLength = options.byteLength ?? new TextEncoder().encode(text).length;
  if (byteLength > MAX_CONFIG_FILE_BYTES) {
    return { ok: false, error: '文件超过 10MB，请确认选择的是由本工具导出的配置文件。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: '这不是有效的 JSON 文件，请选择由本工具导出的 .json 配置文件。' };
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, error: '配置文件的内容不是一份配置对象。' };
  }
  if (parsed.kind !== CONFIG_FILE_KIND) {
    return { ok: false, error: '这份文件没有本工具的配置标记，可能不是排版配置文件。' };
  }
  const version = parsed.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: '配置文件缺少有效的版本号。' };
  }
  if (version > CONFIG_FILE_VERSION) {
    return { ok: false, error: `这份配置来自更新的版本（v${version}），当前程序只支持 v${CONFIG_FILE_VERSION}。` };
  }
  if (!isPlainObject(parsed.config)) {
    return { ok: false, error: '配置文件缺少 config 字段，无法读取排版参数。' };
  }

  const provided = parsed.config;
  const config: LayoutConfig = { ...DEFAULT_CONFIG };
  const mutable = config as unknown as Record<string, unknown>;
  const filledKeys: Array<keyof LayoutConfig> = [];

  for (const key of CONFIG_KEYS) {
    if (!(key in provided)) {
      filledKeys.push(key);
      continue;
    }
    const rule = FIELD_RULES[key];
    const value = provided[key];
    if (!rule.check(value)) {
      return { ok: false, error: `配置项「${rule.label}」无效，应为${rule.hint}。整份配置未导入。` };
    }
    mutable[key] = value;
  }

  // 主题已精简为两套：旧文件里的下线主题按约定换成极简长文，其余字段照常保留。
  const rawTheme: unknown = mutable.cardTheme;
  const replacedTheme = typeof rawTheme === 'string' && !isCardTheme(rawTheme) ? rawTheme : undefined;
  if (replacedTheme) config.cardTheme = RETIRED_THEMES[replacedTheme] ?? DEFAULT_CONFIG.cardTheme;

  return { ok: true, config, filledKeys, replacedTheme };
}

export const IMPORT_CONFIRM_MESSAGE =
  '导入会替换当前全部排版参数（字号、字体、配色、行距、画布比例、留白、作者栏、头像等）。文章内容与图片不受影响。是否继续？';

export type ConfigImportOutcome =
  | { status: 'rejected'; message: string }
  | { status: 'cancelled'; message: string }
  | { status: 'applied'; message: string; config: LayoutConfig };

/**
 * 完整的导入流程：体积与内容校验 → 用户确认 → 产出可应用的配置。
 * 只有 status 为 applied 时调用方才可以改动设置；其余情况必须保持原样。
 * confirm 由外部注入，便于在测试中覆盖"取消导入"这条路径。
 */
export function applyConfigImport(options: {
  text: string;
  byteLength?: number;
  confirm: (message: string) => boolean;
}): ConfigImportOutcome {
  const result = parseConfigFile(options.text, { byteLength: options.byteLength });
  if (!result.ok) {
    return { status: 'rejected', message: `${result.error}当前设置未改变。` };
  }
  if (!options.confirm(IMPORT_CONFIRM_MESSAGE)) {
    return { status: 'cancelled', message: '已取消导入，当前排版设置未改变。' };
  }
  const themeNotice = result.replacedTheme
    ? `配置文件里的主题「${RETIRED_THEME_NAMES[result.replacedTheme] ?? result.replacedTheme}」已下线，已改用极简长文。`
    : '';
  return {
    status: 'applied',
    config: result.config,
    message: themeNotice + (result.filledKeys.length
      ? `已导入配置；文件中缺失的 ${result.filledKeys.length} 项已使用默认值。`
      : '已导入配置，全部排版参数已恢复。'),
  };
}
