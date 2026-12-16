import AppKit
import Foundation

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuDelegate {
    private let anchor = PositionAnchor()
    private var timeline = LyricTimeline(lines: [])
    private var statusItem: NSStatusItem!
    private let statusMenu = NSMenu()
    private var lyricView: MenuBarLyricView!
    private var statusMenuIsOpen = false
    private var renderTimer: Timer?

    // 当前播放与配置状态
    private var currentTrack: TrackPayload?
    private var playing = false
    private var lyricOffsetMs: Double = 0
    private var liked = false
    private var canLike = false

    private var desiredWidth: CGFloat = 287
    private var autoWidth = false
    private var fontSize: CGFloat = 13
    private var alignment: LyricAlignment = .left
    private var iconPosition: MenuBarIconPosition = .left
    private var wordByWord = true
    private var showControls = true

    private var cachedLineIndex = -2
    private var cachedLineText = ""
    private var cachedWordByWord = false
    private var cachedTimings: [CharacterTiming] = []
    private var lastAutoWidthKey = ""

    private var stdinTask: Task<Void, Never>?
    private var screenObserverTokens: [NSObjectProtocol] = []

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        setupStatusItem()
        observeScreens()
        startReadingStdin()
        syncRenderTimer()
        renderFrame()
    }

    func applicationWillTerminate(_ notification: Notification) {
        stdinTask?.cancel()
        renderTimer?.invalidate()
        for token in screenObserverTokens {
            NotificationCenter.default.removeObserver(token)
        }
    }

    private func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: desiredWidth)
        lyricView = MenuBarLyricView(frame: NSRect(x: 0, y: 0, width: desiredWidth, height: 22))
        lyricView.setIcon(connected: true)
        lyricView.setIconPosition(iconPosition)
        lyricView.setFontSize(fontSize)
        lyricView.setFavorite(favorite: liked, supported: canLike, available: canLike)

        lyricView.onPrevious = { [weak self] in self?.emitAction("prev") }
        lyricView.onTogglePlayback = { [weak self] in self?.emitAction("playPause") }
        lyricView.onNext = { [weak self] in self?.emitAction("next") }
        lyricView.onToggleFavorite = { [weak self] in self?.emitAction("toggleLike") }
        lyricView.onLeftClick = { [weak self] in self?.openStatusMenu() }
        lyricView.onRightClick = { [weak self] in self?.openStatusMenu() }

        statusItem.button?.addSubview(lyricView)
        statusMenu.delegate = self
        rebuildMenu()
        updateStatusItemWidth(for: L10n.t(.noPlayingTrack))
    }

    private func observeScreens() {
        let token = NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.lastAutoWidthKey = ""
                self?.renderFrame()
            }
        }
        screenObserverTokens.append(token)
    }

    private func startReadingStdin() {
        stdinTask = Task.detached(priority: .userInitiated) { [weak self] in
            let decoder = JSONDecoder()
            do {
                for try await line in FileHandle.standardInput.bytes.lines {
                    guard !Task.isCancelled else { break }
                    guard let data = line.data(using: .utf8),
                          let message = try? decoder.decode(IncomingMessage.self, from: data) else {
                        continue
                    }
                    await MainActor.run { [weak self] in
                        self?.handle(message)
                    }
                }
            } catch {
                // 标准输入读取异常时退出，交由主进程按需拉起
            }
            // 标准输入关闭意味着主进程已退出，直接结束 Helper
            await MainActor.run {
                NSApp.terminate(nil)
            }
        }
    }

    private func handle(_ message: IncomingMessage) {
        switch message {
        case .config(let config):
            if let width = config.width {
                desiredWidth = CGFloat(min(max(width, 100), 600))
            }
            if let auto = config.autoWidth {
                autoWidth = auto
            }
            if let size = config.fontSize {
                fontSize = CGFloat(min(max(size, 11), 16))
                lyricView.setFontSize(fontSize)
            }
            if let align = config.alignment {
                alignment = align
            }
            if let iconPos = config.iconPosition {
                iconPosition = iconPos
                lyricView.setIconPosition(iconPos)
            }
            if let wbw = config.wordByWord {
                wordByWord = wbw
            }
            if let controls = config.showControls {
                showControls = controls
            }
            if let locale = config.locale, !locale.isEmpty {
                L10n.locale = locale
                lyricView.applyLocalizedTooltips()
                rebuildMenu()
            }
            lastAutoWidthKey = ""
            renderFrame()

        case .track(let track, let isLiked, let isCanLike):
            currentTrack = track
            liked = isLiked
            canLike = isCanLike
            lyricView.setFavorite(favorite: isLiked, supported: isCanLike, available: isCanLike)
            cachedLineIndex = -2
            lastAutoWidthKey = ""
            if track == nil {
                timeline = LyricTimeline(lines: [])
                anchor.reset()
                playing = false
                lyricView.setPlaying(false)
            }
            rebuildMenu()
            syncRenderTimer()
            renderFrame()

        case .lyrics(let lines):
            timeline = LyricTimeline(lines: lines)
            cachedLineIndex = -2
            lastAutoWidthKey = ""
            renderFrame()

        case .playback(let positionMs, let isPlaying, let speed, let offsetMs, let sendTimestamp):
            playing = isPlaying
            lyricOffsetMs = offsetMs
            anchor.apply(
                position: positionMs,
                playing: isPlaying,
                speed: speed,
                sendTimestamp: sendTimestamp
            )
            lyricView.setPlaying(isPlaying)
            syncRenderTimer()
            renderFrame()

        case .quit:
            NSApp.terminate(nil)
        }
    }

    private func syncRenderTimer() {
        if playing {
            guard renderTimer == nil else { return }
            let timer = Timer(timeInterval: 1.0 / 30.0, repeats: true) { [weak self] _ in
                Task { @MainActor in
                    self?.renderFrame()
                }
            }
            RunLoop.main.add(timer, forMode: .common)
            renderTimer = timer
        } else {
            renderTimer?.invalidate()
            renderTimer = nil
        }
    }

    private func renderFrame() {
        let timeMs = anchor.current() + lyricOffsetMs
        let lineIndex = timeline.index(at: timeMs)

        let displayText: String
        var activeTimings: [CharacterTiming] = []
        var lineStartMs: Double = 0
        var lineEndMs: Double = 0
        var highlight = false

        if let track = currentTrack {
            if timeline.lines.isEmpty {
                displayText = "\(track.title) - \(track.artist)"
            } else if lineIndex >= 0 && lineIndex < timeline.lines.count {
                let line = timeline.lines[lineIndex]
                let raw = line.text.trimmingCharacters(in: .whitespacesAndNewlines)
                displayText = raw.isEmpty ? "···" : raw
                lineStartMs = line.startTime
                lineEndMs = line.endTime
                if cachedLineIndex != lineIndex || cachedLineText != displayText {
                    cachedLineIndex = lineIndex
                    cachedLineText = displayText
                    cachedTimings = LyricHighlight.timings(for: line)
                    cachedWordByWord = !cachedTimings.isEmpty
                }
                if wordByWord && cachedWordByWord {
                    activeTimings = cachedTimings
                    highlight = true
                }
            } else {
                displayText = "\(track.title) - \(track.artist)"
            }
        } else {
            displayText = L10n.t(.noPlayingTrack)
        }

        let controlsVisible = showControls && currentTrack != nil
        lyricView.setControlsVisible(controlsVisible)
        updateStatusItemWidth(for: displayText)
        lyricView.update(
            text: displayText,
            mainLineUTF16: displayText.utf16.count,
            timings: activeTimings,
            timeMs: timeMs,
            highlight: highlight,
            alignment: alignment,
            lineStartMs: lineStartMs,
            lineEndMs: lineEndMs
        )
    }

    private func updateStatusItemWidth(for text: String) {
        let maxAvailable = maxMenuBarWidth()
        let configuredMax = min(desiredWidth, maxAvailable)
        let sig = "\(text)-\(autoWidth)-\(configuredMax)-\(lyricView.layoutSignature)"
        guard sig != lastAutoWidthKey else { return }
        lastAutoWidthKey = sig

        let targetWidth: CGFloat
        if autoWidth {
            targetWidth = lyricView.desiredWidth(for: text, maxWidth: configuredMax)
        } else {
            targetWidth = min(configuredMax, maxAvailable)
        }
        statusItem.length = targetWidth
        lyricView.frame = NSRect(x: 0, y: 0, width: targetWidth, height: 22)
        statusItem.button?.frame = NSRect(x: 0, y: 0, width: targetWidth, height: 22)
    }

    /// 计算当前屏幕菜单栏可用最大宽度，避开刘海与右侧系统状态图标
    private func maxMenuBarWidth() -> CGFloat {
        guard let screen = statusItem.button?.window?.screen ?? NSScreen.main else {
            return 600
        }
        let frame = screen.frame
        if let leftArea = screen.auxiliaryTopLeftArea,
           let rightArea = screen.auxiliaryTopRightArea {
            let safeRight = min(rightArea.width, frame.width * 0.45)
            return max(120, min(600, max(leftArea.width, safeRight) - 180))
        }
        return max(160, min(600, frame.width * 0.42))
    }

    private func openStatusMenu() {
        guard !statusMenuIsOpen else { return }
        rebuildMenu()
        statusItem.menu = statusMenu
        statusItem.button?.performClick(nil)
    }

    func menuWillOpen(_ menu: NSMenu) {
        statusMenuIsOpen = true
    }

    func menuDidClose(_ menu: NSMenu) {
        statusMenuIsOpen = false
        statusItem.menu = nil
    }

    private func rebuildMenu() {
        statusMenu.removeAllItems()
        if let track = currentTrack {
            let titleItem = NSMenuItem(
                title: "\(track.title) — \(track.artist)",
                action: #selector(onOpenMain),
                keyEquivalent: ""
            )
            titleItem.target = self
            statusMenu.addItem(titleItem)
            statusMenu.addItem(.separator())
        }

        let prevItem = NSMenuItem(title: L10n.t(.previousTrack), action: #selector(onPrev), keyEquivalent: "")
        prevItem.target = self
        statusMenu.addItem(prevItem)

        let playItem = NSMenuItem(
            title: L10n.t(playing ? .pause : .play),
            action: #selector(onPlayPause),
            keyEquivalent: ""
        )
        playItem.target = self
        statusMenu.addItem(playItem)

        let nextItem = NSMenuItem(title: L10n.t(.nextTrack), action: #selector(onNext), keyEquivalent: "")
        nextItem.target = self
        statusMenu.addItem(nextItem)

        statusMenu.addItem(.separator())

        let showItem = NSMenuItem(title: L10n.t(.openSPlayer), action: #selector(onOpenMain), keyEquivalent: "")
        showItem.target = self
        statusMenu.addItem(showItem)

        let settingsItem = NSMenuItem(title: L10n.t(.lyricSettings), action: #selector(onOpenSettings), keyEquivalent: ",")
        settingsItem.target = self
        statusMenu.addItem(settingsItem)
    }

    @objc private func onPrev() { emitAction("prev") }
    @objc private func onPlayPause() { emitAction("playPause") }
    @objc private func onNext() { emitAction("next") }
    @objc private func onOpenMain() { emitAction("focusMain") }
    @objc private func onOpenSettings() { emitAction("openSettings") }

    private func emitAction(_ action: String) {
        let payload = "{\"type\":\"action\",\"action\":\"\(action)\"}\n"
        if let data = payload.data(using: .utf8) {
            FileHandle.standardOutput.write(data)
        }
    }
}
