import { recognizeNumberedHeadings } from '../../parser/parse-markdown';
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatSelection, type FormatAction } from './format-selection';

type ImageBindingSummary = {
  matched: number;
  total: number;
  missing: string[];
  ambiguous: string[];
};

// Toolbar icons are inlined so the editor bar never needs an extra network request.
// The three "type level" entries intentionally differ by line weight instead of
// carrying H1/H2 text, which keeps the bar compact on narrow screens.
const formatIcons = {
  image: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.4" />
      <path d="M4.5 17l4.6-4.4 3 2.9L16 12l4 4.6" />
    </>
  ),
  headings: (
    <>
      <path d="M4.5 19.5l6.4-6.4" />
      <path d="M15.6 3.6l1.3 2.8 2.8 1.3-2.8 1.3-1.3 2.8-1.3-2.8-2.8-1.3 2.8-1.3z" />
      <path d="M17.9 15.6l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" />
    </>
  ),
  undo: (
    <>
      <path d="M9 7l-4 4 4 4" />
      <path d="M5 11h8.5a4.5 4.5 0 0 1 0 9H12" />
    </>
  ),
  redo: (
    <>
      <path d="M15 7l4 4-4 4" />
      <path d="M19 11h-8.5a4.5 4.5 0 0 0 0 9H12" />
    </>
  ),
  heading: (
    <>
      <path d="M4 6.5h16" stroke-width="3" />
      <path d="M4 13h11" opacity=".5" />
      <path d="M4 17.5h8" opacity=".5" />
    </>
  ),
  subheading: (
    <>
      <path d="M4 6.5h12" stroke-width="2.4" />
      <path d="M4 13h9" opacity=".5" />
      <path d="M4 17.5h7" opacity=".5" />
    </>
  ),
  paragraph: (
    <>
      <path d="M4 6.5h16" opacity=".75" />
      <path d="M4 12h16" opacity=".75" />
      <path d="M4 17.5h16" opacity=".75" />
    </>
  ),
  bold: <text x="12" y="18" text-anchor="middle" font-size="17" font-weight="700" fill="currentColor" stroke="none">B</text>,
};

function FormatIcon({ shape }: { shape: keyof typeof formatIcons }) {
  return (
    <svg
      class="editor-format-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {formatIcons[shape]}
    </svg>
  );
}

export function imageInsertion(markdown: string, caret: number, paths: string[]): string {
  const before = markdown.slice(0, caret);
  const after = markdown.slice(caret);
  const leadingBreaks = before.length ? "\n".repeat(2 - (before.match(/\n{0,2}$/)?.[0].length ?? 0)) : "";
  const trailingBreaks = after.trim() ? "\n".repeat(2 - (after.match(/^\n{0,2}/)?.[0].length ?? 0)) : "\n\n";
  return leadingBreaks + paths.map(path => `![](${path})`).join("\n\n") + trailingBreaks;
}

