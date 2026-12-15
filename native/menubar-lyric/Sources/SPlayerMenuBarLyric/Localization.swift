import Foundation

/// 菜单栏歌词本地化键值
enum L10nKey {
    case previousTrack
    case play
    case pause
    case nextTrack
    case favorite
    case unfavorite
    case favoriteUnavailable
    case openSPlayer
    case lyricSettings
    case noPlayingTrack
    case instrumental
}

/// 轻量化中英双语本地化
enum L10n {
    @MainActor static var locale: String = "zh-CN"

    @MainActor
    static func t(_ key: L10nKey) -> String {
        let isZh = locale.lowercased().hasPrefix("zh")
        switch key {
        case .previousTrack: return isZh ? "上一首" : "Previous Track"
        case .play: return isZh ? "播放" : "Play"
        case .pause: return isZh ? "暂停" : "Pause"
        case .nextTrack: return isZh ? "下一首" : "Next Track"
        case .favorite: return isZh ? "喜欢这首歌" : "Like Track"
        case .unfavorite: return isZh ? "取消喜欢" : "Unlike Track"
        case .favoriteUnavailable: return isZh ? "当前歌曲不支持快捷收藏" : "Quick like unavailable"
        case .openSPlayer: return isZh ? "显示 SPlayer Next Redesign" : "Show SPlayer Next Redesign"
        case .lyricSettings: return isZh ? "歌词设置…" : "Lyric Settings..."
        case .noPlayingTrack: return isZh ? "暂无播放曲目" : "Nothing Playing"
        case .instrumental: return isZh ? "纯音乐，请欣赏" : "Instrumental"
        }
    }
}
