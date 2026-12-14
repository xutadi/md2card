import { forwardRef } from 'preact/compat';
import type { LayoutConfig, PageFragment, PagePlanPage } from '../domain/document';
import type { ImageResourceIndex } from '../resources/image-resources';
import { cardStyle } from './card-style';
import { AuthorAvatar } from './AuthorAvatar';
import { CardCover } from './CardCover';
import { BlockView } from './RichText';

export function joinParagraphContinuations(fragments: PageFragment[]): PageFragment[] {
  const joined: PageFragment[] = [];
  for (const fragment of fragments) {
    const previous = joined.at(-1);
    if (previous?.sourceId === fragment.sourceId &&
        previous.block.kind === 'paragraph' && fragment.block.kind === 'paragraph') {
      previous.block = { ...previous.block, children: [...previous.block.children, ...fragment.block.children] };
    } else {
      joined.push({ ...fragment });
    }
  }
  return joined;
}

export const CardPage = forwardRef<HTMLElement, {
  page: PagePlanPage;
  totalPages: number;
  config: LayoutConfig;
  resources?: ImageResourceIndex;
}>(({ page, totalPages, config, resources }, ref) => {
  const style = cardStyle(config) as unknown as Record<string, string>;
  const pageNumber = String(page.index + 1).padStart(2, '0');
  const total = String(totalPages).padStart(2, '0');
  const standaloneCover = page.cover?.mode === 'standalone';
  const topPageNumber = config.showPageNumber && config.pageNumberPosition === 'top';
  const cornerLabel = config.cornerLabel.trim();
  // 有作者栏时，分类标签贴着头像/日期那一行的右端；没有作者栏才退回顶部行。
  const labelInTopRow = Boolean(cornerLabel && !config.showAuthor);
  return (
    <article ref={ref} class={`card-page theme-${config.cardTheme} density-${config.density} code-appearance-${config.codeBlockAppearance}`} style={style} data-card-page={page.index + 1}>
      {(topPageNumber || labelInTopRow) && <div class="card-top-number">
        {labelInTopRow && <span class="card-corner-label">{cornerLabel}</span>}
        {topPageNumber && <span class="page-number">{pageNumber} / {total}</span>}
      </div>}
      {config.showAuthor && <header class="card-author">
        {config.showAvatar && <AuthorAvatar config={config} />}
        <div><strong>{config.authorName}</strong>{config.authorDate && <time>{config.authorDate}</time>}</div>
        {cornerLabel && !labelInTopRow && <span class="card-corner-label">{cornerLabel}</span>}
      </header>}
      <main class={`card-content${standaloneCover ? ' cover-only' : ''}`}>
        {page.cover && <CardCover cover={page.cover} />}
        {joinParagraphContinuations(page.fragments).map((fragment) => (
          <section key={fragment.id} class="card-fragment" style={fragment.beforeSpacing ? { marginTop: `${fragment.beforeSpacing}px` } : undefined}>
            {fragment.continuation?.label && <div class="continuation-label">{fragment.continuation.label}</div>}
            <BlockView block={fragment.block} config={config} resources={resources} fittedImageHeight={fragment.fittedImageHeight} />
          </section>
        ))}
      </main>
      {config.showPageNumber && config.pageNumberPosition !== 'top' && <footer class="card-footer">
        <span class="page-number">{pageNumber} / {total}</span>
      </footer>}
    </article>
  );
});

CardPage.displayName = 'CardPage';
