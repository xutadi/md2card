import { expect, it } from 'vitest';
import { imageInsertion } from '../../src/app/components/EditorPane';
import { parseMarkdown } from '../../src/parser/parse-markdown';

it('把图片插在光标处作为独立内容块，并保留光标两边的原文', () => {
  const before = '第一段。';
  const after = '第二段。';
  const paths = ['images/inserted-one', 'images/inserted-two'];
  const markdown = before + imageInsertion(before + after, before.length, paths) + after;
  expect(parseMarkdown(markdown).blocks.map(block => block.kind)).toEqual(['paragraph', 'image', 'image', 'paragraph']);
  expect(markdown.startsWith(before)).toBe(true);
  expect(markdown.endsWith(after)).toBe(true);
});

it('从文章移除指定图片，保留正文、其他图片和代码示例', async () => {
  const { removeImageFromMarkdown } = await import('../../src/parser/parse-markdown');
  const example = '```md\n![](images/one)\n```';
  const markdown = `第一段。\n\n![](images/one)\n\n![保留](images/two)\n\n第二段。\n\n${example}`;
  const result = removeImageFromMarkdown(markdown, 'images/one');
  expect(parseMarkdown(result).blocks.map(block => block.kind)).toEqual(['paragraph', 'image', 'paragraph', 'code']);
  expect(result).toContain('![保留](images/two)');
  expect(result.endsWith(example)).toBe(true);
});

it('旧草稿里夹在正文中的图片也会进入排版与资源匹配', async () => {
  const { articleImageUrls, buildImageResourceIndex, resolveImageReference } = await import('../../src/resources/image-resources');
  const path = 'images/inserted-existing';
  const article = parseMarkdown(`前面的正文。![](${path})后面的正文。`);
  expect(article.blocks.map(block => block.kind)).toEqual(['paragraph', 'image', 'paragraph']);
  expect(article.blocks[0]).toMatchObject({ children: [{ kind: 'text', value: '前面的正文。' }] });
  expect(article.blocks[2]).toMatchObject({ children: [{ kind: 'text', value: '后面的正文。' }] });
  expect(articleImageUrls(article)).toEqual([path]);
  const resources = buildImageResourceIndex([{ id: 'photo', name: '照片.jpg', paths: [path] }], { photo: 'blob:photo' });
  expect(resolveImageReference(path, resources).source).toBe('blob:photo');
});

it('在文章开头的空格后插图不会生成代码块', () => {
  const before = '    ';
  const result = before + imageInsertion(before, before.length, ['images/photo']);
  expect(parseMarkdown(result).blocks.map(block => block.kind)).toEqual(['image']);
});
