import { imageReady } from '../renderer/image-ready';

/** Validate exactly the DOM that will become the exported bitmap. */
export async function checkCards(cards: HTMLElement[]): Promise<void> {
  if (!cards.length) throw new Error('没有可导出的卡片。');
  if (cards.some(card => card.querySelector('.image-missing'))) throw new Error('存在缺失、冲突或损坏的图片，请先在管理图片中修复。');
  if ("fonts" in document) await document.fonts.ready;
  await Promise.all(
    cards.flatMap((card) =>
      Array.from(card.querySelectorAll("img")).map(async (image) => {
        await imageReady(image);
      }),
    ),
  );
  if (
    cards.some((card) => {
      const content = card.querySelector<HTMLElement>(".card-content");
      if (!content) return true;
      const scale = card.getBoundingClientRect().width / card.offsetWidth;
      const body = content.getBoundingClientRect();
      const last = content.lastElementChild?.getBoundingClientRect();
      const header = card.querySelector('.card-author')?.getBoundingClientRect();
      const footer = card.querySelector('.card-footer')?.getBoundingClientRect();
      return content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1
        || Boolean(last && last.bottom > body.bottom + scale)
        || Boolean(header && header.bottom > body.top + scale)
        || Boolean(footer && footer.top < body.bottom - scale);
    })
  )
    throw new Error("检测到卡片内容溢出，请调整排版后重试。");
}
