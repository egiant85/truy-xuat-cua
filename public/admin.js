// Trang quản lý của công ty: tổng quan, lô hàng, phiếu ngày, tem, người dùng và điểm, xuất dữ liệu, cài đặt.
import {
  S, $, $$, esc, enc, fmt, showT, api, download, toast, go, live, vnNum, showVal, stageName, stagesOn, KIND, STATUS,
  openDialog, confirmBox, ask, todayVN, uploadBlob, shrink, fmtMoney, TRA, moneyRowHtml, payDialog, payerHtml, payerWire, payerOf, apiKg, layHtml, layWire, layRead,
} from '/static/ui.js';
import { openScanner } from '/static/scan.js';

// Cơ sở đứng tên mã dùng chung ba trang xem với công ty, bỏ mọi nút ghi. Máy chủ cũng chặn, không chỉ ẩn nút.
const chiXem = () => S.me.user.kind === 'coso';
export async function page(name, arg, main, t) {
  main.innerHTML = '<p>Đang tải…</p>';
  const P = { 'tong-quan': dash, 'kiem-soat': control, lo: arg ? (m, tt) => lotPage(arg, m, tt) : lots, phieu, tien: moneyPage, tem: tags, nguoi: users, xuat: exportPage, 'cai-dat': settings };
  await P[name](main, t);
}

const GPS = { 'thiet-bi': 'GPS điện thoại', anh: 'tọa độ trong ảnh', diem: 'điểm đăng ký', tay: 'nhập tay' };
const MONEY_LAB = { gia: 'Giá cho 1 kg', loaiTien: 'Loại tiền', tiGia: 'Tỉ giá (đồng)', traNgay: 'Trả tiền lúc ghi', daTra: 'Đã trả lúc ghi', tien: 'Thành tiền', tienVnd: 'Quy ra tiền Việt', nguoiTra: 'Bên trả tiền', nguoiNhan: 'Bên nhận tiền' };
const fieldLabel = (role, type, k) => MONEY_LAB[k] || S.stage[role]?.evs.find((e) => e.name === type)?.f.find((f) => f.k === k)?.label || ({ tuLo: 'Gộp từ lô', thanhLo: 'Tách thành', haoHut: 'Hao hụt khi tách', thung: 'Số thùng', coSo: 'Cơ sở', giaoCho: 'Giao cho', kg: 'Khối lượng (kg)', kgTruoc: 'Khối lượng trước lần ghi này (kg)', lyDoLech: 'Lý do chênh khối lượng', conLai: 'Phần còn lại', ketQua: 'Kết quả kiểm soát', ghiChu: 'Ghi chú', kgLoi: 'Kg loại ra', xuLyLoi: 'Hàng loại ra xử lý thế nào' }[k] || k);
const isPriv = (role, type, k) => k in MONEY_LAB || !!S.stage[role]?.evs.find((e) => e.name === type)?.f.find((f) => f.k === k)?.priv;
// Giá trị tiền hiện cho dễ đọc: 185000 → 185.000 đ; du → Trả đủ.
function showData(e, k, v) {
  const cur = e.data?.loaiTien || 'VND';
  if (k === 'traNgay') return TRA[v] || v;
  if (k === 'gia' || k === 'tien' || k === 'daTra') return fmtMoney(Number(v), cur);
  if (k === 'tienVnd') return fmtMoney(Number(v));
  if (k === 'tiGia') return fmt(Number(v), 4);
  return showVal(v);
}
function dataDl(e) {
  const en = Object.entries(e.data || {});
  if (!en.length) return '';
  return `<dl>${en.map(([k, v]) => `<dt>${esc(fieldLabel(e.role, e.type, k))}</dt><dd>${esc(showData(e, k, v))}${isPriv(e.role, e.type, k) ? ' <span class="tag">nội bộ</span>' : ''}${e.ocrKeys?.includes(k) ? ' <span class="tag w">AI đọc</span>' : ''}</dd>`).join('')}</dl>`;
}
const thumbs = (ids) => (ids?.length ? `<div class="thumbs">${ids.map((p) => `<a href="/anh/${enc(p)}" target="_blank" rel="noopener"><img src="/anh/${enc(p)}" alt="Ảnh chứng từ" loading="lazy"></a>`).join('')}</div>` : '');
const placeLine = (e) => [
  e.place ? esc(e.place) : '',
  e.placeCode ? esc(`mã ${e.placeCode}`) : '',
  e.lat != null ? `<a href="https://www.google.com/maps?q=${Number(e.lat)},${Number(e.lng)}" target="_blank" rel="noopener">bản đồ</a>` : '',
  e.gps ? esc(GPS[e.gps] || '') : '',
].filter(Boolean).join(' · ');

async function confirmEv(id) {
  await api(`/events/${enc(id)}/confirm`, { method: 'POST' });
  toast('Đã xác nhận.');
}
async function voidEv(id) {
  const r = await ask('Lý do hủy lần ghi này', { placeholder: 'Ví dụ: ghi nhầm lô, sai số kg', okText: 'Hủy lần ghi' });
  if (!r) return false;
  const x = await api(`/events/${enc(id)}/void`, { method: 'POST', body: { reason: r } });
  toast(x.huyLo ? `Đã hủy lần ghi và hủy ${x.huyLo} lô, thùng tạo ra từ lần ghi đó.` : 'Đã hủy lần ghi.', 5000);
  return true;
}
function bindEvButtons(root, after) {
  $$('[data-ok]', root).forEach((b) => { b.onclick = async () => { try { await confirmEv(b.dataset.ok); after(); } catch (e) { toast(e.message); } }; });
  $$('[data-void]', root).forEach((b) => { b.onclick = async () => { try { if (await voidEv(b.dataset.void)) after(); } catch (e) { toast(e.message, 7000); } }; });
}

// ---------- tổng quan ----------
async function dash(main, t) {
  const [d, p] = await Promise.all([api('/dashboard'), chiXem() ? { events: [] } : api('/pending')]);
  if (!live(t)) return;
  const f = d.figures;
  const by = Object.entries(d.byStage);
  const max = Math.max(1, ...by.map(([, n]) => n));
  main.innerHTML = `
    ${d.setupMissing.length && !chiXem() ? `<div class="bar">Trang công khai còn thiếu: ${esc(d.setupMissing.join(', '))}. <a href="/app/cai-dat" data-go>Điền ở Cài đặt</a></div>` : ''}
    <div class="figs">
      <div><b>${fmt(f.lots, 0)}</b><span>Lô, thùng đang theo dõi</span></div>
      <div><b>${fmt(f.kg, 1)}</b><span>Kg đang theo dõi</span></div>
      <div><b>${fmt(f.hos, 0)}</b><span>Hộ nuôi có hàng</span></div>
      <div><b>${fmt(f.todayEvents, 0)}</b><span>Lần ghi hôm nay</span></div>
      <div class="${f.pending ? 'hot' : ''}"><b>${fmt(f.pending, 0)}</b><span>Chờ xác nhận</span></div>
      <div class="${f.warns ? 'hot' : ''}"><b>${fmt(f.warns, 0)}</b><span>Điểm cần kiểm tra</span></div>
    </div>
    <div class="two">
      <div>
        ${chiXem() ? '' : `<h2>Chờ công ty xác nhận</h2>
        ${p.events.length ? `<ul class="tl" id="pend">${p.events.map((e) => `<li class="pend">
          <div class="h">${esc(e.type)} · ${esc(stageName(e.role))}</div>
          <div class="d">${showT(e.at, e.dateOnly)} · ${esc(e.by || '')}${e.lotCode ? ` · <a href="/app/lo/${enc(e.lotId)}" data-go>${esc(e.lotCode)}</a>` : e.maHo ? ` · hộ ${esc(e.maHo)}` : ''}</div>
          <div class="d">${placeLine(e) || 'Chưa có vị trí'}</div>
          ${dataDl(e)}${thumbs(e.photos)}${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}
          <div class="acts" style="margin-top:6px"><button class="sm dark" data-ok="${esc(e.id)}">Xác nhận</button><button class="sm danger" data-void="${esc(e.id)}">Hủy</button></div></li>`).join('')}</ul>` : '<p class="note">Không có lần ghi nào chờ xác nhận.</p>'}`}
        <h2 style="margin-top:20px">Hàng đang ở khâu</h2>
        <div class="rows">${by.length ? by.map(([k, n]) => `<div class="r"><span>${esc(k === 'chua' ? 'Chưa ghi' : stageName(k))}</span><span class="t"><i style="width:${(n / max) * 100}%"></i></span><b>${n}</b></div>`).join('') : '<p class="note">Chưa có lô nào.</p>'}</div>
      </div>
      <div>
        ${d.thuoc?.length ? `<h2>Thu hoạch trước ngày ngưng thuốc</h2><ul class="warns" id="thuoc" style="margin-bottom:20px">${d.thuoc.map((x) => `<li><b>Hộ ${esc(x.maHo)}</b>${esc(x.t)} <a href="/app/lo/${enc(x.lotId)}" data-go>${esc(x.lot)}</a></li>`).join('')}</ul>` : ''}
        ${d.giay?.length ? `<h2>Giấy hết hạn hoặc còn dưới 30 ngày</h2><ul class="warns" id="giay" style="margin-bottom:20px">${d.giay.map((x) => `<li><b>${x.het ? 'Đã hết hạn' : 'Sắp hết hạn'}</b>${esc(x.t)}${x.lotId ? ` <a href="/app/lo/${enc(x.lotId)}" data-go>${esc(x.lot || 'Xem lô')}</a>` : x.placeId && !chiXem() ? ' <a href="/app/nguoi" data-go>Sửa ở điểm đăng ký</a>' : ''}</li>`).join('')}</ul>` : ''}
        <h2>Cần kiểm tra</h2>
        ${d.warnings.length ? `<ul class="warns">${d.warnings.map((w) => `<li><b>${esc(w.b || 'Lưu ý')}</b>${esc(w.t)} <a href="/app/lo/${enc(w.lotId)}" data-go>${esc(w.lot)}</a></li>`).join('')}</ul>` : '<ul class="warns"><li class="ok">Không có điểm nào cần kiểm tra.</li></ul>'}
        <h2 style="margin-top:20px">Lô cập nhật gần đây</h2>
        <div class="lots">${d.lots.slice(0, 15).map(lotItem).join('') || '<p class="note">Chưa có lô. Bắt đầu ở Phiếu ngày hoặc gửi đường dẫn cho các khâu.</p>'}</div>
      </div>
    </div>${chiXem() ? '<div class="acts" style="margin-top:24px"><span class="note">Tài khoản này chỉ xem. Muốn đổi mật khẩu thì báo công ty.</span><button id="out" class="ghost">Đăng xuất</button></div>' : ''}`;
  $('#out')?.addEventListener('click', dangXuat);
  bindEvButtons($('#pend') || main, () => dash(main, t));
}
async function dangXuat() {
  await api('/logout', { method: 'POST' }).catch(() => {});
  localStorage.removeItem('txc-me');
  location.href = '/app';
}
const luongLo = (l) => (l.kind === 'giong' ? (l.soCon ? `${fmt(l.soCon, 0)} con` : '') : l.kg != null ? fmt(l.kg) + ' kg' : '');
function lotItem(l) {
  return `<a class="lot" href="/app/lo/${enc(l.id)}" data-go><span class="c">${esc(l.code)}</span><span class="k">${luongLo(l)}</span>
    <span class="s">${esc(KIND[l.kind] || l.kind)}${l.stage ? ' · ' + esc(stageName(l.stage)) : ''}${l.maHo ? ' · hộ ' + esc(l.maHo) : ''}${l.buyer ? ' · ' + esc(l.buyer) : ''} · ${showT(l.updatedAt)}${l.warn ? ` <span class="tag w">${l.warn} lưu ý</span>` : ''}${l.confirmed === false ? ' <span class="tag w">chờ xác nhận</span>' : ''}</span></a>`;
}

