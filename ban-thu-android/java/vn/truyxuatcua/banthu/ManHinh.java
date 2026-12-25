package vn.truyxuatcua.banthu;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Màn hình duy nhất của app: một khung web mở bản chạy thử nằm sẵn trong app (assets/web).
 * Mã máy chủ và cơ sở dữ liệu chạy ngay trong trang; dữ liệu cất trong bộ nhớ riêng của app trên điện thoại.
 */
public class ManHinh extends Activity {
    static final String MAY_CHU = "appassets.androidplatform.net"; // tên miền Google dành riêng cho trang nằm trong app
    static final String TRANG = "https://" + MAY_CHU + "/index.html";
    static final int WEBVIEW_THAP_NHAT = 92;
    static final String NHAT_KY = "TruyXuatCua";

    private static final int MA_CHUP = 1, MA_CHON = 2;
    private static final int XIN_QUET = 11, XIN_VI_TRI = 12, XIN_CHUP = 13, XIN_LUU = 14;

    private WebView web;
    private View daiTren;
    private ValueCallback<Uri[]> choTep;     // trang đang chờ người dùng chụp hoặc chọn tệp
    private boolean chonNhieu;
    private File anhDangChup;
    private PermissionRequest choMayAnh;     // trang đang chờ quyền máy ảnh để quét mã
    private GeolocationPermissions.Callback choViTri;
    private String nguonViTri;
    private static long sapDau;              // lúc phần vẽ trang bị tắt lần đầu trong đợt này
    private static int soLanSap;
    private boolean dangIn;                  // hộp in đang mở: trang phải còn hoạt động để vẽ bản in

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        donAnhCu();
        LinearLayout khung = new LinearLayout(this);
        khung.setOrientation(LinearLayout.VERTICAL);
        khung.setBackgroundColor(Color.WHITE);
        daiTren = new View(this);
        daiTren.setBackgroundColor(0xfffff2d6);
        khung.addView(daiTren, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        chuaVien(khung);
        if (Build.VERSION.SDK_INT >= 26) { // thanh điều hướng nền trắng thì nút phải màu đậm mới thấy
            getWindow().setNavigationBarColor(Color.WHITE);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }

        try {
            web = new WebView(this);
        } catch (RuntimeException e) { // máy đang cập nhật, hoặc đã tắt thành phần WebView
            Log.e(NHAT_KY, "Không mở được WebView", e);
            baoCapNhat(khung, "Điện thoại đang thiếu hoặc đang cập nhật thành phần Android System WebView. Chờ vài phút rồi mở lại app.");
            return;
        }
        caiDat(web.getSettings());
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(web.getSettings().getUserAgentString());
        if (m.find() && Integer.parseInt(m.group(1)) < WEBVIEW_THAP_NHAT) {
            baoCapNhat(khung, "Điện thoại đang dùng bản Android System WebView quá cũ. Mở CH Play, tìm Android System WebView và Google Chrome, bấm Cập nhật rồi mở lại app.");
            return;
        }
        web.setWebViewClient(new Trang());
        web.setWebChromeClient(new Khung());
        web.addJavascriptInterface(new Cau(), "TxcMay");
        web.setBackgroundColor(Color.WHITE);
        khung.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(khung);
        web.loadUrl(TRANG);
    }

