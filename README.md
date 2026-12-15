<div align="center">

<img alt="SPlayer Next Redesign logo" width="120" height="120" src="public/icons/favicon.png" />

<h1>SPlayer Next Redesign</h1>

<p>🎵 A modern cross-platform desktop music player featuring dual UI themes, native Folia lyric visualizers, Listen Together rooms, and rich cross-platform lyrics.</p>

<p>An open-source community redesign fork of <a href="https://github.com/SPlayer-Dev/SPlayer-Next">SPlayer-Next</a>.</p>

[![Stars](https://img.shields.io/github/stars/SPlayer-CE/SPlayer-Next-Redesign?style=flat)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/stargazers)
[![Release](https://img.shields.io/github/v/release/SPlayer-CE/SPlayer-Next-Redesign)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/releases)
[![License](https://img.shields.io/github/license/SPlayer-CE/SPlayer-Next-Redesign)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/blob/main/LICENSE)
[![Issues](https://img.shields.io/github/issues/SPlayer-CE/SPlayer-Next-Redesign)](https://github.com/SPlayer-CE/SPlayer-Next-Redesign/issues)

**English** | [简体中文](./README.zh-CN.md)

</div>

---

## Highlights & Features

- ✨ **Liquid Glass & WinAM Dual UI** — Clear optical center with SVG lens refraction, Fresnel rim highlights, draggable glass tab sliders, glass switches/sliders/menus, plus one-click switching between **Liquid Glass** (default Floating layout with Shared Element Transitions) and **WinAM Style** full UI layouts
- 🎆 **Native Folia Lyric Visualizers** — Directly mounts original React 19 / PixiJS / WebGL2 visualizers from `folia-major` with **15 built-in lyric animation modes** (Sonnet, Tempera, Lumiere, Classic, Cadenza, Partita, Fume, Tilt, Claddagh, Monet, Pendolo, Cappella, Hanabi, Nebbia, Still), chorus detection, word segmentation, and a live per-mode **Animation Tuning Drawer**
- 🎨 **Motion Cover & 12 Player Layouts** — **AM-first Motion Cover** enabled by default; supports Classic, Full Cover, Full Lyric, Apple Music, WinAM Style, and 7 Folia-inspired full-player layouts alongside default and floating player bars
- 🎧 **Listen Together & Social** — Built-in Listen Together rooms with synchronized playback & queues, invite links/cards, direct messages, and cross-device playback resume; floats cleanly over the Folia stage with immersive auto-hide while remaining visible on standard layouts
- 🏆 **NCM Toplists** — Integrated NCM curated toplists directly on the Home and Search pages
- 📝 **Rich Cross-Platform Lyrics** — LRC / QRC / YRC / TTML with word-by-word highlighting and translations, supporting Default, AMLL, and Folia engines plus Desktop Lyric, Dynamic Island, Windows Taskbar Lyric, and **macOS Menu Bar Lyric** (native Swift/AppKit, no external API or plugin required)
- 🌐 **Streaming & Local Library** — Subsonic / Navidrome / Jellyfin / Emby multi-server support, local library scanning, metadata & cover editor, and built-in download manager
- ⚡ **High-Performance Native Engine** — Powered by FFmpeg + Rust (`audio-engine`, `media-ctrl`, `taskbar-lyric`, `opencc`, etc.) with real-time FFT spectrum, system media controls (SMTC / MPRIS / Now Playing), Discord RPC, and Last.fm scrobbling

---

## Development

### Requirements

- **Node.js** >= 24.0.0
- **pnpm** >= 12
- **Rust toolchain** (for building Rust native addons)
- **Xcode Command Line Tools** (macOS only, for building `native/menubar-lyric`)

### Native Modules

| Module              | Platform | Description                                                            |
| ------------------- | -------- | ---------------------------------------------------------------------- |
| `audio-engine`      | All      | FFmpeg audio decoding, playback engine, FFT spectrum, cover extraction |
| `audio-capture`     | All      | System audio capture & recognition support                             |
| `media-ctrl`        | All      | System media controls (SMTC / MPRIS / Now Playing) + Discord RPC       |
| `opencc`            | All      | Simplified / Traditional Chinese lyric conversion                      |
| `taskbar-lyric`     | Windows  | Native Windows taskbar lyric rendering                                 |
| `taskbar-thumbnail` | Windows  | Windows taskbar thumbnail playback controls                            |
| `menubar-lyric`     | macOS    | Native Swift/AppKit menu bar word-by-word lyrics & controls            |

`pnpm dev` and `pnpm build` compile the Rust native modules automatically. Set `SKIP_NATIVE_BUILD=true` to skip native builds when iterating on UI code.

### Getting Started

```bash
# Install dependencies
pnpm install

# Start development server + Electron
pnpm dev
```

### Building & Packaging

```bash
pnpm build         # Clean → native addons → typecheck → electron-vite build

pnpm build:win     # Package Windows installer & portable zip
pnpm build:mac     # Package macOS DMG & zip
pnpm build:linux   # Package Linux (AppImage / deb / rpm / tar.gz / pacman)
```

> On macOS, compile the menu bar lyric helper before packaging:
> `swift build --package-path native/menubar-lyric -c release`

### Useful Scripts

```bash
pnpm typecheck     # TypeScript checks for Node & Web targets
pnpm lint          # ESLint
pnpm format        # Prettier
pnpm test          # Run Node & Vitest test suites
```

---

## Acknowledgements

Special thanks to the upstream and open-source projects that inspired and powered **SPlayer Next Redesign**:

- [SPlayer-Next](https://github.com/SPlayer-Dev/SPlayer-Next) — Original upstream desktop music player
- [folia-major](https://github.com/chthollyphile/folia-major) — Original React / PixiJS / WebGL2 lyric visualizers, tuning panels, and player stage inspiration
- [MiaowCham / Splayer-Next](https://github.com/MiaowCham/Splayer-Next) — WinAM Style UI shell and showcase layout reference
- [GeekerKuan / SPlayer-Next (social-together)](https://github.com/GeekerKuan/SPlayer-Next/tree/social-together) — Listen Together rooms, direct messages, and cross-device playback resume design & implementation
- [SPlayer-MenuBar-Lyrics](https://github.com/SPlayer-CE/SPlayer-MenuBar-Lyrics) — Reference implementation for macOS menu bar lyrics
- [Liquid Glass UI](https://liquidglass.onemorethink.dev/) — Optical lens refraction & Liquid Glass component inspiration
- [applemusic-like-lyrics](https://github.com/Steve-xmh/applemusic-like-lyrics) — Apple Music-style lyrics display component library

---

## License

This project is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](https://www.gnu.org/licenses/agpl-3.0.html).

- **Modification & distribution:** any modification or distribution must also be released under **AGPL-3.0**, with the complete source code provided.
- **Derivative works:** must adopt **AGPL-3.0** as well, and retain original license and copyright notices.
- **No warranty:** provided "as is", without warranty of any kind, as described in AGPL-3.0.

## Disclaimer

This project is intended for personal learning and research only, and must not be used for commercial or unlawful purposes. Users are solely responsible for ensuring compliance with relevant laws, regulations, and third-party service terms.