// ---------- danh sách lô ----------
async function lots(main, t) {
  const q = new URLSearchParams(location.search);
  main.innerHTML = `<h2>Lô hàng</h2>
    <form id="lf" class="acts">
      <input name="q" value="${esc(q.get('q') || '')}" placeholder="Tìm mã lô, mã hộ, khách mua" aria-label="Tìm" style="flex:2;min-width:200px">
      <select name="status" aria-label="Trạng thái" style="flex:1;min-width:150px">${[['active', 'Đang theo dõi'], ['', 'Tất cả'], ['da-gop', 'Đã gộp'], ['da-tach', 'Đã tách'], ['huy', 'Đã hủy']].map(([v, l]) => `<option value="${v}" ${(q.get('status') ?? 'active') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select name="kind" aria-label="Loại" style="flex:1;min-width:150px"><option value="">Mọi loại</option>${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${q.get('kind') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <button class="dark">Tìm</button></form>
    <div class="acts" style="margin:12px 0">${chiXem() ? '' : '<a class="btn pri" href="/app/tao?khau=lai" data-go>Tạo lô</a><button id="mg" disabled>Gộp các lô đã chọn</button>'}<span class="note" id="cnt"></span></div>
    <div class="lots" id="ll"><p>Đang tải…</p></div>`;
  $('#lf').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    go(`/app/lo?${new URLSearchParams({ q: f.get('q'), status: f.get('status'), kind: f.get('kind') })}`, true);
  };
  const r = await api(`/lots?${new URLSearchParams({ q: q.get('q') || '', status: q.get('status') ?? 'active', kind: q.get('kind') || '', limit: 300 })}`);
  if (!live(t)) return;
  $('#ll').innerHTML = r.lots.length ? r.lots.map((l) => `<div class="lot" style="cursor:default">
      <span class="c"><label style="display:inline-flex;gap:10px;align-items:center">${chiXem() || l.kind === 'giong' ? '' : `<input type="checkbox" data-id="${esc(l.id)}" aria-label="Chọn ${esc(l.code)}">`}<a href="/app/lo/${enc(l.id)}" data-go>${esc(l.code)}</a></label></span>
      <span class="k">${luongLo(l)}</span>
      <span class="s">${esc(KIND[l.kind] || l.kind)} · ${esc(STATUS[l.status] || l.status)}${l.stage ? ' · ' + esc(stageName(l.stage)) : ''}${l.maHo ? ' · hộ ' + esc(l.maHo) : ''}${l.buyer ? ' · ' + esc(l.buyer) : ''} · ${showT(l.updatedAt)}${!l.confirmed ? ' <span class="tag w">chờ xác nhận</span>' : ''}</span></div>`).join('') : '<p class="note">Không có lô nào.</p>';
  $('#cnt').textContent = `${r.lots.length} lô`;
  if (chiXem()) return;
  const sel = () => $$('#ll input:checked').map((i) => i.dataset.id);
  $('#ll').addEventListener('change', () => { $('#mg').disabled = sel().length < 2; });
  $('#mg').onclick = async () => {
    const ids = sel();
    // Hỏi lại số kg còn của từng lô ngay lúc gộp, vì danh sách có thể đã cũ.
    let ds;
    try { ds = (await Promise.all(r.lots.filter((l) => ids.includes(l.id)).map((l) => api(`/lookup/${enc(l.code)}`)))).map((x) => x.lot); } catch (e) { toast(e.message, 6000); return; }
    const het = ds.filter((l) => l.kgCon != null && !(l.kgCon > 0));
    if (het.length) { toast(`${het.map((l) => l.code).join(', ')} đã lấy hết kg, bỏ chọn rồi gộp lại.`, 6000); return; }
    const d = openDialog(`<h3>Gộp ${ids.length} lô</h3><form method="dialog" class="home" novalidate>
      <div id="mLay"><b id="mTong"></b><p class="note">Chỉ lấy một phần thì sửa số kg; phần còn lại vẫn nằm ở lô cũ.</p>${layHtml(ds)}</div>
      <label class="f"><span>Gộp thành</span><select name="kind"><option value="lo">Một lô hàng</option><option value="thung">Một thùng</option><option value="xuat">Một lô xuất</option></select></label>
      <label class="f"><span>Khâu thực hiện</span><select name="role">${stagesOn().filter((s) => s.canMerge || ['vua', 'goi', 'xk'].includes(s.id)).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
      <label class="f"><span>Khách mua</span><input name="buyer"></label><label class="f"><span>Nơi đóng</span><input name="packer"></label>
      <div class="acts"><button class="pri" value="ok">Gộp lô</button><button type="button" data-close>Thôi</button></div></form>`);
    const f = d.el.querySelector('form'), ml = $('#mLay', d.el);
    layWire(ml, ds, (n, kg) => { $('#mTong', d.el).textContent = `Lô mới nặng ${fmt(kg)} kg`; });
    let lay = {};
    f.addEventListener('submit', (e) => { if (e.submitter?.value !== 'ok') return; lay = layRead(ml, ds); if (!lay) e.preventDefault(); });
    if ((await d.closed) !== 'ok') return;
    try {
      const res = await api('/lots/merge', { method: 'POST', body: { ids, lay, kind: f.kind.value, role: f.role.value, buyer: f.buyer.value, packer: f.packer.value } });
      toast(`Đã gộp thành ${res.lot.code}.`);
      go(`/app/lo/${enc(res.lot.id)}`);
    } catch (e) { toast(e.message, 6000); }
  };
}

// ---------- chi tiết lô ----------
async function lotPage(id, main, t) {
  const d = await api(`/lots/${enc(id)}`);
  if (!live(t)) return;
  const l = d.lot;
  const qrText = `${S.me.baseUrl}/q/${l.code}`;
  const fact = (k, v) => (v ? `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>` : '');
  const g = l.giong, xem = chiXem();
  const nut = (html) => (xem ? '' : html);
  const evs = [...d.events].sort((a, b) => String(a.at).localeCompare(String(b.at)));
  main.innerHTML = `<p><a href="/app/lo" data-go>← Lô hàng</a></p>
    <div class="lothead"><div>
      <h2 style="word-break:break-all">${esc(l.code)}</h2>
      <p><span class="tag">${esc(KIND[l.kind] || l.kind)}</span><span class="tag ${l.status === 'huy' ? 'r' : ''}">${esc(STATUS[l.status] || l.status)}</span>${!l.confirmed ? '<span class="tag w">Chờ xác nhận</span>' : ''}${d.stage.cur ? `<span class="tag g">Đang ở: ${esc(stageName(d.stage.cur))}</span>` : ''}</p>
      <div class="figs sm" style="margin:10px 0">${g ? fact('Mã trại giống', g.maTrai) + fact('Mã lứa giống', g.maLua) + fact('Số con xuất', fmt(g.soCon, 0)) + fact('Số con chưa thả', fmt(g.conLai, 0)) : ''}${l.kgCon != null && l.curKg != null && Math.abs(l.kgCon - l.curKg) > 0.005 ? fact('Còn lấy được', fmt(l.kgCon) + ' kg') : ''}${fact('Khối lượng hiện tại', l.curKg != null ? fmt(l.curKg) + ' kg' : l.kg != null ? fmt(l.kg) + ' kg' : '')}${l.curKg != null && l.kg != null && Math.abs(l.curKg - l.kg) > 0.05 ? fact('Lúc tạo lô', fmt(l.kg) + ' kg') : ''}${fact('Số thùng', l.boxes ? fmt(l.boxes, 0) : '')}${fact('Số hộ', d.hoCount ? String(d.hoCount) : '')}${fact('Mã hộ', l.maHo ? `${l.maHo}${l.xa ? ' · ' + l.xa : ''}` : '')}${fact('Khách mua', l.buyer)}${fact('Nơi đóng', l.packer)}</div>
      <p class="note">${esc(l.product || '')}${l.sci ? ' (' + esc(l.sci) + ')' : ''} · ${esc(l.source || '')} · tạo ${showT(l.createdAt)}</p>
      <div class="acts">
        ${g ? '' : nut(`<a class="btn pri" href="/app/ghi/${enc(l.code)}" data-go>Ghi khâu</a>`)}
        ${nut(`<a class="btn" href="/in/tem?lot=${enc(l.id)}" target="_blank" rel="noopener">In tem</a>`)}
        <a class="btn" href="/xem/${enc(l.code)}" target="_blank" rel="noopener">Trang công khai</a>
        ${g ? '' : `${nut(`<button data-a="edit">Sửa thông tin, chứng từ</button>
        <button data-a="boxes">Chia thùng, tạo tem</button>
        <button data-a="split">Tách lô</button>`)}
        <button data-a="print">${xem ? 'In bảng kê, phiếu lô' : 'In biểu mẫu để ký'}</button>`}
        <a class="btn ghost" href="/api/export/${enc(l.id)}.json?dl=1">Tải JSON</a>
        <a class="btn ghost" href="/api/export/${enc(l.id)}.csv">Tải CSV</a>
      </div></div>
      ${nut(`<div class="qr"><img src="/api/qr.svg?text=${enc(qrText)}" alt="Mã QR của ${esc(l.code)}"><div class="note" style="text-align:center;max-width:170px">${d.tags.length ? `${d.tags.length} tem · ${d.tags.filter((x) => x.printed).length} đã in · ${d.tags.reduce((a, x) => a + (x.scans || 0), 0)} lượt khách quét` : 'Chưa có tem'}</div></div>`)}
    </div>
    ${d.warnings.length ? `<h3>Cần kiểm tra</h3><ul class="warns">${d.warnings.map((w) => `<li><b>${esc(w.b || 'Lưu ý')}</b>${esc(w.t)}</li>`).join('')}</ul>` : '<ul class="warns" style="margin-top:12px"><li class="ok">Không thấy điểm cần kiểm tra.</li></ul>'}
    ${d.nhom8 ? bang8(d.nhom8, l) : ''}
    ${d.control ? `<div class="card white" style="margin-top:14px" id="ksCard"><h3 style="margin-top:0">Kiểm soát sản lượng của chuỗi hàng này</h3>${chainDetail(d.control, l.id)}</div>` : ''}
    <div class="two" style="margin-top:18px">
      <div><h3>Hành trình</h3>
        ${evs.length ? `<ul class="tl" id="tl">${evs.map((e) => `<li class="${e.void ? 'void' : !e.confirmed ? 'pend' : ''}">
          <div class="h">${esc(e.type)} · ${esc(stageName(e.role))}${e.lotCode && e.lotCode !== l.code ? ` · <span class="note">${esc(e.lotCode)}</span>` : ''}</div>
          <div class="d">${showT(e.at, e.dateOnly)} · ${esc(e.by || '')}${e.via === 'phieu' ? ' · phiếu ngày' : e.via === 'nhieu-thung' ? ' · ghi nhiều thùng' : e.via === 'kiem-soat' ? ' · việc nội bộ, không hiện công khai' : e.via === 'sua-kg' ? ' · đính chính, không hiện công khai' : e.via === 'lay-ghep' || e.via === 'tra-ghep' ? ' · app tự ghi khi ghép lô' : ''}</div>
          <div class="d">${placeLine(e) || 'Chưa có vị trí'}</div>
          ${dataDl(e)}${thumbs(e.photos)}${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}
          ${e.void ? `<span class="tag r">Đã hủy: ${esc(e.voidReason || '')}</span>` : xem ? (e.confirmed ? '' : '<span class="tag w">Chờ xác nhận</span>') : ['lay-ghep', 'tra-ghep'].includes(e.via) ? '' : !e.confirmed ? `<div class="acts" style="margin-top:6px"><button class="sm dark" data-ok="${esc(e.id)}">Xác nhận</button><button class="sm danger" data-void="${esc(e.id)}">Hủy</button></div>` : `<button class="sm ghost" data-void="${esc(e.id)}" style="margin-top:4px">Hủy lần ghi</button>`}
        </li>`).join('')}</ul>` : '<p class="note">Chưa có lần ghi.</p>'}
        ${d.diary.length ? `<h3>Nhật ký ao</h3><ul class="tl">${d.diary.map((e) => `<li class="${!e.confirmed ? 'pend' : ''}"><div class="h">${esc(e.type)} · hộ ${esc(e.maHo)}</div><div class="d">${showT(e.at, e.dateOnly)}</div>${dataDl(e)}</li>`).join('')}</ul>` : ''}
      </div>
      <div>
        ${d.giong?.length ? `<h3>Lô cua giống</h3><div class="lots" style="margin-bottom:14px">${d.giong.map((x) => `<a class="lot" href="/app/lo/${enc(x.id)}" data-go><span class="c">${esc(x.code)}</span><span class="k">${x.soCon ? fmt(x.soCon, 0) + ' con' : ''}</span><span class="s">${esc([x.source, x.maHo ? 'hộ ' + x.maHo : '', x.soTha ? `thả ${fmt(x.soTha, 0)} con` : ''].filter(Boolean).join(' · '))}</span></a>`).join('')}</div>` : ''}
        <h3>Nguồn gốc</h3>${g ? '<p class="note">Lô cua giống, khâu đầu chuỗi.</p>' : d.tree.length ? tree(d.tree) : `<p class="note">${l.maHo ? `Lô gốc của hộ ${esc(l.maHo)}.` : 'Lô gốc, không gộp từ lô nào.'}</p>`}
        ${d.children.length ? `<h3>Đã chia, gộp thành</h3><div class="lots">${d.children.map((c) => `<a class="lot" href="/app/lo/${enc(c.id)}" data-go><span class="c">${esc(c.code)}</span><span class="k">${c.motPhan ? `lấy ${fmt(c.kgLay)} kg` : `${fmt(c.kg)} kg`}</span><span class="s">${esc(KIND[c.kind] || c.kind)}${c.motPhan ? ` · lô này nặng ${fmt(c.kg)} kg` : ''}</span></a>`).join('')}</div>` : ''}
        <h3>Bản đồ các lần ghi</h3>${mapSvg(evs.filter((e) => !e.void), d.places)}
        <h3>Chứng từ</h3>${l.docs.length ? `<table><thead><tr><th>Chứng từ</th><th>Kg</th><th>Mã HS</th></tr></thead><tbody>${l.docs.map((x) => `<tr><td>${esc(x.ten)}${x.note ? `<div class="note">${esc(x.note)}</div>` : ''}</td><td>${fmt(x.kg)}</td><td>${esc(x.hs || '')}</td></tr>`).join('')}</tbody></table>` : '<p class="note">Chưa ghi chứng từ. Bấm Sửa thông tin, chứng từ.</p>'}
        ${l.checks.length ? `<h3>Kết quả kiểm tra</h3><ul>${l.checks.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        ${d.tags.length ? `<h3>Tem</h3><table><tbody>${d.tags.map((x) => `<tr><td>${esc(x.code)}</td><td>${x.printed ? 'Đã in' : 'Chưa in'}</td><td>${fmt(x.scans, 0)} lượt quét</td></tr>`).join('')}</tbody></table>` : ''}
      </div>
    </div>`;
  const again = () => lotPage(id, main, t);
  bindEvButtons($('#tl') || main, again);
  const bam = (a, fn) => main.querySelector(`[data-a="${a}"]`)?.addEventListener('click', fn);
  bam('edit', () => editLot(l, again));
  bam('boxes', () => makeBoxes(l, again));
  bam('split', () => splitLot(l, again));
  bam('print', () => printMenu(l));
  bindChain($('#ksCard'), again);
}

// Bảng đủ hay thiếu 8 nhóm dữ liệu của một lô.
const TT8 = { du: ['g', 'Đủ'], thieu: ['w', 'Thiếu'], chua: ['r', 'Chưa có'] };
function nutGoi8(id) {
  return `<div class="acts" style="margin-top:10px"><a class="btn" href="/api/export/${enc(id)}/8-nhom.json">Tải gói 8 nhóm (JSON)</a><a class="btn" href="/api/export/${enc(id)}/8-nhom.csv">Tải gói 8 nhóm (CSV)</a></div>`;
}
function bang8(b, l) {
  return `<details class="card white" style="margin-top:14px" id="n8" ${b.du < 8 ? 'open' : ''}><summary><b>8 nhóm dữ liệu truy xuất: đủ ${b.du}/8</b></summary>
    <div class="scroll"><table class="stack"><thead><tr><th>Nhóm</th><th>Tình trạng</th><th>Còn thiếu</th></tr></thead><tbody>${b.nhom.map((n) => {
    const tt = TT8[n.trangThai], thieu = n.muc.filter((m) => m.batBuoc && !m.dat), them = n.muc.filter((m) => !m.batBuoc && !m.dat);
    return `<tr><td data-l="Nhóm"><b>${n.so}. ${esc(n.ten)}</b></td><td data-l="Tình trạng"><span class="tag ${tt[0]}">${tt[1]}</span></td><td data-l="Còn thiếu">${thieu.map((m) => `<div>${esc(m.ten)}${m.thieu?.length ? ` <span class="note">(${esc(m.thieu.slice(0, 6).join(', '))}${m.thieu.length > 6 ? ` và ${m.thieu.length - 6} nơi khác` : ''})</span>` : ''}</div>`).join('') || 'Không thiếu'}${them.length ? `<div class="note">Nên có thêm: ${esc(them.map((m) => m.ten).join(', '))}</div>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>
    <p class="note">${esc(b.ghiChu)}</p>${nutGoi8(l.id)}
    <p class="note">Gói tải về là bản nháp, đã bỏ giá, tọa độ và các ô riêng.</p></details>`;
}

// Chọn biểu mẫu cần in từ một lô.
function printMenu(l) {
  openDialog(`<h3>In biểu mẫu từ ${esc(l.code)}</h3>
    <p class="note">Mở trang in khổ A4, có chỗ ký tên. In ra giấy hoặc lưu thành PDF. Đây là mẫu chung của app; khi công ty có mẫu riêng thì thay theo mẫu của công ty.</p>
    <div class="home">
      ${chiXem() ? '' : `<a class="tile light" href="/in/giao-nhan?lot=${enc(l.id)}" target="_blank" rel="noopener"><span><b>Biên bản giao nhận hàng</b><small>Bên giao, bên nhận, số thùng, số kg, tình trạng hàng</small></span></a>`}
      <a class="tile light" href="/in/bang-ke?lot=${enc(l.id)}" target="_blank" rel="noopener"><span><b>Bảng kê nguồn gốc nguyên liệu</b><small>Từng hộ nuôi, ngày mua, số kg góp vào lô này</small></span></a>
      <a class="tile light" href="/in/phieu-lo?lot=${enc(l.id)}" target="_blank" rel="noopener"><span><b>Phiếu theo dõi lô</b><small>Toàn bộ hành trình qua các khâu, khối lượng từng lần ghi</small></span></a>
      ${chiXem() ? '' : `<a class="tile light" href="/in/tem?lot=${enc(l.id)}" target="_blank" rel="noopener"><span><b>Tem QR</b><small>Tem dán thùng, dán bao</small></span></a>`}
    </div><div class="acts" style="margin-top:12px"><button data-close>Đóng</button></div>`);
}
function tree(nodes) {
  return `<ul class="tree">${nodes.map((n) => `<li><a href="/app/lo/${enc(n.id)}" data-go>${esc(n.code)}</a> · ${esc(KIND[n.kind] || n.kind || '')}${n.motPhan ? ` · lấy ${fmt(n.kgLay)} kg trong ${fmt(n.kg)} kg` : n.kg != null ? ' · ' + fmt(n.kg) + ' kg' : ''}${n.maHo ? ` · hộ ${esc(n.maHo)}${n.xa ? ', ' + esc(n.xa) : ''}` : ''}${n.parents?.length ? tree(n.parents) : ''}</li>`).join('')}</ul>`;
}

// Bản đồ đơn giản bằng hình vẽ, không cần mạng ngoài.
function mapSvg(evs, places) {
  const pts = evs.filter((e) => e.lat != null && e.lng != null);
  const usedPl = places.filter((p) => p.lat != null && (pts.some((e) => e.placeId === p.id) || p.kind === 'ao' && pts.some((e) => e.maHo && e.maHo === p.maHo)));
  const all = [...pts, ...usedPl];
  if (!all.length) return '<p class="note">Chưa có lần ghi nào có tọa độ.</p>';
  let [a, b, c, d] = [Math.min(...all.map((p) => p.lat)), Math.max(...all.map((p) => p.lat)), Math.min(...all.map((p) => p.lng)), Math.max(...all.map((p) => p.lng))];
  if (b - a < 0.01) { a -= 0.005; b += 0.005; }
  if (d - c < 0.01) { c -= 0.005; d += 0.005; }
  const W = 600, H = 380, pad = 44, k = Math.cos(((a + b) / 2) * Math.PI / 180);
  const sx = (W - 2 * pad) / ((d - c) * k), sy = (H - 2 * pad) / (b - a), s = Math.min(sx, sy);
  const ox = (W - (d - c) * k * s) / 2, oy = (H - (b - a) * s) / 2;
  const X = (lng) => ox + (lng - c) * k * s, Y = (lat) => H - oy - (lat - a) * s;
  const grid = [0, 1, 2, 3].map((i) => {
    const lat = a + ((b - a) * i) / 3, lng = c + ((d - c) * i) / 3;
    return `<line class="g" x1="0" x2="${W}" y1="${Y(lat)}" y2="${Y(lat)}"/><text class="gl" x="4" y="${Y(lat) - 3}">${lat.toFixed(3)}</text><line class="g" y1="0" y2="${H}" x1="${X(lng)}" x2="${X(lng)}"/><text class="gl" x="${X(lng) + 3}" y="${H - 4}">${lng.toFixed(3)}</text>`;
  }).join('');
  const route = pts.length > 1 ? `<polyline class="rt" points="${pts.map((e) => `${X(e.lng).toFixed(1)},${Y(e.lat).toFixed(1)}`).join(' ')}"/>` : '';
  const pl = usedPl.map((p) => `<circle class="${p.kind === 'ao' ? 'pn' : 'pt'}" cx="${X(p.lng)}" cy="${Y(p.lat)}" r="8"/><text class="lb" x="${X(p.lng) + 11}" y="${Y(p.lat) + 4}">${esc(p.name)}</text>`).join('');
  const ev = pts.map((e, i) => `<circle class="ev" cx="${X(e.lng)}" cy="${Y(e.lat)}" r="10"/><text class="nb" x="${X(e.lng)}" y="${Y(e.lat) + 4}">${i + 1}</text>`).join('');
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vị trí các lần ghi">${grid}${route}${pl}${ev}</svg>
    <ol class="note" style="padding-left:20px;margin:8px 0 0">${pts.map((e) => `<li>${esc(e.type)} · ${showT(e.at, e.dateOnly)}${e.place ? ' · ' + esc(e.place) : ''}</li>`).join('')}</ol>
    <p class="note">Chấm xanh lá: ao nuôi. Chấm xanh dương: điểm đăng ký khác. Chấm cam đánh số: thứ tự các lần ghi.</p>`;
}

function editLot(l, after) {
  const docRow = (x = {}) => `<div class="prow d" style="grid-template-columns:minmax(0,2fr) minmax(0,.8fr) minmax(0,.8fr) 2.6em"><input name="ten" value="${esc(x.ten || '')}" placeholder="Tên chứng từ" aria-label="Tên chứng từ"><input name="kg" value="${esc(x.kg ?? '')}" placeholder="Kg" inputmode="decimal" aria-label="Kg"><input name="hs" value="${esc(x.hs || '')}" placeholder="Mã HS" aria-label="Mã HS"><button type="button" class="sm ghost" data-rm aria-label="Bỏ dòng">✕</button></div>`;
  const d = openDialog(`<h3>Sửa ${esc(l.code)}</h3><form method="dialog" class="home">
    <div class="grid">
      <label class="f"><span>Sản phẩm</span><input name="product" value="${esc(l.product || '')}"></label>
      <label class="f"><span>Khối lượng hiện tại (kg)</span><input name="kgLo" value="${esc(l.curKg ?? l.kg ?? '')}" inputmode="decimal"></label>
      <label class="f"><span>Lý do sửa khối lượng (bắt buộc nếu đổi số kg)</span><input name="lyDoKg" autocomplete="off" placeholder="Ví dụ: gõ nhầm lúc tạo lô, cân lại"></label>
      <p class="errmsg" id="edErr" role="alert" hidden style="grid-column:1/-1;margin:0"></p>
      <label class="f"><span>Mã hộ</span><input name="maHo" value="${esc(l.maHo || '')}"></label>
      <label class="f"><span>Xã</span><input name="xa" value="${esc(l.xa || '')}"></label>
      <label class="f"><span>Khách mua</span><input name="buyer" value="${esc(l.buyer || '')}"></label>
      <label class="f"><span>Nơi đóng thùng</span><input name="packer" value="${esc(l.packer || '')}"></label>
    </div>
    <div><b>Chứng từ đi kèm</b> <span class="note">(tờ khai, phiếu kiểm dịch, hóa đơn… chỉ ghi tên, kg, mã HS)</span><div id="docs" style="margin-top:6px">${(l.docs.length ? l.docs : [{}]).map(docRow).join('')}</div><button type="button" class="sm" id="addDoc">Thêm chứng từ</button></div>
    <label class="f"><span>Kết quả kiểm tra (mỗi dòng một kết quả)</span><textarea name="checks" rows="3">${esc(l.checks.join('\n'))}</textarea></label>
    <div><b>Các khâu dự kiến</b> <span class="note">(trang công khai hiện "chờ ghi nhận" cho khâu chưa tới)</span><div class="chips" style="margin-top:6px">${stagesOn().map((s) => `<label><input type="checkbox" name="plan" value="${s.id}" ${l.plan.some((p) => p.role === s.id) ? 'checked' : ''}>${esc(s.short || s.name)}</label>`).join('')}</div></div>
    <div class="acts"><button class="pri" value="ok">Lưu</button><button type="button" data-close>Thôi</button></div></form>`);
  const f = d.el.querySelector('form');
  d.el.querySelector('#addDoc').onclick = () => d.el.querySelector('#docs').insertAdjacentHTML('beforeend', docRow());
  d.el.addEventListener('click', (e) => { if (e.target.closest('[data-rm]')) e.target.closest('.prow').remove(); });
  // Đổi số kg mà chưa ghi lý do, hoặc gõ số sai: báo ngay trong hộp, chưa đóng hộp.
  const kgCheck = () => {
    const kgNew = vnNum(f.kgLo.value), kgOld = Number(l.curKg ?? l.kg);
    if (f.kgLo.value.trim() && !(kgNew > 0)) return { el: f.kgLo, why: 'Khối lượng phải là số lớn hơn 0, ví dụ 12,5.' };
    const changed = kgNew != null && Math.abs(kgNew - kgOld) > 0.005;
    if (changed && f.lyDoKg.value.trim().length < 2) return { el: f.lyDoKg, why: `Bạn đổi khối lượng từ ${fmt(kgOld)} kg thành ${fmt(kgNew)} kg. Ghi lý do sửa khối lượng rồi bấm Lưu.` };
    return { changed };
  };
  f.addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'ok') return;
    const bad = kgCheck();
    const box = $('#edErr', d.el);
    if (!bad.why) { box.hidden = true; return; }
    e.preventDefault();
    box.textContent = bad.why; box.hidden = false; bad.el.focus();
  });
  d.closed.then(async (v) => {
    if (v !== 'ok') return;
    const docs = $$('#docs .prow', f).map((r) => ({ ten: r.querySelector('[name=ten]').value, kg: r.querySelector('[name=kg]').value, hs: r.querySelector('[name=hs]').value })).filter((x) => x.ten.trim());
    const plan = $$('input[name=plan]:checked', f).map((i) => ({ role: i.value, text: stageName(i.value) }));
    try {
      // Ô khối lượng của lô đặt tên riêng (kgLo): các dòng chứng từ bên dưới cũng có ô tên "kg", trùng tên thì không đọc được số.
      const kgChanged = !!kgCheck().changed;
      await api(`/lots/${enc(l.id)}`, { method: 'PATCH', body: { product: f.product.value, ...(kgChanged ? { kg: f.kgLo.value, lyDoKg: f.lyDoKg.value } : {}), maHo: f.maHo.value, xa: f.xa.value, buyer: f.buyer.value, packer: f.packer.value, docs, checks: f.checks.value.split('\n').map((x) => x.trim()).filter(Boolean), plan } });
      toast('Đã lưu.');
      after();
    } catch (e) { toast(e.message, 6000); }
  });
}
function makeBoxes(l, after) {
  const d = openDialog(`<h3>Chia ${esc(l.code)} thành thùng</h3><p class="note">Mỗi thùng một mã và một tem QR nối về lô này. Lô đang có ${fmt(l.curKg ?? l.kg)} kg. Để trống ô kg thì app chia đều phần chưa đóng thùng.</p><form method="dialog" class="home">
    <div class="grid"><label class="f"><span>Số thùng</span><input name="n" inputmode="numeric" required></label><label class="f"><span>Kg mỗi thùng</span><input name="kgEach" inputmode="decimal" placeholder="Để trống: chia đều"></label>
    <label class="f"><span>Khách mua</span><input name="buyer" value="${esc(l.buyer || '')}"></label><label class="f"><span>Nơi đóng</span><input name="packer" value="${esc(l.packer || '')}"></label></div>
    <div class="acts"><button class="pri" value="ok">Tạo thùng</button><button type="button" data-close>Thôi</button></div></form>`);
  const f = d.el.querySelector('form');
  d.closed.then(async (v) => {
    if (v !== 'ok') return;
    try {
      const r = await apiKg(`/lots/${enc(l.id)}/boxes`, { method: 'POST', body: { n: f.n.value, kgEach: f.kgEach.value || undefined, buyer: f.buyer.value, packer: f.packer.value } });
      const dd = openDialog(`<h3>Đã tạo ${r.boxes.length} thùng</h3><p>${esc(r.boxes.slice(0, 8).map((b) => b.code).join(', '))}${r.boxes.length > 8 ? '…' : ''}</p><div class="acts"><a class="btn pri" href="/in/tem?batch=${enc(r.batch)}" target="_blank" rel="noopener">In ${r.boxes.length} tem</a><button data-close>Đóng</button></div>`);
      await dd.closed;
      after();
    } catch (e) { if (!e.cancelled) toast(e.message, 7000); }
  });
}
function splitLot(l, after) {
  const total = Number(l.curKg ?? l.kg) || 0;
  const d = openDialog(`<h3>Tách ${esc(l.code)}</h3><p class="note">Ghi số kg từng phần, cách nhau bằng dấu chấm phẩy. Ví dụ: 10; 12,5; 8. Lô đang có ${fmt(total)} kg.</p><form method="dialog" class="home">
    <label class="f"><span>Các phần (kg)</span><input name="parts" required autocomplete="off"></label>
    <p class="note" id="spSum"></p>
    <div class="f"><span>Phần còn lại sau khi tách</span><div class="chips" role="radiogroup" aria-label="Phần còn lại"><label><input type="radio" name="conLai" value="giu" checked>Giữ thành một phần riêng</label><label><input type="radio" name="conLai" value="hao-hut">Là hao hụt (không còn hàng)</label></div></div>
    <label class="f" id="spWhy" hidden><span>Lý do hao hụt</span><input name="lyDoLech" autocomplete="off" list="dl-sp"><datalist id="dl-sp">${(S.me.lyDo?.giam || []).map((o) => `<option value="${esc(o)}">`).join('')}</datalist></label>
    <label class="f"><span>Mỗi phần là</span><select name="kind"><option value="lo">Một lô</option><option value="thung">Một thùng</option></select></label>
    <div class="acts"><button class="pri" value="ok">Tách lô</button><button type="button" data-close>Thôi</button></div></form>`);
  const f = d.el.querySelector('form');
  const partsOf = () => f.parts.value.split(/[;\n]+/).map((x) => x.trim()).filter(Boolean);
  const upd = () => {
    const ps = partsOf().map((x) => vnNum(x));
    const sum = ps.reduce((a, x) => a + (x || 0), 0), rest = Math.round((total - sum) * 100) / 100;
    $('#spSum', d.el).textContent = !ps.length ? '' : ps.some((x) => !(x > 0)) ? 'Có phần chưa phải số lớn hơn 0.' : rest < -0.01 ? `Các phần cộng ${fmt(sum)} kg, nhiều hơn lô ${fmt(-rest)} kg. Sửa lại số.` : rest > 0.01 ? `Các phần cộng ${fmt(sum)} kg, còn lại ${fmt(rest)} kg.` : `Các phần cộng ${fmt(sum)} kg, vừa đủ.`;
    $('#spWhy', d.el).hidden = f.conLai.value !== 'hao-hut';
  };
  f.addEventListener('input', upd); f.addEventListener('change', upd);
  d.closed.then(async (v) => {
    if (v !== 'ok') return;
    try {
      const r = await api(`/lots/${enc(l.id)}/split`, { method: 'POST', body: { parts: partsOf(), kind: f.kind.value, ...(f.conLai.value === 'hao-hut' ? { conLai: 'hao-hut', okLech: true, lyDoLech: f.lyDoLech.value } : {}) } });
      toast(`Đã tách thành ${r.children.length} phần${r.conLai ? `, trong đó phần còn lại ${fmt(r.conLai.kg)} kg mang mã ${r.conLai.code}` : ''}${r.haoHut ? `, ghi hao hụt ${fmt(r.haoHut)} kg` : ''}.`, 7000);
      after();
    } catch (e) { toast(e.message, 7000); }
  });
}

// ---------- kiểm soát sản lượng (công ty chủ chuỗi) ----------
// Lưu một đoạn chữ thành tệp trên máy (bảng CSV).
function saveText(name, text, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const FLAG_HELP = {
  tang: 'Số kg ghi sau nhiều hơn lần ghi trước. Hàng không tự tăng: thường là gõ nhầm hoặc gộp thêm hàng chưa ghi.',
  hao: 'Hao hụt vượt mức cho phép mà chưa có lý do hoặc chưa ghi kg loại ra.',
  gop: 'Tổng kg sau khi gộp, đóng thùng không khớp với các lô đem gộp, đem đóng.',
  cho: 'Có lần ghi của hộ, của lái chưa được công ty xác nhận.',
  dung: 'Chuỗi hàng chưa giao khách mà lâu không có lần ghi mới.',
  'chua-dat': 'Công ty đã kiểm và ghi chưa đạt.',
  'doi-sau-kiem': 'Sau khi công ty kiểm đã có lần ghi mới, cần kiểm lại.',
  'chua-kiem': 'Công ty chưa ghi kết quả kiểm soát cho chuỗi hàng này.',
};
const flagTags = (c) => c.flags.map((f) => `<span class="tag ${f.hot ? 'w' : ''}" title="${esc(FLAG_HELP[f.k] || '')}">${esc(f.t)}</span>`).join('') || '<span class="tag g">Khớp</span>';
const signLine = (c) => (c.sign ? `<span class="tag ${c.sign.ketQua === 'Đạt' ? 'g' : 'r'}">Đã kiểm: ${esc(c.sign.ketQua)}</span> <span class="note">${esc(c.sign.by || '')}, ${showT(c.sign.at)}${c.sign.ghiChu ? ' · ' + esc(c.sign.ghiChu) : ''}</span>` : '<span class="note">Chưa ghi kết quả kiểm soát.</span>');
// Chi tiết một chuỗi hàng: bốn con số chính, các điểm chênh, phần ký kiểm soát.
function chainDetail(c, lotId) {
  const pts = c.points || [];
  return `<div class="figs sm">
      <div><b>${fmt(c.kgIn)} kg</b><span>Mua vào (${c.soHo ? c.soHo + ' hộ' : 'các lô gốc'})</span></div>
      <div><b>${fmt(c.kgNow)} kg</b><span>${c.daGiao ? 'Đã giao khách' : 'Hiện còn'}</span></div>
      <div class="${c.hao > 0.05 ? 'hot' : ''}"><b>${fmt(c.hao)} kg</b><span>Hao hụt (${fmt(c.haoPct, 1)}%)</span></div>
      <div><b>${fmt(c.loaiRa)} kg</b><span>Đã ghi loại ra</span></div>
      ${c.haoCB > 0.005 ? `<div><b>${fmt(c.haoCB)} kg</b><span>Hao khi sơ chế, chế biến</span></div>` : ''}
      <div class="${c.chuaRo > 0.05 ? 'hot' : ''}"><b>${fmt(c.chuaRo)} kg</b><span>Hao hụt chưa rõ lý do</span></div>
    </div>
    <p>${flagTags(c)}</p>
    ${pts.length ? `<div class="scroll"><table class="ks stack"><thead><tr><th>Lúc</th><th>Khâu, việc</th><th>Mã</th><th class="n">Trước</th><th class="n">Sau</th><th class="n">Chênh</th><th>Lý do</th><th>Người ghi</th></tr></thead><tbody>${pts.map((p) => `<tr class="${p.tang || p.chuaRo || (p.delta < 0 && !p.lyDo && !(p.kgLoi > 0) && !(p.haoCB > 0)) ? 'hot' : ''}">
      <td data-l="Lúc">${showT(p.at)}</td><td data-l="Khâu, việc">${esc(p.khau)} · ${esc(p.type)}</td><td data-l="Mã">${p.n > 1 ? esc(p.code) : `<a href="/app/lo/${enc(p.lotId)}" data-go>${esc(p.code)}</a>`}</td>
      <td class="n" data-l="Trước">${fmt(p.before)}</td><td class="n" data-l="Sau">${fmt(p.after)}</td><td class="n" data-l="Chênh"><b>${p.delta > 0 ? '+' : ''}${fmt(p.delta)}</b></td>
      <td data-l="Lý do">${p.goc ? 'Công ty đính chính số mua vào: ' : p.dinhChinh ? 'Công ty đính chính: ' : ''}${esc(p.lyDo || '')}${p.kgLoi ? `${p.lyDo ? ' · ' : ''}loại ra ${fmt(p.kgLoi)} kg` : ''}${p.haoCB ? `${p.lyDo || p.kgLoi ? ' · ' : ''}hao khi sơ chế, chế biến ${fmt(p.haoCB)} kg` : ''}${!p.lyDo && !p.kgLoi && !p.haoCB ? '<span class="tag w">chưa có lý do</span>' : ''}</td><td data-l="Người ghi">${esc(p.by || '')}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="note">Không có điểm chênh khối lượng nào giữa các lần ghi.</p>'}
    <p style="margin-top:10px">${signLine(c)}</p>
    <div class="acts">${chiXem() ? '' : `<button class="sm dark" data-sign="${esc(lotId || c.id)}" data-kq="dat">Ghi kiểm soát: Đạt</button><button class="sm" data-sign="${esc(lotId || c.id)}" data-kq="chua-dat">Ghi: Chưa đạt</button>`}
      <a class="btn sm ghost" href="/in/phieu-lo?lot=${enc(lotId || c.id)}" target="_blank" rel="noopener">In phiếu theo dõi lô</a></div>`;
}
function bindChain(root, after) {
  if (!root) return;
  $$('[data-sign]', root).forEach((b) => {
    b.onclick = async () => {
      const bad = b.dataset.kq === 'chua-dat';
      const note = await ask(bad ? 'Điểm chưa đạt (bắt buộc ghi)' : 'Ghi chú kiểm soát (không bắt buộc)', { placeholder: bad ? 'Ví dụ: hụt 3 kg ở khâu vận chuyển chưa rõ lý do' : 'Ví dụ: đã đối chiếu phiếu cân và chứng từ', okText: bad ? 'Ghi chưa đạt' : 'Ghi đạt', area: true });
      if (note == null) return;
      try {
        await api(`/kiem-soat/${enc(b.dataset.sign)}`, { method: 'POST', body: { ketQua: b.dataset.kq, ghiChu: note } });
        toast('Đã ghi kết quả kiểm soát.');
        after();
      } catch (e) { toast(e.message, 6000); }
    };
  });
}
async function control(main, t) {
  const sp = new URLSearchParams(location.search);
  const flt = { from: sp.get('from') || '', to: sp.get('to') || '', q: sp.get('q') || '', xem: sp.get('xem') || 'tat-ca' };
  const r = await api(`/kiem-soat?from=${enc(flt.from)}&to=${enc(flt.to)}&q=${enc(flt.q)}`);
  if (!live(t)) return;
  const T = r.totals;
  const show = r.chains.filter((c) => flt.xem === 'can-xem' ? c.flags.some((f) => f.hot) : flt.xem === 'chua-kiem' ? !c.sign : flt.xem === 'da-kiem' ? !!c.sign : true);
  const d10 = (iso) => String(iso || '').slice(0, 10);
  main.innerHTML = `<h2>Kiểm soát sản lượng</h2>
    <p class="note">Công ty chủ chuỗi so số kg mua vào với số kg hiện còn hoặc đã giao của từng chuỗi hàng (các lô, thùng có chung nguồn). Chỗ nào chênh thì chỉ rõ ở khâu nào, ai ghi, lý do gì. Mức hỏi lý do đang đặt: tăng quá ${fmt(r.rules.tolPct, 1)}%, hao hụt quá ${fmt(r.rules.askPct, 1)}% (đổi ở Cài đặt).</p>
    <form id="kf" class="grid card white" style="margin-bottom:14px">
      <label class="f"><span>Từ ngày</span><input type="date" name="from" value="${esc(d10(r.from))}"></label>
      <label class="f"><span>Đến ngày</span><input type="date" name="to" value="${esc(d10(r.to))}"></label>
      <label class="f"><span>Tìm mã lô, mã hộ, khách</span><input name="q" value="${esc(flt.q)}" autocomplete="off"></label>
      <div class="acts" style="align-self:end"><button class="dark">Xem</button><button type="button" id="csv">Tải bảng (CSV)</button><button type="button" id="prt">In sổ</button></div>
    </form>
    <div class="figs">
      <div><b>${fmt(T.kgIn, 1)}</b><span>Kg mua vào</span></div>
      <div><b>${fmt(T.kgNow, 1)}</b><span>Kg hiện còn, đã giao</span></div>
      <div class="${T.hao > 0.05 ? 'hot' : ''}"><b>${fmt(T.hao, 1)}</b><span>Kg hao hụt (${fmt(T.haoPct, 1)}%)</span></div>
      <div><b>${fmt(T.loaiRa, 1)}</b><span>Kg đã ghi loại ra</span></div>
      ${T.haoCB > 0.05 ? `<div><b>${fmt(T.haoCB, 1)}</b><span>Kg hao khi sơ chế, chế biến</span></div>` : ''}
      <div class="${T.chuaRo > 0.05 ? 'hot' : ''}"><b>${fmt(T.chuaRo, 1)}</b><span>Kg hao hụt chưa rõ lý do</span></div>
      <div class="${T.canXem ? 'hot' : ''}"><b>${fmt(T.canXem, 0)}/${fmt(T.chains, 0)}</b><span>Chuỗi hàng cần xem</span></div>
      <div><b>${fmt(T.daKiem, 0)}</b><span>Chuỗi đã kiểm</span></div>
    </div>
    <h3>Sản lượng qua từng khâu</h3>
    ${r.stages.length ? `<div class="scroll"><table class="ks"><thead><tr><th>Khâu</th><th>Việc</th><th class="n">Số lần ghi</th><th class="n">Tổng kg</th><th class="n">Kg loại ra</th></tr></thead><tbody>${r.stages.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.type)}</td><td class="n">${fmt(x.n, 0)}</td><td class="n">${fmt(x.kg)}</td><td class="n">${x.kgLoi ? fmt(x.kgLoi) : ''}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Mỗi dòng cộng số kg của các lần ghi việc đó trong kỳ. So dòng trên với dòng dưới để thấy hàng hụt ở đoạn nào.</p>` : '<p class="note">Chưa có lần ghi nào có khối lượng trong kỳ.</p>'}
    <h3>Từng chuỗi hàng (${show.length}${r.more ? ', còn ' + r.more + ' chuỗi chưa hiện' : ''})</h3>
    <div class="seg" id="xem">${[['tat-ca', 'Tất cả'], ['can-xem', 'Cần xem'], ['chua-kiem', 'Chưa kiểm'], ['da-kiem', 'Đã kiểm']].map(([k, n]) => `<button type="button" class="${flt.xem === k ? 'on' : ''}" data-x="${k}" aria-pressed="${flt.xem === k}">${n}</button>`).join('')}</div>
    <div id="chains" style="margin-top:10px">${show.length ? show.map((c, i) => `<details class="card white" style="margin-bottom:8px" data-i="${i}"><summary><b>${esc(c.code)}</b> <span class="note">${esc(KIND[c.kind] || '')} · ${c.soLo} mã${c.soThung ? ', ' + c.soThung + ' thùng' : ''}${c.soHo ? ', ' + c.soHo + ' hộ' : ''}${c.buyer ? ' · ' + esc(c.buyer) : ''}${c.khau ? ' · tới khâu ' + esc(c.khau) : ''}</span><br>
        <span>Mua vào ${fmt(c.kgIn)} kg → ${c.daGiao ? 'đã giao' : 'hiện còn'} ${fmt(c.kgNow)} kg · hao hụt ${fmt(c.hao)} kg (${fmt(c.haoPct, 1)}%)</span> ${flagTags(c)}</summary>
        <div style="margin-top:10px">${chainDetail(c)}<p><a href="/app/lo/${enc(c.id)}" data-go>Mở lô ${esc(c.code)}</a></p></div></details>`).join('') : '<p class="note">Không có chuỗi hàng nào trong kỳ này.</p>'}</div>`;
  const reload = (x = {}) => { const n = { ...flt, ...x }; go(`/app/kiem-soat?from=${enc(n.from)}&to=${enc(n.to)}&q=${enc(n.q)}&xem=${enc(n.xem)}`, true); };
  $('#kf').onsubmit = (e) => { e.preventDefault(); const f = e.target; reload({ from: f.from.value, to: f.to.value, q: f.q.value.trim() }); };
  $$('#xem button').forEach((b) => { b.onclick = () => reload({ xem: b.dataset.x }); });
  $('#prt').onclick = () => { $$('#chains details').forEach((x) => { x.open = true; }); window.print(); };
  $('#csv').onclick = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Chuỗi hàng', 'Số mã', 'Số thùng', 'Số hộ', 'Khách', 'Tới khâu', 'Kg mua vào', 'Kg hiện còn/đã giao', 'Kg hao hụt', '% hao hụt', 'Kg loại ra', 'Kg hao khi sơ chế, chế biến', 'Kg chưa rõ lý do', 'Tình trạng', 'Kiểm soát']];
    for (const c of show) rows.push([c.code, c.soLo, c.soThung, c.soHo, c.buyer, c.khau, c.kgIn, c.kgNow, c.hao, c.haoPct, c.loaiRa, c.haoCB || 0, c.chuaRo, c.flags.map((f) => f.t).join('; '), c.sign ? c.sign.ketQua : 'Chưa kiểm']);
    rows.push([], ['Điểm chênh', 'Lúc', 'Khâu', 'Việc', 'Mã', 'Kg trước', 'Kg sau', 'Chênh', 'Kg loại ra', 'Lý do', 'Người ghi']);
    for (const c of show) for (const p of c.points) rows.push([c.code, p.at, p.khau, p.type, p.code, p.before, p.after, p.delta, p.kgLoi || '', [p.lyDo, p.haoCB ? `hao khi sơ chế, chế biến ${p.haoCB} kg` : ''].filter(Boolean).join('; '), p.by]);
    saveText(`kiem-soat-${d10(r.from)}-${d10(r.to)}.csv`, '\ufeff' + rows.map((x) => x.map(q).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  };
  bindChain($('#chains'), () => control(main, t));
}

// ---------- phiếu ngày ----------
// Đọc "1-3, 5" thành [1,2,3,5], giống máy chủ.
function range(str, max) {
  const o = new Set();
  String(str || '').split(/[,; ]+/).forEach((p) => {
    const m = p.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b) && i - Math.min(a, b) < 1000; i++) if (i >= 1 && i <= max) o.add(i);
  });
  return [...o];
}
const blankPhieu = () => ({
  date: todayVN(), lai: '', daiLy: '', gioDong: '12:00', khach: '', gioGiao: '14:00',
  giaMua: '', muaHo: '', hoaHong: '', thiTruong: 'trong-nuoc', giaBan: '', loaiTien: 'VND', tiGia: '', traBan: 'no', nuocNhap: '', cuaKhau: '',
  thu: [1, 2, 3].map(() => ({ maHo: '', xa: '', kg: '', gio: '08:00', gia: '', tra: 'du' })), dong: [{ tu: '', kg: '' }],
});
let P = null;
async function phieu(main, t) {
  if (!P) P = { ...blankPhieu(), ...(JSON.parse(sessionStorage.getItem('txc-phieu') || 'null') || {}) };
  const curs = S.me.money?.currencies || [];
  const keep = () => sessionStorage.setItem('txc-phieu', JSON.stringify(P));
  const places = S.me.places || [];
  main.innerHTML = `<div id="phr"><h2>Phiếu ngày</h2>
    <p class="note">Nhập cả chuỗi trong ngày một lần: thu mua tại hộ → đóng thùng tại đại lý → giao khách. Lưu xong app tạo lô của từng hộ, mã thùng, tem QR và lô giao khách.</p>
    <div class="acts" style="margin-bottom:12px"><a class="btn ghost" href="/api/phieu/mau.xlsx">Tải mẫu Excel trống</a><label class="btn ghost pick">Nhập từ Excel<input type="file" id="xin" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><button class="ghost" id="xout">Xuất phiếu đang nhập ra Excel</button><button class="ghost" id="clear">Phiếu mới</button></div>
    <div class="card white"><div class="grid">
      <label class="f"><span>Ngày</span><input type="date" data-p="date" value="${esc(P.date)}"></label>
      <label class="f"><span>Mã thương lái</span><input data-p="lai" value="${esc(P.lai)}"></label>
      <label class="f"><span>Đại lý đóng thùng</span><input data-p="daiLy" value="${esc(P.daiLy)}" list="dl-places" placeholder="Chọn hoặc gõ tên điểm"></label>
      <label class="f"><span>Giờ đóng thùng</span><input type="time" data-p="gioDong" value="${esc(P.gioDong)}"></label>
      <label class="f"><span>Giao khách (tên khách)</span><input data-p="khach" value="${esc(P.khach)}"></label>
      <label class="f"><span>Giờ giao</span><input type="time" data-p="gioGiao" value="${esc(P.gioGiao)}"></label>
    </div><datalist id="dl-places">${places.map((p) => `<option value="${esc(p.name)}">`).join('')}</datalist>
    <p class="note">Tên đại lý trùng tên điểm đã đăng ký thì lần ghi tự có mã địa điểm.</p></div>
    <div class="card white"><b>Tiền hàng (nội bộ, không hiện cho người mua)</b>
      <div class="grid" style="margin-top:10px">
        <label class="f"><span>Giá mua chung của ngày (đồng/kg)</span><input data-p="giaMua" value="${esc(P.giaMua)}" inputmode="decimal" placeholder="Dòng nào giá khác thì gõ riêng ở dòng đó"></label>
        <label class="f"><span>Lái mua hộ cho (bỏ trống nếu lái tự mua)</span><input data-p="muaHo" value="${esc(P.muaHo || '')}" list="dl-places" placeholder="Tên đại lý, công ty nhờ mua"></label>
        <label class="f"><span>Hoa hồng của lái (đồng/kg, hoặc gõ 2%)</span><input data-p="hoaHong" value="${esc(P.hoaHong || '')}" autocomplete="off" placeholder="Chỉ ghi khi lái mua hộ"></label>
        <label class="f"><span>Bán cho khách</span><select data-p="thiTruong"><option value="trong-nuoc" ${P.thiTruong !== 'xuat-khau' ? 'selected' : ''}>Trong nước (tiền Việt)</option><option value="xuat-khau" ${P.thiTruong === 'xuat-khau' ? 'selected' : ''}>Xuất khẩu (chọn loại tiền)</option></select></label>
        <label class="f xkf"><span>Loại tiền bán</span><select data-p="loaiTien">${curs.map((c) => `<option value="${esc(c.code)}" ${P.loaiTien === c.code ? 'selected' : ''}>${esc(c.code === 'VND' ? 'Tiền Việt (đồng)' : `${c.name} (${c.code})`)}</option>`).join('')}</select></label>
        <label class="f xkf" id="tgBox"><span id="tgLab">Tỉ giá</span><input data-p="tiGia" value="${esc(P.tiGia)}" inputmode="decimal"></label>
        <label class="f"><span id="gbLab">Giá bán cho 1 kg</span><input data-p="giaBan" value="${esc(P.giaBan)}" inputmode="decimal"></label>
        <label class="f"><span>Khách trả tiền</span><select data-p="traBan"><option value="no" ${P.traBan !== 'du' ? 'selected' : ''}>Ghi nợ, trả sau</option><option value="du" ${P.traBan === 'du' ? 'selected' : ''}>Đã trả đủ</option></select></label>
        <label class="f xkf"><span>Nước nhập khẩu</span><input data-p="nuocNhap" value="${esc(P.nuocNhap)}"></label>
        <label class="f xkf"><span>Cửa khẩu xuất</span><input data-p="cuaKhau" value="${esc(P.cuaKhau)}"></label>
      </div><p class="note" id="moneySum" aria-live="polite"></p></div>
    <h3>1. Thu mua tại hộ</h3>
    <div class="prow" aria-hidden="true"><span class="n">#</span><span class="note">Mã hộ</span><span class="note xa">Xã</span><span class="note">Kg</span><span class="note gio">Giờ</span><span class="note gia">Giá (đ/kg)</span><span class="note tra">Trả hộ</span><span></span></div>
    <div id="thu"></div>
    <div class="acts"><button class="sm" id="addThu">Thêm dòng</button><span class="note" id="sumThu"></span></div>
    <h3>2. Đóng thùng</h3>
    <p class="note">Mỗi dòng là một thùng. Cột "Từ dòng" ghi số dòng thu mua cho vào thùng, ví dụ 1-3 hoặc 1,4,5. Kg để trống thì app cộng từ các dòng.</p>
    <div class="prow d" aria-hidden="true"><span class="n">Thùng</span><span class="note">Từ dòng</span><span class="note">Kg</span><span></span></div>
    <div id="dong"></div>
    <div class="acts"><button class="sm" id="addDong">Thêm thùng</button><button class="sm ghost" id="each">Mỗi dòng thu mua một thùng</button><span class="note" id="sumDong"></span></div>
    <div class="acts" style="margin:18px 0"><button class="pri big" id="save" style="max-width:420px">Lưu phiếu, tạo mã thùng</button></div>
    <div id="res"></div>
    <h3>Phiếu đã lưu</h3><div id="old"><p class="note">Đang tải…</p></div></div>`;
  const root = $('#phr');
  const drawThu = () => {
    $('#thu').innerHTML = P.thu.map((r, i) => `<div class="prow" data-i="${i}"><span class="n">${i + 1}</span><input data-f="maHo" value="${esc(r.maHo)}" aria-label="Mã hộ dòng ${i + 1}" autocomplete="off"><input class="xa" data-f="xa" value="${esc(r.xa)}" aria-label="Xã dòng ${i + 1}"><input data-f="kg" value="${esc(r.kg)}" inputmode="decimal" aria-label="Kg dòng ${i + 1}"><input class="gio" type="time" data-f="gio" value="${esc(r.gio)}" aria-label="Giờ dòng ${i + 1}"><input class="gia" data-f="gia" value="${esc(r.gia || '')}" inputmode="decimal" placeholder="${esc(P.giaMua || '')}" aria-label="Giá mua dòng ${i + 1}"><select class="tra" data-f="tra" aria-label="Trả tiền hộ dòng ${i + 1}"><option value="du" ${r.tra !== 'no' ? 'selected' : ''}>Trả đủ</option><option value="no" ${r.tra === 'no' ? 'selected' : ''}>Ghi nợ</option></select><button class="sm ghost" data-rm aria-label="Bỏ dòng ${i + 1}">✕</button></div>`).join('');
    sums();
  };
  const drawMoney = () => {
    const xk = P.thiTruong === 'xuat-khau';
    if (!xk) P.loaiTien = 'VND';
    $$('.xkf', root).forEach((x) => { x.hidden = !xk; });
    const cur = xk ? P.loaiTien || 'VND' : 'VND';
    $('#tgBox').hidden = !xk || cur === 'VND';
    $('#tgLab').textContent = `Tỉ giá: 1 ${cur} = ? đồng`;
    $('#gbLab').textContent = `Giá bán cho 1 kg (${cur === 'VND' ? 'đồng' : cur})`;
  };
  const drawDong = () => {
    $('#dong').innerHTML = P.dong.map((r, i) => `<div class="prow d" data-i="${i}"><span class="n">T${String(i + 1).padStart(3, '0')}</span><input data-f="tu" value="${esc(r.tu)}" aria-label="Thùng ${i + 1} từ dòng"><input data-f="kg" value="${esc(r.kg)}" inputmode="decimal" aria-label="Kg thùng ${i + 1}"><button class="sm ghost" data-rm aria-label="Bỏ thùng ${i + 1}">✕</button></div>`).join('');
    sums();
  };
  const num = (v) => vnNum(v) || 0;
  const sums = () => {
    const ok = P.thu.filter((r) => r.maHo.trim() && num(r.kg) > 0);
    const kg = ok.reduce((a, r) => a + num(r.kg), 0);
    $('#sumThu').textContent = `${ok.length} dòng hợp lệ · ${fmt(kg)} kg`;
    $('#sumDong').textContent = `${P.dong.filter((r) => r.tu.trim()).length} thùng`;
    const giaOf = (r) => num(String(r.gia || '').trim() ? r.gia : P.giaMua);
    const mua = ok.reduce((a, r) => a + Math.round(num(r.kg) * giaOf(r)), 0);
    const no = ok.filter((r) => r.tra === 'no').reduce((a, r) => a + Math.round(num(r.kg) * giaOf(r)), 0);
    const cur = P.thiTruong === 'xuat-khau' ? P.loaiTien || 'VND' : 'VND';
    const ban = num(P.giaBan) * kg, rate = cur === 'VND' ? 1 : num(P.tiGia);
    // Hoa hồng của lái khi mua hộ: số đồng cho 1 kg, hoặc phần trăm tiền mua (gõ kèm %).
    const hhT = String(P.hoaHong || '').replace(/\s/g, '');
    const hh = !String(P.muaHo || '').trim() || !hhT ? 0 : hhT.endsWith('%') ? Math.round(mua * (num(hhT.slice(0, -1)) || 0) / 100) : Math.round(kg * (num(hhT) || 0));
    $('#moneySum').textContent = [
      mua ? `Tiền mua: ${fmtMoney(mua)}${no ? ` (còn nợ hộ ${fmtMoney(no)})` : ''}${String(P.muaHo || '').trim() ? `, ${String(P.muaHo).trim()} trả, lái trả thay` : ''}` : 'Chưa nhập giá mua: phiếu chỉ lưu khối lượng, không tính tiền.',
      hh ? `Hoa hồng của lái: ${fmtMoney(hh)}` : '',
      ban ? `Tiền bán: ${fmtMoney(ban, cur)}${cur !== 'VND' && rate ? ` ≈ ${fmtMoney(Math.round(ban * rate))}` : ''}` : '',
      mua && ban && (cur === 'VND' || rate) ? `Chênh lệch bán trừ mua: ${fmtMoney(Math.round(ban * rate) - mua)} (chưa trừ chi phí khác)` : '',
    ].filter(Boolean).join(' · ');
  };
  drawThu(); drawDong(); drawMoney(); sums();
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.p) {
      P[el.dataset.p] = el.value;
      if (el.dataset.p === 'loaiTien') { const c = curs.find((x) => x.code === el.value); P.tiGia = c && c.code !== 'VND' && c.rate ? String(c.rate) : ''; $('[data-p="tiGia"]', root).value = P.tiGia; }
      if (['thiTruong', 'loaiTien'].includes(el.dataset.p)) drawMoney();
      if (el.dataset.p === 'giaMua') $$('#thu input.gia').forEach((x) => { x.placeholder = P.giaMua; });
      sums();
    }
    const row = el.closest('[data-i]');
    if (row && el.dataset.f) {
      const list = row.parentElement.id === 'thu' ? P.thu : P.dong;
      list[+row.dataset.i][el.dataset.f] = el.value;
      sums();
    }
    keep();
  });
  root.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (!rm || !rm.closest('#thu, #dong')) return;
    const row = rm.closest('[data-i]');
    const isThu = row.parentElement.id === 'thu';
    (isThu ? P.thu : P.dong).splice(+row.dataset.i, 1);
    isThu ? drawThu() : drawDong();
    keep();
  });
  // Dán nhiều dòng từ Excel vào ô mã hộ: cột mã hộ, xã, kg, giờ (2 cột: mã hộ, kg).
  root.addEventListener('paste', (e) => {
    const row = e.target.closest('#thu [data-i]');
    const text = e.clipboardData?.getData('text') || '';
    if (!row || !/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const lines = text.replace(/\r/g, '').split('\n').map((l) => l.split('\t').map((c) => c.trim())).filter((c) => c.some(Boolean));
    let i = +row.dataset.i;
    for (const c of lines) {
      const r = c.length === 2 ? { maHo: c[0], xa: '', kg: c[1] } : { maHo: c[0], xa: c[1] || '', kg: c[2] || '', gio: /^\d\d?:\d\d$/.test(c[3] || '') ? c[3].padStart(5, '0') : undefined, gia: c[4] || undefined };
      P.thu[i] = { ...(P.thu[i] || { gio: '08:00', gia: '', tra: 'du' }), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)) };
      i++;
    }
    drawThu(); keep();
    toast(`Đã dán ${lines.length} dòng.`);
  });
  $('#addThu').onclick = () => { P.thu.push({ maHo: '', xa: '', kg: '', gio: P.thu.at(-1)?.gio || '08:00', gia: '', tra: P.thu.at(-1)?.tra || 'du' }); drawThu(); keep(); $('#thu .prow:last-child input').focus(); };
  $('#addDong').onclick = () => { P.dong.push({ tu: '', kg: '' }); drawDong(); keep(); };
  $('#each').onclick = () => { P.dong = P.thu.map((r, i) => (r.maHo.trim() && num(r.kg) > 0 ? { tu: String(i + 1), kg: '' } : null)).filter(Boolean); drawDong(); keep(); };
  $('#clear').onclick = async () => { if (await confirmBox('Xóa phiếu đang nhập để làm phiếu mới?', 'Phiếu mới')) { P = blankPhieu(); keep(); phieu(main, t); } };
  $('#xout').onclick = () => download('/phieu/mau', `phieu-ngay-${P.date}.xlsx`, { method: 'POST', body: P }).catch((e) => toast(e.message));
  $('#xin').onchange = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const r = await api('/phieu/doc-excel', { method: 'POST', raw: await f.arrayBuffer(), type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      P = { ...blankPhieu(), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== '' && v != null)) };
      P.thu = P.thu.map((x) => ({ gia: '', tra: 'du', ...x }));
      if (!P.thu.length) P.thu = blankPhieu().thu;
      if (!P.dong.length) P.dong = [{ tu: '', kg: '' }];
      keep();
      toast(`Đã đọc ${r.thu.length} dòng thu mua, ${r.dong.length} thùng.`);
      phieu(main, t);
    } catch (err) { toast(err.message, 6000); }
  };
  $('#save').onclick = async () => {
    const ok = P.thu.filter((r) => r.maHo.trim() && num(r.kg) > 0);
    if (!ok.length) { toast('Chưa có dòng thu mua nào có mã hộ và kg.'); return; }
    const nBox = P.dong.filter((r) => r.tu.trim()).length;
    const used = new Set(P.dong.flatMap((r) => range(r.tu, P.thu.length)));
    const unused = P.thu.map((r, i) => (r.maHo.trim() && num(r.kg) > 0 && !used.has(i + 1) ? i + 1 : null)).filter(Boolean);
    const kgThu = ok.reduce((a, r) => a + num(r.kg), 0);
    const kgDong = P.dong.reduce((a, r) => a + (String(r.kg).trim() ? num(r.kg) : range(r.tu, P.thu.length).reduce((x, k) => x + num(P.thu[k - 1]?.kg || 0), 0)), 0);
    const warn = [unused.length ? `Dòng chưa vào thùng nào: ${unused.join(', ')}.` : '', nBox && Math.abs(kgThu - kgDong) > 0.05 ? `Tổng kg thu mua ${fmt(kgThu)} khác tổng kg các thùng ${fmt(kgDong)}.` : ''].filter(Boolean).join(' ');
    if (num(P.giaBan) > 0 && !P.khach.trim()) { toast('Có giá bán thì nhập tên khách.'); return; }
    if (String(P.hoaHong || '').trim() && !String(P.muaHo || '').trim()) { toast('Có hoa hồng của lái thì ghi lái mua hộ cho ai. Lái tự mua thì xóa ô hoa hồng.', 6000); return; }
    if (P.thiTruong === 'xuat-khau' && P.loaiTien !== 'VND' && num(P.giaBan) > 0 && !(num(P.tiGia) > 0)) { toast(`Nhập tỉ giá: 1 ${P.loaiTien} bằng bao nhiêu đồng.`); return; }
    if (!(await confirmBox(`Lưu phiếu ngày ${P.date.split('-').reverse().join('/')}: ${ok.length} dòng thu mua, ${nBox} thùng${P.khach ? ', giao ' + P.khach : ''}?${warn ? ' Lưu ý: ' + warn : ''} ${$('#moneySum').textContent}`, 'Lưu phiếu'))) return;
    try {
      const r = await api('/phieu', { method: 'POST', body: P });
      $('#res').innerHTML = `<div class="card ok"><h3>Đã lưu phiếu</h3><p>${r.rows} lô hộ nuôi · ${r.boxes.length} thùng${r.xuat ? ` · lô giao khách ${esc(r.xuat)}` : ''}</p>
        ${r.unused.length ? `<p class="bar">Dòng thu mua chưa cho vào thùng nào: ${r.unused.join(', ')}. Các lô hộ này vẫn được lưu.</p>` : ''}
        <div class="acts">${r.boxes.length ? `<a class="btn pri" href="/in/tem?phieu=${enc(r.id)}" target="_blank" rel="noopener">In ${r.boxes.length} tem thùng</a>` : ''}<a class="btn" href="/api/phieu/${enc(r.id)}.xlsx">Tải kết quả Excel</a></div></div>`;
      P = blankPhieu(); keep();
      drawThu(); drawDong();
      $$('[data-p]').forEach((i) => { i.value = P[i.dataset.p]; });
      drawMoney(); sums();
      loadOld();
      $('#res').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { toast(e.message, 6000); }
  };
  const loadOld = async () => {
    const r = await api('/phieu');
    if (!live(t)) return;
    $('#old').innerHTML = r.list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Ngày</th><th>Mã phiếu</th><th>Kết quả</th><th></th></tr></thead><tbody>${r.list.map((x) => `<tr><td data-l="Ngày">${esc(x.date.split('-').reverse().join('/'))}</td><td data-l="Mã">${esc(x.code)}</td><td data-l="Kết quả">${x.result.rows} lô hộ · ${x.result.boxes?.length || 0} thùng${x.result.xuat ? ' · ' + esc(x.result.xuat) : ''}</td><td><div class="acts"><a class="btn sm" href="/in/tem?phieu=${enc(x.id)}" target="_blank" rel="noopener">In tem</a><a class="btn sm ghost" href="/api/phieu/${enc(x.id)}.xlsx">Excel</a><button class="sm ghost" data-again="${esc(x.id)}">Dùng lại</button></div></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Chưa có phiếu nào.</p>';
    // Dùng lại phiếu cũ: giữ danh sách hộ, giá, khách; đổi sang ngày hôm nay, xóa số kg.
    $$('[data-again]').forEach((b) => { b.onclick = async () => {
      if (!(await confirmBox('Lấy danh sách hộ, giá và khách của phiếu này làm phiếu hôm nay? Số kg để trống cho bạn nhập lại.', 'Dùng lại'))) return;
      try {
        const o = (await api(`/phieu/${enc(b.dataset.again)}/du-lieu`)).data;
        // Số lưu trong máy chủ không có dấu chấm ngăn hàng nghìn: hiện lại kiểu Việt (250.000) cho dễ đọc.
        const nf = (v) => (typeof v === 'number' || /^\d+$/.test(String(v ?? '')) ? fmt(Number(v), 4) : v ?? '');
        P = { ...blankPhieu(), ...o, giaMua: nf(o.giaMua), giaBan: nf(o.giaBan), tiGia: nf(o.tiGia), date: todayVN(), thu: (o.thu || []).map((x) => ({ tra: 'du', ...x, gia: nf(x.gia), kg: '' })), dong: (o.dong || []).map((x) => ({ ...x, kg: '' })) };
        keep(); phieu(main, t); window.scrollTo(0, 0);
      } catch (e) { toast(e.message, 6000); }
    }; });
  };
  loadOld();
}

// ---------- tem QR ----------
async function tags(main, t) {
  const q = new URLSearchParams(location.search).get('q') || '';
  const [r, { settings: st }] = await Promise.all([api(`/tags?q=${enc(q)}`), api('/settings')]);
  if (!live(t)) return;
  const c = r.counts;
  let types = (st.crabTypes || []).map((x) => ({ ...x }));
  const sizes = (b) => ['100x100', '100x70', '70x50'].map((s) => `<a class="btn sm ghost" href="/in/tem?batch=${enc(b)}&size=${s}" target="_blank" rel="noopener">${s.replace('x', '×')}</a>`).join('') + `<a class="btn sm ghost" href="/in/tem?batch=${enc(b)}&size=100x70&mau=xk" target="_blank" rel="noopener">Tem xuất khẩu Việt–Anh</a>`;
  main.innerHTML = `<h2>Tem QR</h2>
    <div class="figs"><div><b>${fmt(c.total, 0)}</b><span>Tổng số tem</span></div><div><b>${fmt(c.blank, 0)}</b><span>Tem còn trống</span></div><div><b>${fmt(c.printed, 0)}</b><span>Đã in</span></div><div><b>${fmt(c.scanned, 0)}</b><span>Đã có khách quét</span></div><div><b>${fmt(c.recent, 0)}</b><span>Khách quét 30 ngày qua</span></div></div>
    <div class="two">
      <form class="card white" id="tb"><h3>Tạo đợt tem in sẵn</h3><p class="note">Tem trống in trước, dán lên thùng lúc đóng, rồi quét để gán vào lô.</p>
        <div class="grid"><label class="f"><span>Số tem (tối đa 2000)</span><input name="n" inputmode="numeric" required></label><label class="f"><span>Tên đợt</span><input name="name" placeholder="Ví dụ: Tem tháng 12"></label></div>
        <div class="acts" style="margin-top:10px"><button class="pri">Tạo đợt tem</button></div><div id="tbr"></div></form>
      <div class="card white"><h3>Gán tem trống vào lô</h3><p class="note">Quét tem trống, rồi quét hoặc chọn lô cần dán.</p><button class="dark" id="asg">Quét tem trống</button></div>
    </div>
    <h3>Các đợt tem</h3>
    ${r.batches.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Đợt</th><th>Số tem</th><th>Đã gán</th><th>Đã in</th><th>Khách quét</th><th>In theo khổ</th></tr></thead><tbody>${r.batches.map((b) => `<tr><td data-l="Đợt">${esc(b.batch)}<div class="note">${showT(b.created)}</div></td><td data-l="Số tem">${b.n}</td><td data-l="Đã gán">${b.used}</td><td data-l="Đã in">${b.printed}</td><td data-l="Khách quét">${b.scanned}</td><td><div class="acts">${sizes(b.batch)}</div></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Chưa có tem.</p>'}
    <p class="note">Trang in mở được trên máy tính và điện thoại. Có hai cách: bấm "In tem" để in thẳng, hoặc "Lưu ảnh tem" để in bằng app của máy in tem cầm tay.</p>
    <div class="card white" id="loai"></div>
    <h3>Tìm tem</h3><form id="ts" class="acts"><input name="q" value="${esc(q)}" placeholder="Mã tem hoặc tên đợt" aria-label="Tìm tem" style="flex:1;min-width:200px"><button class="dark">Tìm</button></form>
    <div class="scroll"><table class="stack"><thead><tr><th>Mã tem</th><th>Đợt</th><th>Gắn vào</th><th>In</th><th>Khách quét</th></tr></thead><tbody>${r.tags.slice(0, 200).map((x) => `<tr><td data-l="Mã">${esc(x.code)}</td><td data-l="Đợt">${esc(x.batch || '')}</td><td data-l="Gắn vào">${x.lotId ? `<a href="/app/lo/${enc(x.lotId)}" data-go>${esc(x.lotCode)}</a>` : '<span class="tag w">Còn trống</span>'}</td><td data-l="In">${x.printed ? 'Đã in' : 'Chưa'}</td><td data-l="Khách quét">${x.scans}${x.lastScan ? ' · ' + showT(x.lastScan) : ''}</td></tr>`).join('')}</tbody></table></div>`;
  // Mã cố định theo loại cua: mọi con cùng loại mang chung một mã, không gắn mã riêng từng con.
  const common = S.stage.ho?.evs.find((e) => e.name === 'Thu hoạch')?.f.find((f) => f.k === 'loai')?.opts || [];
  const drawLoai = () => {
    $('#loai').innerHTML = `<h3>Mã cố định theo loại cua</h3>
      <p class="note">Dùng cho tem nhỏ buộc vào từng con: mọi con cùng loại mang chung một mã. Người mua quét thấy loại cua, vùng nuôi và cơ sở chịu trách nhiệm. Muốn xem hành trình từng lô thì quét tem trên thùng.</p>
      ${types.map((x, i) => `<div class="prow d l" data-i="${i}"><span class="n">${esc(x.code || 'Mới')}</span><input data-t="name" value="${esc(x.name)}" placeholder="Tên loại, ví dụ Cua gạch" aria-label="Tên loại ${i + 1}"><input data-t="note" value="${esc(x.note || '')}" placeholder="Mô tả ngắn (không bắt buộc)" aria-label="Mô tả loại ${i + 1}"><input data-t="gtin" value="${esc(x.gtin || '')}" placeholder="Mã GTIN đã được cấp (nếu có)" inputmode="numeric" aria-label="Mã GTIN loại ${i + 1}"><button class="sm ghost" type="button" data-rmt="${i}" aria-label="Bỏ loại ${i + 1}">✕</button></div>`).join('')}
      <div class="acts"><button class="sm" type="button" id="addT">Thêm loại</button>${common.filter((n) => n !== 'Lẫn loại' && !types.some((x) => x.name === n)).length ? '<button class="sm ghost" type="button" id="addCommon">Thêm các loại thường gặp</button>' : ''}<button class="dark" type="button" id="saveT">Lưu danh sách loại</button></div>
      ${types.some((x) => x.code) ? `<div class="acts" style="margin-top:10px"><label class="f" style="max-width:160px"><span>Số tem mỗi loại</span><input id="nT" inputmode="numeric" value="20"></label><button class="pri" type="button" id="printT">In tem theo loại</button></div>` : ''}`;
    $$('#loai [data-t]').forEach((i) => { i.oninput = () => { types[+i.closest('[data-i]').dataset.i][i.dataset.t] = i.value; }; });
    $$('#loai [data-rmt]').forEach((b) => { b.onclick = () => { types.splice(+b.dataset.rmt, 1); drawLoai(); }; });
    $('#addT').onclick = () => { types.push({ code: '', name: '', note: '' }); drawLoai(); $$('#loai .prow').at(-1).querySelector('input').focus(); };
    $('#addCommon')?.addEventListener('click', () => { for (const n of common) if (n !== 'Lẫn loại' && !types.some((x) => x.name === n)) types.push({ code: '', name: n, note: '' }); drawLoai(); });
    $('#saveT').onclick = async () => {
      try {
        const x = await api('/settings', { method: 'PUT', body: { crabTypes: types.filter((y) => y.name.trim()) } });
        types = x.settings.crabTypes.map((y) => ({ ...y }));
        toast('Đã lưu danh sách loại cua.');
        drawLoai();
      } catch (e) { toast(e.message, 6000); }
    };
    $('#printT')?.addEventListener('click', () => { window.open(`/in/loai?n=${enc(Math.max(1, Math.min(200, Math.round(vnNum($('#nT').value) || 1))))}`, '_blank', 'noopener'); });
  };
  drawLoai();
  $('#ts').onsubmit = (e) => { e.preventDefault(); go(`/app/tem?q=${enc(e.target.q.value)}`, true); };
  $('#tb').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const x = await api('/tags/batch', { method: 'POST', body: { n: e.target.n.value, name: e.target.name.value } });
      $('#tbr').innerHTML = `<p>Đã tạo ${x.n} tem, đợt "${esc(x.batch)}".</p><div class="acts">${sizes(x.batch)}</div>`;
    } catch (err) { toast(err.message, 6000); }
  };
  $('#asg').onclick = async () => {
    const tag = await openScanner({ title: 'Quét tem trống' });
    if (!tag) return;
    try {
      const a = await api(`/lookup/${enc(tag)}`);
      if (a.kind !== 'blank-tag') { toast(a.kind === 'lot' ? `Tem ${tag} đã gắn vào ${a.lot.code}.` : `Không thấy tem ${tag}.`, 6000); return; }
      const lot = await pickLot(`Chọn lô để gán tem ${tag}`);
      if (!lot) return;
      await api(`/tags/${enc(tag)}/assign`, { method: 'POST', body: { lotId: lot.id } });
      toast(`Đã gán tem ${tag} vào ${lot.code}.`);
      tags(main, t);
    } catch (err) { toast(err.message, 6000); }
  };
}
// Chọn lô: gõ tìm hoặc quét mã lô.
function pickLot(title) {
  const d = openDialog(`<h3>${esc(title)}</h3><div class="acts"><input id="pq" placeholder="Gõ mã lô, mã hộ" aria-label="Tìm lô" style="flex:1;min-width:180px"><button class="dark" id="pscan" type="button">Quét mã lô</button></div><div class="lots" id="pl" style="margin-top:10px"></div><div class="acts" style="margin-top:10px"><button data-close>Thôi</button></div>`);
  let picked = null, timer = 0;
  const load = async () => {
    const r = await api(`/lots?status=active&limit=30&q=${enc(d.el.querySelector('#pq').value)}`);
    d.el.querySelector('#pl').innerHTML = r.lots.map((l) => `<button type="button" class="lot" data-id="${esc(l.id)}" data-code="${esc(l.code)}"><span class="c">${esc(l.code)}</span><span class="k">${fmt(l.kg)} kg</span><span class="s">${esc(KIND[l.kind] || '')}${l.maHo ? ' · hộ ' + esc(l.maHo) : ''}</span></button>`).join('') || '<p class="note">Không thấy lô.</p>';
  };
  d.el.querySelector('#pq').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
  d.el.querySelector('#pl').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { picked = { id: b.dataset.id, code: b.dataset.code }; d.close('ok'); } });
  d.el.querySelector('#pscan').onclick = async () => {
    const c = await openScanner({ title: 'Quét mã lô' });
    if (!c) return;
    const r = await api(`/lookup/${enc(c)}`).catch(() => null);
    if (r?.kind === 'lot') { picked = { id: r.lot.id, code: r.lot.code }; d.close('ok'); } else toast('Mã vừa quét không phải lô hàng.');
  };
  load();
  return d.closed.then((v) => (v === 'ok' ? picked : null));
}

// ---------- người dùng, điểm ----------
const KINDU = { worker: 'Người ở khâu', farmer: 'Hộ nuôi', helper: 'Người ghi giúp hộ', coso: 'Cơ sở đứng tên mã (chỉ xem)', admin: 'Tài khoản công ty' };
const roleOf = (u) => (u.kind === 'worker' ? stageName(u.role) : u.kind === 'farmer' ? `Hộ ${u.maHo || ''}${u.xa ? ' · ' + u.xa : ''}` : u.kind === 'helper' ? `Ghi giúp ${u.households.length} hộ` : u.kind === 'coso' ? 'Xem mọi lô, không thấy tiền, người dùng, cài đặt' : 'Công ty');
async function users(main, t) {
  const [r, pl, ck] = await Promise.all([api('/users'), api('/places'), api('/cong-khai')]);
  if (!live(t)) return;
  S.me.places = pl.places;
  const places = pl.places;
  const pname = (id) => places.find((p) => p.id === id)?.name || '';
  main.innerHTML = `<h2>Người dùng</h2>
    <div class="bar info">Mỗi người một đường dẫn riêng, gửi qua Zalo. Người nhận bấm là vào, không cần mật khẩu. Ai cầm đường dẫn là ghi được dưới tên người đó, nên dặn không chuyển cho người khác. Mất máy hoặc lộ đường dẫn thì bấm Đổi đường dẫn. App chỉ lưu tên gọi và mã hộ, không lưu số căn cước, số điện thoại.</div>
    <div class="acts" style="margin-bottom:10px"><button class="pri" id="addU">Thêm người</button></div>
    <div class="scroll"><table class="stack"><thead><tr><th>Tên gọi</th><th>Vai trò</th><th>Điểm</th><th>Duyệt</th><th>Lần vào gần nhất</th><th></th></tr></thead><tbody>
    ${r.users.map((u) => `<tr style="${u.active ? '' : 'opacity:.55'}"><td data-l="Tên"><b>${esc(u.name)}</b>${u.note ? `<div class="note">${esc(u.note)}</div>` : ''}</td><td data-l="Vai trò">${esc(KINDU[u.kind])}<div class="note">${esc(roleOf(u))}</div></td><td data-l="Điểm">${esc(pname(u.placeId))}</td><td data-l="Duyệt">${u.kind === 'admin' || u.kind === 'coso' ? '' : u.needsApproval ? 'Chờ công ty duyệt' : 'Hiện ngay'}</td><td data-l="Lần vào">${u.lastSeen ? showT(u.lastSeen) : 'Chưa'}</td>
      <td><div class="acts">${u.link ? `<button class="sm dark" data-share="${esc(u.id)}">Gửi đường dẫn</button><button class="sm ghost" data-relink="${esc(u.id)}">Đổi đường dẫn</button>` : ''}<button class="sm ghost" data-edit="${esc(u.id)}">Sửa</button><button class="sm ghost" data-act="${esc(u.id)}">${u.active ? 'Tắt' : 'Bật lại'}</button></div></td></tr>`).join('')}
    </tbody></table></div>
    <h2 style="margin-top:24px">Điểm đăng ký</h2>
    <p class="note">Ao nuôi, điểm gom, vựa, xưởng, kho, cửa khẩu. Mỗi điểm có mã địa điểm. Lần ghi ở gần điểm nào (trong bán kính cài đặt) tự nhận mã của điểm đó.</p>
    <div class="acts" style="margin-bottom:10px"><button class="pri" id="addP">Thêm điểm</button></div>
    <div class="scroll"><table class="stack"><thead><tr><th>Mã địa điểm</th><th>Tên</th><th>Khâu</th><th>Tọa độ</th><th>Mã hộ, xã</th><th></th></tr></thead><tbody>
    ${places.map((p) => `<tr><td data-l="Mã">${esc(p.code)}</td><td data-l="Tên">${esc(p.name)}<div class="note">${p.kind === 'ao' ? 'Ao nuôi' : 'Điểm'}${p.address ? ' · ' + esc(p.address) : ''}${p.gln ? ' · GLN ' + esc(p.gln) : ''}</div></td><td data-l="Khâu">${esc(stageName(p.role) || '')}</td><td data-l="Tọa độ">${p.lat != null ? `<a href="https://www.google.com/maps?q=${p.lat},${p.lng}" target="_blank" rel="noopener">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</a>` : '<span class="tag w">Chưa có</span>'}</td><td data-l="Hộ">${esc([p.maHo, p.xa].filter(Boolean).join(' · '))}</td><td><button class="sm ghost" data-pedit="${esc(p.id)}">Sửa</button></td></tr>`).join('') || '<tr><td colspan="6" class="note">Chưa có điểm nào.</td></tr>'}
    </tbody></table></div>
    <h2 style="margin-top:24px">Mã hộ trên trang người mua</h2>
    <p class="note">Hộ tự chọn trong app, hoặc công ty ghi thay theo lời hộ. Hộ không đồng ý thì trang người mua, tem và gói 8 nhóm không có mã hộ; công ty vẫn thấy. Hộ chưa trả lời thì mã hộ đang hiện như trước.</p>
    ${ck.ds.length ? `<div class="scroll"><table class="stack" id="ckt"><thead><tr><th>Mã hộ</th><th>Hộ trả lời</th><th>Ngày ghi</th></tr></thead><tbody>${ck.ds.map((x) => `<tr><td data-l="Mã hộ">${esc(x.maHo)}</td><td data-l="Trả lời"><select data-ck="${esc(x.maHo)}" aria-label="Hộ ${esc(x.maHo)} trả lời">${x.dongY == null ? '<option value="" selected>Chưa trả lời</option>' : ''}<option value="1" ${x.dongY === true ? 'selected' : ''}>Đồng ý hiện mã hộ</option><option value="0" ${x.dongY === false ? 'selected' : ''}>Không đồng ý, ẩn mã hộ</option></select></td><td data-l="Ngày ghi">${x.at ? showT(x.at) : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Chưa có hộ nào.</p>'}`;
  const again = () => users(main, t);
  const byId = (id) => r.users.find((u) => u.id === id);
  $$('[data-ck]').forEach((i) => { i.onchange = async () => { if (!i.value) return; try { const k = await api('/cong-khai', { method: 'POST', body: { maHo: i.dataset.ck, dongY: i.value === '1' } }); toast(k.dongY ? `Hộ ${k.maHo}: đồng ý hiện mã hộ.` : `Hộ ${k.maHo}: đã ẩn mã hộ.`); again(); } catch (e) { toast(e.message, 6000); } }; });
  $('#addU').onclick = () => userForm(null, places, async (u) => { again(); if (u?.link) shareLink(u); });
  $('#addP').onclick = () => placeForm(null, again);
  $$('[data-share]').forEach((b) => { b.onclick = () => shareLink(byId(b.dataset.share)); });
  $$('[data-edit]').forEach((b) => { b.onclick = () => userForm(byId(b.dataset.edit), places, again); });
  $$('[data-pedit]').forEach((b) => { b.onclick = () => placeForm(places.find((p) => p.id === b.dataset.pedit), again); });
  $$('[data-relink]').forEach((b) => {
    b.onclick = async () => {
      const u = byId(b.dataset.relink);
      if (!(await confirmBox(`Đổi đường dẫn của ${u.name}? Đường dẫn cũ sẽ không dùng được nữa.`, 'Đổi đường dẫn'))) return;
      try { const x = await api(`/users/${enc(u.id)}/link`, { method: 'POST' }); shareLink({ ...u, link: x.link }); again(); } catch (e) { toast(e.message); }
    };
  });
  $$('[data-act]').forEach((b) => {
    b.onclick = async () => {
      const u = byId(b.dataset.act);
      if (u.active && !(await confirmBox(`Tắt ${u.name}? Người này sẽ không ghi được nữa. Dữ liệu đã ghi vẫn giữ.`, 'Tắt'))) return;
      try { await api(`/users/${enc(u.id)}`, { method: 'PATCH', body: { active: !u.active } }); again(); } catch (e) { toast(e.message); }
    };
  });
}
function shareLink(u) {
  const co = S.me.settings.company || 'công ty';
  const msg = `Chào ${u.name}. Đây là đường dẫn ghi truy xuất nguồn gốc cua của ${co}, dành riêng cho ${u.name} (${roleOf(u)}):\n${u.link}\nBấm vào là dùng được, không cần mật khẩu. Lần đầu mở, cho phép dùng máy ảnh và vị trí. Mở trong Chrome hoặc Safari rồi thêm ra màn hình chính. Không chuyển đường dẫn này cho người khác.`;
  const d = openDialog(`<h3>Gửi đường dẫn cho ${esc(u.name)}</h3>
    <div class="qr" style="margin-bottom:10px"><img src="/api/qr.svg?text=${enc(u.link)}" alt="Mã QR đường dẫn của ${esc(u.name)}"></div>
    <p class="note">Gửi tin nhắn dưới đây qua Zalo, hoặc cho người đó quét mã QR này bằng máy ảnh điện thoại.</p>
    <label class="f"><span>Tin nhắn</span><textarea rows="7" readonly id="msg">${esc(msg)}</textarea></label>
    <div class="acts" style="margin-top:10px">${navigator.share ? '<button class="pri" id="sh">Chia sẻ</button>' : ''}<button class="dark" id="cp">Sao chép tin nhắn</button><button id="cl">Sao chép đường dẫn</button><button class="ghost" data-close>Đóng</button></div>`);
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast('Đã sao chép. Dán vào Zalo để gửi.'); } catch { d.el.querySelector('#msg').select(); toast('Chọn và sao chép bằng tay.'); } };
  d.el.querySelector('#sh')?.addEventListener('click', () => navigator.share({ title: 'Đường dẫn ghi truy xuất', text: msg }).catch(() => {}));
  d.el.querySelector('#cp').onclick = () => copy(msg);
  d.el.querySelector('#cl').onclick = () => copy(u.link);
}
function userForm(u, places, after) {
  const isNew = !u;
  const kind = u?.kind || 'worker';
  const stages = stagesOn().filter((s) => s.id !== 'ho');
  const d = openDialog(`<h3>${isNew ? 'Thêm người' : 'Sửa ' + esc(u.name)}</h3><form method="dialog" class="home">
    ${isNew ? `<label class="f"><span>Loại</span><select name="kind">${Object.entries(KINDU).map(([k, v]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
    <label class="f"><span>Tên gọi</span><input name="name" value="${esc(u?.name || '')}" placeholder="Ví dụ: Anh Ba vựa Tân Thành" required></label>
    <label class="f" data-for="worker"><span>Khâu</span><select name="role">${stages.map((s) => `<option value="${s.id}" ${u?.role === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <div class="grid" data-for="farmer"><label class="f"><span>Mã hộ</span><input name="maHo" value="${esc(u?.maHo || '')}" placeholder="Ví dụ: H012"></label><label class="f"><span>Xã</span><input name="xa" value="${esc(u?.xa || '')}"></label></div>
    <label class="f" data-for="helper"><span>Các hộ được ghi giúp (mỗi dòng: mã hộ, xã; tối đa 20)</span><textarea name="hh" rows="5" placeholder="H012, Tân Thành">${esc((u?.households || []).map((h) => `${h.maHo}${h.xa ? ', ' + h.xa : ''}`).join('\n'))}</textarea></label>
    <div class="grid" data-for="admin coso">${isNew ? '<label class="f"><span>Tên đăng nhập</span><input name="login" autocomplete="off"></label>' : ''}<label class="f"><span>${isNew ? 'Mật khẩu' : 'Mật khẩu mới (để trống nếu giữ)'}</span><input name="password" type="password" autocomplete="new-password" minlength="8"></label></div>
    <label class="f" data-not="admin coso"><span>Điểm của người này (dùng khi điện thoại không lấy được vị trí)</span><select name="placeId"><option value="">Không</option>${places.map((p) => `<option value="${esc(p.id)}" ${u?.placeId === p.id ? 'selected' : ''}>${esc(p.name)} · ${esc(p.code)}</option>`).join('')}</select></label>
    <label class="chk" data-not="admin coso"><input type="checkbox" name="needsApproval" ${u ? (u.needsApproval ? 'checked' : '') : 'data-auto'}> Phần người này ghi phải chờ công ty xác nhận</label>
    <label class="f"><span>Ghi chú</span><input name="note" value="${esc(u?.note || '')}" placeholder="Không ghi số căn cước, số điện thoại"></label>
    <div class="acts"><button class="pri" value="ok">${isNew ? 'Tạo và lấy đường dẫn' : 'Lưu'}</button><button type="button" data-close>Thôi</button></div></form>`);
  const f = d.el.querySelector('form');
  const sync = () => {
    const k = f.kind ? f.kind.value : kind;
    $$('[data-for]', f).forEach((x) => x.classList.toggle('hide', !x.dataset.for.split(' ').includes(k)));
    const mk = k === 'admin' || k === 'coso';
    if (isNew) f.querySelector('button[value=ok]').textContent = mk ? 'Tạo tài khoản' : 'Tạo và lấy đường dẫn';
    $$('[data-not]', f).forEach((x) => x.classList.toggle('hide', x.dataset.not.split(' ').includes(k)));
    const ap = f.needsApproval;
    if (ap.dataset.auto !== undefined) ap.checked = k === 'farmer' || k === 'helper' || (k === 'worker' && !!S.stage[f.role.value]?.needsApproval);
  };
  f.kind?.addEventListener('change', sync);
  f.role.addEventListener('change', sync);
  f.needsApproval.addEventListener('change', () => { delete f.needsApproval.dataset.auto; });
  sync();
  d.closed.then(async (v) => {
    if (v !== 'ok') return;
    const k = f.kind ? f.kind.value : kind;
    const households = f.hh.value.split('\n').map((x) => x.split(',')).map(([m, ...xa]) => ({ maHo: (m || '').trim(), xa: xa.join(',').trim() })).filter((h) => h.maHo);
    const body = { name: f.name.value, note: f.note.value, placeId: f.placeId.value, needsApproval: f.needsApproval.checked };
    if (k === 'worker') body.role = f.role.value;
    if (k === 'farmer') { body.maHo = f.maHo.value; body.xa = f.xa.value; }
    if (k === 'helper') body.households = households;
    if ((k === 'admin' || k === 'coso') && f.password.value) body.password = f.password.value;
    try {
      if (isNew) {
        body.kind = k;
        if (k === 'admin' || k === 'coso') body.login = f.login.value;
        const r = await api('/users', { method: 'POST', body });
        toast('Đã tạo.');
        after(r.user);
      } else {
        await api(`/users/${enc(u.id)}`, { method: 'PATCH', body });
        toast('Đã lưu.');
        after();
      }
    } catch (e) { toast(e.message, 6000); }
  });
}
function placeForm(p, after) {
  const d = openDialog(`<h3>${p ? 'Sửa điểm ' + esc(p.code) : 'Thêm điểm'}</h3><form method="dialog" class="home">
    <label class="f"><span>Tên điểm</span><input name="name" value="${esc(p?.name || '')}" placeholder="Ví dụ: Ao hộ H012, Vựa Tân Thành" required></label>
    <div class="grid">
      <label class="f"><span>Khâu</span><select name="role"><option value="">Không gắn khâu</option>${stagesOn().map((s) => `<option value="${s.id}" ${p?.role === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="f"><span>Loại</span><select name="kind"><option value="diem">Điểm (vựa, kho, xưởng…)</option><option value="ao" ${p?.kind === 'ao' ? 'selected' : ''}>Ao nuôi</option></select></label>
      <label class="f"><span>Mã hộ (nếu là ao)</span><input name="maHo" value="${esc(p?.maHo || '')}"></label>
      <label class="f"><span>Xã</span><input name="xa" value="${esc(p?.xa || '')}"></label>
      <label class="f full"><span>Địa chỉ</span><input name="address" value="${esc(p?.address || '')}"></label>
      <label class="f"><span>Vĩ độ</span><input name="lat" value="${esc(p?.lat ?? '')}" inputmode="decimal" placeholder="Ví dụ 9.1769"></label>
      <label class="f"><span>Kinh độ</span><input name="lng" value="${esc(p?.lng ?? '')}" inputmode="decimal" placeholder="Ví dụ 105.1524"></label>
      <label class="f full"><span>Mã GLN của cơ sở (13 số, chỉ nhập mã đã được cấp)</span><input name="gln" value="${esc(p?.gln || '')}" inputmode="numeric" autocomplete="off"></label>
      ${p ? '' : '<label class="f full"><span>Mã địa điểm (để trống: app tự tạo)</span><input name="code"></label>'}
    </div>
    <div class="card white"><b>Giấy chứng nhận của cơ sở</b><p class="note">Ví dụ: giấy chứng nhận cơ sở đủ điều kiện an toàn thực phẩm, mã số cơ sở nuôi, chứng nhận VietGAP. Hiện trên trang công khai kèm số giấy và ngày hết hạn. Không ghi giấy tờ cá nhân.</p>
      <div id="certs"></div><button type="button" class="sm" id="addCert">Thêm giấy chứng nhận</button></div>
    <div class="acts"><button type="button" class="dark" id="here">Lấy vị trí nơi tôi đang đứng</button><span class="note" id="hm"></span></div>
    <div class="acts"><button class="pri" value="ok">Lưu điểm</button><button type="button" data-close>Thôi</button></div></form>`);
  const f = d.el.querySelector('form');
  const certs = (p?.certs || []).map((c) => ({ ...c }));
  const drawCerts = () => {
    d.el.querySelector('#certs').innerHTML = certs.map((c, i) => `<div class="grid" data-c="${i}" style="margin:8px 0;padding-bottom:8px;border-bottom:1px dashed var(--line)">
      <label class="f"><span>Tên giấy</span><input data-ck="ten" value="${esc(c.ten || '')}"></label><label class="f"><span>Số</span><input data-ck="so" value="${esc(c.so || '')}"></label>
      <label class="f"><span>Nơi cấp</span><input data-ck="noiCap" value="${esc(c.noiCap || '')}"></label><label class="f"><span>Hết hạn</span><input type="date" data-ck="hetHan" value="${esc(c.hetHan || '')}"></label>
      <div class="full"><button type="button" class="sm ghost" data-rc="${i}">Bỏ giấy này</button></div></div>`).join('');
    d.el.querySelectorAll('[data-ck]').forEach((i) => { i.oninput = () => { certs[+i.closest('[data-c]').dataset.c][i.dataset.ck] = i.value; }; });
    d.el.querySelectorAll('[data-rc]').forEach((b) => { b.onclick = () => { certs.splice(+b.dataset.rc, 1); drawCerts(); }; });
  };
  drawCerts();
  d.el.querySelector('#addCert').onclick = () => { certs.push({ ten: '', so: '', noiCap: '', hetHan: '' }); drawCerts(); };
  d.el.querySelector('#here').onclick = () => {
    const hm = d.el.querySelector('#hm');
    hm.textContent = 'Đang lấy vị trí…';
    navigator.geolocation?.getCurrentPosition((x) => { f.lat.value = x.coords.latitude.toFixed(6); f.lng.value = x.coords.longitude.toFixed(6); hm.textContent = `Sai số khoảng ${Math.round(x.coords.accuracy)} m.`; }, () => { hm.textContent = 'Không lấy được vị trí. Bật định vị hoặc nhập tay.'; }, { enableHighAccuracy: true, timeout: 15000 });
  };
  d.closed.then(async (v) => {
    if (v !== 'ok') return;
    const body = { name: f.name.value, role: f.role.value, kind: f.kind.value, maHo: f.maHo.value, xa: f.xa.value, address: f.address.value, lat: f.lat.value, lng: f.lng.value, gln: f.gln.value, certs: certs.filter((c) => String(c.ten || '').trim()) };
    if (!p) body.code = f.code.value;
    try {
      await api(p ? `/places/${enc(p.id)}` : '/places', { method: p ? 'PATCH' : 'POST', body });
      toast('Đã lưu điểm.');
      after();
    } catch (e) { toast(e.message, 6000); }
  });
}

// ---------- xuất dữ liệu ----------
async function exportPage(main, t) {
  const from = todayVN().slice(0, 8) + '01';
  main.innerHTML = `<h2>Xuất dữ liệu truy xuất</h2>
    <div class="two">
      <div class="card white"><h3>Theo lô hoặc thùng</h3><p class="note">Kiểm thông tin tối thiểu rồi tải tệp JSON (dạng sự kiện theo kiểu GS1 EPCIS) hoặc CSV để doanh nghiệp tự nạp lên hệ thống của mình hoặc cổng truy xuất.</p>
        <button class="dark" id="pick">Chọn lô</button><div id="chk"></div></div>
      <form class="card white" id="xf"><h3>Bảng Excel các lần ghi</h3><p class="note">Mọi lần ghi trong khoảng ngày, không kèm giá mua.</p>
        <div class="grid"><label class="f"><span>Từ ngày</span><input type="date" name="from" value="${from}"></label><label class="f"><span>Đến ngày</span><input type="date" name="to" value="${todayVN()}"></label></div>
        <div class="acts" style="margin-top:10px"><button class="pri">Tải Excel</button></div></form>
    </div>
    <div class="card"><h3>Căn cứ dùng để thiết kế app</h3>
      <ul>
        <li><b>Thông tư 02/2024/TT-BKHCN</b> ngày 28/3/2024 của Bộ Khoa học và Công nghệ, hiệu lực từ 01/6/2024: thông tin truy xuất tối thiểu gồm tên sản phẩm, hình ảnh, tên và địa chỉ cơ sở, các công đoạn; mỗi công đoạn có mã truy vết sản phẩm, mã truy vết địa điểm, thời gian sự kiện (Điều 6). Đã có sửa đổi bởi Thông tư 07/2024/TT-BKHCN, app chưa kiểm nội dung sửa đổi.</li>
        <li><b>Thông tư 17/2021/TT-BNNPTNT</b> ngày 20/12/2021 của Bộ Nông nghiệp và Phát triển nông thôn, hiệu lực từ 02/02/2022: nguyên tắc truy xuất "một bước trước, một bước sau" (Điều 4).</li>
        <li><b>Công văn 15269/BNNMT-CĐS</b> ngày 29/12/2026 của Bộ Nông nghiệp và Môi trường: 8 nhóm dữ liệu truy xuất nguồn gốc toàn trình (Phụ lục I). Là công văn hướng dẫn, app đọc qua bản tóm tắt.</li>
        <li><b>Nghị định 37/2026/NĐ-CP</b> ngày 23/01/2026: Điều 22; Điều 23 khoản 5, 6, 8.</li>
        <li><b>TCVN 12850:2019</b> yêu cầu chung đối với hệ thống truy xuất nguồn gốc; <b>TCVN 13274:2020</b> về mã truy xuất, <b>TCVN 13275:2020</b> về vật mang dữ liệu.</li>
      </ul>
      <p class="note">Các điều, khoản trên được đọc qua bản tóm tắt và trang tra cứu văn bản, chưa đối chiếu nguyên văn bản gốc; tình trạng hiệu lực cần kiểm lại trước khi dùng làm căn cứ chính thức. Thời hạn lưu hồ sơ theo quy định của bộ quản lý ngành, app chưa xác định con số cụ thể nên không tự xóa dữ liệu.</p>
      <p class="note">App chưa kết nối với cổng truy xuất nào của nhà nước và chưa đối chiếu với tài liệu kỹ thuật kết nối của Bộ Nông nghiệp và Môi trường. App không tự đăng ký tài khoản hay nộp dữ liệu lên cổng nhà nước; doanh nghiệp tự nạp tệp đã tải.</p></div>`;
  $('#xf').onsubmit = (e) => { e.preventDefault(); location.href = `/api/export-excel?from=${e.target.from.value}&to=${e.target.to.value}`; };
  $('#pick').onclick = async () => {
    const l = await pickLot('Chọn lô, thùng cần xuất');
    if (!l) return;
    const b = await api(`/export/${enc(l.id)}.json`);
    const pass = b.kiemTra.filter((x) => x.dat).length;
    $('#chk').innerHTML = `<h3 style="margin-top:14px">${esc(b.maTruyXuat)} · đạt ${pass}/${b.kiemTra.length} mục</h3>
      <ul class="warns">${b.kiemTra.map((x) => `<li class="${x.dat ? 'ok' : ''}"><b>${x.dat ? 'Đạt' : 'Thiếu'}: ${esc(x.muc)}</b>${!x.dat && x.goiY ? esc(x.goiY) : ''}</li>`).join('')}</ul>
      ${b.canKiemTra.length ? `<h3>Cần kiểm tra thêm</h3><ul class="warns">${b.canKiemTra.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="acts" style="margin-top:10px"><a class="btn pri" href="/api/export/${enc(l.id)}.json?dl=1">Tải JSON</a><a class="btn" href="/api/export/${enc(l.id)}.csv">Tải CSV</a><a class="btn ghost" href="/app/lo/${enc(l.id)}" data-go>Xem lô</a></div>
      ${nutGoi8(l.id)}<p class="note">Gói 8 nhóm là bản nháp xếp theo 8 nhóm dữ liệu truy xuất toàn trình, đã bỏ giá, tọa độ và các ô riêng. Chưa theo chuẩn kỹ thuật của cổng quốc gia.</p>
      <details><summary>Xem trước nội dung JSON</summary><pre>${esc(JSON.stringify(b, null, 2).slice(0, 20000))}</pre></details>`;
  };
}

// ---------- cài đặt ----------
async function settings(main, t) {
  const [{ settings: st, code }, au] = await Promise.all([api('/settings'), api('/audit')]);
  if (!live(t)) return;
  const off = st.stagesOff || [];
  let photo = st.productPhoto;
  main.innerHTML = `<h2>Cài đặt</h2>
    <form id="sf" class="card white home" style="max-width:none">
      <h3>Cơ sở chịu trách nhiệm (hiện trên trang công khai)</h3>
      <div class="grid"><label class="f"><span>Tên công ty</span><input name="company" value="${esc(st.company)}"></label><label class="f"><span>Số điện thoại liên hệ (của công ty)</span><input name="hotline" value="${esc(st.hotline)}"></label>
      <label class="f full"><span>Địa chỉ</span><input name="address" value="${esc(st.address)}"></label>
      <label class="f"><span>Trang web (in trên tem xuất khẩu)</span><input name="website" value="${esc(st.website || '')}"></label>
      <label class="f"><span>Mã số cơ sở đóng gói (nếu đã được cấp)</span><input name="packerCode" value="${esc(st.packerCode || '')}"></label></div>
      <h3>Sản phẩm</h3>
      <div class="grid"><label class="f"><span>Tên sản phẩm</span><input name="product" value="${esc(st.product)}"></label><label class="f"><span>Tên khoa học</span><input name="sci" value="${esc(st.sci)}"></label>
      <label class="f"><span>Tên tiếng Anh (in trên tem xuất khẩu)</span><input name="productEn" value="${esc(st.productEn || '')}"></label>
      <label class="f"><span>Mã HS</span><input name="hs" value="${esc(st.hs)}" inputmode="numeric"></label><label class="f"><span>Xuất xứ</span><input name="origin" value="${esc(st.origin)}"></label></div>
      <h3>Mã GS1 (nếu doanh nghiệp đã được cấp)</h3>
      <div class="grid"><label class="f"><span>Mã sản phẩm GTIN (8, 12, 13 hoặc 14 số)</span><input name="gtin" value="${esc(st.gtin || '')}" inputmode="numeric" autocomplete="off"></label><label class="f"><span>Mã cơ sở GLN (13 số)</span><input name="gln" value="${esc(st.gln || '')}" inputmode="numeric" autocomplete="off"></label></div>
      <p class="note">Chỉ nhập mã đã được cấp. App kiểm số cuối, sai thì không nhận; app không tự tạo mã. Chưa có thì để trống.</p>
      <p class="note">Kiểm tra tên khoa học đúng loài cua đang nuôi với cơ sở giống hoặc kết quả định loài (cua bùn có nhiều loài thuộc giống Scylla) trước khi in tem.</p>
      <div class="acts"><span id="pp">${photo ? `<img src="/anh/${enc(photo)}" alt="Ảnh sản phẩm" style="width:96px;height:96px;object-fit:cover;border-radius:10px">` : '<span class="tag w">Chưa có ảnh sản phẩm</span>'}</span><label class="btn pick">Chọn ảnh sản phẩm<input type="file" accept="image/*" id="pf"></label></div>
      <label class="chk"><input type="checkbox" name="pubDiary" ${st.pubDiary ? 'checked' : ''}> Hiện nhật ký ao (thả giống, dùng thuốc) trên trang công khai</label>
      <h3>Đối chiếu</h3>
      <div class="grid"><label class="f"><span>Lệch kg cho phép giữa hai khâu (%)</span><input name="kgTolerancePct" value="${esc(st.kgTolerancePct)}" inputmode="decimal"></label><label class="f"><span>Bán kính nhận điểm đăng ký (mét)</span><input name="placeRadiusM" value="${esc(st.placeRadiusM)}" inputmode="numeric"></label>
      <label class="f"><span>Hao hụt quá mức này thì app hỏi lý do (%)</span><input name="lossAskPct" value="${esc(st.lossAskPct ?? 3)}" inputmode="decimal"></label>
      <label class="f"><span>Hàng đứng yên quá số ngày này thì báo</span><input name="staleDays" value="${esc(st.staleDays ?? 2)}" inputmode="numeric"></label></div>
      <p class="note">Hai mức trên là số công ty tự đặt theo thực tế của mình, không phải mức theo quy định. Số kg ghi sau nhiều hơn lần trước quá mức "lệch cho phép" thì app cũng dừng lại hỏi.</p>
      <h3>Mã lô của công ty</h3>
      <div class="grid"><label class="f"><span>Tiền tố mã (2 đến 8 chữ in hoa, số)</span><input name="codePrefix" value="${esc(st.codePrefix || '')}" placeholder="${esc(code.prefix)}" autocomplete="off"></label>
      <label class="f"><span>Mẫu mã lô</span><input name="codePattern" value="${esc(st.codePattern || '')}" placeholder="${esc(code.pattern)}" autocomplete="off"></label></div>
      <p class="note">Ví dụ mã theo mẫu đang gõ: <b id="codeSample">${esc(code.sample)}</b> <span id="codeErr" class="errmsg" style="display:inline"></span><br>
      Trong mẫu dùng được: {MA} tiền tố, {NGAY} ngày dạng 211226, {YYYY} {YY} {MM} {DD} năm tháng ngày, {STT} số thứ tự tăng dần (thêm số chữ số: {STT4}), {RAND} chữ số ngẫu nhiên (thêm độ dài: {RAND6}). Mẫu phải có {STT} hoặc {RAND}. Ví dụ: LO-{YY}{MM}{DD}-{STT3}. Để trống thì dùng mẫu mặc định. Mã thùng lấy mã lô thêm -T001, -T002. Mã đã cấp không đổi khi sửa mẫu.</p>
      <h3>Các khâu dùng trong chuỗi</h3>
      <div class="chips">${S.me.stages.map((s) => `<label><input type="checkbox" name="stage" value="${s.id}" ${off.includes(s.id) ? '' : 'checked'}>${esc(s.name)}</label>`).join('')}</div>
      <div><button class="pri">Lưu cài đặt</button></div>
    </form>
    <form id="pw" class="card white"><h3>Đổi mật khẩu của bạn</h3><div class="grid"><label class="f"><span>Mật khẩu mới (từ 8 ký tự)</span><input type="password" name="a" autocomplete="new-password" minlength="8"></label><label class="f"><span>Gõ lại</span><input type="password" name="b" autocomplete="new-password"></label></div><div class="acts" style="margin-top:10px"><button class="dark">Đổi mật khẩu</button></div></form>
    <div class="acts"><button id="out" class="ghost">Đăng xuất</button></div>
    <details class="card white"><summary>Nhật ký thao tác (200 lần gần nhất)</summary><div class="scroll"><table class="stack"><thead><tr><th>Lúc</th><th>Người</th><th>Việc</th><th>Đối tượng</th></tr></thead><tbody>${au.rows.map((a) => `<tr><td data-l="Lúc">${showT(a.at)}</td><td data-l="Người">${esc(a.name || '')}</td><td data-l="Việc">${esc(a.action)}</td><td data-l="Đối tượng">${esc(a.target || '')}</td></tr>`).join('')}</tbody></table></div></details>`;
  $('#pf').onchange = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      photo = await uploadBlob(await shrink(f, 1400));
      $('#pp').innerHTML = `<img src="/anh/${enc(photo)}" alt="Ảnh sản phẩm" style="width:96px;height:96px;object-fit:cover;border-radius:10px">`;
      toast('Đã tải ảnh. Bấm Lưu cài đặt.');
    } catch (err) { toast(err.message); }
  };
  // Xem thử mã theo mẫu đang gõ.
  let tm = 0;
  const tryCode = () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const f = $('#sf');
      if (!f) return;
      try {
        const x = await api('/settings/thu-ma', { method: 'POST', body: { codePrefix: f.codePrefix.value.trim(), codePattern: f.codePattern.value.trim() } });
        $('#codeSample').textContent = x.sample; $('#codeErr').textContent = '';
      } catch (err) { $('#codeErr').textContent = err.message; }
    }, 350);
  };
  $('#sf').codePrefix.oninput = tryCode; $('#sf').codePattern.oninput = tryCode;
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const on = $$('input[name=stage]:checked', f).map((i) => i.value);
    const body = { company: f.company.value, hotline: f.hotline.value, address: f.address.value, product: f.product.value, sci: f.sci.value, hs: f.hs.value, origin: f.origin.value, gtin: f.gtin.value, gln: f.gln.value, website: f.website.value, packerCode: f.packerCode.value, productEn: f.productEn.value, productPhoto: photo, pubDiary: f.pubDiary.checked, kgTolerancePct: f.kgTolerancePct.value, placeRadiusM: f.placeRadiusM.value, lossAskPct: f.lossAskPct.value, staleDays: f.staleDays.value, codePrefix: f.codePrefix.value.trim(), codePattern: f.codePattern.value.trim(), stagesOff: S.me.stages.map((s) => s.id).filter((id) => !on.includes(id)) };
    try {
      await api('/settings', { method: 'PUT', body });
      S.me = await api('/me');
      S.stage = Object.fromEntries(S.me.stages.map((s) => [s.id, s]));
      toast('Đã lưu cài đặt.');
    } catch (err) { toast(err.message, 6000); }
  };
  $('#pw').onsubmit = async (e) => {
    e.preventDefault();
    const { a, b } = e.target;
    if (a.value.length < 8) { toast('Mật khẩu từ 8 ký tự.'); return; }
    if (a.value !== b.value) { toast('Hai lần gõ không giống nhau.'); return; }
    try { await api(`/users/${enc(S.me.user.id)}`, { method: 'PATCH', body: { password: a.value } }); toast('Đã đổi mật khẩu.'); e.target.reset(); } catch (err) { toast(err.message); }
  };
  $('#out').onclick = dangXuat;
}

// ---------- tiền hàng: công nợ, bảng giá, loại tiền và tỉ giá ----------
async function moneyPage(main, t) {
  const sp = new URLSearchParams(location.search);
  const flt = { status: sp.get('status') ?? 'no', q: sp.get('q') || '', from: sp.get('from') || '', to: sp.get('to') || '' };
  const qs = new URLSearchParams(Object.entries(flt).filter(([, v]) => v)).toString();
  const [r, pr] = await Promise.all([api(`/money?${qs}`), api('/prices')]);
  if (!live(t)) return;
  const curs = r.currencies.map((c) => ({ ...c }));
  const evs = r.events;
  const loaiOpts = S.stage.ho?.evs.find((e) => e.name === 'Thu hoạch')?.f.find((f) => f.k === 'loai')?.opts || [];
  const again = () => moneyPage(main, t);
  const owing = r.sums.filter((x) => x.conLai > 0);
  main.innerHTML = `<h2>Tiền hàng</h2>
    <p class="note">Giá, thành tiền, đã trả, còn nợ của từng lần mua bán. Bên nhận hàng trả tiền cho bên giao. Lái, điểm gom, vựa mua hộ bên khác thì bên nhờ mua là bên trả, người mua hộ được hoa hồng. Mua bán trong nước chỉ dùng tiền Việt; xuất khẩu, nhập khẩu chọn loại tiền và nhập tỉ giá. Các số này chỉ công ty và người ghi thấy, không hiện cho người mua quét tem.</p>
    ${r.totals.length ? r.totals.map((x) => `<div class="figs cur" data-cur="${esc(x.cur)}"><div><b>${fmtMoney(x.tien, x.cur)}</b><span>Thành tiền (${esc(x.cur === 'VND' ? 'tiền Việt' : x.cur)})</span></div><div><b>${fmtMoney(x.daTra, x.cur)}</b><span>Đã trả</span></div><div class="${x.conLai > 0 ? 'hot' : ''}"><b>${fmtMoney(x.conLai, x.cur)}</b><span>Còn nợ</span></div></div>`).join('') : '<div class="figs"><div><b>0 đ</b><span>Chưa có lần mua bán nào ghi giá</span></div></div>'}
    ${r.hhTotal?.n ? `<div class="figs cur" data-cur="hh"><div><b>${fmtMoney(r.hhTotal.tien)}</b><span>Hoa hồng mua hộ (${r.hhTotal.n} lần, không cộng vào tiền hàng)</span></div><div><b>${fmtMoney(r.hhTotal.daTra)}</b><span>Đã trả</span></div><div class="${r.hhTotal.conLai > 0 ? 'hot' : ''}"><b>${fmtMoney(r.hhTotal.conLai)}</b><span>Còn nợ</span></div></div>` : ''}
    <form id="mf" class="card white"><div class="grid">
      <label class="f"><span>Hiện</span><select name="status"><option value="no" ${flt.status === 'no' ? 'selected' : ''}>Còn nợ</option><option value="" ${flt.status === '' ? 'selected' : ''}>Tất cả</option><option value="du" ${flt.status === 'du' ? 'selected' : ''}>Đã trả đủ</option></select></label>
      <label class="f"><span>Tìm tên bên trả, bên nhận, mã lô</span><input name="q" value="${esc(flt.q)}"></label>
      <label class="f"><span>Từ ngày</span><input type="date" name="from" value="${esc(flt.from)}"></label>
      <label class="f"><span>Đến ngày</span><input type="date" name="to" value="${esc(flt.to)}"></label></div>
      <div class="acts" style="margin-top:10px"><button class="dark">Lọc</button><a class="btn ghost" href="/api/money.xlsx?${esc(qs)}">Tải Excel công nợ</a></div></form>
    <h3>Công nợ theo từng bên</h3>
    ${owing.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Bên trả</th><th>Bên nhận</th><th>Số lần</th><th>Kg</th><th>Thành tiền</th><th>Đã trả</th><th>Còn nợ</th><th></th></tr></thead><tbody>${owing.map((x, i) => `<tr><td data-l="Bên trả">${esc(x.nguoiTra)}</td><td data-l="Bên nhận">${esc(x.nguoiNhan)}${x.hh ? ' <em class="tag">hoa hồng mua hộ</em>' : ''}</td><td data-l="Số lần">${x.n}</td><td data-l="Kg">${fmt(x.kg)}</td><td data-l="Thành tiền">${fmtMoney(x.tien, x.cur)}</td><td data-l="Đã trả">${fmtMoney(x.daTra, x.cur)}</td><td data-l="Còn nợ"><b>${fmtMoney(x.conLai, x.cur)}</b>${x.cur !== 'VND' ? `<div class="note">≈ ${fmtMoney(x.conLaiVnd)}</div>` : ''}</td><td><button class="sm dark" data-paysum="${i}">Ghi trả tiền</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Không có khoản nợ nào trong phần đang lọc.</p>'}
    ${r.thay?.length ? `<h3>Các khoản trả thay</h3>
    <p class="note">Một bên đưa tiền thay cho bên phải trả: người mua hộ trả lúc cân mua, hoặc bên khác trả thẳng (ví dụ nhà nhập khẩu trả luôn cho lái). Khoản trả thay đã trừ vào nợ của bên phải trả. App chỉ liệt kê để hai bên hoàn lại hoặc cấn trừ với nhau, không tự trừ vào khoản nợ khác.</p>
    <div class="scroll"><table class="stack" id="thay"><thead><tr><th>Bên trả thay</th><th>Trả thay cho</th><th>Người nhận tiền</th><th>Số lần</th><th>Số tiền</th></tr></thead><tbody>${r.thay.map((x) => `<tr><td data-l="Bên trả thay">${esc(x.ai)}</td><td data-l="Trả thay cho">${esc(x.cho)}</td><td data-l="Người nhận tiền">${esc(x.nhan.join(', '))}</td><td data-l="Số lần">${x.n}</td><td data-l="Số tiền"><b>${fmtMoney(x.tien, x.cur)}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
    <h3>Từng lần mua bán (${r.rows.length})</h3>
    <div id="mrows">${r.rows.length ? r.rows.slice(0, 300).map((x) => moneyRowHtml(x, true) + (x.payments.length ? `<div class="acts" style="margin:-6px 0 8px">${x.payments.map((p) => `<button class="sm ghost" data-voidpay="${esc(p.id)}">Hủy lần trả ${fmtMoney(p.amount, x.cur)} ngày ${showT(p.at, true)}</button>`).join('')}</div>` : '')).join('') : '<p class="note">Chưa có. Khi ghi khâu mua bán (mua tại ao, nhập vựa, nhận hàng, giao khách, xuất khẩu…) nhập thêm giá là có dòng ở đây.</p>'}</div>

    <h2 style="margin-top:28px">Bảng giá</h2>
    <p class="note">Đặt giá theo khâu, loại cua và ngày áp dụng. Khi người ở khâu ghi mua bán, app điền sẵn giá này; họ sửa được nếu giá thực tế khác. Đổi giá không làm thay đổi các lần đã ghi.</p>
    <form id="pf" class="card white"><div class="grid">
      <label class="f"><span>Khâu và việc</span><select name="ev">${evs.map((e, i) => `<option value="${i}">${esc(e.stage)} · ${esc(e.ev)}${e.fx ? ' (có ngoại tệ)' : ''}</option>`).join('')}</select></label>
      <label class="f"><span>Loại cua</span><select name="loai"><option value="">Mọi loại</option>${loaiOpts.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label>
      <label class="f" id="pcurBox"><span>Loại tiền</span><select name="cur">${curs.map((c) => `<option value="${esc(c.code)}">${esc(c.code)}</option>`).join('')}</select></label>
      <label class="f"><span id="pgLab">Giá cho 1 kg</span><input name="gia" inputmode="decimal" autocomplete="off" required></label>
      <label class="f"><span>Áp dụng từ ngày</span><input type="date" name="from" value="${todayVN()}"></label>
      <label class="f"><span>Ghi chú</span><input name="note"></label></div>
      <div class="acts" style="margin-top:10px"><button class="pri">Đặt giá</button></div></form>
    <h3>Giá đang dùng hôm nay</h3>
    ${pr.current.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Khâu</th><th>Việc</th><th>Loại cua</th><th>Giá cho 1 kg</th><th>Từ ngày</th></tr></thead><tbody>${pr.current.map((p) => `<tr><td data-l="Khâu">${esc(p.stage)}</td><td data-l="Việc">${esc(p.ev)}</td><td data-l="Loại cua">${esc(p.loai || 'Mọi loại')}</td><td data-l="Giá"><b>${fmtMoney(p.gia, p.cur)}</b></td><td data-l="Từ ngày">${esc(p.from.split('-').reverse().join('/'))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Chưa đặt giá nào. Người ghi tự gõ giá mỗi lần.</p>'}
    <details class="card white"><summary>Mọi lần đặt giá (${pr.prices.length})</summary>
      <div class="scroll"><table class="stack"><thead><tr><th>Từ ngày</th><th>Khâu · việc</th><th>Loại cua</th><th>Giá</th><th>Ghi chú</th><th></th></tr></thead><tbody>${pr.prices.map((p) => `<tr><td data-l="Từ ngày">${esc(p.from.split('-').reverse().join('/'))}</td><td data-l="Khâu">${esc(p.stage)} · ${esc(p.ev)}</td><td data-l="Loại cua">${esc(p.loai || 'Mọi loại')}</td><td data-l="Giá">${fmtMoney(p.gia, p.cur)}</td><td data-l="Ghi chú">${esc(p.note || '')}</td><td><button class="sm ghost" data-delprice="${esc(p.id)}">Xóa</button></td></tr>`).join('')}</tbody></table></div></details>

    <h2 style="margin-top:28px">Loại tiền và tỉ giá</h2>
    <p class="note">Tỉ giá do công ty tự nhập (theo ngân hàng mình giao dịch), app không tự lấy trên mạng. Số nhập là số đồng Việt Nam cho 1 đơn vị ngoại tệ. Tỉ giá này được điền sẵn khi ghi việc xuất khẩu, nhập khẩu và sửa được cho từng lần; đổi tỉ giá không làm thay đổi các lần đã ghi.</p>
    <div class="card white"><div id="curs"></div>
      <div class="acts"><button class="sm" type="button" id="addCur">Thêm loại tiền</button><button class="dark" type="button" id="saveCur">Lưu tỉ giá</button></div></div>`;

  $('#mf').onsubmit = (e) => { e.preventDefault(); const f = e.target; go(`/app/tien?${new URLSearchParams({ status: f.status.value, q: f.q.value, from: f.from.value, to: f.to.value }).toString()}`, true); };
  $$('#mrows [data-pay]').forEach((b) => { b.onclick = async () => { if (await payDialog(r.rows.find((x) => x.grp === b.dataset.pay))) again(); }; });
  $$('[data-voidpay]').forEach((b) => { b.onclick = async () => {
    const reason = await ask('Lý do hủy lần trả tiền này', { okText: 'Hủy lần trả' });
    if (!reason) return;
    try { await api(`/payments/${enc(b.dataset.voidpay)}/void`, { method: 'POST', body: { reason } }); toast('Đã hủy lần trả.'); again(); } catch (e) { toast(e.message, 6000); }
  }; });
  $$('[data-paysum]').forEach((b) => { b.onclick = async () => {
    const x = owing[+b.dataset.paysum];
    const d = openDialog(`<form method="dialog" class="home"><h3>Ghi trả tiền</h3>
      <p>${esc(x.nguoiTra)} trả cho ${esc(x.nguoiNhan)}<br><b>Còn nợ ${fmtMoney(x.conLai, x.cur)}</b> trong ${x.grps.length} lần mua bán. Số trả được trừ vào lần cũ nhất trước.</p>
      <label class="f"><span>Số tiền trả lần này (${x.cur === 'VND' ? 'đồng' : esc(x.cur)})</span><input name="amount" inputmode="decimal" autocomplete="off" value="${fmt(x.conLai, x.cur === 'VND' ? 0 : 2)}"></label>
      <div class="f"><span>Cách trả</span><div class="chips"><label><input type="radio" name="method" value="Tiền mặt" checked>Tiền mặt</label><label><input type="radio" name="method" value="Chuyển khoản">Chuyển khoản</label></div></div>
      ${payerHtml(x)}
      <label class="f"><span>Ghi chú</span><input name="note" autocomplete="off"></label>
      <div class="acts"><button class="pri" value="ok">Lưu lần trả</button><button type="button" data-close>Thôi</button></div></form>`);
    const f = d.el.querySelector('form');
    payerWire(f);
    if ((await d.closed) !== 'ok') return;
    const payer = payerOf(f);
    if (payer === null) { toast('Bên khác trả thay: gõ tên bên đã trả tiền.', 5000); return; }
    try {
      const k = await api('/money/pay-many', { method: 'POST', body: { grps: x.grps, amount: vnNum(f.amount.value), method: f.method.value, note: f.note.value, payer } });
      toast(`Đã ghi trả tiền cho ${k.n} lần mua bán.`);
      again();
    } catch (e) { toast(e.message, 6000); }
  }; });

  // Bảng giá
  const pf = $('#pf');
  const syncP = () => {
    const e = evs[+pf.ev.value];
    $('#pcurBox').hidden = !e?.fx;
    if (!e?.fx) pf.cur.value = 'VND';
    $('#pgLab').textContent = `Giá cho 1 kg (${pf.cur.value === 'VND' ? 'đồng' : pf.cur.value})`;
  };
  pf.ev.onchange = syncP; pf.cur.onchange = syncP; syncP();
  pf.onsubmit = async (e) => {
    e.preventDefault();
    const ev = evs[+pf.ev.value];
    try {
      await api('/prices', { method: 'POST', body: { role: ev.role, ev: ev.ev, loai: pf.loai.value, cur: pf.cur.value, gia: vnNum(pf.gia.value), from: pf.from.value, note: pf.note.value } });
      S.me = await api('/me');
      toast('Đã đặt giá.');
      again();
    } catch (err) { toast(err.message, 6000); }
  };
  $$('[data-delprice]').forEach((b) => { b.onclick = async () => {
    if (!(await confirmBox('Xóa dòng giá này? Các lần đã ghi không đổi.', 'Xóa'))) return;
    try { await api(`/prices/${enc(b.dataset.delprice)}`, { method: 'DELETE' }); S.me = await api('/me'); again(); } catch (e) { toast(e.message, 6000); }
  }; });

  // Loại tiền, tỉ giá
  const drawCurs = () => {
    $('#curs').innerHTML = curs.map((c, i) => (c.code === 'VND' ? '<p><b>VND</b> · Đồng Việt Nam · tiền dùng cho mọi mua bán trong nước</p>' : `<div class="grid" data-c="${i}" style="margin-bottom:10px">
      <label class="f"><span>Mã loại tiền (3 chữ)</span><input data-ck="code" value="${esc(c.code)}" maxlength="3" style="text-transform:uppercase"></label>
      <label class="f"><span>Tên</span><input data-ck="name" value="${esc(c.name || '')}"></label>
      <label class="f"><span>1 ${esc(c.code || '…')} = ? đồng</span><input data-ck="rate" value="${c.rate ? fmt(c.rate, 4) : ''}" inputmode="decimal" placeholder="Chưa nhập"></label>
      <div class="f"><span>Ngày nhập tỉ giá</span><div>${c.date ? esc(c.date.split('-').reverse().join('/')) : 'Chưa nhập'} <button type="button" class="sm ghost" data-rcur="${i}">Bỏ loại tiền này</button></div></div></div>`)).join('');
    $$('#curs [data-ck]').forEach((i) => { i.oninput = () => { const c = curs[+i.closest('[data-c]').dataset.c]; c[i.dataset.ck] = i.dataset.ck === 'code' ? i.value.toUpperCase() : i.value; if (i.dataset.ck === 'rate') c.date = todayVN(); }; });
    $$('#curs [data-rcur]').forEach((b) => { b.onclick = () => { curs.splice(+b.dataset.rcur, 1); drawCurs(); }; });
  };
  drawCurs();
  $('#addCur').onclick = () => { curs.push({ code: '', name: '', rate: '', date: '' }); drawCurs(); };
  $('#saveCur').onclick = async () => {
    const bad = curs.find((c) => c.code !== 'VND' && !/^[A-Za-z]{3}$/.test(c.code || ''));
    if (bad) { toast('Mã loại tiền gồm 3 chữ cái, ví dụ USD.'); return; }
    try {
      await api('/settings', { method: 'PUT', body: { currencies: curs.map((c) => ({ ...c, rate: vnNum(c.rate) })) } });
      S.me = await api('/me');
      toast('Đã lưu loại tiền và tỉ giá.');
      again();
    } catch (e) { toast(e.message, 6000); }
  };
}
