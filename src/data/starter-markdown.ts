const FENCE = '```';
const TICK = '`';

/**
 * The first-run article must work without requesting file access. It is
 * deliberately image-free: local-image binding belongs to the downloadable
 * integration example, while this article demonstrates the rest of the card
 * system in a few immediately readable pages.
 */
export const LEGACY_STARTER_MARKDOWN = String.raw`# Md2Card：把 Markdown 笔记变成小红书图片

> **纯前端、本地处理、预览即导出。** 这是一篇首次打开工作台就能完整阅读的产品演示：不需要上传文件，也不需要先授予图片目录权限。

Md2Card 适合日常 Markdown 笔记：学习总结、读书摘录、课程笔记、技术文章或知识整理都可以直接导入。它不把文章机械截断，而是根据真实卡片尺寸重新组织阅读节奏；右侧预览看到的内容，就是之后导出的 PNG。

## 01 · 从一篇 Markdown 开始

你可以直接替换左侧内容、粘贴自己的笔记，或导入单篇 ${TICK}.md${TICK} 文件。默认的 **3:4 标准卡片 + 平衡密度 + 融合首卡** 已适合多数笔记；遇到特殊内容时，再进入排版设置细调。

1. 输入或导入 Markdown；
2. 先检查右侧自动分页；
3. 只对表格、公式、代码等特殊内容做局部调整；
4. 点击右上角“下载图片”，获得本地 PNG ZIP。

| 内容类型 | 默认策略 | 可单独调整 |
| --- | --- | --- |
| 普通正文 | 保持稳定字号与阅读宽度 | 字号、行距、段间距 |
| 标题层级 | 避免孤立停在页尾 | H2 / H3 / H4 安全区与段前距 |
| 复杂内容 | 不连带缩小整页正文 | 表格字号、公式缩放、代码字号 |

<!-- md2card:break -->

## 02 · 公式应当自然融入叙述

有些 Markdown 笔记会同时出现中文说明、English terms、${TICK}inline_code()${TICK} 与行内公式。例如信噪比可以写作 $\mathrm{SNR}=10\log_{10}(P_s/P_n)$，而不应迫使整段文字为一条公式让步。

对于独立公式，Md2Card 使用 KaTeX 渲染，并允许单独缩放：

$$
\begin{aligned}
x_t &= \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\epsilon,\\
\mathcal{L}_{\mathrm{simple}}
&= \mathbb{E}_{t,x_0,\epsilon}
\left[\left\|\epsilon-\epsilon_\theta(x_t,t)\right\|_2^2\right].
\end{aligned}
$$

> 排版原则：公式太长时，先调整公式缩放或将表达式拆为多行；不要为了容纳一条复杂内容而缩小普通正文。

<!-- md2card:break -->

## 03 · 表格需要自己的收纳方式

宽表格在卡片里最容易破坏阅读宽度。Md2Card 让表格使用独立字号；表格过高时按行续页并重复表头，而不是裁掉底部信息。

| 阶段 | 输入 | 输出 | 关键检查 | 常见问题 |
| --- | --- | --- | --- | --- |
| 解析 | Markdown 文本 | 文档模型 | 标题、公式、表格 | 原始 HTML 被安全忽略 |
| 资源 | 图片引用路径 | 绑定状态 | 已绑定 / 缺失 / 冲突 | 同名图片不随机选择 |
| 分页 | 真实 DOM 高度 | 页面计划 | 标题簇与安全区 | 页尾不留孤立标题 |
| 预览 | 页面计划 | 卡片列表 | 缩放与列数 | 所见即所得 |
| 导出 | 已渲染卡片 | PNG ZIP | 字体、图片、边界 | 失败时保留重试入口 |

### 03.1 · 本地图片怎样处理

当你的 Markdown 写有 ${TICK}![结构图](assets/diagram.png)${TICK} 时，导入 ${TICK}.md${TICK} 后可在“管理图片”选择“自动补齐（选择图片所在文件夹）”。浏览器会要求你选择文章根目录或 ${TICK}assets${TICK} 文件夹；应用随后只读取当前文章真正引用到的图片，而不会把整个文件夹导进草稿。

<!-- md2card:break -->

## 04 · 代码是内容，不是装饰

代码块默认使用 macOS 浅色外观，也可以在“主题”中改为跟随卡片主题。长代码会按源代码行续页，避免半行被裁切。

${FENCE}typescript
type ExportPreset = 'standard' | 'high-res';

export function chooseExportSize(
  preset: ExportPreset,
  ratio: '3:4' | '2:3',
) {
  const width = preset === 'high-res' ? 2160 : 1080;
  const height = ratio === '2:3' ? width * 1.5 : width * (4 / 3);
  return { width, height };
}
${FENCE}

- **标准发布**：3:4 为 1080 × 1440，适合直接发布；
- **高清原图**：像素翻倍，适合留存或细看公式、表格；
- **深紫工作台**：只改变编辑界面，不改变最终卡片的主题。

<!-- md2card:break -->

## 05 · 导出前先检查完整性

点击“下载图片”后，应用会检查 Markdown 诊断、字体加载、图片解码与卡片垂直边界。通过后，预览中同一份卡片 DOM 会逐页生成 PNG，再打包成 ZIP 下载到本地。

首个 H1 默认用作文章名和首卡标题，不会在正文重复；后续 H1 会作为新的章节起点。H2、H3、H4 则拥有不同强度的页尾保护，因此标题不会轻易留在卡片最后一两行。

最后，试试切换画布比例、主题和密度。只有当自己的笔记出现长公式、宽表格或特殊封面需求时，才需要继续展开细项设置。所有文字、图片、排版和导出文件都留在当前浏览器中。
`;

