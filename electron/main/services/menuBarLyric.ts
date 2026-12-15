import { app } from "electron";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import type { LyricLine } from "lyric-kit";
import type { Track } from "@shared/types/player";
import type { NowPlayingSnapshot } from "@shared/types/nowPlaying";
import { store } from "@main/store";
import { sendToMain } from "@main/utils/broadcast";
import { isMac } from "@main/utils/config";
import { getLocale } from "@main/utils/i18n";
import { trayLog } from "@main/utils/logger";
import * as nowPlaying from "@main/services/nowPlaying";
import { focusMainWindow } from "@main/window";
import { setTrayMenuBarLyric } from "@main/services/tray";

/** macOS 菜单栏歌词 Helper 子进程 */
let helperProcess: ChildProcessWithoutNullStreams | null = null;
/** nowPlaying 事件订阅句柄 */
let unsubscribers: Array<() => void> = [];
/** 当前播放态，供 playPause 动作切换时判定 */
let lastPlaying = false;
/** 避免应用退出阶段触发误重连 */
let shuttingDown = false;

/** 解析 macOS 菜单栏歌词原生可执行文件路径 */
const resolveHelperBinary = (): string | null => {
  if (app.isPackaged) {
    const packagedPath = join(process.resourcesPath, "bin", "SPlayerMenuBarLyric");
    return existsSync(packagedPath) ? packagedPath : null;
  }
  const appPath = app.getAppPath();
  const candidates = [
    join(appPath, "native/menubar-lyric/.build/release/SPlayerMenuBarLyric"),
    join(appPath, "native/menubar-lyric/.build/debug/SPlayerMenuBarLyric"),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
};

/** 向 Helper 写入单行 JSON 指令 */
const sendLine = (payload: Record<string, unknown>): void => {
  if (!helperProcess || helperProcess.killed || !helperProcess.stdin.writable) return;
  try {
    helperProcess.stdin.write(`${JSON.stringify(payload)}\n`);
  } catch (error) {
    trayLog.warn("[menuBarLyric] 写入 Helper 标准输入失败", error);
  }
};

/** 序列化曲目信息给 Helper */
const serializeTrack = (track: Track | null) => {
  if (!track) return null;
  const artist =
    track.artists
      ?.map((item) => item.name)
      .filter(Boolean)
      .join(" / ") || "";
  return {
    id: track.id,
    title: track.title,
    artist,
    source: track.source,
  };
};

/** 序列化歌词行给 Helper（仅传递有效文本和逐字时间戳） */
const serializeLyrics = (lines: readonly LyricLine[]) =>
  lines.map((line) => ({
    words: line.words.map((word) => ({
      word: word.word,
      startTime: word.startTime,
      endTime: word.endTime,
    })),
    translatedLyric: line.translatedLyric ?? null,
    romanLyric: line.romanLyric ?? null,
    startTime: line.startTime,
    endTime: line.endTime,
    isBG: line.isBG ?? false,
    isDuet: line.isDuet ?? false,
  }));

/** 发送当前菜单栏歌词配置 */
const pushConfig = (): void => {
  const cfg = store.get("menuBarLyric");
  sendLine({
    type: "config",
    config: {
      width: cfg.width,
      autoWidth: cfg.autoWidth,
      fontSize: cfg.fontSize,
      alignment: cfg.alignment,
      iconPosition: cfg.iconPosition,
      wordByWord: cfg.wordByWord,
      showControls: cfg.showControls,
      locale: getLocale(),
    },
  });
};

/** 发送当前歌曲与红心状态 */
const pushTrack = (track: Track | null, liked: boolean): void => {
  const canLike = !!track && track.source === "netease";
  sendLine({
    type: "track",
    track: serializeTrack(track),
    liked,
    canLike,
  });
};

/** 发送当前完整歌词 */
const pushLyrics = (lines: readonly LyricLine[]): void => {
  sendLine({
    type: "lyrics",
    lines: serializeLyrics(lines),
  });
};

/** 发送实时播放进度与状态 */
const pushPlayback = (
  positionMs: number,
  playing: boolean,
  speed: number,
  lyricOffsetMs: number,
): void => {
  lastPlaying = playing;
  sendLine({
    type: "playback",
    positionMs,
    playing,
    speed,
    lyricOffsetMs,
    sendTimestamp: Date.now(),
  });
};

/** 灌入当前 nowPlaying 完整快照 */
const primeSnapshot = (): void => {
  const snap = nowPlaying.snapshot();
  const { liked } = nowPlaying.lightSnapshot();
  pushConfig();
  pushTrack(snap.track, liked);
  pushLyrics(snap.lyric);
  pushPlayback(snap.position, snap.state === "playing", snap.speed, snap.lyricOffsetMs);
};

/** 处理 Helper 回传的交互动作 */
const handleHelperAction = (action: string): void => {
  switch (action) {
    case "prev":
      sendToMain("player:event", { type: "prev" });
      break;
    case "playPause":
      sendToMain("player:event", { type: lastPlaying ? "pause" : "play" });
      break;
    case "next":
      sendToMain("player:event", { type: "next" });
      break;
    case "toggleLike":
      sendToMain("player:event", { type: "toggleLike" });
      break;
    case "focusMain":
      focusMainWindow();
      break;
    case "openSettings":
      focusMainWindow();
      sendToMain("system:openSettings", {
        category: "externalLyric",
        highlight: "menuBarLyric",
      });
      break;
    default:
      break;
  }
};

/** 挂载 nowPlaying 订阅 */
const attachSubscriptions = (): void => {
  if (unsubscribers.length > 0) return;
  unsubscribers = [
    nowPlaying.onTrackChange(({ track }) => {
      const snap = nowPlaying.snapshot();
      const { liked } = nowPlaying.lightSnapshot();
      pushTrack(track, liked);
      pushLyrics(snap.lyric);
    }),
    nowPlaying.onLyricChange((snap: NowPlayingSnapshot) => {
      pushLyrics(snap.lyric);
      pushPlayback(snap.position, snap.state === "playing", snap.speed, snap.lyricOffsetMs);
    }),
    nowPlaying.onPositionSync((data) => {
      const snap = nowPlaying.snapshot();
      pushPlayback(data.position, data.state === "playing", data.speed, snap.lyricOffsetMs);
    }),
    nowPlaying.onLyricOffsetChange((data) => {
      const snap = nowPlaying.snapshot();
      pushPlayback(snap.position, snap.state === "playing", snap.speed, data.offsetMs);
    }),
    nowPlaying.onLikeStateChangeEvent(({ liked }) => {
      const snap = nowPlaying.snapshot();
      pushTrack(snap.track, liked);
    }),
  ];
};

/** 卸载所有 nowPlaying 订阅 */
const detachSubscriptions = (): void => {
  for (const unsub of unsubscribers) {
    try {
      unsub();
    } catch {
      /* ignore */
    }
  }
  unsubscribers = [];
};

/** 启动 macOS 菜单栏歌词 Helper */
const startHelper = (): void => {
  if (!isMac || helperProcess) return;
  const binaryPath = resolveHelperBinary();
  if (!binaryPath) {
    trayLog.warn("[menuBarLyric] 未找到 SPlayerMenuBarLyric 原生可执行文件，跳过启动");
    return;
  }

  const child = spawn(binaryPath, [], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  helperProcess = child;

  const rl = createInterface({ input: child.stdout });
  rl.on("line", (line) => {
    try {
      const msg = JSON.parse(line) as { type?: string; action?: string };
      if (msg.type === "action" && typeof msg.action === "string") {
        handleHelperAction(msg.action);
      }
    } catch {
      /* ignore malformed line */
    }
  });

  child.stderr.on("data", (chunk: Buffer) => {
    const text = chunk.toString().trim();
    if (text) trayLog.warn("[menuBarLyric]", text);
  });

  child.on("exit", (code, signal) => {
    rl.close();
    if (helperProcess === child) {
      helperProcess = null;
      detachSubscriptions();
      setTrayMenuBarLyric(false);
    }
    if (!shuttingDown && code !== 0) {
      trayLog.warn(`[menuBarLyric] Helper 异常退出 code=${code} signal=${signal}`);
    }
  });

  attachSubscriptions();
  primeSnapshot();
  setTrayMenuBarLyric(true);
  trayLog.info("[menuBarLyric] 已启动 macOS 菜单栏歌词 Helper");
};

/** 停止 macOS 菜单栏歌词 Helper */
const stopHelper = (): void => {
  detachSubscriptions();
  setTrayMenuBarLyric(false);
  const child = helperProcess;
  if (!child) return;
  helperProcess = null;
  sendLine({ type: "quit" });
  try {
    child.stdin.end();
  } catch {
    /* ignore */
  }
  const killTimer = setTimeout(() => {
    if (!child.killed) {
      try {
        child.kill();
      } catch {
        /* ignore */
      }
    }
  }, 500);
  child.once("exit", () => clearTimeout(killTimer));
};

/**
 * 初始化 macOS 菜单栏歌词服务（非 macOS 平台为空操作）
 */
export const initMenuBarLyric = (): void => {
  if (!isMac) return;
  shuttingDown = false;
  if (store.get("menuBarLyric.enabled")) {
    startHelper();
  } else {
    setTrayMenuBarLyric(false);
  }
};

/**
 * 根据当前系统配置同步菜单栏歌词开关与外观参数
 */
export const syncMenuBarLyricConfig = (): void => {
  if (!isMac) return;
  const enabled = store.get("menuBarLyric.enabled");
  if (enabled) {
    if (!helperProcess) startHelper();
    else pushConfig();
  } else {
    stopHelper();
  }
};

/**
 * 切换 macOS 菜单栏歌词开关（供托盘菜单调用）
 */
export const toggleMenuBarLyric = (): void => {
  if (!isMac) return;
  const next = !store.get("menuBarLyric.enabled");
  store.set("menuBarLyric.enabled", next);
  syncMenuBarLyricConfig();
  sendToMain("config:externalChange", { key: "menuBarLyric.enabled", value: next });
};

/**
 * 退出前清理 macOS 菜单栏歌词 Helper 进程
 */
export const shutdownMenuBarLyric = (): void => {
  if (!isMac) return;
  shuttingDown = true;
  stopHelper();
};
