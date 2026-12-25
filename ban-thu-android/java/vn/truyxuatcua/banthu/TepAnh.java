package vn.truyxuatcua.banthu;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Cho ứng dụng máy ảnh ghi ảnh vào vùng nhớ tạm của app, và cho trang trong app đọc lại ảnh đó. */
public class TepAnh extends ContentProvider {
    static final String TEN = "vn.truyxuatcua.banthu.anh";

    static File thuMuc(Context c) {
        File d = new File(c.getCacheDir(), "anh");
        d.mkdirs();
        return d;
    }

    static Uri diaChi(File f) {
        return Uri.parse("content://" + TEN + "/" + f.getName());
    }

    private File tep(Uri u) throws FileNotFoundException {
        String ten = u.getLastPathSegment();
        // Chỉ nhận đúng dạng tên do app đặt, không cho đi ra ngoài thư mục ảnh.
        if (ten == null || !ten.matches("chup-[0-9]+\\.jpg")) throw new FileNotFoundException();
        return new File(thuMuc(getContext()), ten);
    }

    @Override public boolean onCreate() { return true; }

    @Override public String getType(Uri u) { return "image/jpeg"; }

    @Override public ParcelFileDescriptor openFile(Uri u, String cach) throws FileNotFoundException {
        return ParcelFileDescriptor.open(tep(u), ParcelFileDescriptor.parseMode(cach));
    }

    @Override public Cursor query(Uri u, String[] cot, String loc, String[] thamSo, String xep) {
        String[] ds = cot != null ? cot : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor kq = new MatrixCursor(ds);
        try {
            File f = tep(u);
            Object[] dong = new Object[ds.length];
            for (int i = 0; i < ds.length; i++) {
                if (OpenableColumns.DISPLAY_NAME.equals(ds[i])) dong[i] = f.getName();
                else if (OpenableColumns.SIZE.equals(ds[i])) dong[i] = f.length();
            }
            kq.addRow(dong);
        } catch (FileNotFoundException e) { /* không có tệp: trả về bảng trống */ }
        return kq;
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String loc, String[] thamSo) { return 0; }
    @Override public int update(Uri u, ContentValues v, String loc, String[] thamSo) { return 0; }
}