/**
 * 上一版首屏样稿（2026-11-08 的宣传版），只用于识别未编辑过的旧草稿、不再产出。
 */
export const PROMO_V1_MARKDOWN = String.raw`# 把一篇笔记，写成能直接发出去的样子

> 小红书、公众号、抖音，三个平台都叫「徐塔迪」。这篇默认示例可以直接改成你自己的第一篇。

我是徐塔迪。日常三件事：把看到的东西想明白、写下来、发出去。前两件靠习惯，最后一件曾经最耗时间——排版调半天，发出去还是被裁成两截。

后来我把这段流程收成一个只在本机运行的小工作台：左边写 Markdown，右边就是最终要发的那张图。

## 01 · 从草稿到成图，只要三步

1. 左边直接写，或把已有的 ${TICK}.md${TICK} 拖进来；
2. 右边自动分页，一页就是一张竖版卡片；
3. 点右上角「下载图片…」，拿到一整个 PNG 压缩包。

不用注册、不用上传。文章、图片和排版设置都留在这台电脑里——写作者的草稿不该先经过别人的服务器。

<!-- md2card:break -->

## 02 · 小红书能不能发，看分页好不好看

一页只放一张图，所以分页几乎决定了成品的完成度。这里的规则写得很死：

| 你可能担心的 | 它会怎么做 |
| --- | --- |
| 段落被拦腰截断 | 整段移到下一页，不在句子中间切 |
| 表格断在半行 | 按行续页，并重复表头 |
| 标题孤零零掉在页尾 | H2、H3 各有自己的页尾安全区 |
| 代码块看不全 | 按源码行续页，不裁切 |

尺寸两档：标准发布 1080 × 1440，高清原图 2160 × 2880；换成 2:3 时自动变成 1620 与 3240。

<!-- md2card:break -->

## 03 · 技术内容不该向排版让步

写代码笔记、贴论文片段时，公式和代码往往最先被牺牲。这里它们各有字号和缩放，不必为了塞进一页就把正文一起缩小。

$$
\mathrm{SNR}=10\log_{10}\left(\frac{P_s}{P_n}\right)
$$

行内也照常：${TICK}npx vite build${TICK}、$\alpha=0.05$、还有 English terms，都能和中文排在同一行里。

${FENCE}ts
// 一页 3:4 的卡片，高度是算出来的，不是猜的
const width = 1080;
const height = width * (4 / 3); // 1440
${FENCE}

<!-- md2card:break -->

## 04 · 调好的排版，可以存下来

主题、字号、行距、留白、作者栏、页码位置都在左侧「排版设置」里，改一处右边立刻同步。调好一次，用「导出当前配置」存成一个小文件，换电脑再导回来，一字不差。

> 我的顺序：先定主题和字号，再调留白，最后才碰行距。反着调只会越调越乱。

<!-- md2card:break -->

## 05 · 想看看它被用成什么样

- 小红书：**徐塔迪**，长文拆成卡片，一条笔记九张图；
- 公众号：**徐塔迪**，同一篇稿子换个尺寸继续用；
- 抖音：**徐塔迪**，图文和口播脚本，都从这类笔记里长出来。

三个平台都是这个名字，搜一下就能找到我。如果你也卡在「写完了发不出去」这一步，欢迎来聊。
`;

