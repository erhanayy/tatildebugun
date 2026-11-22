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
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "PhotoGps")
public class PhotoGpsPlugin extends Plugin {

    @PluginMethod
    public void pickPhotosWithLocation(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("image/*");
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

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

        for (int idx = 0; idx < uris.size(); idx++) {
            Uri uri = uris.get(idx);
            JSObject item = extractPhotoMetadata(resolver, uri, idx + 1);
            photos.put(item);
        }

        JSObject ret = new JSObject();
        ret.put("photos", photos);
        ret.put("cancelled", false);
        call.resolve(ret);
    }

    private JSObject extractPhotoMetadata(ContentResolver resolver, Uri uri, int index) {
        JSObject obj = new JSObject();
        String fileName = queryDisplayName(resolver, uri, "photo_" + index + ".jpg");
        obj.put("fileName", fileName);
        obj.put("source", "android_exif");

        Uri readUri = uri;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                if ("media".equals(uri.getAuthority())) {
                    readUri = MediaStore.setRequireOriginal(uri);
                }
            } catch (Exception ignored) {
                readUri = uri;
            }
        }

        boolean hasGps = false;
        String dateTaken = "";
        String cameraModel = "";

        try (InputStream is = resolver.openInputStream(readUri)) {
            if (is != null) {
                ExifInterface exif = new ExifInterface(is);
                double[] latLong = exif.getLatLong();
                if (latLong != null && latLong.length == 2 && !(latLong[0] == 0.0 && latLong[1] == 0.0)) {
                    obj.put("latitude", latLong[0]);
                    obj.put("longitude", latLong[1]);
                    hasGps = true;
                }
                String origDate = exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
                if (origDate == null || origDate.isEmpty()) {
                    origDate = exif.getAttribute(ExifInterface.TAG_DATETIME);
                }
                if (origDate != null) {
                    dateTaken = origDate;
                }
                String model = exif.getAttribute(ExifInterface.TAG_MODEL);
                if (model != null) {
                    cameraModel = model;
                }
            }
        } catch (Exception ignored) {
            // fallback to non-original stream if requireOriginal denied
            if (readUri != uri) {
                try (InputStream is2 = resolver.openInputStream(uri)) {
                    if (is2 != null) {
                        ExifInterface exif = new ExifInterface(is2);
                        double[] latLong = exif.getLatLong();
                        if (latLong != null && latLong.length == 2 && !(latLong[0] == 0.0 && latLong[1] == 0.0)) {
                            obj.put("latitude", latLong[0]);
                            obj.put("longitude", latLong[1]);
                            hasGps = true;
                        }
                        String origDate = exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
                        if (origDate != null) dateTaken = origDate;
                    }
                } catch (Exception ignored2) {
                }
            }
        }

        obj.put("hasGps", hasGps);
        obj.put("dateTaken", dateTaken);
        if (!cameraModel.isEmpty()) {
            obj.put("cameraModel", cameraModel);
        }
        obj.put("thumbnailUrl", createThumbnailDataUrl(resolver, uri));
        return obj;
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

