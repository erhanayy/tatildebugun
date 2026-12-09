import Foundation
import AVFoundation
import CoreGraphics
import ImageIO

guard CommandLine.arguments.count >= 5 else {
    fputs("Usage: encode_mp4 <frames_dir> <audio_wav_path> <output_mp4_path> <fps>\n", stderr)
    exit(1)
}

let framesDir = CommandLine.arguments[1]
let audioPath = CommandLine.arguments[2]
let outputPath = CommandLine.arguments[3]
let fps = Int32(CommandLine.arguments[4]) ?? 30

let fm = FileManager.default
let rawFiles = try fm.contentsOfDirectory(atPath: framesDir)
let frameFiles = rawFiles.filter { $0.hasSuffix(".png") }.sorted()

guard !frameFiles.isEmpty else {
    fputs("No PNG frames found in \(framesDir)\n", stderr)
    exit(1)
}

let firstUrl = URL(fileURLWithPath: framesDir).appendingPathComponent(frameFiles[0])
guard let firstSource = CGImageSourceCreateWithURL(firstUrl as CFURL, nil),
      let firstImage = CGImageSourceCreateImageAtIndex(firstSource, 0, nil) else {
    fputs("Failed to read first frame\n", stderr)
    exit(1)
}

let width = firstImage.width
let height = firstImage.height
print("Encoding \(frameFiles.count) frames at \(width)x\(height) @ \(fps)fps...")

let tempVideoPath = outputPath + ".video-only.mp4"
for path in [tempVideoPath, outputPath] {
    if fm.fileExists(atPath: path) {
        try fm.removeItem(atPath: path)
    }
}

let tempVideoUrl = URL(fileURLWithPath: tempVideoPath)
let writer = try AVAssetWriter(outputURL: tempVideoUrl, fileType: .mp4)

let videoSettings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 8_000_000,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        AVVideoMaxKeyFrameIntervalKey: fps * 2
    ]
]

let videoInput = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
videoInput.expectsMediaDataInRealTime = false

let pixelAttrs: [String: Any] = [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height
]

let adaptor = AVAssetWriterInputPixelBufferAdaptor(
    assetWriterInput: videoInput,
    sourcePixelBufferAttributes: pixelAttrs
)

writer.add(videoInput)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let colorSpace = CGColorSpaceCreateDeviceRGB()

for (index, fileName) in frameFiles.enumerated() {
    while !videoInput.isReadyForMoreMediaData {
        Thread.sleep(forTimeInterval: 0.005)
    }

    let frameUrl = URL(fileURLWithPath: framesDir).appendingPathComponent(fileName)
    guard let src = CGImageSourceCreateWithURL(frameUrl as CFURL, nil),
          let cgImg = CGImageSourceCreateImageAtIndex(src, 0, nil) else {
        fputs("Failed to load frame \(fileName)\n", stderr)
        exit(1)
    }

    var pbOpt: CVPixelBuffer?
    guard let pool = adaptor.pixelBufferPool else {
        fputs("Pixel buffer pool unavailable\n", stderr)
        exit(1)
    }
    let status = CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, pool, &pbOpt)
    guard status == kCVReturnSuccess, let pixelBuffer = pbOpt else {
        fputs("Failed to create pixel buffer\n", stderr)
        exit(1)
    }

    CVPixelBufferLockBaseAddress(pixelBuffer, [])
    if let data = CVPixelBufferGetBaseAddress(pixelBuffer) {
        let bitmapInfo = CGImageAlphaInfo.noneSkipFirst.rawValue
        if let ctx = CGContext(
            data: data,
            width: width,
            height: height,
            bitsPerComponent: 8,
            bytesPerRow: CVPixelBufferGetBytesPerRow(pixelBuffer),
            space: colorSpace,
            bitmapInfo: bitmapInfo
        ) {
            ctx.draw(cgImg, in: CGRect(x: 0, y: 0, width: width, height: height))
        }
    }
    CVPixelBufferUnlockBaseAddress(pixelBuffer, [])

    let pts = CMTime(value: CMTimeValue(index), timescale: fps)
    if !adaptor.append(pixelBuffer, withPresentationTime: pts) {
        fputs("Failed to append frame \(index): \(writer.error?.localizedDescription ?? "unknown")\n", stderr)
        exit(1)
    }
}

videoInput.markAsFinished()
let finishSem = DispatchSemaphore(value: 0)
writer.finishWriting {
    finishSem.signal()
}
finishSem.wait()

guard writer.status == .completed else {
    fputs("Writer failed: \(writer.error?.localizedDescription ?? "unknown")\n", stderr)
    exit(1)
}

// Merge with audio WAV -> AAC into final fast-start MP4
let hasAudio = fm.fileExists(atPath: audioPath)
if !hasAudio {
    try fm.moveItem(atPath: tempVideoPath, toPath: outputPath)
    print("Done (video only): \(outputPath)")
    exit(0)
}

let composition = AVMutableComposition()
let videoAsset = AVURLAsset(url: tempVideoUrl)
let audioAsset = AVURLAsset(url: URL(fileURLWithPath: audioPath))

let loadSem = DispatchSemaphore(value: 0)
var exportSuccess = false
var exportErrMsg = ""

Task {
    do {
        let videoDuration = try await videoAsset.load(.duration)
        let vTracks = try await videoAsset.loadTracks(withMediaType: .video)
        if let vTrack = vTracks.first,
           let compV = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid) {
            try compV.insertTimeRange(CMTimeRange(start: .zero, duration: videoDuration), of: vTrack, at: .zero)
        }

        let aTracks = try await audioAsset.loadTracks(withMediaType: .audio)
        if let aTrack = aTracks.first,
           let compA = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) {
            let audioDuration = try await audioAsset.load(.duration)
            let targetDuration = CMTimeMinimum(videoDuration, audioDuration)
            try compA.insertTimeRange(CMTimeRange(start: .zero, duration: targetDuration), of: aTrack, at: .zero)
        }

        guard let exporter = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetHighestQuality) else {
            exportErrMsg = "Could not create AVAssetExportSession"
            loadSem.signal()
            return
        }
        exporter.outputURL = URL(fileURLWithPath: outputPath)
        exporter.outputFileType = .mp4
        exporter.shouldOptimizeForNetworkUse = true

        await exporter.export()
        if exporter.status == .completed {
            exportSuccess = true
        } else {
            exportErrMsg = exporter.error?.localizedDescription ?? "Export failed with status \(exporter.status.rawValue)"
        }
    } catch {
        exportErrMsg = error.localizedDescription
    }
    loadSem.signal()
}

loadSem.wait()
try? fm.removeItem(atPath: tempVideoPath)

if !exportSuccess {
    fputs("Audio mux export failed: \(exportErrMsg)\n", stderr)
    exit(1)
}

print("MP4 ready: \(outputPath)")

