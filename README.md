# 徐塔迪图文排版工作台 · Md2Card

把一篇中文长文排成一组能连续阅读的图片。粘贴文章、检查分页，再一次下载全部卡片。

[打开工作台](https://xutadi.github.io/md2card/app/) · [在线首页](https://xutadi.github.io/md2card/) · [反馈问题](https://github.com/xutadi/md2card/issues) · [上游项目](https://github.com/haodongcui/md2card)

这是基于 [Haodong Cui 的 Md2Card](https://github.com/haodongcui/md2card) 改编的中文长文排版工作台。本分支提供可以本地构建的源码。上游已经实现 Markdown 解析、自动分页、实时预览、本地图片匹配、公式与表格排版、PNG 生成和 ZIP 下载。本版主要调整了中文长文的编辑、署名和排版复用方式。

## 用一篇文章试试

1. 打开工作台，先用示例文章试排，也可以换成自己的 Markdown 或纯文本。
2. 点「识别小标题」，检查单独成行的编号标题。没识别到的段落，可以把光标放到对应行，手动点「小标题」。
3. 打开「排版设置」。想让读者专注于正文，可试「极简长文」；需要用颜色区分重点，可试「徐塔迪 · 科技信息」。
4. 在「阅读微调」里调整留白、图片宽度、作者栏、头像位置和页码。预览每一页，尤其检查跨页的图片和表格。
5. 点「下载图片…」，通过检查后选「下载 ZIP」。解压后按文件名顺序发布。在支持批量分享图片的浏览器里，也可通过系统分享菜单保存；没有这个选项时用 ZIP 即可。

用下面两行替换示例文章。点「识别小标题」后，第一行会加上 Markdown 标题标记，正文保持原样：

```text
一、让长文更适合手机阅读
同一段内容放到手机上，合适的行距和留白会让阅读轻松很多。
```

## 下次沿用这套排版

打开「排版设置 → 阅读微调 → 配置备份」，选「导出当前配置」。下次在同一位置点「导入配置文件」，选取保存的 JSON 文件。

配置文件可能包含作者名和头像。发给别人前请先检查。排版配置不能代替文章备份，请另外保存原稿和插图。

## 在本机运行与构建

用 Node.js 和 npm 运行。此快照已用 Node.js 26.13.0 与锁定依赖通过构建及 97 项单元测试。

```sh
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

在浏览器打开 [http://127.0.0.1:8000/app/](http://127.0.0.1:8000/app/)。要实时预览代码改动，可运行 `npm exec -- vite --host 127.0.0.1`，打开终端显示的网址并进入 `/app/`。

本分支以 [上游 f672126](https://github.com/haodongcui/md2card/tree/f672126c5caba634244c34aebcd5c83e11f0cc52) 为基础，整理自 2026 年 11 月的首发版本。工作台图标沿用上游版本。仓库的 [release 分支](https://github.com/xutadi/md2card/tree/release) 单独托管已部署站点。

## 反馈与来源

如果碰到标题误判、分页异常或图片导出失败，请在[本仓库的 Issues](https://github.com/xutadi/md2card/issues) 里附上浏览器、设备、复现步骤、期望结果和最短示例。请先删掉真实姓名、私人文章、头像等不便公开的信息。

上游 Md2Card 采用 MIT 许可，原版权及许可文本保留在 [LICENSE](./LICENSE)。本版有权发布的新增软件代码也采用该 MIT 许可。第三方依赖、字体及图像各自适用相应授权，请见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
