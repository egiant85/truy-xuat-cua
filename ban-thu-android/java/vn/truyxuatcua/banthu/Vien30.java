package vn.truyxuatcua.banthu;

import android.graphics.Insets;
import android.view.WindowInsets;

/** Phần bị thanh hệ thống, tai thỏ, bàn phím che (Android 11 trở lên). Tách riêng để máy cũ không phải nạp lớp này. */
final class Vien30 {
    private Vien30() {}

    static int[] doc(WindowInsets w) {
        Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        return new int[] {i.left, i.top, i.right, i.bottom};
    }
}
