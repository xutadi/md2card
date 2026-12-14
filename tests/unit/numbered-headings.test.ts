import { expect, it } from 'vitest';
import { parseMarkdown, recognizeNumberedHeadings } from '../../src/parser/parse-markdown';

it('把独立的编号段首转成三级标题并保留正文和换行', () => {
  const article = '1. 准备工作\r\n先整理资料。\r\n\r\n二、开始写作\r\n\r\n写下你的主要想法。\r\n';
  const result = recognizeNumberedHeadings(article);
  expect(result).toEqual({ count: 2, markdown: article.replace('1. 准备工作', '### 1. 准备工作').replace('二、开始写作', '### 二、开始写作') });
  expect(parseMarkdown(result.markdown).blocks.map(block => block.kind)).toEqual(['heading', 'paragraph', 'heading', 'paragraph']);
  expect(recognizeNumberedHeadings(result.markdown).count).toBe(0);
});

it('保留编号清单、已有标题和代码内容', () => {
  const article = '1. 打开文件\n\n2. 选择格式\n\n这是一份操作清单。\n\n### 3. 已有标题\n正文。\n\n```\n1. 代码中的编号\n代码正文\n```\n';
  expect(recognizeNumberedHeadings(article)).toEqual({ count: 0, markdown: article });
});

it('识别中文数字标题，包括无空行、纯编号和带空格的写法', () => {
  const article = '开场白。\n一\n先说明背景。\n二 准备工作\n接着整理资料。\n三、开始写作\n然后写正文。\n（四）总结\n最后回顾重点。';
  const result = recognizeNumberedHeadings(article);
  expect(result.count).toBe(4);
  expect(parseMarkdown(result.markdown).blocks.filter(block => block.kind === 'heading')).toHaveLength(4);
});

it('不会把以中文数字开头的普通词句当成标题', () => {
  const article = '一起写作是一件有趣的事。\n一开始可以先写草稿\n之后再仔细修改。';
  expect(recognizeNumberedHeadings(article).count).toBe(0);
});