export function EditorPane({
  active,
  markdown,
  titleOverride,
  inferredTitle,
  titleSource,
  dragging,
  localImageCount,
  localImageReferences,
  imageBindingSummary,
  onClear,
  onImportMarkdown,
  onInsertImages,
  onTitleChange,
  onRestoreDefaultTitle,
  onMarkdownChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDraggingChange,
  onDropFiles,
  onOpenImageManager,
}: {
  active: boolean;
  markdown: string;
  titleOverride: string;
  inferredTitle: string;
  titleSource: string;
  dragging: boolean;
  localImageCount: number;
  localImageReferences: string[];
  imageBindingSummary: ImageBindingSummary;
  onClear: () => void;
  onInsertImages: (files: FileList) => string[];
  onImportMarkdown: (file: File | undefined) => void;
  onTitleChange: (value: string) => void;
  onRestoreDefaultTitle: () => void;
  onMarkdownChange: (value: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDraggingChange: (dragging: boolean) => void;
  onDropFiles: (files: FileList) => void;
  onOpenImageManager: () => void;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const imagePicker = useRef<HTMLInputElement>(null);
  const insertionPoint = useRef<{ value: string; caret: number }>();

  function pickImages() {
    const field = editor.current;
    if (!field) return;
    insertionPoint.current = { value: field.value, caret: field.selectionStart };
    imagePicker.current?.click();
  }

  function insertImages(files: FileList) {
    const field = editor.current;
    const point = insertionPoint.current;
    if (!field || !point || !files.length) return;
    const paths = onInsertImages(files);
    if (!paths.length) {
      setFormatHint('请选择图片文件。');
      return;
    }
    const caret = point.value === field.value ? point.caret : field.selectionStart;
    field.setRangeText(imageInsertion(field.value, caret, paths), caret, caret, 'end');
    onMarkdownChange(field.value);
    field.focus({ preventScroll: true });
    setFormatHint(`已插入 ${paths.length} 张图片。`);
  }
  const [formatHint, setFormatHint] = useState('');

  // 图标按钮的文字说明：鼠标悬停、键盘聚焦由 CSS 负责；手机点按时由这里
  // 打开 2 秒，按钮本身的动作照常执行，所以点一下既能看到名字也不会白点。
  const [openTip, setOpenTip] = useState('');
  const tipTimer = useRef(0);
  const tipClass = (label: string) => `format-icon-button${openTip === label ? ' is-tip-open' : ''}`;
  function peekTip(event: Event) {
    // 鼠标本身有悬停气泡，不必再把气泡钉住，否则点完还会多停两秒。
    if ((event as PointerEvent).pointerType === 'mouse') return;
    const button = (event.target as HTMLElement | null)?.closest?.('[data-tip]');
    const label = (button as HTMLElement | null)?.dataset.tip ?? '';
    if (!label) return;
    setOpenTip(label);
    window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(() => setOpenTip(''), 2000);
  }
  useEffect(() => () => window.clearTimeout(tipTimer.current), []);

  function recognizeHeadings() {
    const result = recognizeNumberedHeadings(markdown);
    if (!result.count) {
      setFormatHint('没有识别到独立的编号小标题。可把光标放到标题行，点工具栏里的「小标题」图标手动设置。');
      return;
    }
    onMarkdownChange(result.markdown);
    setFormatHint(`已识别 ${result.count} 个小标题。`);
  }

  function applyFormat(action: FormatAction) {
    const field = editor.current;
    if (!field) return;
    const change = formatSelection(field.value, field.selectionStart, field.selectionEnd, action);
    if (!change) {
      setFormatHint('请先在同一行选中文字。');
      return;
    }
    field.setRangeText(change.text, change.start, change.end, 'select');
    onMarkdownChange(field.value);
    field.focus({ preventScroll: true });
    setFormatHint('');
  }

  return (
    <section class={`editor-panel workbench-pane${active ? " is-active" : ""}`}>
      <div class="panel-heading">
        <div>
          <span class="eyebrow">输入</span>
          <h1>文章编辑器</h1>
        </div>
        <div class="panel-heading-actions">
          <button
            type="button"
            class="clear-article-button"
            onClick={onClear}
            title="清空文章、已导入图片与图片绑定，保留排版设置"
          >
            清空文章
          </button>
          <label class="file-button recommended-file-button">
            导入 Markdown
            <input
              type="file"
              accept=".md,.markdown,.mdown,.mkdn,.txt,text/markdown,text/plain"
              onChange={(event) =>
                onImportMarkdown((event.currentTarget.files ?? [])[0])
              }
            />
          </label>
        </div>
      </div>
      <p class="editor-drop-note">
        可直接拖入 Markdown；检测到本地图片引用时，会引导你按需导入附件。
      </p>
      <div class="article-name-control">
        <label>
          文章名（可选）
          <input
            value={titleOverride}
            placeholder={`默认使用：${inferredTitle}`}
            onInput={(event) => onTitleChange(event.currentTarget.value)}
            aria-label="文章名（可选）"
          />
        </label>
        <button
          type="button"
          disabled={!titleOverride}
          onClick={onRestoreDefaultTitle}
        >
          恢复默认
        </button>
        <small>当前：{titleSource}</small>
      </div>
      <div class="editor-format-bar" role="group" aria-label="文章编辑工具" onPointerDown={peekTip}>
        <button
          type="button"
          class={tipClass('插入图片')}
          data-tip="插入图片"
          aria-label="插入图片"
          onMouseDown={event => event.preventDefault()}
          onClick={pickImages}
        >
          <FormatIcon shape="image" />
        </button>
        <input
          ref={imagePicker}
          type="file"
          accept="image/*"
          aria-label="选择要插入的图片"
          multiple
          hidden
          onChange={event => {
            const input = event.currentTarget;
            if (input.files) insertImages(input.files);
            input.value = '';
          }}
        />
        <button
          type="button"
          class={tipClass('识别小标题')}
          data-tip="识别小标题"
          aria-label="识别小标题"
          onClick={recognizeHeadings}
        >
          <FormatIcon shape="headings" />
        </button>
        <span class="format-divider" aria-hidden="true" />
        <button
          type="button"
          class={tipClass('撤销')}
          data-tip="撤销"
          aria-label="撤销"
          disabled={!canUndo}
          onClick={() => { onUndo(); setFormatHint('已撤销上一步。'); }}
        >
          <FormatIcon shape="undo" />
        </button>
        <button
          type="button"
          class={tipClass('重做')}
          data-tip="重做"
          aria-label="重做"
          disabled={!canRedo}
          onClick={() => { onRedo(); setFormatHint('已重做上一步。'); }}
        >
          <FormatIcon shape="redo" />
        </button>
        <span class="format-divider" aria-hidden="true" />
        <button
          type="button"
          class={tipClass('大标题（一级标题）')}
          data-tip="大标题（一级标题）"
          aria-label="大标题"
          onMouseDown={event => event.preventDefault()}
          onClick={() => applyFormat('heading')}
        >
          <FormatIcon shape="heading" />
        </button>
        <button
          type="button"
          class={tipClass('小标题（二级标题）')}
          data-tip="小标题（二级标题）"
          aria-label="小标题"
          onMouseDown={event => event.preventDefault()}
          onClick={() => applyFormat('subheading')}
        >
          <FormatIcon shape="subheading" />
        </button>
        <button
          type="button"
          class={tipClass('正文（去掉标题）')}
          data-tip="正文（去掉标题）"
          aria-label="正文"
          onMouseDown={event => event.preventDefault()}
          onClick={() => applyFormat('paragraph')}
        >
          <FormatIcon shape="paragraph" />
        </button>
        <button
          type="button"
          class={tipClass('加粗选中文字')}
          data-tip="加粗选中文字"
          aria-label="加粗"
          onMouseDown={event => event.preventDefault()}
          onClick={() => applyFormat('bold')}
        >
          <FormatIcon shape="bold" />
        </button>
        <span class="format-divider" aria-hidden="true" />
        <select aria-label="选中文字的字号" onChange={event => {
          const value = event.currentTarget.value;
          if (value) applyFormat({ size: value === 'default' ? undefined : Number(value) });
          event.currentTarget.value = '';
        }}>
          <option value="" selected disabled>字号</option>
          <option value="default">跟随排版</option>
          {[24, 28, 32, 36, 40, 44, 48, 56, 64, 72].map(size => <option key={size} value={size}>{size} px</option>)}
        </select>
        <select aria-label="选中文字的字体" onChange={event => {
          const value = event.currentTarget.value;
          if (value) applyFormat({ font: value === 'default' ? undefined : value as 'serif' | 'sans' });
          event.currentTarget.value = '';
        }}>
          <option value="" selected disabled>字体</option>
          <option value="default">跟随排版</option>
          <option value="serif">宋体风格</option>
          <option value="sans">无衬线</option>
        </select>
      </div>
      <p class="editor-format-hint" aria-live="polite">{formatHint || '选中文字后点 B 加粗，或用右侧字号 / 字体。三个线条按钮从粗到细分别是：大标题、小标题、正文。'}</p>
      <div
        class={`editor-drop-zone${dragging ? " is-dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          onDraggingChange(true);
        }}
        onDragLeave={() => onDraggingChange(false)}
        onDrop={(event) => {
          event.preventDefault();
          onDraggingChange(false);
          if (event.dataTransfer?.files) onDropFiles(event.dataTransfer.files);
        }}
      >
        <textarea
          ref={editor}
          value={markdown}
          onInput={(event) => onMarkdownChange(event.currentTarget.value)}
          spellcheck={false}
          aria-label="文章编辑器"
        />
      </div>
      <div class="editor-hint">
        <span>
          支持标题、列表、GFM 表格、围栏代码、<code>$...$</code> /{" "}
          <code>\[...\]</code> 公式。草稿自动保存在此浏览器。
        </span>
        <span class="editor-resource-actions">
          {localImageCount > 0 && (
            <span class="image-count">已导入 {localImageCount} 张</span>
          )}
          <button
            type="button"
            class="image-manager-button"
            onClick={onOpenImageManager}
          >
            管理图片
          </button>
        </span>
        {localImageReferences.length > 0 && (
          <div class="image-resource-status" aria-live="polite">
            <div class="image-resource-summary">
              <strong>本地图片</strong>
              <span class="matched">
                已绑定 {imageBindingSummary.matched} / {imageBindingSummary.total}
              </span>
              {imageBindingSummary.missing.length > 0 && (
                <span class="missing">缺少 {imageBindingSummary.missing.length}</span>
              )}
              {imageBindingSummary.ambiguous.length > 0 && (
                <span class="ambiguous">
                  路径冲突 {imageBindingSummary.ambiguous.length}
                </span>
              )}
            </div>
            {(imageBindingSummary.missing.length > 0 ||
              imageBindingSummary.ambiguous.length > 0) && (
              <details class="image-binding-details">
                <summary>查看未绑定图片</summary>
                <ul>
                  {imageBindingSummary.missing.map((url) => (
                    <li key={`missing-${url}`}>
                      <code>{url}</code>
                    </li>
                  ))}
                  {imageBindingSummary.ambiguous.map((url) => (
                    <li key={`ambiguous-${url}`}>
                      <code>{url}</code>（存在多个候选文件）
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
