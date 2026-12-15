# 奶娃脆捏捏 · Naiwa Crispy Squishy

**中文** | [English](#english)

## 项目简介

一个纯前端的手感解压小玩具：在网页里按住、揉捏、猛戳一只「奶娃」，听着脆壳咔嚓作响，看裂纹一点点爬上糖衣，直到把脆皮捏碎后再重新裹一层。零构建、零依赖，打开 `index.html` 就能玩。

形象与语音素材来自 [奶娃hub](https://nai-hub.com)（lin-alg/NaiLoong）。

## 预览

![桌面端](docs/screenshots/desktop.png)

![移动端](docs/screenshots/mobile.png)

## 功能

- **弹簧形变捏捏**：按住揉捏（pointerdown + pointermove 追踪）产生真实的挤压回弹，支持「Q弹回弹」与「慢回弹」两种手感。
- **脆壳完整度系统**：每次捏都会扣减脆壳完整度，越碎越响；归零后可点「重新裹脆皮」或按 `R` 复原。
- **程序化裂纹**：捏碎时由 SVG 在糖衣表面动态生成裂纹，并叠加按压凹陷高光。
- **脆壳 ASMR 音效**：`audio.js` 用 Web Audio API 实时合成脆裂噪声，不依赖音频文件，随力度变化。
- **奶娃语音彩蛋**：内置 6 段奶娃hub 官方语音（嘟噗、嘎脚塞、咳哈哈哈哈等），拼手速连捏时随机触发。
- **4 种脆皮口味**：焦糖脆、薄荷冰、草莓糖、黑巧脆，各有一套碎屑配色与拟声词。
- **3 种形象**：经典奶娃、活蹦奶娃（雪碧图逐帧动画：待机 / 欢呼 / 害怕）、圆润奶蛋。
- **粒子与拟声反馈**：Canvas 渲染飞溅碎屑与「咔嚓!」「酥脆~」等飘字，连捏计数与连击徽章实时更新。
- **本地持久化**：累计捏捏次数写入 `localStorage`，刷新不清零。
- **键鼠双端**：空格键可捏，`R` 重新裹脆皮，移动端适配触摸操作与响应式布局。

## 快速开始

项目是纯静态站点，不需要安装依赖或构建：

```bash
# 方式一：任选静态服务器
python -m http.server 4173

# 方式二：直接用浏览器打开 index.html
```

随后访问 `http://localhost:4173` 即可。首次点击（捏一下）后浏览器才会授权播放音频，这是浏览器的自动播放策略限制。

## 目录结构

```
nailon/
├── index.html            # 页面结构与全部 UI 控件
├── style.css             # 布局、口味主题色、动画与响应式样式
├── app.js                # 捏捏交互、弹簧形变、裂纹、粒子、语音调度
├── audio.js              # Web Audio 脆裂音效合成 + 语音播放引擎
├── assets/
│   ├── img/
│   │   ├── naiwa.png         # 经典奶娃形象
│   │   ├── naidan.png        # 圆润奶蛋形象
│   │   └── naifrog-sheet.webp # 活蹦奶娃雪碧图
│   └── audio/                # 6 段奶娃hub 官方语音
└── docs/screenshots/     # README 预览截图
```

## License

MIT

---

<a id="english"></a>

# Naiwa Crispy Squishy

## Overview

A build-free, dependency-free front-end fidget toy: press, knead, and poke a "Naiwa" squishy in the browser, hear its crispy shell crunch, watch cracks spread across the glaze, and re-glaze it once the coating is shattered. Just open `index.html` and play.

Character and voice assets come from [奶娃hub](https://nai-hub.com) (lin-alg/NaiLoong).

## Preview

![Desktop](docs/screenshots/desktop.png)

![Mobile](docs/screenshots/mobile.png)

## Features

- **Spring-deformed squish**: press-and-knead via pointerdown + pointermove with real squash-and-rebound, in two feel modes — bouncy and slow-rebound.
- **Shell integrity system**: every squish drains the crispy shell meter; the emptier it gets, the louder the crunch. Restore it with the re-glaze button or the `R` key.
- **Procedural cracks**: the shell generates SVG cracks on impact and adds a press dent highlight.
- **Crispy ASMR audio**: `audio.js` synthesizes the crunch in real time with the Web Audio API — no audio files needed, and it scales with press force.
- **Naiwa voice easter eggs**: six official 奶娃hub voice clips (嘟噗, 嘎脚塞, 咳哈哈哈哈, …) fire at random during fast combos.
- **4 crispy flavors**: caramel, mint, strawberry and dark chocolate, each with its own crumb palette and onomatopoeia.
- **3 skins**: classic Naiwa, animated Naiwa (sprite-sheet frames for idle / cheer / fear), and round Naidan.
- **Particles and onomatopoeia**: a canvas renders flying crumbs and floating "咔嚓!" / "酥脆~" labels, plus live squish count and combo badge.
- **Local persistence**: the lifetime squish count is stored in `localStorage`.
- **Keyboard and touch**: space to squish, `R` to re-glaze, touch-friendly responsive layout on mobile.

## Quick start

It is a plain static site — no install, no build:

```bash
# Option 1: any static server
python -m http.server 4173

# Option 2: just open index.html in a browser
```

Then visit `http://localhost:4173`. The browser unlocks audio playback only after the first click (autoplay policy).

## Project structure

```
nailon/
├── index.html            # markup and all UI controls
├── style.css             # layout, flavor themes, animations, responsive rules
├── app.js                # squish interaction, spring deform, cracks, particles, voice scheduling
├── audio.js              # Web Audio crunch synthesis + voice playback engine
├── assets/
│   ├── img/
│   │   ├── naiwa.png         # classic Naiwa skin
│   │   ├── naidan.png        # round Naidan skin
│   │   └── naifrog-sheet.webp # animated Naiwa sprite sheet
│   └── audio/                # six official 奶娃hub voice clips
└── docs/screenshots/     # README preview screenshots
```

## License

MIT
