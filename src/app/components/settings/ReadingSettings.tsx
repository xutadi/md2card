import { useRef, useState } from 'preact/hooks';
import type { LayoutConfig } from '../../../domain/document';
import { AuthorAvatar, avatarStyle } from '../../../renderer/AuthorAvatar';
import { AVATAR_COMPRESS_BYTES, compressAvatar } from '../../../renderer/avatar-image';
import { DEFAULT_CONFIG } from '../../../domain/document';
import { templateDefaults } from '../../../domain/reading-config';
import {
  applyConfigImport,
  buildConfigFile,
  configFileName,
} from '../../../domain/config-transfer';

type Update = <K extends keyof LayoutConfig>(key: K, value: LayoutConfig[K]) => void;
export function ReadingSettings({ config, onChange, onReplace }: { config: LayoutConfig; onChange: Update; onReplace: (config: LayoutConfig) => void }) {
  const [notice, setNotice] = useState('');
  const avatarInput = useRef<HTMLInputElement>(null);
  const configFileInput = useRef<HTMLInputElement>(null);
  const range = (label: string, key: keyof LayoutConfig, min: number, max: number, step = 1) => <label class="range-label">{label}<output>{String(config[key])}</output><input aria-label={label} type="range" min={min} max={max} step={step} value={Number(config[key])} onInput={e => onReplace({ ...config, ...(key.startsWith('avatar') ? {} : { density: 'custom' as const }), [key]: Number(e.currentTarget.value) })} /></label>;
  const check = (label: string, key: 'showAuthor' | 'showAvatar' | 'showPageNumber') => <label class="checkbox-label"><input type="checkbox" checked={config[key]} onChange={e => onChange(key, e.currentTarget.checked)} />{label}</label>;
  async function avatar(file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) { setNotice('请选择 5 MB 以内的 JPG / PNG / WebP 头像。'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      const source = String(reader.result);
      try {
        const image = new Image(); image.src = source; await image.decode();
        const stored = file.size > AVATAR_COMPRESS_BYTES ? await compressAvatar(source, file.type) : source;
        onReplace({ ...config, authorAvatar: stored, showAvatar: true, avatarZoom: 100, avatarPositionX: 50, avatarPositionY: 50 });
        setNotice(stored.length < source.length
          ? `头像已压缩到 ${Math.round(stored.length / 1024)} KB 并保存到本地草稿。`
          : '头像已保存到本地草稿。');
      }
      catch { setNotice('头像损坏，无法读取。'); }
    };
    reader.readAsDataURL(file);
  }
  function exportConfigFile() {
    const blob = new Blob([buildConfigFile(config)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = configFileName();
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    const size = blob.size < 1024 * 1024
      ? `${Math.max(1, Math.round(blob.size / 1024))} KB`
      : `${(blob.size / 1024 / 1024).toFixed(1)} MB`;
    setNotice(`已导出配置文件（${size}），保存在浏览器的下载目录。`);
  }
  async function importConfigFile(file?: File) {
    if (!file) return;
    const outcome = applyConfigImport({
      text: await file.text(),
      byteLength: file.size,
      confirm: (message) => window.confirm(message),
    });
    if (outcome.status === 'applied') onReplace(outcome.config);
    setNotice(outcome.message);
  }
  return <section class="settings-category-content">
    <h3>字体与段落</h3>
    <label class="range-label">正文字体<select aria-label="正文字体" value={config.bodyFont} onChange={e => onChange('bodyFont', e.currentTarget.value as LayoutConfig['bodyFont'])}><option value="serif">宋体风格 · Songti SC</option><option value="sans">无衬线 · PingFang SC</option><option value="original">上游原字体</option></select></label>
    {range('正文字号', 'bodyFontSize', 22, 56)}{range('行高', 'bodyLineHeight', 1.3, 2.2, .01)}{range('其他块间距', 'blockGap', 0, 80)}
    <details><summary>标题与颜色</summary>{range('标题字号（0 为原主题默认）', 'headingFontSize', 0, 80)}{range('标题粗细', 'headingWeight', 400, 900, 100)}{range('标题后间距', 'headingAfterSpacing', 0, 60)}{range('二级标题前间距', 'headingH2BeforeSpacing', 0, 80)}{range('三级标题前间距', 'headingH3BeforeSpacing', 0, 60)}
    <label class="range-label">文字颜色<input aria-label="文字颜色" type="color" value={config.textColor || '#222420'} onInput={e => onChange('textColor', e.currentTarget.value)} /></label>
    <label class="range-label">背景颜色<input aria-label="背景颜色" type="color" value={config.backgroundColor || '#fafaf6'} onInput={e => onChange('backgroundColor', e.currentTarget.value)} /></label></details>
    <h3>页面留白</h3>{range('左右留白', 'cardHorizontalPadding', 36, 160)}{range('上下留白', 'cardVerticalPadding', 40, 150)}
    <h3>图片</h3>{range('图片宽度 %', 'imageWidthPercent', 30, 100)}{range('图片上下间距', 'imageSpacing', 0, 60)}
    <label class="range-label">图片显示<select aria-label="图片显示" value={config.imageFit} onChange={e => onChange('imageFit', e.currentTarget.value as LayoutConfig['imageFit'])}><option value="contain">完整显示（不裁切）</option><option value="cover">填满图片框（允许裁切）</option></select></label>
    <h3>作者与页码</h3>{check('显示作者栏', 'showAuthor')}
    <label class="range-label">作者昵称<input aria-label="作者昵称" type="text" maxLength={24} value={config.authorName} onInput={e => onChange('authorName', e.currentTarget.value)} /></label>
    {check('显示头像', 'showAvatar')}<button type="button" class="secondary-button" onClick={() => avatarInput.current?.click()}>上传 / 更换头像</button><input ref={avatarInput} aria-label="上传头像" type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e => { void avatar(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
    {config.authorAvatar && <button class="secondary-button" onClick={() => onChange('authorAvatar', '')}>移除头像</button>}
    {config.showAvatar && <div class="avatar-adjustments">
      <div class="avatar-adjust-preview" style={avatarStyle(config)}><AuthorAvatar config={config} /><p class="field-help">调整圆形头像的大小，以及照片在圆框中的位置。预览与导出同步更新。</p></div>
      {range('头像大小（px）', 'avatarSize', 40, 112)}
      {config.authorAvatar && <>{range('照片缩放（%）', 'avatarZoom', 100, 300, 5)}{range('照片左右位置（%）', 'avatarPositionX', 0, 100)}{range('照片上下位置（%）', 'avatarPositionY', 0, 100)}</>}
      <button type="button" class="secondary-button" onClick={() => onReplace({ ...config, avatarSize: DEFAULT_CONFIG.avatarSize, avatarZoom: 100, avatarPositionX: 50, avatarPositionY: 50 })}>重置头像调整</button>
    </div>}
    <label class="range-label">右上角标签（主题 / 文章分类，可留空）<input aria-label="右上角标签" type="text" maxLength={20} placeholder="例如：AI 工具 / 阅读笔记" value={config.cornerLabel} onInput={e => onChange('cornerLabel', e.currentTarget.value)} /></label>
    <label class="range-label">日期（留空即关闭）<input aria-label="作者日期" type="date" value={config.authorDate} onChange={e => onChange('authorDate', e.currentTarget.value)} /></label>
    {check('显示页码', 'showPageNumber')}<label class="range-label">页码位置<select aria-label="页码位置" value={config.pageNumberPosition} onChange={e => onChange('pageNumberPosition', e.currentTarget.value as LayoutConfig['pageNumberPosition'])}><option value="bottom">右下</option><option value="top">右上</option></select></label>
    <button class="secondary-button" onClick={() => onReplace(templateDefaults(config.cardTheme))}>恢复该模板默认值</button>
    <h3>配置备份</h3>
    <p class="field-help">导出一个 .json 文件用于备份；导入会替换当前全部排版参数，不影响文章内容与图片。文件只在本机读写，不会上传。</p>
    <div class="config-transfer-actions">
      <button type="button" class="secondary-button" onClick={exportConfigFile}>导出当前配置</button>
      <button type="button" class="secondary-button" onClick={() => configFileInput.current?.click()}>导入配置文件</button>
    </div>
    <input ref={configFileInput} type="file" aria-label="选择配置文件" accept=".json,application/json" hidden onChange={e => { void importConfigFile(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
    {notice && <p role="status" class="field-help">{notice}</p>}
  </section>;
}
