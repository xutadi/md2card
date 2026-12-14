import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONFIG, type LayoutConfig } from '../../src/domain/document';
import { READING_CONFIG } from '../../src/domain/reading-config';
import {
  CONFIG_KEYS,
  IMPORT_CONFIRM_MESSAGE,
  MAX_AVATAR_BYTES,
  MAX_CONFIG_FILE_BYTES,
  applyConfigImport,
  buildConfigFile,
  configFileName,
  parseConfigFile,
} from '../../src/domain/config-transfer';

const AVATAR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

const CUSTOM_CONFIG: LayoutConfig = {
  ...READING_CONFIG,
  bodyFontSize: 46,
  bodyLineHeight: 1.82,
  blockGap: 52,
  textColor: '#1f2a24',
  backgroundColor: '#f7f4ec',
  ratio: '2:3',
  cardTheme: 'xutadi-tech',
  showAuthor: true,
  authorName: '本地测试',
  authorDate: '2026-11-07',
  cornerLabel: '阅读笔记',
  cardHorizontalPadding: 88,
  cardVerticalPadding: 96,
  exportScale: 2,
  authorAvatar: AVATAR,
  showAvatar: true,
};

function wrap(config: Record<string, unknown>, version = 1): string {
  return JSON.stringify({ app: 'md2card', kind: 'layout-config', version, exportedAt: new Date(0).toISOString(), config });
}

describe('配置导出', () => {
  it('导出文件包含完整参数与可识别的文件头', () => {
    const text = buildConfigFile(CUSTOM_CONFIG, new Date(0));
    const parsed = JSON.parse(text) as Record<string, unknown>;
    expect(parsed.app).toBe('md2card');
    expect(parsed.kind).toBe('layout-config');
    expect(parsed.version).toBe(1);
    expect(parsed.exportedAt).toBe(new Date(0).toISOString());
    expect(Object.keys(parsed.config as object).sort()).toEqual([...CONFIG_KEYS].sort());
  });

  it('导出的文件名带日期时间，便于区分多份备份', () => {
    expect(configFileName(new Date(2026, 10, 7, 23, 5))).toBe('md2card-layout-20261107-2305.json');
  });

  it('导出的配置可以原样导入回来（含字号、配色、比例、头像）', () => {
    const result = parseConfigFile(buildConfigFile(CUSTOM_CONFIG));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config).toEqual(CUSTOM_CONFIG);
    expect(result.filledKeys).toEqual([]);
  });
});

