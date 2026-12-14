/** A failed or stalled image must neither hang pagination nor pass export. */
export async function imageReady(image: HTMLImageElement): Promise<void> {
  if (!image.complete) await new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer); image.removeEventListener('load', loaded); image.removeEventListener('error', failed);
      if (error) reject(error); else resolve();
    };
    const loaded = () => finish();
    const failed = () => finish(new Error(`图片无法加载：${image.alt || '未命名图片'}`));
    const timer = setTimeout(() => finish(new Error('图片加载超时，请检查图片或网络。')), 10000);
    image.addEventListener('load', loaded, { once: true }); image.addEventListener('error', failed, { once: true });
  });
  try { await image.decode(); } catch { throw new Error(`图片损坏或无法解码：${image.alt || '未命名图片'}`); }
}
