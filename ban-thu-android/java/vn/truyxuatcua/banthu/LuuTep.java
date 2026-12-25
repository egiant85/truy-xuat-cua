package vn.truyxuatcua.banthu;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.MimeTypeMap;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Locale;

/** Ghi tệp app tạo ra (Excel, trang in, bản sao dữ liệu) vào thư mục Tải xuống của điện thoại. */
final class LuuTep {
    private LuuTep() {}

    static String tenSach(String ten) {
        String t = ten == null ? "" : ten.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-").trim();
        while (t.startsWith(".")) t = t.substring(1);
        if (t.length() > 120) t = t.substring(t.length() - 120);
        return t.isEmpty() ? "tep" : t;
    }

    static String loai(String ten) {
        int cham = ten.lastIndexOf('.');
        String duoi = cham < 0 ? "" : ten.substring(cham + 1).toLowerCase(Locale.ROOT);
        if ("xlsx".equals(duoi)) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(duoi);
        return m == null ? "application/octet-stream" : m;
    }

    static void ghi(Context c, String tenGoc, byte[] duLieu) throws IOException {
        String ten = tenSach(tenGoc);
        if (Build.VERSION.SDK_INT >= 29) ghiMoi(c, ten, duLieu);
        else ghiCu(c, ten, duLieu);
    }

    // Android 10 trở lên: qua kho tệp chung của máy, không cần xin quyền.
    private static void ghiMoi(Context c, String ten, byte[] duLieu) throws IOException {
        ContentResolver r = c.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, ten);
        v.put(MediaStore.MediaColumns.MIME_TYPE, loai(ten));
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (u == null) throw new IOException("Máy không nhận tệp.");
        try {
            OutputStream o = r.openOutputStream(u);
            if (o == null) throw new IOException("Máy không mở được tệp để ghi.");
            try { o.write(duLieu); } finally { o.close(); }
            ContentValues xong = new ContentValues();
            xong.put(MediaStore.MediaColumns.IS_PENDING, 0);
            r.update(u, xong, null, null);
        } catch (IOException e) {
            r.delete(u, null, null);
            throw e;
        }
    }

    // Android 9 trở xuống: ghi thẳng vào thư mục Tải xuống (đã xin quyền trước đó).
    private static void ghiCu(Context c, String ten, byte[] duLieu) throws IOException {
        File d = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        d.mkdirs();
        int cham = ten.lastIndexOf('.');
        String dau = cham > 0 ? ten.substring(0, cham) : ten, duoi = cham > 0 ? ten.substring(cham) : "";
        File f = new File(d, ten);
        for (int i = 1; f.exists(); i++) f = new File(d, dau + " (" + i + ")" + duoi);
        FileOutputStream o = new FileOutputStream(f);
        try { o.write(duLieu); } finally { o.close(); }
        MediaScannerConnection.scanFile(c, new String[] {f.getPath()}, new String[] {loai(ten)}, null);
    }
}
