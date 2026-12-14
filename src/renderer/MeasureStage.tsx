import { useEffect, useRef } from 'preact/hooks';
import type { ArticleDocument, LayoutConfig, PageCover, PagePlan } from '../domain/document';
import type { ImageResourceIndex } from '../resources/image-resources';
import { cardContentWidth, cardStyle } from './card-style';
import { CardCover } from './CardCover';
import { BlockView } from './RichText';
import { imageReady } from './image-ready';

export function MeasureStage({ article, config, cover, resources, pagePlan, onMeasure }: {
  article: ArticleDocument;
  config: LayoutConfig;
  cover?: PageCover;
  pagePlan: PagePlan;
  resources?: ImageResourceIndex;
  onMeasure: (measurements: Record<string, number>) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    const collect = async () => {
      if ('fonts' in document) await document.fonts.ready;
      await Promise.all(Array.from(stageRef.current?.querySelectorAll('img') ?? []).map(async (image) => {
        await imageReady(image).catch(() => {});
      }));
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (cancelled || !stageRef.current) return;
      const next: Record<string, number> = {};
      stageRef.current.querySelectorAll<HTMLElement>('[data-measure-id]').forEach((element) => {
        const computed = getComputedStyle(element);
        const id = element.dataset.measureId ?? '';
        next[id] = element.getBoundingClientRect().height + Number.parseFloat(computed.marginBottom || '0');
        const image = element.querySelector<HTMLImageElement>('.block-image > .image-card > img');
        if (image?.naturalWidth && element.firstElementChild?.classList.contains('block-image')) {
          next[`${id}:image`] = image.getBoundingClientRect().height;
        }
      });
      onMeasure(next);
    };
    void collect();
    return () => { cancelled = true; };
  }, [article, config, resources, pagePlan, onMeasure]);

  return (
    <aside ref={stageRef} class={`measure-stage theme-${config.cardTheme} density-${config.density} code-appearance-${config.codeBlockAppearance}`} style={{ ...cardStyle(config), width: `${cardContentWidth(config)}px` }} aria-hidden="true">
      {cover?.mode === 'integrated' && <div data-measure-id={cover.id} class="measure-cover"><CardCover cover={cover} /></div>}
      {pagePlan.pages.flatMap(page => page.fragments).filter(fragment => fragment.id !== fragment.sourceId).map(fragment => <div key={fragment.id} data-measure-id={fragment.id}>
        {fragment.continuation?.label && <div class="continuation-label">{fragment.continuation.label}</div>}
        <BlockView block={fragment.block} config={config} resources={resources} />
      </div>)}
      {article.blocks.filter((block) => block.kind !== 'pageBreak').map((block) => (
        <div key={block.id} data-measure-id={block.id} class="measure-block">
          <BlockView block={block} config={config} resources={resources} />
        </div>
      ))}
    </aside>
  );
}