/**
 * Current first-run article: 徐塔迪's own opening line, followed by a
 * publish-ready piece that doubles as a feature demo (headings, list, table,
 * formula, code, quote, manual page breaks). Still image-free so it never
 * asks for file access. The four intro lines use CommonMark hard breaks so
 * they read as separate lines instead of one wrapped paragraph.
 */
export const STARTER_MARKDOWN = String.raw`# 把一篇笔记，写成能直接发出去的样子

> 我是徐塔迪，一个写小说的工程师。\
> 全平台同名。\
> 我会继续在这里聊 AI、科技，赚钱，还有这些新东西到底怎么用。\
> 如果你也对这些感兴趣，欢迎关注我。

日常三件事：把看到的东西想明白、写下来、发出去。最后一件最耗时间——排版调半天，发出去还被裁成两截，所以我把它收成了这个小工作台：左边写 Markdown，右边就是最终要发的那张图。

## 01 · 从草稿到成图，只要三步

1. 左边直接写，或把已有的 ${TICK}.md${TICK} 拖进来；
2. 右边自动分页，一页就是一张竖版卡片；
3. 点右上角「下载图片…」，拿到一整个 PNG 压缩包。

不用注册、不用上传。文章、图片和排版设置都留在这台电脑里——写作者的草稿不该先经过别人的服务器。

<!-- md2card:break -->

## 02 · 小红书能不能发，看分页好不好看

一页只放一张图，所以分页几乎决定了成品的完成度。这里的规则写得很死：

| 你可能担心的 | 它会怎么做 |
| --- | --- |
| 段落被拦腰截断 | 整段移到下一页，不在句子中间切 |
| 表格断在半行 | 按行续页，并重复表头 |
| 标题孤零零掉在页尾 | H2、H3 各有自己的页尾安全区 |
| 代码块看不全 | 按源码行续页，不裁切 |

尺寸两档：标准发布 1080 × 1440，高清原图 2160 × 2880；换成 2:3 时自动变成 1620 与 3240。

<!-- md2card:break -->

## 03 · 技术内容不该向排版让步

写代码笔记、贴论文片段时，公式和代码往往最先被牺牲。这里它们各有字号和缩放，不必为了塞进一页就把正文一起缩小。

$$
\mathrm{SNR}=10\log_{10}\left(\frac{P_s}{P_n}\right)
$$

行内也照常：${TICK}npx vite build${TICK}、$\alpha=0.05$、还有 English terms，都能和中文排在同一行里。

${FENCE}ts
// 一页 3:4 的卡片，高度是算出来的，不是猜的
const width = 1080;
const height = width * (4 / 3); // 1440
${FENCE}

<!-- md2card:break -->

## 04 · 调好的排版，可以存下来

主题、字号、行距、留白、作者栏、页码位置都在左侧「排版设置」里，改一处右边立刻同步。调好一次，用「导出当前配置」存成一个小文件，换电脑再导回来，一字不差。

> 我的顺序：先定主题和字号，再调留白，最后才碰行距。反着调只会越调越乱。

<!-- md2card:break -->

## 05 · 想看看它被用成什么样

- 小红书：**徐塔迪**，长文拆成卡片，一条笔记九张图；
- 公众号：**徐塔迪**，同一篇稿子换个尺寸继续用；
- 抖音：**徐塔迪**，图文和口播脚本，都从这类笔记里长出来。

如果你也卡在「写完了发不出去」这一步，欢迎来聊。
`;

/** 极简版旧示例（上游原版 + 两次改名的个人版），只用于识别、不再产出。 */
const OLDER_PERSONALIZED_MARKDOWN = LEGACY_STARTER_MARKDOWN.replaceAll('Md2Card', '徐塔迪 MD2CARD');
const PREVIOUS_STARTER_MARKDOWN = LEGACY_STARTER_MARKDOWN.replaceAll('Md2Card', 'XUTadiMD2card');
const KNOWN_BUILT_IN_EXAMPLES = [LEGACY_STARTER_MARKDOWN, OLDER_PERSONALIZED_MARKDOWN, PREVIOUS_STARTER_MARKDOWN, PROMO_V1_MARKDOWN];

/** Upgrade only the untouched built-in example; never rewrite an author's draft. */
export function upgradeStarterMarkdown(markdown: string): string {
  return KNOWN_BUILT_IN_EXAMPLES.includes(markdown) ? STARTER_MARKDOWN : markdown;
}
