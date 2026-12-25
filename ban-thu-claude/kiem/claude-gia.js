// Giả lập môi trường trang của Claude để thử tại chỗ: kho dữ liệu, kho tệp, tải tệp, quyền người xem.
// Dữ liệu nằm ở phía Node (qua window.__kg) nên nhiều "máy" (nhiều cửa sổ trình duyệt) dùng chung một kho.
// Cờ để dựng tình huống: __khoHong (mất kết nối kho), __chiDoc (người chỉ có quyền xem), __khongKhoa (không dùng được khóa ghi),
// __chamDau (số mili giây làm chậm lần ghi tài liệu "kho/dau"), __khongTep (không có kho tệp),
// __mayTinh ('available': cài được app máy tính; 'installed': máy đã cài; 'app': đang ở trong cửa sổ app), __inHong (hộp in không mở được).
(() => {
  const nghe = new Map();
  const snap = async (p, dem) => {
    const s = await window.__kg('get', p);
    return { id: p.split('/').pop(), exists: s != null, data: () => (s == null ? undefined : JSON.parse(s)), metadata: { fromCache: !!dem, hasPendingWrites: false } };
  };
  window.__kgBao = async (p) => { const s = await snap(p); (nghe.get(p) || []).forEach((f) => f(s)); };
  const loi = (code, m) => Object.assign(new Error(m), { code });
  const chan = () => { if (window.__khoHong) throw loi('unavailable', 'mất kết nối'); if (window.__chiDoc) throw loi('invalid_argument', 'không có quyền ghi'); };
  const db = {
    doc: (p) => ({
      id: p.split('/').pop(), path: p,
      get: async () => { if (window.__khoHong) throw loi('unavailable', 'mất kết nối'); return snap(p); },
      set: async (v) => {
        chan();
        const s = JSON.stringify(v);
        if (s.length > 262144) throw loi('invalid_argument', 'tài liệu quá 256 KiB');
        if (p === 'kho/dau' && window.__chamDau) await new Promise((ok) => setTimeout(ok, window.__chamDau));
        await window.__kg('set', p, s);
      },
      delete: async () => { chan(); await window.__kg('del', p); },
      acquire: async (o) => { chan(); if (window.__khongKhoa) throw loi('unavailable', 'không có khóa'); return window.__kg('khoa', p, JSON.stringify(o)); },
      onSnapshot: (f) => { (nghe.get(p) || nghe.set(p, []).get(p)).push(f); snap(p, true).then(f); setTimeout(() => snap(p).then(f), 60); return () => {}; },
    }),
  };
  const assets = {
    upload: async (blob) => {
      chan();
      const b = new Uint8Array(await blob.arrayBuffer());
      let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      const id = await window.__kg('tep', blob.type, btoa(s));
      return { id, url: '/_blob/' + id, sizeBytes: b.length, contentType: blob.type };
    },
    delete: async (id) => { await window.__kg('xoa-tep', id); },
    list: async () => ({ assets: [], usage: {} }),
  };
  const downloads = {
    save: async ({ filename, data }) => {
      const b = typeof data === 'string' ? new TextEncoder().encode(data) : data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new Uint8Array(data.buffer || data);
      let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      await window.__kg('tai', filename, btoa(s));
    },
  };
  const user = { can: async () => !window.__chiDoc, isOwner: async () => !window.__chiDoc, canEdit: async () => !window.__chiDoc };
  // App cài trên máy tính: ngoài cửa sổ app chỉ có phần "install"; trong cửa sổ app có thêm in và biểu tượng.
  const desktop = !window.__mayTinh ? null : (() => {
    let tt = window.__mayTinh === 'app' ? 'installed' : window.__mayTinh;
    const install = {
      state: async () => tt,
      request: async () => { await window.__kg('cai'); tt = 'installed'; return 'installed'; },
      open: async () => { await window.__kg('mo-app'); return 'opened'; },
    };
    if (window.__mayTinh !== 'app') return { install };
    return {
      install,
      window: { print: async () => { if (window.__inHong) throw new Error('EBUSY: cửa sổ đang bận'); return window.__kg('in'); } },
      app: { dock: { setIcon: async (u) => { await window.__kg('bieu-tuong', u); return { written: true }; } } },
    };
  })();
  window.claude = { use: async (ten) => ({ db, downloads, user, desktop, assets: window.__khongTep || window.__chiDoc ? null : assets })[ten] ?? null };
})();