describe('配置导入 · 合法文件', () => {
  it('旧版文件缺少字段时用默认值补齐，并保留已有合法值', () => {
    const result = parseConfigFile(wrap({ bodyFontSize: 46, cardTheme: 'xutadi-tech' }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.bodyFontSize).toBe(46);
    expect(result.config.cardTheme).toBe('xutadi-tech');
    expect(result.config.density).toBe(DEFAULT_CONFIG.density);
    expect(result.config.exportScale).toBe(DEFAULT_CONFIG.exportScale);
    expect(result.filledKeys.length).toBe(CONFIG_KEYS.length - 2);
  });

  it('未知字段被忽略，不影响导入', () => {
    const result = parseConfigFile(wrap({ bodyFontSize: 40, futureField: 'x' }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.bodyFontSize).toBe(40);
    expect('futureField' in result.config).toBe(false);
  });
});

describe('配置导入 · 无效文件一律整份拒绝', () => {
  it('不是 JSON 时给出明确提示', () => {
    const result = parseConfigFile('这不是配置');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('JSON');
  });

  it('内容是数组而不是对象时拒绝', () => {
    const result = parseConfigFile('[1, 2, 3]');
    expect(result.ok).toBe(false);
  });

  it('缺少本工具的文件标记时拒绝', () => {
    const result = parseConfigFile(JSON.stringify({ version: 1, config: {} }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('标记');
  });

  it('版本高于当前程序时拒绝并说明版本号', () => {
    const result = parseConfigFile(wrap({}, 99));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('v99');
  });

  it('缺少 config 字段时拒绝', () => {
    const result = parseConfigFile(JSON.stringify({ app: 'md2card', kind: 'layout-config', version: 1 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('config');
  });

  it('数值越界时指出具体配置项', () => {
    const result = parseConfigFile(wrap({ bodyFontSize: 999 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('正文字号');
    expect(result.error).toContain('未导入');
  });

  it('主题名不受支持时拒绝', () => {
    const result = parseConfigFile(wrap({ cardTheme: 'neon' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('主题');
  });

  it('旧配置文件里的已下线主题自动换成极简长文，不整份拒绝', () => {
    const result = parseConfigFile(wrap({ cardTheme: 'notebook', bodyFontSize: 44 }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.cardTheme).toBe('reading');
    expect(result.config.bodyFontSize).toBe(44);
    expect(result.replacedTheme).toBe('notebook');
  });

  it('导入已下线主题时给出中文提示，其余参数照常应用', () => {
    const outcome = applyConfigImport({
      text: wrap({ cardTheme: 'research' }),
      confirm: () => true,
    });
    expect(outcome.status).toBe('applied');
    if (outcome.status !== 'applied') return;
    expect(outcome.config.cardTheme).toBe('reading');
    expect(outcome.message).toContain('雾蓝实验室');
    expect(outcome.message).toContain('极简长文');
  });

  it('布尔字段类型错误时拒绝', () => {
    const result = parseConfigFile(wrap({ showAuthor: 'yes' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('显示作者栏');
  });

  it('颜色格式不合法时拒绝', () => {
    const result = parseConfigFile(wrap({ textColor: 'dark' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('文字颜色');
  });

  it('文件超过 10MB 时拒绝', () => {
    const result = parseConfigFile('{}', { byteLength: MAX_CONFIG_FILE_BYTES + 1 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('10MB');
  });

  it('头像不是图片数据时拒绝', () => {
    const result = parseConfigFile(wrap({ authorAvatar: 'https://example.com/avatar.png' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('作者头像');
  });

  it('头像超过 5MB 时拒绝，避免自己导出的文件导不回来', () => {
    const oversized = `data:image/png;base64,${'A'.repeat(Math.ceil((MAX_AVATAR_BYTES * 4) / 3) + 16)}`;
    const result = parseConfigFile(wrap({ authorAvatar: oversized }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('作者头像');
  });
});

describe('导入流程', () => {
  it('合法配置经确认后应用', () => {
    const confirm = vi.fn(() => true);
    const outcome = applyConfigImport({ text: buildConfigFile(CUSTOM_CONFIG), confirm });
    expect(outcome.status).toBe('applied');
    expect(confirm).toHaveBeenCalledWith(IMPORT_CONFIRM_MESSAGE);
    if (outcome.status !== 'applied') return;
    expect(outcome.config.bodyFontSize).toBe(46);
  });

  it('取消确认后不返回可应用的配置', () => {
    const confirm = vi.fn(() => false);
    const outcome = applyConfigImport({ text: buildConfigFile(CUSTOM_CONFIG), confirm });
    expect(outcome.status).toBe('cancelled');
    expect(outcome.message).toContain('已取消');
    expect('config' in outcome).toBe(false);
  });

  it('无效文件不会弹出确认，直接拒绝', () => {
    const confirm = vi.fn(() => true);
    const outcome = applyConfigImport({ text: '坏文件', confirm });
    expect(outcome.status).toBe('rejected');
    expect(confirm).not.toHaveBeenCalled();
    expect('config' in outcome).toBe(false);
  });

  it('文件超限时同样不弹确认', () => {
    const confirm = vi.fn(() => true);
    const outcome = applyConfigImport({ text: buildConfigFile(CUSTOM_CONFIG), byteLength: MAX_CONFIG_FILE_BYTES + 1, confirm });
    expect(outcome.status).toBe('rejected');
    expect(confirm).not.toHaveBeenCalled();
  });
});
