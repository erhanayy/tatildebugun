package com.alltripx.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;

import androidx.activity.result.ActivityResult;
import androidx.exifinterface.media.ExifInterface;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "PhotoGps")
public class PhotoGpsPlugin extends Plugin {

    private static final long MAX_TEMP_FILE_BYTES = 35L * 1024L * 1024L;
    private static final long MAX_RAW_BRIDGE_BYTES = 12L * 1024L * 1024L;
    private static final int MAX_RAW_FALLBACK_PHOTOS = 10;

    @PluginMethod
    public void pickPhotosWithLocation(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("image/*");
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

        // Open directly in ExternalStorageProvider (DCIM/Camera) so Android does NOT redact EXIF GPS
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                Uri dcimCameraUri = Uri.parse(
                        "content://com.android.externalstorage.documents/document/primary%3ADCIM%2FCamera"
                );
                intent.putExtra(DocumentsContract.EXTRA_INITIAL_URI, dcimCameraUri);
            } catch (Exception ignored) {
                // Fallback to default picker directory
            }
        }

        startActivityForResult(call, intent, "handlePhotoPickResult");
    }

    @ActivityCallback
    private void handlePhotoPickResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("photos", new JSArray());
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        int limit = Math.min(Math.max(call.getInt("limit", 50), 1), 60);
        Intent data = result.getData();
        List<Uri> uris = new ArrayList<>();

        ClipData clipData = data.getClipData();
        if (clipData != null) {
            int count = Math.min(clipData.getItemCount(), limit);
            for (int i = 0; i < count; i++) {
                Uri uri = clipData.getItemAt(i).getUri();
                if (uri != null) uris.add(uri);
            }
        } else if (data.getData() != null) {
            uris.add(data.getData());
        }

        ContentResolver resolver = getContext().getContentResolver();
        JSArray photos = new JSArray();
        int rawFallbackAttached = 0;

        for (int idx = 0; idx < uris.size(); idx++) {
            Uri uri = uris.get(idx);
            boolean allowRawFallback = rawFallbackAttached < MAX_RAW_FALLBACK_PHOTOS;
            JSObject item = extractPhotoMetadata(resolver, uri, idx + 1, allowRawFallback);
            if (item.has("rawBase64")) {
                rawFallbackAttached++;
            }
            photos.put(item);
        }

        JSObject ret = new JSObject();
        ret.put("photos", photos);
        ret.put("cancelled", false);
        call.resolve(ret);
    }

    private static class ExifResult {
        boolean hasGps = false;
        double latitude = 0.0;
        double longitude = 0.0;
        String dateTaken = "";
        String cameraModel = "";
        String readPath = "none";
    }

    private JSObject extractPhotoMetadata(
            ContentResolver resolver,
            Uri uri,
            int index,
            boolean allowRawFallback
    ) {
        JSObject obj = new JSObject();
        String fileName = queryDisplayName(resolver, uri, "photo_" + index + ".jpg");
        String authority = uri.getAuthority() != null ? uri.getAuthority() : "unknown";
        String mimeType = resolver.getType(uri);
        if (mimeType == null || mimeType.isEmpty()) {
            mimeType = "image/unknown";
        }

        obj.put("fileName", fileName);
        obj.put("source", "android_exif");
        obj.put("uriAuthority", authority);
        obj.put("mimeType", mimeType);

        List<Uri> candidateUris = buildCandidateUris(uri, authority);
        ExifResult best = new ExifResult();

        // Layer 1: Seekable ParcelFileDescriptor (supports JPEG, HEIC, HEIF, DNG, WebP)
        for (Uri candidate : candidateUris) {
            ExifResult res = tryReadWithFileDescriptor(resolver, candidate);
            mergeMetadata(best, res);
            if (best.hasGps) {
                best.readPath = "pfd_exif";
                break;
            }
        }

        // Layer 2: Temp cache file copy (100% seekable even for non-seekable document/cloud streams)
        byte[] cachedBytesForJsFallback = null;
        if (!best.hasGps) {
            for (Uri candidate : candidateUris) {
                File tempFile = null;
                try {
                    tempFile = copyToTempCacheFile(resolver, candidate, index);
                    if (tempFile != null && tempFile.length() > 0) {
                        ExifResult res = tryReadWithFile(tempFile);
                        mergeMetadata(best, res);
                        if (best.hasGps) {
                            best.readPath = "temp_file_exif";
                            break;
                        }
                        // Layer 3 preparation: preserve raw bytes for JS ExifReader (Samsung Motion Photo HEIC)
                        if (allowRawFallback && cachedBytesForJsFallback == null && tempFile.length() <= MAX_RAW_BRIDGE_BYTES) {
                            cachedBytesForJsFallback = readFileBytes(tempFile);
                        }
                    }
                } catch (Exception ignored) {
                    // continue to next candidate
                } finally {
                    if (tempFile != null && tempFile.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        tempFile.delete();
                    }
                }
            }
        }

        // Layer 1b fallback: InputStream if nothing else yielded metadata
        if (!best.hasGps && best.dateTaken.isEmpty()) {
            for (Uri candidate : candidateUris) {
                ExifResult res = tryReadWithInputStream(resolver, candidate);
                mergeMetadata(best, res);
                if (best.hasGps) {
                    best.readPath = "stream_exif";
                    break;
                }
            }
        }

        if (best.hasGps) {
            obj.put("latitude", best.latitude);
            obj.put("longitude", best.longitude);
        } else if (allowRawFallback && cachedBytesForJsFallback != null && cachedBytesForJsFallback.length > 0) {
            obj.put("rawBase64", Base64.encodeToString(cachedBytesForJsFallback, Base64.NO_WRAP));
            best.readPath = "raw_bytes_js_fallback";
        }

        boolean redactedProviderLikely = !best.hasGps && (
                authority.contains("providers.media.documents")
                        || authority.contains("photos.contentprovider")
                        || authority.contains("media")
                        || authority.contains("picker")
        );

        obj.put("hasGps", best.hasGps);
        obj.put("dateTaken", best.dateTaken);
        obj.put("exifReadPath", best.readPath);
        obj.put("redactedProviderLikely", redactedProviderLikely);
        if (!best.cameraModel.isEmpty()) {
            obj.put("cameraModel", best.cameraModel);
        }
        obj.put("thumbnailUrl", createThumbnailDataUrl(resolver, uri));
        return obj;
    }

    private List<Uri> buildCandidateUris(Uri uri, String authority) {
        List<Uri> list = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            if ("media".equals(authority)) {
                try {
                    list.add(MediaStore.setRequireOriginal(uri));
                } catch (Exception ignored) {
                }
            } else if ("com.android.providers.media.documents".equals(authority)) {
                try {
                    Uri mediaUri = MediaStore.getMediaUri(getContext(), uri);
                    if (mediaUri != null) {
                        try {
                            list.add(MediaStore.setRequireOriginal(mediaUri));
                        } catch (Exception ignored) {
                        }
                        list.add(mediaUri);
                    }
                } catch (Exception ignored) {
                }
            }
        }
        list.add(uri);
        return list;
    }

    private ExifResult tryReadWithFileDescriptor(ContentResolver resolver, Uri candidate) {
        ExifResult res = new ExifResult();
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(candidate, "r")) {
            if (pfd != null) {
                ExifInterface exif = new ExifInterface(pfd.getFileDescriptor());
                extractFromExifInterface(exif, res);
            }
        } catch (Exception ignored) {
        }
        return res;
    }

    private ExifResult tryReadWithFile(File file) {
        ExifResult res = new ExifResult();
        try {
            ExifInterface exif = new ExifInterface(file);
            extractFromExifInterface(exif, res);
        } catch (Exception ignored) {
        }
        return res;
    }

    private ExifResult tryReadWithInputStream(ContentResolver resolver, Uri candidate) {
        ExifResult res = new ExifResult();
        try (InputStream is = resolver.openInputStream(candidate)) {
            if (is != null) {
                ExifInterface exif = new ExifInterface(is);
                extractFromExifInterface(exif, res);
            }
        } catch (Exception ignored) {
        }
        return res;
    }

    private void extractFromExifInterface(ExifInterface exif, ExifResult out) {
        double[] latLong = exif.getLatLong();
        if (latLong != null && latLong.length == 2
                && Double.isFinite(latLong[0]) && Double.isFinite(latLong[1])
                && !(latLong[0] == 0.0 && latLong[1] == 0.0)) {
            out.latitude = latLong[0];
            out.longitude = latLong[1];
            out.hasGps = true;
        }
        String origDate = exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
        if (origDate == null || origDate.isEmpty()) {
            origDate = exif.getAttribute(ExifInterface.TAG_DATETIME);
        }
        if (origDate != null && !origDate.isEmpty()) {
            out.dateTaken = origDate;
        }
        String make = exif.getAttribute(ExifInterface.TAG_MAKE);
        String model = exif.getAttribute(ExifInterface.TAG_MODEL);
        if (model != null && !model.isEmpty()) {
            out.cameraModel = (make != null && !make.isEmpty() && !model.toLowerCase().startsWith(make.toLowerCase()))
                    ? (make.trim() + " " + model.trim())
                    : model.trim();
        }
    }

    private void mergeMetadata(ExifResult target, ExifResult source) {
        if (!target.hasGps && source.hasGps) {
            target.hasGps = true;
            target.latitude = source.latitude;
            target.longitude = source.longitude;
        }
        if (target.dateTaken.isEmpty() && !source.dateTaken.isEmpty()) {
            target.dateTaken = source.dateTaken;
        }
        if (target.cameraModel.isEmpty() && !source.cameraModel.isEmpty()) {
            target.cameraModel = source.cameraModel;
        }
    }

    private File copyToTempCacheFile(ContentResolver resolver, Uri uri, int index) {
        File tempFile = new File(getContext().getCacheDir(), "alltripx_exif_" + System.nanoTime() + "_" + index + ".tmp");
        try (InputStream is = resolver.openInputStream(uri);
             FileOutputStream fos = new FileOutputStream(tempFile)) {
            if (is == null) {
                //noinspection ResultOfMethodCallIgnored
                tempFile.delete();
                return null;
            }
            byte[] buf = new byte[16384];
            long total = 0;
            int read;
            while ((read = is.read(buf)) != -1) {
                total += read;
                if (total > MAX_TEMP_FILE_BYTES) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                    return null;
                }
                fos.write(buf, 0, read);
            }
            fos.flush();
            return tempFile;
        } catch (Exception ignored) {
            if (tempFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                tempFile.delete();
            }
            return null;
        }
    }

    private byte[] readFileBytes(File file) {
        try (InputStream is = new java.io.FileInputStream(file);
             ByteArrayOutputStream baos = new ByteArrayOutputStream((int) file.length())) {
            byte[] buf = new byte[16384];
            int read;
            while ((read = is.read(buf)) != -1) {
                baos.write(buf, 0, read);
            }
            return baos.toByteArray();
        } catch (Exception ignored) {
            return null;
        }
    }

    private String queryDisplayName(ContentResolver resolver, Uri uri, String fallback) {
        try (Cursor cursor = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String name = cursor.getString(idx);
                    if (name != null && !name.isEmpty()) return name;
                }
            }
        } catch (Exception ignored) {
        }
        return fallback;
    }

    private String createThumbnailDataUrl(ContentResolver resolver, Uri uri) {
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            try (InputStream is1 = resolver.openInputStream(uri)) {
                if (is1 != null) BitmapFactory.decodeStream(is1, null, bounds);
            }

            int sampleSize = 1;
            int maxDim = Math.max(bounds.outWidth, bounds.outHeight);
            while (maxDim / sampleSize > 320) {
                sampleSize *= 2;
            }

            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sampleSize;
            Bitmap bmp = null;
            try (InputStream is2 = resolver.openInputStream(uri)) {
                if (is2 != null) bmp = BitmapFactory.decodeStream(is2, null, opts);
            }
            if (bmp == null) return "";

            int targetW = Math.min(bmp.getWidth(), 200);
            int targetH = Math.max(1, (int) ((double) bmp.getHeight() * targetW / Math.max(1, bmp.getWidth())));
            Bitmap scaled = Bitmap.createScaledBitmap(bmp, targetW, targetH, true);
            if (scaled != bmp) bmp.recycle();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            scaled.compress(Bitmap.CompressFormat.JPEG, 65, baos);
            scaled.recycle();
            return "data:image/jpeg;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
        } catch (Exception ignored) {
            return "";
        }
    }
}