    private void caiDat(WebSettings s) {
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // hình từ máy ảnh lúc quét mã phải tự chạy
        s.setAllowFileAccess(false);
        s.setSupportMultipleWindows(false);
        s.setSupportZoom(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    }

    private void baoCapNhat(LinearLayout khung, String chu) {
        web = null;
        TextView t = new TextView(this);
        t.setText(chu);
        t.setTextSize(20);
        t.setTextColor(0xff10201d);
        t.setGravity(Gravity.CENTER);
        int le = (int) (24 * getResources().getDisplayMetrics().density);
        t.setPadding(le, le, le, le);
        khung.addView(t, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(khung);
    }

    // Android 15 trở lên vẽ app tràn cả màn hình: chừa chỗ cho thanh trạng thái, thanh điều hướng và bàn phím.
    private void chuaVien(final LinearLayout khung) {
        khung.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets w) {
                int[] i = Build.VERSION.SDK_INT >= 30 ? Vien30.doc(w)
                    : new int[] {w.getSystemWindowInsetLeft(), w.getSystemWindowInsetTop(), w.getSystemWindowInsetRight(), w.getSystemWindowInsetBottom()};
                khung.setPadding(i[0], 0, i[2], i[3]);
                ViewGroup.LayoutParams p = daiTren.getLayoutParams();
                if (p.height != i[1]) { p.height = i[1]; daiTren.setLayoutParams(p); }
                return w.consumeSystemWindowInsets();
            }
        });
    }

    private boolean coQuyen(String q) { return checkSelfPermission(q) == PackageManager.PERMISSION_GRANTED; }

    // ---------- trang nằm trong app ----------
    private final class Trang extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest y) {
            Uri u = y.getUrl();
            if (!MAY_CHU.equals(u.getHost())) return null;
            String p = u.getPath() == null || "/".equals(u.getPath()) ? "/index.html" : u.getPath();
            try {
                InputStream tep = getAssets().open("web" + p);
                String kieu = kieuTep(p);
                boolean chu = kieu.startsWith("text/") || kieu.endsWith("javascript");
                return new WebResourceResponse(kieu, chu ? "utf-8" : null, tep);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest y) {
            Uri u = y.getUrl();
            if (MAY_CHU.equals(u.getHost())) return false;
            String k = u.getScheme() == null ? "" : u.getScheme().toLowerCase(Locale.ROOT);
            // Đường dẫn ra ngoài (bản đồ, trang web, số điện thoại): mở bằng ứng dụng khác của máy.
            if (k.equals("https") || k.equals("http") || k.equals("tel") || k.equals("sms") || k.equals("mailto") || k.equals("geo")) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { Log.w(NHAT_KY, "Không có ứng dụng mở " + k); }
            }
            return true;
        }

        // Máy thiếu bộ nhớ có thể tắt phần vẽ trang: mở lại màn hình, dữ liệu đã lưu vẫn còn.
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.w(NHAT_KY, "Phần vẽ trang bị tắt, mở lại");
            ((ViewGroup) v.getParent()).removeView(v);
            v.destroy();
            web = null;
            long luc = SystemClock.elapsedRealtime();
            if (soLanSap == 0 || luc - sapDau > 120000) { sapDau = luc; soLanSap = 0; }
            if (++soLanSap < 3) { recreate(); return true; }
            soLanSap = 0; // tắt 3 lần trong 2 phút: dừng lại và báo, không tự mở mãi
            LinearLayout khung = new LinearLayout(ManHinh.this);
            khung.setOrientation(LinearLayout.VERTICAL);
            khung.setBackgroundColor(Color.WHITE);
            baoCapNhat(khung, "App bị điện thoại tắt nhiều lần liên tiếp. Dữ liệu đã lưu vẫn còn. Đóng bớt ứng dụng khác, cập nhật Android System WebView trong CH Play, rồi mở lại app.");
            return true;
        }
    }

    private static String kieuTep(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    // ---------- máy ảnh, vị trí, chọn tệp ----------
    private final class Khung extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest y) {
            boolean hinh = false;
            for (String r : y.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) hinh = true;
            if (!hinh || !MAY_CHU.equals(y.getOrigin().getHost())) { y.deny(); return; }
            if (coQuyen(Manifest.permission.CAMERA)) { y.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return; }
            if (choMayAnh != null) choMayAnh.deny();
            choMayAnh = y;
            requestPermissions(new String[] {Manifest.permission.CAMERA}, XIN_QUET);
        }

        @Override public void onPermissionRequestCanceled(PermissionRequest y) { if (choMayAnh == y) choMayAnh = null; }

        @Override public void onGeolocationPermissionsShowPrompt(String nguon, GeolocationPermissions.Callback cb) {
            if (coQuyen(Manifest.permission.ACCESS_FINE_LOCATION) || coQuyen(Manifest.permission.ACCESS_COARSE_LOCATION)) { cb.invoke(nguon, true, false); return; }
            choViTri = cb;
            nguonViTri = nguon;
            requestPermissions(new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, XIN_VI_TRI);
        }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams t) {
            traTep(null);
            choTep = cb;
            chonNhieu = t.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;
            boolean anh = false;
            for (String k : t.getAcceptTypes()) if (k != null && k.startsWith("image/")) anh = true;
            if (anh && t.isCaptureEnabled()) {
                if (coQuyen(Manifest.permission.CAMERA)) moMayAnh();
                else requestPermissions(new String[] {Manifest.permission.CAMERA}, XIN_CHUP);
            } else {
                moChonTep(anh);
            }
            return true;
        }
    }

    // Trả tệp cho trang, đúng một lần. Không có tệp thì trả rỗng để trang bấm lại được.
    private void traTep(Uri[] ds) {
        ValueCallback<Uri[]> cb = choTep;
        choTep = null;
        if (cb != null) cb.onReceiveValue(ds);
    }

    private void moMayAnh() {
        anhDangChup = new File(TepAnh.thuMuc(this), "chup-" + System.currentTimeMillis() + ".jpg");
        Uri u = TepAnh.diaChi(anhDangChup);
        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        i.putExtra(MediaStore.EXTRA_OUTPUT, u);
        i.setClipData(ClipData.newRawUri("", u));
        i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { startActivityForResult(i, MA_CHUP); } catch (ActivityNotFoundException e) { anhDangChup = null; moChonTep(true); }
    }

    private void moChonTep(boolean anh) {
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(anh ? "image/*" : "*/*");
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, chonNhieu);
        try { startActivityForResult(Intent.createChooser(i, anh ? "Chọn ảnh" : "Chọn tệp"), MA_CHON); } catch (ActivityNotFoundException e) { traTep(null); }
    }

    @Override protected void onActivityResult(int ma, int kq, Intent d) {
        super.onActivityResult(ma, kq, d);
        if (ma == MA_CHUP) {
            File f = anhDangChup;
            anhDangChup = null;
            traTep(kq == RESULT_OK && f != null && f.length() > 0 ? new Uri[] {TepAnh.diaChi(f)} : null);
        } else if (ma == MA_CHON) {
            Uri[] ds = null;
            if (kq == RESULT_OK && d != null) {
                ClipData c = d.getClipData();
                if (c != null && c.getItemCount() > 0) {
                    ds = new Uri[c.getItemCount()];
                    for (int i = 0; i < ds.length; i++) ds[i] = c.getItemAt(i).getUri();
                } else if (d.getData() != null) {
                    ds = new Uri[] {d.getData()};
                }
            }
            traTep(ds);
        }
    }

    @Override public void onRequestPermissionsResult(int ma, String[] quyen, int[] kq) {
        boolean duoc = false;
        for (int k : kq) if (k == PackageManager.PERMISSION_GRANTED) duoc = true;
        if (ma == XIN_QUET && choMayAnh != null) {
            PermissionRequest y = choMayAnh;
            choMayAnh = null;
            if (duoc) y.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else y.deny();
        } else if (ma == XIN_VI_TRI && choViTri != null) {
            GeolocationPermissions.Callback cb = choViTri;
            choViTri = null;
            cb.invoke(nguonViTri, duoc, false);
        } else if (ma == XIN_CHUP && choTep != null) {
            if (duoc) moMayAnh(); else moChonTep(true);
        }
    }

    private void donAnhCu() {
        File[] ds = TepAnh.thuMuc(this).listFiles();
        if (ds == null) return;
        long han = System.currentTimeMillis() - 24L * 3600 * 1000;
        for (File f : ds) if (f.lastModified() < han) f.delete();
    }

    // ---------- việc trang nhờ app làm ----------
    // Mỗi hàm trả về chuỗi rỗng khi xong, hoặc lời báo lỗi để trang hiện cho người dùng.
    private final class Cau {
        @JavascriptInterface public String luuTep(String ten, String base64) {
            if (Build.VERSION.SDK_INT < 29 && !coQuyen(Manifest.permission.WRITE_EXTERNAL_STORAGE)) {
                runOnUiThread(new Runnable() {
                    @Override public void run() { requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, XIN_LUU); }
                });
                return "Bấm Cho phép để app lưu được tệp, rồi bấm tải lại lần nữa.";
            }
            try {
                LuuTep.ghi(ManHinh.this, ten, Base64.decode(base64, Base64.DEFAULT));
                return "";
            } catch (Exception e) {
                Log.e(NHAT_KY, "Không lưu được tệp", e);
                return "Chưa lưu được tệp. Kiểm tra bộ nhớ điện thoại còn trống không.";
            }
        }

        @JavascriptInterface public String inTrang(final String ten, final double rong, final double cao) {
            final String[] kq = {"Điện thoại chưa trả lời."};
            final CountDownLatch xong = new CountDownLatch(1);
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { moHopIn(ten, rong, cao); kq[0] = ""; } catch (Exception e) {
                        Log.e(NHAT_KY, "Không mở được hộp in", e);
                        kq[0] = "Không mở được hộp in.";
                    }
                    xong.countDown();
                }
            });
            try { xong.await(4, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return kq[0];
        }
    }

    private static int phanNghinInch(double mm) { return (int) Math.round(mm / 25.4 * 1000); }

    private void moHopIn(String ten, double rong, double cao) {
        PrintManager in = (PrintManager) getSystemService(PRINT_SERVICE);
        if (in == null || web == null) throw new IllegalStateException("Máy không có phần in");
        boolean a4 = Math.abs(rong - 210) < 1 && Math.abs(cao - 297) < 1;
        PrintAttributes.MediaSize kho = a4 ? PrintAttributes.MediaSize.ISO_A4
            : new PrintAttributes.MediaSize("TEM_" + Math.round(rong) + "x" + Math.round(cao), "Tem " + Math.round(rong) + " x " + Math.round(cao) + " mm", phanNghinInch(rong), phanNghinInch(cao));
        PrintAttributes tt = new PrintAttributes.Builder().setMediaSize(kho).setMinMargins(PrintAttributes.Margins.NO_MARGINS).build();
        dangIn = true;
        in.print(ten, web.createPrintDocumentAdapter(ten), tt);
    }

    // ---------- nút quay lại, vòng đời ----------
    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("window.__txcLui ? window.__txcLui() : false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @Override protected void onPause() { super.onPause(); if (web != null && !dangIn) web.onPause(); }
    @Override protected void onResume() { super.onResume(); dangIn = false; if (web != null) web.onResume(); }
    @Override protected void onDestroy() {
        traTep(null);
        if (web != null) { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }
}
