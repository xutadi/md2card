# 第三方声明

## Md2Card

本项目基于 [Haodong Cui 的 Md2Card](https://github.com/haodongcui/md2card)。[LICENSE](./LICENSE) 保留了上游的 MIT 许可及原版权声明。新增的软件代码由有授权权利的一方按相同的 MIT 条款发布。本声明不改授第三方资产或字体，也不额外授予任何名称、标识或商标权。

工作台图标及示例插图来自上游仓库。上游的 favicon、OG 封面与示例 SVG 均保留原文件和原有归属。

## 字体

源码通过 npm 安装字体依赖，不在本分支另行复制字体二进制。SIL Open Font License 1.1 的[官方文本](https://openfontlicense.org/open-font-license-official-text/)以及各字体的原版权声明和保留名称随原始字体分发。

| 字体 | 项目及适用许可 |
| --- | --- |
| Noto Sans SC | [Noto Sans CJK](https://github.com/notofonts/noto-cjk)，通过 [Fontsource 包](https://www.npmjs.com/package/@fontsource-variable/noto-sans-sc) 安装，SIL OFL 1.1。 |
| JetBrains Mono | [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)，通过 [Fontsource 包](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono) 安装，SIL OFL 1.1。 |
| KaTeX 字体 | [KaTeX](https://github.com/KaTeX/KaTeX) 的字体适用 SIL OFL 1.1；KaTeX JavaScript 软件适用其自有的 [MIT LICENSE](https://github.com/KaTeX/KaTeX/blob/v0.16.47/LICENSE)。 |

若再分发构建产物，请随文件附上其原许可证和版权声明，而不是为这些字体改授本项目的 MIT 许可。

## 软件依赖

Preact、KaTeX、PrismJS、remark、unified、html-to-image、fflate 等依赖的实际版本以 [package-lock.json](./package-lock.json) 为准。各依赖继续适用对应发行包中的许可证及版权声明；重新打包时须按这些发行包的条款分发。
