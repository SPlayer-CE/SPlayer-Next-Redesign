// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "SPlayerMenuBarLyric",
    platforms: [.macOS(.v13)],
    products: [
        .executable(name: "SPlayerMenuBarLyric", targets: ["SPlayerMenuBarLyric"]),
    ],
    targets: [
        .executableTarget(
            name: "SPlayerMenuBarLyric",
            path: "Sources/SPlayerMenuBarLyric",
            swiftSettings: [
                .swiftLanguageMode(.v5),
                .define("DEBUG", .when(configuration: .debug)),
            ]
        ),
    ]
)
