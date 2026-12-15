<div align="center">

<img alt="SPlayer Next Redesign logo" width="120" height="120" src="public/icons/favicon.png" />

<h1>SPlayer Next Redesign</h1>

<p>🎵 面向现代桌面的跨平台音乐播放器，融合多元视觉界面、原生 Folia 歌词动画、一起听房间与全平台歌词体验</p>

<p>基于「<a href="https://github.com/SPlayer-Dev/SPlayer-Next">SPlayer-Next</a>」的开源社区重制二改版本</p>

[![Stars](https://img.shields.io/github/stars/SPlayer-CE/SPlayer-Next-Redesign?style=flat)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/stargazers)
[![Release](https://img.shields.io/github/v/release/SPlayer-CE/SPlayer-Next-Redesign)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/releases)
[![License](https://img.shields.io/github/license/SPlayer-CE/SPlayer-Next-Redesign)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/blob/main/LICENSE)
[![Issues](https://img.shields.io/github/issues/SPlayer-CE/SPlayer-Next-Redesign)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/issues)

[English](./README.md) | **简体中文**

</div>

---

## 核心特性

- ✨ **Liquid Glass 光学界面与双 UI 切换** —— 清澈中心透视配合圆弧倒角 SVG 透镜折射、菲涅尔微高光边缘、可拖拽液态玻璃标签滑块与玻璃控件；默认启用 **灵动悬浮布局** 与 **共享元素过渡**，并支持在设置中一键切换 **WinAM 风格**
- 🎆 **原版 Folia 歌词动画引擎** —— 直接移植挂载 `folia-major` 原版 React 19 / PixiJS / WebGL2 渲染器，完整提供 **15 种歌词动画模式**（商籁、凝彩、绘光、流光、心象、云阶、浮名、倾诉、回环、莫奈、时计、群唱、花火、雾笺、静止），支持自动分词、副歌检测与各模式专属 **实时动画微调面板**
- 🎨 **动态封面与 12 种播放器布局** —— 默认开启 **AM 优先动态封面**；支持 Classic、Full Cover、Full Lyric、Apple Music、WinAM 风格及 7 种 Folia 风格全屏布局，以及默认/悬浮底部播放栏
- 🎧 **一起听与社交互动** —— 内置一起听房间（进度与歌单实时同步）、私信/邀请卡片及跨端续播；在 Folia 全屏舞台下以顶部悬浮层呈现并随沉浸状态自动隐藏，其他布局保持常显
- 🏆 **NCM 歌曲榜单** —— 首页与搜索页内置 NCM 热门榜单，随时发现流行曲目
- 📝 **全平台歌词矩阵** —— 支持 LRC / QRC / YRC / TTML 逐字高亮与翻译，内置默认、AMLL 与 Folia 三大歌词引擎，覆盖桌面歌词、灵动岛歌词、Windows 原生任务栏歌词，以及 **macOS 专属原生菜单栏歌词**（Swift/AppKit 驱动，无需额外开启外部 API 或插件）
- 🌐 **流媒体与本地曲库** —— 支持 Subsonic / Navidrome / Jellyfin / Emby 多服务器连接、本地音乐扫描、标签与封面编辑及内置下载管理
- ⚡ **高性能原生音频引擎** —— 基于 FFmpeg + Rust 原生模块，支持实时 FFT 频谱、系统媒体控制（SMTC / MPRIS / Now Playing）、Discord RPC 与 Last.fm 打卡

---

## 开发指南

### 环境要求

- **Node.js** >= 24.0.0
- **pnpm** >= 12
- **Rust 工具链**（构建原生模块所需）
- **Xcode Command Line Tools**（仅 macOS 构建 `native/menubar-lyric` 所需）

### 原生模块

| 模块                | 适用平台 | 说明                                                     |
| ------------------- | -------- | -------------------------------------------------------- |
| `audio-engine`      | 全平台   | FFmpeg 音频解码、播放控制、FFT 频谱、封面提取            |
| `audio-capture`     | 全平台   | 系统音频采集与听歌识曲支持                               |
| `media-ctrl`        | 全平台   | 系统媒体控制（SMTC / MPRIS / Now Playing）与 Discord RPC |
| `opencc`            | 全平台   | 歌词简繁转换                                             |
| `taskbar-lyric`     | Windows  | Windows 原生任务栏歌词渲染                               |
| `taskbar-thumbnail` | Windows  | Windows 任务栏缩略图播放控制                             |
| `menubar-lyric`     | macOS    | Swift/AppKit 原生菜单栏逐字扫光歌词、红心收藏与播放控制  |

执行 `pnpm dev` 与 `pnpm build` 时会自动编译 Rust 原生模块；若仅进行 UI 调试，可设置 `SKIP_NATIVE_BUILD=true` 跳过编译。

### 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发环境（debug 原生模块 + Electron）
pnpm dev
```

### 构建与打包

```bash
pnpm build         # 完整构建：清理 → 原生模块 → 类型检查 → electron-vite 构建

pnpm build:win     # 打包 Windows 安装包与便携版
pnpm build:mac     # 打包 macOS DMG 与 ZIP
pnpm build:linux   # 打包 Linux（AppImage / deb / rpm / tar.gz / pacman）
```

> 在 macOS 打包前，请先构建菜单栏歌词辅助进程：
> `swift build --package-path native/menubar-lyric -c release`

### 常用脚本

```bash
pnpm typecheck     # Node 与 Web 双端 TypeScript 类型检查
pnpm lint          # ESLint 检查
pnpm format        # Prettier 格式化
pnpm test          # 运行 Node 与 Vitest 测试套件
```

---

## 致谢

特别感谢以下为 **SPlayer Next Redesign** 提供基础与灵感的开源项目：

- [SPlayer-Next](https://github.com/SPlayer-Dev/SPlayer-Next) —— 原版上游桌面音乐播放器
- [folia-major](https://github.com/chthollyphile/folia-major) —— 原版 React / PixiJS / WebGL2 歌词动画引擎、微调面板与播放舞台灵感
- [MiaowCham / Splayer-Next](https://github.com/MiaowCham/Splayer-Next) —— WinAM 风格界面与首页展示布局参考
- [GeekerKuan / SPlayer-Next (social-together)](https://github.com/GeekerKuan/SPlayer-Next/tree/social-together) —— 一起听房间、私信与跨端续播思路及核心实现
- [SPlayer-MenuBar-Lyrics](https://github.com/SPlayer-CE/SPlayer-MenuBar-Lyrics) —— macOS 菜单栏歌词参考实现
- [Liquid Glass UI](https://liquidglass.onemorethink.dev/) —— 光学透镜折射与液态玻璃组件设计参考
- [applemusic-like-lyrics](https://github.com/Steve-xmh/applemusic-like-lyrics) —— 类 Apple Music 歌词显示组件库

---

## 开源许可

本项目基于 [GNU Affero General Public License v3.0 (AGPL-3.0)](https://www.gnu.org/licenses/agpl-3.0.html) 许可开源。

- **修改与分发：** 任何修改或分发都必须同样基于 **AGPL-3.0**，并一并提供完整源代码。
- **派生作品：** 必须同样采用 **AGPL-3.0**，并在适当位置保留原作者及本项目的许可与版权信息。
- **免责：** 本软件按「现状」提供，不附带任何形式的担保，详见 AGPL-3.0。

## 免责声明

本项目仅供个人学习与研究使用，禁止用于商业及非法用途。部分功能依赖第三方接口，使用者须自行确保其使用符合相关法律法规及服务协议。对于因使用本项目而产生的任何直接或间接后果，作者不承担任何责任。
