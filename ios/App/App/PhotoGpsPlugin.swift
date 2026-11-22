import Foundation
import Capacitor
import Photos
import PhotosUI
import ImageIO
import UniformTypeIdentifiers
import UIKit

@objc(PhotoGpsPlugin)
public class PhotoGpsPlugin: CAPPlugin, CAPBridgedPlugin, PHPickerViewControllerDelegate {
    public let identifier = "PhotoGpsPlugin"
    public let jsName = "PhotoGps"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pickPhotosWithLocation", returnType: CAPPluginReturnPromise)
    ]

    private var activeCall: CAPPluginCall?

    @objc func pickPhotosWithLocation(_ call: CAPPluginCall) {
        let limit = min(max(call.getInt("limit") ?? 50, 1), 60)
        self.activeCall = call

        let presentPicker: () -> Void = { [weak self] in
            DispatchQueue.main.async {
                guard let self = self, let presenter = self.bridge?.viewController else {
                    call.reject("View controller unavailable")
                    self?.activeCall = nil
                    return
                }

                var config = PHPickerConfiguration(photoLibrary: .shared())
                config.filter = .images
                config.selectionLimit = limit
                config.preferredAssetRepresentationMode = .current

                let picker = PHPickerViewController(configuration: config)
                picker.delegate = self
                presenter.present(picker, animated: true)
            }
        }

        let status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        if status == .notDetermined {
            PHPhotoLibrary.requestAuthorization(for: .readWrite) { _ in
                presentPicker()
            }
        } else {
            presentPicker()
        }
    }

    public func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)

        guard let call = self.activeCall else { return }
        self.activeCall = nil

        if results.isEmpty {
            call.resolve(["photos": [], "cancelled": true])
            return
        }

        let group = DispatchGroup()
        let syncQueue = DispatchQueue(label: "com.alltripx.photogps.sync")
        var items: [[String: Any]] = []
        let isoFormatter = ISO8601DateFormatter()

        for (index, result) in results.enumerated() {
            group.enter()

            if let assetId = result.assetIdentifier,
               let asset = PHAsset.fetchAssets(withLocalIdentifiers: [assetId], options: nil).firstObject {
                var lat: Double? = nil
                var lng: Double? = nil
                if let loc = asset.location {
                    let coord = loc.coordinate
                    if CLLocationCoordinate2DIsValid(coord) && (coord.latitude != 0 || coord.longitude != 0) {
                        lat = coord.latitude
                        lng = coord.longitude
                    }
                }

                let resources = PHAssetResource.assetResources(for: asset)
                let fileName = resources.first?.originalFilename ?? "photo_\(index + 1).jpg"
                let dateIso = asset.creationDate.map { isoFormatter.string(from: $0) } ?? ""

                let reqOptions = PHImageRequestOptions()
                reqOptions.deliveryMode = .fastFormat
                reqOptions.resizeMode = .fast
                reqOptions.isNetworkAccessAllowed = true
                reqOptions.isSynchronous = false

                PHImageManager.default().requestImage(
                    for: asset,
                    targetSize: CGSize(width: 220, height: 220),
                    contentMode: .aspectFill,
                    options: reqOptions
                ) { image, info in
                    let isDegraded = (info?[PHImageResultIsDegradedKey] as? Bool) ?? false
                    if isDegraded { return }

                    var thumbDataUrl = ""
                    if let img = image, let jpeg = img.jpegData(compressionQuality: 0.65) {
                        thumbDataUrl = "data:image/jpeg;base64," + jpeg.base64EncodedString()
                    }

                    var entry: [String: Any] = [
                        "fileName": fileName,
                        "dateTaken": dateIso,
                        "thumbnailUrl": thumbDataUrl,
                        "hasGps": (lat != nil && lng != nil),
                        "source": "ios_phasset"
                    ]
                    if let lat = lat, let lng = lng {
                        entry["latitude"] = lat
                        entry["longitude"] = lng
                    }

                    syncQueue.async {
                        items.append(entry)
                        group.leave()
                    }
                }
            } else {
                // Fallback for Limited Library Access: read original image data EXIF via ImageIO
                let provider = result.itemProvider
                let typeId = UTType.image.identifier
                if provider.hasItemConformingToTypeIdentifier(typeId) {
                    provider.loadDataRepresentation(forTypeIdentifier: typeId) { data, _ in
                        var lat: Double? = nil
                        var lng: Double? = nil
                        var dateStr = ""
                        var thumbDataUrl = ""

                        if let data = data {
                            if let src = CGImageSourceCreateWithData(data as CFData, nil),
                               let props = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [CFString: Any] {
                                if let gps = props[kCGImagePropertyGPSDictionary] as? [CFString: Any],
                                   let rawLat = gps[kCGImagePropertyGPSLatitude] as? Double,
                                   let rawLng = gps[kCGImagePropertyGPSLongitude] as? Double {
                                    let latRef = (gps[kCGImagePropertyGPSLatitudeRef] as? String) ?? "N"
                                    let lngRef = (gps[kCGImagePropertyGPSLongitudeRef] as? String) ?? "E"
                                    lat = latRef.uppercased() == "S" ? -abs(rawLat) : abs(rawLat)
                                    lng = lngRef.uppercased() == "W" ? -abs(rawLng) : abs(rawLng)
                                }
                                if let exif = props[kCGImagePropertyExifDictionary] as? [CFString: Any],
                                   let origDate = exif[kCGImagePropertyExifDateTimeOriginal] as? String {
                                    dateStr = origDate
                                }
                            }
                            if let img = UIImage(data: data) {
                                let renderer = UIGraphicsImageRenderer(size: CGSize(width: 180, height: 180))
                                let thumb = renderer.image { _ in img.draw(in: CGRect(x: 0, y: 0, width: 180, height: 180)) }
                                if let jpeg = thumb.jpegData(compressionQuality: 0.6) {
                                    thumbDataUrl = "data:image/jpeg;base64," + jpeg.base64EncodedString()
                                }
                            }
                        }

                        var entry: [String: Any] = [
                            "fileName": provider.suggestedName ?? "photo_\(index + 1).jpg",
                            "dateTaken": dateStr,
                            "thumbnailUrl": thumbDataUrl,
                            "hasGps": (lat != nil && lng != nil),
                            "source": "ios_imageio"
                        ]
                        if let lat = lat, let lng = lng {
                            entry["latitude"] = lat
                            entry["longitude"] = lng
                        }

                        syncQueue.async {
                            items.append(entry)
                            group.leave()
                        }
                    }
                } else {
                    group.leave()
                }
            }
        }

        group.notify(queue: .main) {
            call.resolve([
                "photos": items,
                "cancelled": false
            ])
        }
    }
}

