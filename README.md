# 尺素 · 写给远方

在开罗读一封信，在京都借一句诗，写给想念的人，也写给过去、此刻或未来的自己。

![尺素书桌首页，月光下的纸船与来自四座城市的水彩信笺](docs/screenshots/desk.jpg)

- **读信与诗**　沿地图读六大洲的 12 封来信，翻阅 13 种语言的 24 则诗选，从泥板到纸笺追溯书写的故事。
- **亲笔写信**　挑一张信笺，选字形与墨色。可以横排、竖排、从右向左书写，也可以直接手写。
- **留给时间**　草稿自动保存。写给未来的信，到了约定的日子才能拆开。写给远方的信，可以导出为 PNG 或打印后亲手寄出。

## 网页预览

在手机上点开地图里的开罗，拆一封阿拉伯语来信，再去世界诗笺里读一首诗。

<p align="center">
  <a href="docs/screenshots/atlas.jpg"><img src="docs/screenshots/atlas.jpg" width="32%" alt="手机端书信地图，选中埃及开罗"></a>
  <a href="docs/screenshots/cairo.jpg"><img src="docs/screenshots/cairo.jpg" width="32%" alt="开罗来信《一只没放糖的杯子》，阿拉伯语原文与中文译文"></a>
  <a href="docs/screenshots/poems.jpg"><img src="docs/screenshots/poems.jpg" width="32%" alt="手机端世界诗笺，按语言或心情选诗"></a>
</p>

回到书桌，选一张山水笺，用靛青色的墨写给一年后的自己。

![写信界面，示例信件选用山水信纸和靛青墨色，约定一年后启封](docs/screenshots/writing.jpg)

## 开发指南

项目使用 React、TypeScript 和 Vinext，后端运行在 Cloudflare Workers 上，通过 Drizzle 访问 D1。

[本地运行与测试](docs/development.md) · [世界诗笺](app/anthology.ts) · [远方来信](app/places.ts)
