import Foundation

/// 菜单栏歌词水平对齐方式
enum LyricAlignment: String, Decodable, Equatable {
    case left
    case center
    case right
}

/// 菜单栏歌词音乐图标位置
enum MenuBarIconPosition: String, Decodable, Equatable {
    case left
    case right
    case hidden
}

/// 逐字歌词中的单个词块（时间单位为毫秒）
struct LyricWord: Decodable, Equatable {
    let word: String
    let startTime: Double
    let endTime: Double
}

/// 歌词行（时间单位为毫秒）
struct LyricLine: Decodable, Equatable {
    let words: [LyricWord]
    let translatedLyric: String?
    let romanLyric: String?
    let startTime: Double
    let endTime: Double
    let isBG: Bool?
    let isDuet: Bool?

    var text: String {
        words.map(\.word).joined()
    }

    var isBackground: Bool {
        isBG ?? false
    }
}

/// 主进程传入的曲目信息
struct TrackPayload: Decodable, Equatable {
    let id: String
    let title: String
    let artist: String
    let source: String?
}

/// 主进程传入的菜单栏歌词配置
struct ConfigPayload: Decodable, Equatable {
    let width: Double?
    let autoWidth: Bool?
    let fontSize: Double?
    let alignment: LyricAlignment?
    let iconPosition: MenuBarIconPosition?
    let wordByWord: Bool?
    let showControls: Bool?
    let locale: String?
}

/// 主进程 -> Helper 的标准输入消息（JSON Lines）
enum IncomingMessage: Decodable {
    case config(ConfigPayload)
    case track(track: TrackPayload?, liked: Bool, canLike: Bool)
    case lyrics(lines: [LyricLine])
    case playback(positionMs: Double, playing: Bool, speed: Double, lyricOffsetMs: Double, sendTimestamp: Double?)
    case quit

    private enum CodingKeys: String, CodingKey {
        case type
        case config
        case track
        case liked
        case canLike
        case lines
        case positionMs
        case playing
        case speed
        case lyricOffsetMs
        case sendTimestamp
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let type = try container.decode(String.self, forKey: .type)
        switch type {
        case "config":
            let config = try container.decode(ConfigPayload.self, forKey: .config)
            self = .config(config)
        case "track":
            let track = try container.decodeIfPresent(TrackPayload.self, forKey: .track)
            let liked = try container.decodeIfPresent(Bool.self, forKey: .liked) ?? false
            let canLike = try container.decodeIfPresent(Bool.self, forKey: .canLike) ?? false
            self = .track(track: track, liked: liked, canLike: canLike)
        case "lyrics":
            let lines = try container.decode([LyricLine].self, forKey: .lines)
            self = .lyrics(lines: lines)
        case "playback":
            let positionMs = try container.decode(Double.self, forKey: .positionMs)
            let playing = try container.decode(Bool.self, forKey: .playing)
            let speed = try container.decodeIfPresent(Double.self, forKey: .speed) ?? 1.0
            let lyricOffsetMs = try container.decodeIfPresent(Double.self, forKey: .lyricOffsetMs) ?? 0
            let sendTimestamp = try container.decodeIfPresent(Double.self, forKey: .sendTimestamp)
            self = .playback(
                positionMs: positionMs,
                playing: playing,
                speed: speed,
                lyricOffsetMs: lyricOffsetMs,
                sendTimestamp: sendTimestamp
            )
        case "quit":
            self = .quit
        default:
            throw DecodingError.dataCorruptedError(
                forKey: .type,
                in: container,
                debugDescription: "Unknown message type: \(type)"
            )
        }
    }
}
