// Các đường API /api/... và trang dựng sẵn.
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config.js';
import { one, all, run, insert, update, tx, audit, nhoTam, getSettings, saveSettings, lotRow, eventRow, placeRow, tagRow, DEFAULT_SETTINGS, codePrefix, codePatternError, codeSample, DEFAULT_CODE_PATTERN } from './db.js';
import { needLogin, needAdmin, login, endSession, publicUser, makeLinkToken, linkUrl, defaultNeedsApproval } from './auth.js';
import { publicStages, STAGE, stageName, evDef, LY_DO_GIAM, LY_DO_TANG } from './stages.js';
import { resolveCode, stageInfo, lotDetail, bundle, toCsv, warningsOf, publicView, ancestors, descendants, lotsByIds, eventsOf } from './trace.js';
import { createLot, recordEvent, mergeLots, splitLot, makeBoxes, packBoxes, createTagBatch, assignTag, confirmEvent, voidEvent, savePhieu, UserError, canDo, curKg, soldKg, controlSign, adjustKg } from './service.js';
import { controlReport, defaultRange } from './control.js';
import { giaoNhanPage, bangKePage, phieuLoPage } from './forms.js';
import { moneyRows, payMoney, payMany, voidPayment, listPrices, currentPrices, addPrice, delPrice, moneyXlsx, currencies, cleanCurrencies, moneyEvents } from './money.js';
import { phieuTemplate, readPhieu, phieuResult, exportEvents } from './xlsx.js';
import { labelsPage, publicPage, crabTypePage, qrSvg, qrUrl, LABEL_SIZES } from './render.js';
import { readPhoto } from './ocr.js';
import { nowIso, num, rid, hashPw, todayYmd, esc } from './util.js';

const photoDir = () => path.join(config.dataDir, 'anh');
const wrap = (fn) => async (req, res, next) => {
  try { await fn(req, res, next); } catch (e) {
    if (e instanceof UserError) return res.status(e.status).json({ error: e.message, ...(e.extra || {}) });
    next(e);
  }
};
const s = (v, n = 200) => String(v ?? '').trim().slice(0, n);
// Điều kiện "cột có chứa chữ cần tìm", không phân biệt chữ hoa, chữ thường (chữ cái không dấu).
const co = (cot) => `instr(upper(${cot}), upper(?)) > 0`;

export function apiRouter() {
  const r = express.Router();
  r.use(express.json({ limit: '2mb' }));

  // ---------- phiên ----------
  r.post('/login', login);
  r.post('/logout', (req, res) => { endSession(req, res); res.json({ ok: true }); });
  r.get('/me', (req, res) => {
    const S = getSettings();
    res.json({
      user: req.user, stages: publicStages(), stagesOff: S.stagesOff || [],
      settings: { company: S.company, product: S.product, sci: S.sci, origin: S.origin, hasPhoto: !!S.productPhoto },
      places: req.user ? placesFor(req.user) : [],
      // Loại tiền, tỉ giá và giá đang dùng: chỉ người ở khâu và công ty thấy, hộ nuôi không thấy.
      money: req.user && req.user.kind !== 'farmer' && req.user.kind !== 'helper'
        ? { currencies: currencies(S), prices: currentPrices(req.user.kind === 'admin' ? '' : req.user.role) }
        : { currencies: [], prices: [] },
      ocr: config.ocrEnabled, baseUrl: config.baseUrl, codePrefix: codePrefix(), now: nowIso(),
      lyDo: { giam: LY_DO_GIAM, tang: LY_DO_TANG }, rules: { tolPct: S.kgTolerancePct, askPct: S.lossAskPct },
      codeSample: req.user?.kind === 'admin' ? codeInfo().sample : undefined,
    });
  });

  r.use(needLogin);

  // ---------- tra mã ----------
  r.get('/lookup/:code', wrap((req, res) => {
    const x = resolveCode(req.params.code);
    if (x.tag && req.query.scan === '1') run('UPDATE tags SET staff_scans=staff_scans+1 WHERE id=?', x.tag.id);
    if (x.kind !== 'lot') return res.json({ kind: x.kind, code: x.code });
    const l = x.lot;
    const kids = all('SELECT child FROM lot_links WHERE parent=?', l.id).length;
    // Ba lần ghi gần nhất để người quét biết hàng vừa qua đâu (không kèm giá, tên người).
    const recent = req.user.kind === 'farmer' || req.user.kind === 'helper' ? [] : eventsOf([...ancestors(l.id), l.id]).slice(-3).reverse()
      .map((e) => ({ type: e.type, role: e.role, at: e.at, dateOnly: e.dateOnly, kg: num(e.data?.kg), confirmed: e.confirmed }));
    // Việc gần nhất mỗi khâu đã ghi vào mã này, để app chọn sẵn việc kế tiếp. Bỏ qua việc app tự ghi (gộp lô, tách lô) và lần ghi đã hủy.
    const lastByRole = {};
    if (req.user.kind !== 'farmer' && req.user.kind !== 'helper') for (const e of eventsOf([...ancestors(l.id), l.id])) if (!e.void && evDef(e.role, e.type)) lastByRole[e.role] = e.type;
    // Lô này (hoặc lô gốc) đã có lần mua hộ: tiền hàng đã ghi ở lần đó. Chỉ báo có hay không, không kèm tên, giá.
    const daMuaHo = req.user.kind !== 'farmer' && req.user.kind !== 'helper' && eventsOf([...ancestors(l.id), l.id]).some((e) => !e.void && e.data?.muaHo);
    res.json({ kind: 'lot', code: x.code, recent, lastByRole, daMuaHo, lot: { id: l.id, code: l.code, kind: l.kind, product: l.product, kg: l.kg, curKg: curKg(l), daBan: soldKg(l), boxes: l.boxes, maHo: l.maHo, xa: l.xa, status: l.status, owner: l.owner, buyer: l.buyer, packer: l.packer, children: kids }, stage: stageInfo(l.id) }) ;
  }));

  // ---------- lô ----------
  r.post('/lots', wrap((req, res) => res.json(createLot(req.body || {}, req.user))));
  r.get('/lots', wrap((req, res) => {
    const q = s(req.query.q).toUpperCase();
    const lim = Math.min(500, Number(req.query.limit) || 100);
    let rows;
    if (req.user.kind !== 'admin') {
      rows = all(`SELECT DISTINCT l.* FROM lots l JOIN events e ON e.lot_id=l.id WHERE e.by_user=? ${q ? `AND ${co('l.code')}` : ''} ORDER BY l.updated_at DESC LIMIT ?`, ...[req.user.id, ...(q ? [q] : []), lim]);
    } else {
      const st = s(req.query.status);
      const kind = s(req.query.kind);
      const cond = [], args = [];
      if (q) { cond.push(`(${co('code')} OR ${co('ma_ho')} OR ${co('buyer')})`); args.push(q, q, s(req.query.q)); }
      if (st === 'active') cond.push("status='dang-theo-doi'"); else if (st) { cond.push('status=?'); args.push(st); }
      if (kind) { cond.push('kind=?'); args.push(kind); }
      rows = all(`SELECT * FROM lots ${cond.length ? 'WHERE ' + cond.join(' AND ') : ''} ORDER BY updated_at DESC LIMIT ?`, ...args, lim);
    }
    res.json({ lots: rows.map(lotRow).map((l) => ({ ...l, stage: stageInfo(l.id).cur })) });
  }));
  r.get('/lots/:id', needAdmin, wrap((req, res) => {
    const d = lotDetail(req.params.id);
    if (!d) return res.status(404).json({ error: 'Không thấy lô.' });
    d.lot.curKg = curKg(d.lot);
    // Sổ kiểm soát của chuỗi hàng chứa lô này (mua vào, hiện còn, hao hụt, các điểm chênh).
    d.control = controlReport({ lotId: d.lot.id }).chains[0] || null;
    res.json(d);
  }));
  r.patch('/lots/:id', needAdmin, wrap((req, res) => {
    const l = one('SELECT * FROM lots WHERE id=?', req.params.id);
    if (!l) return res.status(404).json({ error: 'Không thấy lô.' });
    const b = req.body || {}, p = {};
    for (const k of ['product', 'sci', 'owner', 'packer', 'buyer', 'origin', 'source', 'xa']) if (k in b) p[k] = s(b[k]) || null;
    if ('maHo' in b) p.ma_ho = s(b.maHo).toUpperCase() || null;
    // Khối lượng: không sửa đè. Số khác số đang có thì ghi thành lần "Công ty sửa khối lượng" có lý do.
    if ('kg' in b && String(b.kg ?? '').trim() !== '') adjustKg(l.id, { kg: b.kg, lyDo: b.lyDoKg }, req.user);
    if ('boxes' in b) p.boxes = num(b.boxes);
    if ('soHo' in b) p.so_ho = num(b.soHo);
    if ('status' in b && ['dang-theo-doi', 'da-gop', 'da-tach', 'huy'].includes(b.status)) p.status = b.status;
    if (Array.isArray(b.docs)) p.docs = b.docs.slice(0, 50).map((d) => ({ ten: s(d.ten), kg: num(d.kg), hs: s(d.hs, 20), note: s(d.note) })).filter((d) => d.ten);
    if (Array.isArray(b.checks)) p.checks = b.checks.slice(0, 50).map((c) => s(c, 300)).filter(Boolean);
    if (Array.isArray(b.plan)) p.plan = b.plan.filter((x) => STAGE[x.role]).slice(0, 12).map((x) => ({ role: x.role, text: s(x.text) }));
    p.updated_at = nowIso();
    update('lots', l.id, p);
    audit(req.user.id, 'sua-lo', l.code, p);
    res.json({ ok: true });
  }));
  r.post('/lots/merge', wrap((req, res) => res.json(mergeLots(req.body || {}, req.user))));
  // Lô đang mở gần đây để người đóng thùng chọn (không cần quét nếu vừa nhập).
  r.get('/lots-open', wrap((req, res) => {
    if (!canDo(req.user, 'canBox')) return res.status(403).json({ error: 'Khâu của bạn không đóng thùng.' });
    const since = nowIso(new Date(Date.now() - 7 * 864e5));
    const rows = all("SELECT * FROM lots WHERE status='dang-theo-doi' AND kind IN ('ho','gom','lo') AND updated_at>=? ORDER BY updated_at DESC LIMIT 60", since).map(lotRow);
    res.json({ lots: rows.map((l) => ({ id: l.id, code: l.code, kind: l.kind, kg: l.kg, curKg: curKg(l), maHo: l.maHo, xa: l.xa, source: l.source, updatedAt: l.updatedAt })) });
  }));
  r.post('/dong-thung', wrap((req, res) => res.json(packBoxes(req.body || {}, req.user))));
  r.post('/lots/:id/split', wrap((req, res) => res.json(splitLot(req.params.id, req.body || {}, req.user))));
  r.post('/lots/:id/boxes', wrap((req, res) => res.json(makeBoxes(req.params.id, req.body || {}, req.user))));

  // ---------- ghi khâu ----------
  r.post('/events', wrap((req, res) => res.json(recordEvent(req.body || {}, req.user))));
  r.post('/events/:id/confirm', needAdmin, wrap((req, res) => res.json(confirmEvent(req.params.id, req.user))));
  r.post('/events/:id/void', needAdmin, wrap((req, res) => res.json(voidEvent(req.params.id, req.body?.reason, req.user))));
  r.get('/pending', needAdmin, wrap((req, res) => {
    const rows = all('SELECT e.*, l.code AS lot_code, l.kg AS lot_kg FROM events e LEFT JOIN lots l ON l.id=e.lot_id WHERE e.confirmed=0 AND e.void=0 ORDER BY e.at DESC LIMIT 200');
    res.json({ events: rows.map((x) => ({ ...eventRow(x), lotCode: x.lot_code })) });
  }));
  // Lần ghi của chính mình (hộ nuôi, người ghi giúp, người ở khâu).
  r.get('/mine', wrap((req, res) => {
    const rows = all('SELECT e.*, l.code AS lot_code FROM events e LEFT JOIN lots l ON l.id=e.lot_id WHERE e.by_user=? ORDER BY e.saved_at DESC LIMIT 50', req.user.id);
    res.json({ events: rows.map((x) => ({ ...eventRow(x), lotCode: x.lot_code })) });
  }));

  // ---------- tiền hàng, công nợ, bảng giá ----------
  const day = (v) => (/^\d{4}-\d\d-\d\d$/.test(v || '') ? v : '');
  const moneyQuery = (q) => ({ status: s(q.status, 10), q: s(q.q, 80), from: day(q.from) ? day(q.from) + 'T00:00:00+07:00' : '', to: day(q.to) ? day(q.to) + 'T23:59:59+07:00' : '' });
  r.get('/money', needAdmin, wrap((req, res) => res.json({ ...nhoTam('tien ' + JSON.stringify(moneyQuery(req.query)), () => moneyRows(moneyQuery(req.query))), currencies: currencies(), events: moneyEvents() })));
  r.get('/money/mine', wrap((req, res) => res.json(moneyRows({ byUser: req.user.id, status: s(req.query.status, 10), limit: 200 }))));
  r.get('/money.xlsx', needAdmin, wrap(async (req, res) => sendXlsx(res, `cong-no-${todayYmd()}.xlsx`, await moneyXlsx(moneyQuery(req.query)))));
  r.post('/money/pay-many', needAdmin, wrap((req, res) => res.json(payMany((req.body?.grps || []).slice(0, 500).map((g) => s(g, 80)), req.body || {}, req.user))));
  r.post('/money/:grp/pay', wrap((req, res) => res.json(payMoney(s(req.params.grp, 80), req.body || {}, req.user))));
  r.post('/payments/:id/void', needAdmin, wrap((req, res) => res.json(voidPayment(req.params.id, req.body?.reason, req.user))));
  r.get('/prices', wrap((req, res) => {
    if (req.user.kind === 'farmer' || req.user.kind === 'helper') return res.json({ prices: [], current: [] });
    const role = req.user.kind === 'admin' ? '' : req.user.role;
    res.json({ prices: req.user.kind === 'admin' ? listPrices() : [], current: currentPrices(role), events: moneyEvents().filter((e) => !role || e.role === role) });
  }));
  r.post('/prices', needAdmin, wrap((req, res) => res.json(addPrice(req.body || {}, req.user))));
  r.delete('/prices/:id', needAdmin, wrap((req, res) => res.json(delPrice(req.params.id, req.user))));

  // ---------- ảnh ----------
  r.post('/photos', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: config.maxPhotoBytes }), wrap((req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 100) return res.status(400).json({ error: 'Ảnh không hợp lệ.' });
    const mime = sniff(buf);
    if (!mime) return res.status(400).json({ error: 'Chỉ nhận ảnh JPG, PNG, WEBP.' });
    const id = rid('a');
    fs.mkdirSync(photoDir(), { recursive: true });
    const file = path.join(photoDir(), id + (mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg'));
    fs.writeFileSync(file, buf);
    insert('photos', { id, file: path.basename(file), mime, size: buf.length, by_user: req.user.id, created_at: nowIso() });
    res.json({ id });
  }));
  r.post('/ocr', wrap(async (req, res) => {
    const p = one('SELECT * FROM photos WHERE id=?', s(req.body?.photoId));
    if (!p) return res.status(404).json({ error: 'Không thấy ảnh.' });
    const role = req.user.kind === 'admin' ? s(req.body?.role) : req.user.kind === 'worker' ? req.user.role : 'ho';
    const out = await readPhoto({ file: path.join(photoDir(), p.file), mime: p.mime, role, type: s(req.body?.type) });
    res.json(out);
  }));

  // ---------- tem ----------
  r.get('/tags', needAdmin, wrap((req, res) => {
    const c = one(`SELECT COUNT(*) total, SUM(lot_id IS NULL) blank, SUM(lot_id IS NOT NULL) used, SUM(printed) printed, SUM(scans>0) scanned, SUM(last_scan>=?) recent FROM tags`, nowIso(new Date(Date.now() - 30 * 864e5)));
    const batches = all(`SELECT batch, COUNT(*) n, SUM(lot_id IS NOT NULL) used, SUM(printed) printed, SUM(scans>0) scanned, MIN(created_at) created FROM tags GROUP BY batch ORDER BY created DESC LIMIT 200`);
    const q = s(req.query.q).toUpperCase();
    const list = all(`SELECT t.*, l.code AS lot_code FROM tags t LEFT JOIN lots l ON l.id=t.lot_id ${q ? `WHERE ${co('t.code')} OR ${co('t.batch')}` : ''} ORDER BY t.created_at DESC LIMIT 300`, ...(q ? [q, s(req.query.q)] : []));
    res.json({ counts: c, batches, tags: list.map((t) => ({ ...tagRow(t), lotCode: t.lot_code })) });
  }));
  r.post('/tags/batch', needAdmin, wrap((req, res) => res.json(createTagBatch(req.body || {}, req.user))));
  r.post('/tags/:code/assign', wrap((req, res) => res.json(assignTag(req.params.code, s(req.body?.lotId), req.user))));
  r.post('/tags/printed', wrap((req, res) => {
    const codes = (req.body?.codes || []).slice(0, 5000).map((c) => s(c).toUpperCase());
    const t = nowIso();
    tx(() => { for (const c of codes) run('UPDATE tags SET printed=1, printed_at=COALESCE(printed_at, ?) WHERE code=?', t, c); });
    res.json({ ok: true, n: codes.length });
  }));

  // ---------- phiếu ngày ----------
  r.post('/phieu', needAdmin, wrap((req, res) => res.json(savePhieu(req.body || {}, req.user))));
  r.get('/phieu', needAdmin, wrap((req, res) => {
    res.json({ list: all('SELECT id, code, date, result, created_at FROM phieu ORDER BY created_at DESC LIMIT 50').map((p) => ({ ...p, result: JSON.parse(p.result || '{}') })) });
  }));
  r.get('/phieu/:id/du-lieu', needAdmin, wrap((req, res) => {
    const p = one('SELECT * FROM phieu WHERE id=?', req.params.id);
    if (!p) return res.status(404).json({ error: 'Không thấy phiếu.' });
    res.json({ data: JSON.parse(p.data || '{}') });
  }));
  r.post('/phieu/mau', needAdmin, wrap(async (req, res) => sendXlsx(res, `phieu-ngay-${req.body?.date || todayYmd()}.xlsx`, await phieuTemplate(req.body || null))));
  r.get('/phieu/mau.xlsx', needAdmin, wrap(async (req, res) => sendXlsx(res, 'mau-phieu-ngay.xlsx', await phieuTemplate(null))));
  r.post('/phieu/doc-excel', needAdmin, express.raw({ type: () => true, limit: '10mb' }), wrap(async (req, res) => {
    try { res.json(await readPhieu(req.body)); } catch { res.status(400).json({ error: 'Không đọc được tệp. Dùng tệp .xlsx theo mẫu.' }); }
  }));
  r.get('/phieu/:id.xlsx', needAdmin, wrap(async (req, res) => {
    const p = one('SELECT * FROM phieu WHERE id=?', req.params.id);
    if (!p) return res.status(404).json({ error: 'Không thấy phiếu.' });
    sendXlsx(res, `ket-qua-phieu-${p.date}.xlsx`, await phieuResult(p));
  }));

  // ---------- tổng quan ----------
  r.get('/dashboard', needAdmin, wrap((req, res) => res.json(nhoTam('tong-quan', () => {
    const active = all("SELECT * FROM lots WHERE status='dang-theo-doi' ORDER BY updated_at DESC LIMIT 300").map(lotRow);
    const S = getSettings();
    const byStage = {};
    const warns = [];
    const seen = new Set();
    const list = active.map((l) => {
      const si = stageInfo(l.id);
      byStage[si.cur || 'chua'] = (byStage[si.cur || 'chua'] || 0) + 1;
      const w = warningsOf(l.id, { settings: S });
      for (const x of w) { const k = (x.b || '') + x.t; if (!seen.has(k)) { seen.add(k); warns.push({ ...x, lot: x.lot || l.code, lotId: l.id }); } }
      return { ...l, stage: si.cur, last: si.last, warn: w.length };
    });
    const hos = one("SELECT COUNT(DISTINCT ma_ho) n FROM lots WHERE ma_ho IS NOT NULL AND status!='huy'").n;
    const today = todayYmd();
    const todayN = one('SELECT COUNT(*) n FROM events WHERE void=0 AND at>=?', today + 'T00:00:00+07:00').n;
    const pending = one('SELECT COUNT(*) n FROM events WHERE confirmed=0 AND void=0').n;
    const missing = [];
    if (!S.company) missing.push('Tên cơ sở (công ty)');
    if (!S.address) missing.push('Địa chỉ cơ sở');
    if (!S.productPhoto) missing.push('Ảnh sản phẩm');
    return {
      figures: { lots: active.length, kg: active.reduce((a, l) => a + (num(l.kg) || 0), 0), hos, warns: warns.length, todayEvents: todayN, pending },
      byStage, lots: list.slice(0, 100), warnings: warns.slice(0, 40), setupMissing: missing,
    };
  }))));

  // ---------- kiểm soát sản lượng (công ty chủ chuỗi) ----------
  r.get('/kiem-soat', needAdmin, wrap((req, res) => {
    const d = defaultRange();
    const from = day(req.query.from) || d.from, to = day(req.query.to) || d.to;
    const hoi = { from: from + 'T00:00:00+07:00', to: to + 'T23:59:59+07:00', q: s(req.query.q, 60), lotId: s(req.query.lot, 64) };
    res.json(nhoTam('kiem-soat ' + JSON.stringify(hoi), () => controlReport(hoi)));
  }));
  r.post('/kiem-soat/:lotId', needAdmin, wrap((req, res) => res.json(controlSign(req.params.lotId, req.body || {}, req.user))));

  // ---------- xuất dữ liệu ----------
  r.get('/export/:id.json', needAdmin, wrap((req, res) => {
    const b = bundle(req.params.id);
    if (!b) return res.status(404).json({ error: 'Không thấy lô.' });
    if (req.query.dl) res.setHeader('Content-Disposition', `attachment; filename="${b.maTruyXuat}.json"`);
    res.json(b);
  }));
  r.get('/export/:id.csv', needAdmin, wrap((req, res) => {
    const b = bundle(req.params.id);
    if (!b) return res.status(404).json({ error: 'Không thấy lô.' });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${b.maTruyXuat}.csv"`);
    res.send('\ufeff' + toCsv(b));
  }));
  r.get('/export-excel', needAdmin, wrap(async (req, res) => {
    const from = /^\d{4}-\d\d-\d\d$/.test(req.query.from || '') ? req.query.from : todayYmd().slice(0, 8) + '01';
    const to = /^\d{4}-\d\d-\d\d$/.test(req.query.to || '') ? req.query.to : todayYmd();
    sendXlsx(res, `su-kien-${from}-den-${to}.xlsx`, await exportEvents({ from: from + 'T00:00:00+07:00', to: to + 'T23:59:59+07:00' }));
  }));

  // ---------- người dùng, điểm ----------
  r.get('/users', needAdmin, wrap((req, res) => {
    res.json({ users: all('SELECT * FROM users ORDER BY kind, role, name').map((u) => ({ ...publicUser(u), login: u.login, active: !!u.active, note: u.note, link: linkUrl(u), lastSeen: u.last_seen, needsApproval: !!u.needs_approval })) });
  }));
  r.post('/users', needAdmin, wrap((req, res) => {
    const b = req.body || {};
    const kind = ['worker', 'farmer', 'helper', 'admin'].includes(b.kind) ? b.kind : 'worker';
    const name = s(b.name, 80);
    if (!name) throw new UserError('Nhập tên gọi.');
    const role = kind === 'worker' ? b.role : kind === 'admin' ? null : 'ho';
    if (kind === 'worker' && !STAGE[role]) throw new UserError('Chọn khâu.');
    const hh = kind === 'helper' ? cleanHouseholds(b.households) : null;
    if (kind === 'helper' && !hh.length) throw new UserError('Nhập ít nhất 1 hộ (tối đa 20).');
    const maHo = kind === 'farmer' ? s(b.maHo, 20).toUpperCase() : null;
    if (kind === 'farmer' && !maHo) throw new UserError('Nhập mã hộ.');
    if (/\b\d{9}\b|\b\d{12}\b/.test(`${name} ${b.note || ''}`)) throw new UserError('Không ghi số căn cước, số điện thoại vào app. Chỉ dùng tên gọi và mã hộ.');
    const id = rid('u');
    const row = { id, kind, name, role, ma_ho: maHo, xa: s(b.xa, 60) || null, households: hh, place_id: s(b.placeId) || null, needs_approval: b.needsApproval != null ? (b.needsApproval ? 1 : 0) : defaultNeedsApproval(kind, role), active: 1, note: s(b.note) || null, created_at: nowIso() };
    if (kind === 'admin') {
      const lg = s(b.login, 40);
      if (!lg || String(b.password || '').length < 8) throw new UserError('Tài khoản công ty cần tên đăng nhập và mật khẩu từ 8 ký tự.');
      if (one('SELECT 1 FROM users WHERE login=?', lg)) throw new UserError('Tên đăng nhập đã có.');
      row.login = lg; row.pw = hashPw(b.password);
    }
    insert('users', row);
    if (kind !== 'admin') makeLinkToken(id);
    audit(req.user.id, 'tao-nguoi-dung', id, { kind, role, name });
    const u = one('SELECT * FROM users WHERE id=?', id);
    res.json({ user: { ...publicUser(u), link: linkUrl(u) } });
  }));
  r.patch('/users/:id', needAdmin, wrap((req, res) => {
    const u = one('SELECT * FROM users WHERE id=?', req.params.id);
    if (!u) return res.status(404).json({ error: 'Không thấy người dùng.' });
    const b = req.body || {}, p = {};
    if ('name' in b) p.name = s(b.name, 80) || u.name;
    if ('active' in b) {
      if (!b.active && u.kind === 'admin' && one("SELECT COUNT(*) n FROM users WHERE kind='admin' AND active=1").n <= 1) throw new UserError('Phải còn ít nhất một tài khoản công ty.');
      p.active = b.active ? 1 : 0;
      if (!b.active) run('DELETE FROM sessions WHERE user_id=?', u.id);
    }
    if ('placeId' in b) p.place_id = s(b.placeId) || null;
    if ('needsApproval' in b) p.needs_approval = b.needsApproval ? 1 : 0;
    if ('xa' in b) p.xa = s(b.xa, 60) || null;
    if ('maHo' in b && u.kind === 'farmer') p.ma_ho = s(b.maHo, 20).toUpperCase() || u.ma_ho;
    if ('role' in b && u.kind === 'worker' && STAGE[b.role]) p.role = b.role;
    if ('households' in b && u.kind === 'helper') p.households = cleanHouseholds(b.households);
    if ('note' in b) p.note = s(b.note) || null;
    if (b.password && u.kind === 'admin') {
      if (String(b.password).length < 8) throw new UserError('Mật khẩu từ 8 ký tự.');
      p.pw = hashPw(b.password);
    }
    update('users', u.id, p);
    audit(req.user.id, 'sua-nguoi-dung', u.id, { ...p, pw: p.pw ? '***' : undefined });
    res.json({ ok: true });
  }));
  r.post('/users/:id/link', needAdmin, wrap((req, res) => {
    const u = one("SELECT * FROM users WHERE id=? AND kind!='admin'", req.params.id);
    if (!u) return res.status(404).json({ error: 'Không thấy người dùng.' });
    makeLinkToken(u.id);
    run('DELETE FROM sessions WHERE user_id=?', u.id);
    audit(req.user.id, 'doi-duong-dan', u.id);
    res.json({ link: linkUrl(one('SELECT * FROM users WHERE id=?', u.id)) });
  }));
  r.get('/qr.svg', needAdmin, wrap(async (req, res) => {
    const text = s(req.query.text, 500);
    if (!text.startsWith(config.baseUrl)) return res.status(400).json({ error: 'Chỉ tạo QR cho đường dẫn của app.' });
    res.type('image/svg+xml').send(await qrSvg(text, { margin: 2 }));
  }));
  r.get('/places', wrap((req, res) => res.json({ places: placesFor(req.user) })));
  r.post('/places', needAdmin, wrap((req, res) => {
    const b = req.body || {};
    const name = s(b.name, 100);
    if (!name) throw new UserError('Nhập tên điểm.');
    const lat = num(b.lat), lng = num(b.lng);
    if ((lat == null) !== (lng == null)) throw new UserError('Nhập đủ vĩ độ và kinh độ.');
    let code = s(b.code, 40).toUpperCase().replace(/\s+/g, '-');
    if (!code) code = `DD-${(STAGE[b.role] ? b.role : 'x').toUpperCase()}-${rid().slice(-5).toUpperCase()}`;
    if (one('SELECT 1 FROM places WHERE code=?', code)) throw new UserError('Mã địa điểm đã có.');
    const id = rid('p');
    insert('places', { id, code, name, role: STAGE[b.role] ? b.role : null, kind: b.kind === 'ao' ? 'ao' : 'diem', lat, lng, src: lat != null ? s(b.src) || 'tay' : null, ma_ho: s(b.maHo, 20).toUpperCase() || null, xa: s(b.xa, 60) || null, address: s(b.address) || null, certs: cleanCerts(b.certs), created_at: nowIso() });
    audit(req.user.id, 'tao-diem', code);
    res.json({ place: placeRow(one('SELECT * FROM places WHERE id=?', id)) });
  }));
  r.patch('/places/:id', needAdmin, wrap((req, res) => {
    const p0 = one('SELECT * FROM places WHERE id=?', req.params.id);
    if (!p0) return res.status(404).json({ error: 'Không thấy điểm.' });
    const b = req.body || {}, p = {};
    for (const k of ['name', 'address', 'xa']) if (k in b) p[k] = s(b[k]) || null;
    if ('maHo' in b) p.ma_ho = s(b.maHo, 20).toUpperCase() || null;
    if ('lat' in b || 'lng' in b) { p.lat = num(b.lat); p.lng = num(b.lng); p.src = p.lat != null ? 'tay' : null; }
    if ('role' in b) p.role = STAGE[b.role] ? b.role : null;
    if ('kind' in b) p.kind = b.kind === 'ao' ? 'ao' : 'diem';
    if ('certs' in b) p.certs = cleanCerts(b.certs);
    update('places', p0.id, p);
    audit(req.user.id, 'sua-diem', p0.code, p);
    res.json({ ok: true });
  }));

  // ---------- cài đặt ----------
  const codeInfo = () => { const S = getSettings(); return { prefix: codePrefix(), pattern: S.codePattern || DEFAULT_CODE_PATTERN, sample: codeSample(S.codePattern, codePrefix()) }; };
  r.get('/settings', needAdmin, (req, res) => res.json({ settings: getSettings(), defaults: DEFAULT_SETTINGS, code: codeInfo() }));
  // Xem thử mã theo mẫu đang gõ, chưa lưu.
  r.post('/settings/thu-ma', needAdmin, wrap((req, res) => {
    const cp = s(req.body?.codePrefix, 12).toUpperCase(), pt = s(req.body?.codePattern, 60).toUpperCase();
    if (cp && !/^[A-Z0-9]{2,8}$/.test(cp)) throw new UserError('Tiền tố mã gồm 2 đến 8 chữ in hoa không dấu hoặc số, không có dấu cách.');
    const bad = codePatternError(pt);
    if (bad) throw new UserError(bad);
    res.json({ sample: codeSample(pt, cp || codePrefix()) });
  }));
  r.put('/settings', needAdmin, wrap((req, res) => {
    const b = req.body || {}, p = {}, S0 = getSettings();
    for (const k of ['company', 'address', 'hotline', 'product', 'sci', 'hs', 'origin', 'website', 'packerCode', 'productEn']) if (k in b) p[k] = s(b[k], 200);
    if ('currencies' in b) p.currencies = cleanCurrencies(b.currencies);
    if ('crabTypes' in b) { const c = cleanCrabTypes(b.crabTypes, S0.crabTypes, S0.crabTypeSeq); p.crabTypes = c.types; p.crabTypeSeq = c.seq; }
    if ('productPhoto' in b) p.productPhoto = b.productPhoto && one('SELECT 1 FROM photos WHERE id=?', b.productPhoto) ? b.productPhoto : null;
    if ('pubDiary' in b) p.pubDiary = !!b.pubDiary;
    if ('kgTolerancePct' in b) p.kgTolerancePct = Math.max(0, Math.min(50, num(b.kgTolerancePct) ?? 0.5));
    if ('placeRadiusM' in b) p.placeRadiusM = Math.max(50, Math.min(20000, num(b.placeRadiusM) ?? 1500));
    if ('lossAskPct' in b) p.lossAskPct = Math.max(0, Math.min(50, num(b.lossAskPct) ?? 3));
    if ('staleDays' in b) p.staleDays = Math.max(1, Math.min(60, Math.round(num(b.staleDays) ?? 2)));
    // Cách đánh mã lô của công ty.
    if ('codePrefix' in b) {
      const cp = s(b.codePrefix, 12).toUpperCase();
      if (cp && !/^[A-Z0-9]{2,8}$/.test(cp)) throw new UserError('Tiền tố mã gồm 2 đến 8 chữ in hoa không dấu hoặc số, không có dấu cách.');
      p.codePrefix = cp;
    }
    if ('codePattern' in b) {
      const pt = s(b.codePattern, 60).toUpperCase();
      const bad = codePatternError(pt);
      if (bad) throw new UserError(bad);
      p.codePattern = pt;
    }
    if (Array.isArray(b.stagesOff)) p.stagesOff = b.stagesOff.filter((x) => STAGE[x]);
    saveSettings(p);
    audit(req.user.id, 'sua-cai-dat', null, p);
    res.json({ settings: getSettings(), code: codeInfo() });
  }));
  r.get('/audit', needAdmin, (req, res) => res.json({ rows: all('SELECT a.*, u.name FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 200') }));

  r.use((req, res) => res.status(404).json({ error: 'Không có đường này.' }));
  return r;
}

// Mỗi người chỉ thấy các điểm liên quan tới mình (tên điểm có thể chứa tên người).
// Việc tự nhận mã địa điểm trên máy chủ vẫn dùng toàn bộ danh sách.
function placesFor(u) {
  const ps = all('SELECT * FROM places ORDER BY name').map(placeRow);
  if (u.kind === 'admin') return ps;
  const hos = u.kind === 'farmer' ? [u.maHo] : u.kind === 'helper' ? (u.households || []).map((h) => h.maHo) : [];
  return ps.filter((p) => p.id === u.placeId || (u.kind === 'worker' ? p.role === u.role || !p.role : p.kind === 'ao' && hos.includes(p.maHo)));
}

// Giấy chứng nhận của cơ sở (ao, vựa, xưởng): tên, số, nơi cấp, ngày hết hạn.
function cleanCerts(list) {
  return (Array.isArray(list) ? list : []).slice(0, 12).map((c) => ({
    ten: s(c?.ten, 100), so: s(c?.so, 60), noiCap: s(c?.noiCap, 100), hetHan: /^\d{4}-\d\d-\d\d$/.test(c?.hetHan || '') ? c.hetHan : '',
  })).filter((c) => c.ten);
}
// Mã cố định theo loại cua: giữ mã cũ, loại mới được cấp mã PREFIX-Lnn.
// Mã loại cua không bao giờ dùng lại: tem đã in của loại đã xóa không được trỏ sang loại khác.
function cleanCrabTypes(list, old = [], seq = 0) {
  const numOf = (c) => Number(String(c || '').match(/-L(\d+)$/)?.[1]) || 0;
  let n = Math.max(Number(seq) || 0, ...(old || []).map((t) => numOf(t.code)));
  const out = [], seen = new Set();
  for (const t of (Array.isArray(list) ? list : []).slice(0, 30)) {
    const name = s(t?.name, 60);
    if (!name) continue;
    const keep = (old || []).find((o) => o.code === String(t.code || '').toUpperCase() && !seen.has(o.code));
    const code = keep ? keep.code : `${codePrefix()}-L${String(++n).padStart(2, '0')}`;
    seen.add(code);
    out.push({ code, name, note: s(t.note, 300) });
  }
  return { types: out, seq: n };
}
const crabType = (code) => (getSettings().crabTypes || []).find((t) => t.code === String(code || '').toUpperCase()) || null;

function cleanHouseholds(list) {
  return (Array.isArray(list) ? list : []).map((h) => ({ maHo: s(h.maHo, 20).toUpperCase(), xa: s(h.xa, 60) })).filter((h) => h.maHo).slice(0, 20);
}
function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}
function sendXlsx(res, name, buf) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(Buffer.from(buf));
}

// ---------- trang không thuộc /api ----------
export function pageRoutes(app) {
  // Đích của mã QR in trên tem.
  app.get('/q/:code', (req, res) => {
    const code = String(req.params.code || '').toUpperCase().slice(0, 60);
    if (crabType(code)) return res.redirect(`/sp/${encodeURIComponent(code)}`);
    const t = one('SELECT * FROM tags WHERE code=?', code);
    const staff = req.user && req.user.kind !== 'farmer';
    if (t) run(`UPDATE tags SET ${staff ? 'staff_scans=staff_scans+1' : 'scans=scans+1, last_scan=?'} WHERE id=?`, ...(staff ? [t.id] : [nowIso(), t.id]));
    if (staff) return res.redirect(`/app/ghi/${encodeURIComponent(code)}`);
    res.redirect(`/xem/${encodeURIComponent(code)}`);
  });
  app.get('/sp/:code', (req, res) => {
    const t = crabType(req.params.code);
    if (!t) return res.redirect(`/xem/${encodeURIComponent(String(req.params.code || '').slice(0, 60))}`);
    res.setHeader('Cache-Control', 'no-store');
    res.type('html').send(crabTypePage(t, getSettings()));
  });
  // In mã cố định theo loại cua: ?codes=A,B&n=số tem mỗi loại
  app.get('/in/loai', async (req, res, next) => {
    try {
      if (!req.user || !(req.user.kind === 'admin' || canDo(req.user, 'canBox'))) return res.status(403).type('html').send('<p style="font:18px system-ui;padding:20px">Cần đăng nhập tài khoản công ty hoặc khâu đóng gói.</p>');
      const S = getSettings();
      const want = String(req.query.codes || '').split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
      const types = (S.crabTypes || []).filter((t) => !want.length || want.includes(t.code));
      if (!types.length) return res.status(404).type('html').send('<p style="font:18px system-ui;padding:20px">Chưa có mã loại cua. Thêm ở mục Tem QR.</p>');
      const n = Math.max(1, Math.min(200, Math.round(num(req.query.n) || 1)));
      const labels = types.flatMap((t) => Array.from({ length: n }, () => ({ code: t.code, typeName: t.name, loai: true, url: `${config.baseUrl}/sp/${encodeURIComponent(t.code)}` })));
      res.type('html').send(await labelsPage(labels, { size: String(req.query.size || '50x30'), mau: 'loai', S, sizes: ['50x30', '70x50'], query: { ...(want.length ? { codes: want.join(',') } : {}), n: String(n) } }));
    } catch (e) { next(e); }
  });
  app.get('/xem/:code', (req, res) => {
    if (crabType(req.params.code)) return res.redirect(`/sp/${encodeURIComponent(String(req.params.code).toUpperCase())}`);
    const v = publicView(String(req.params.code || '').slice(0, 60));
    if (!v.found) v.settings = getSettings();
    res.setHeader('Cache-Control', 'no-store');
    res.status(v.found ? 200 : 404).type('html').send(publicPage(v));
  });
  app.get('/cong-khai/anh-san-pham', (req, res) => {
    const S = getSettings();
    const p = S.productPhoto && one('SELECT * FROM photos WHERE id=?', S.productPhoto);
    if (!p) return res.status(404).end();
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type(p.mime).sendFile(path.join(photoDir(), p.file));
  });
  app.get('/anh/:id', (req, res) => {
    if (!req.user || req.user.kind !== 'admin') {
      const mine = req.user && one('SELECT 1 FROM photos WHERE id=? AND by_user=?', req.params.id, req.user.id);
      if (!mine) return res.status(403).end();
    }
    const p = one('SELECT * FROM photos WHERE id=?', req.params.id);
    if (!p) return res.status(404).end();
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.type(p.mime).sendFile(path.join(photoDir(), p.file));
  });
  // Biểu mẫu in ra giấy để ký. Biên bản giao nhận: tài khoản công ty và người ở khâu.
  // Bảng kê nguồn gốc, phiếu theo dõi lô: chỉ tài khoản công ty (có số liệu của cả chuỗi).
  app.get(['/in/giao-nhan', '/in/bang-ke', '/in/phieu-lo'], async (req, res, next) => {
    try {
      const form = req.path.split('/').pop();
      const deny = (t) => res.status(403).type('html').send(`<p style="font:18px system-ui;padding:20px">${t}</p>`);
      if (!req.user || req.user.kind === 'farmer' || req.user.kind === 'helper') return deny('Cần vào app bằng tài khoản công ty hoặc đường dẫn của khâu.');
      if (form !== 'giao-nhan' && req.user.kind !== 'admin') return deny('Biểu mẫu này chỉ tài khoản công ty in được.');
      const q = { lot: s(req.query.lot, 64), codes: s(req.query.codes, 12000), ev: s(req.query.ev, 80) };
      const html = form === 'giao-nhan' ? await giaoNhanPage(q, req.user) : form === 'bang-ke' ? await bangKePage(q) : await phieuLoPage(q);
      if (!html) return res.status(404).type('html').send('<p style="font:18px system-ui;padding:20px">Không thấy lô hàng để in.</p>');
      audit(req.user.id, 'in-bieu-mau', form, { lot: q.lot || undefined, ev: q.ev || undefined });
      res.setHeader('Cache-Control', 'no-store');
      res.type('html').send(html);
    } catch (e) { next(e); }
  });
  // Trang in tem: ?codes=A,B · ?batch=tên đợt · ?lot=id (lô và các thùng con) · ?phieu=id
  app.get('/in/tem', async (req, res, next) => {
    try {
      if (!req.user || !(req.user.kind === 'admin' || canDo(req.user, 'canBox'))) return res.status(403).type('html').send('<p style="font:18px system-ui;padding:20px">Cần đăng nhập tài khoản công ty hoặc khâu đóng gói.</p>');
      let tags = [];
      const q = {};
      if (req.query.codes) { q.codes = String(req.query.codes); const cs = q.codes.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean).slice(0, 2000); tags = cs.map((c) => one('SELECT * FROM tags WHERE code=?', c) || { code: c, lot_id: one('SELECT id FROM lots WHERE code=?', c)?.id || null }); }
      else if (req.query.batch) { q.batch = String(req.query.batch); tags = all('SELECT * FROM tags WHERE batch=? ORDER BY code', q.batch); }
      else if (req.query.lot) {
        q.lot = String(req.query.lot);
        const l = one('SELECT * FROM lots WHERE id=?', q.lot);
        if (l) {
          const kids = all("SELECT l.* FROM lots l JOIN lot_links k ON k.child=l.id WHERE k.parent=? AND l.kind='thung' ORDER BY l.code", l.id);
          const list = kids.length ? kids : [l];
          tags = list.map((x) => one('SELECT * FROM tags WHERE lot_id=? ORDER BY created_at LIMIT 1', x.id) || { code: x.code, lot_id: x.id, _new: true });
          // Lô chưa có tem thì tạo tem trùng mã lô.
          for (const t of tags) if (t._new) insert('tags', { id: rid('t'), code: t.code, lot_id: t.lot_id, batch: `Tem lô ${l.code}`, created_at: nowIso(), assigned_at: nowIso() });
        }
      } else if (req.query.phieu) {
        q.phieu = String(req.query.phieu);
        tags = all("SELECT t.* FROM tags t JOIN lots l ON l.id=t.lot_id WHERE l.phieu_id=? AND l.kind='thung' ORDER BY t.code", q.phieu);
      }
      if (!tags.length) return res.status(404).type('html').send('<p style="font:18px system-ui;padding:20px">Không có tem nào để in.</p>');
      const S = getSettings();
      const labels = tags.map((t) => {
        const l = t.lot_id ? lotRow(one('SELECT * FROM lots WHERE id=?', t.lot_id)) : null;
        if (!l) return { code: t.code, kind: 'MÃ TRUY XUẤT', blank: true };
        const desc = descendants(l.id), anc = ancestors(l.id);
        const lots = lotsByIds([...anc, ...desc]);
        const x = desc.map((i) => lots[i]).find((z) => z?.kind === 'xuat');
        const pick = (ids, f) => { for (const i of ids) if (lots[i]?.[f]) return lots[i][f]; return ''; };
        return { code: t.code, kind: l.kind === 'thung' ? 'MÃ THÙNG' : 'MÃ LÔ', buyer: l.buyer || pick(desc, 'buyer'), packer: l.packer || pick(anc, 'packer'), xuat: x?.code || '', kg: l.kg, date: l.createdAt };
      });
      const mau = req.query.mau === 'xk' ? 'xk' : 'co-ban';
      res.type('html').send(await labelsPage(labels, { size: LABEL_SIZES[req.query.size] ? String(req.query.size) : (mau === 'xk' ? '100x70' : '100x100'), mau, S, query: q }));
    } catch (e) { next(e); }
  });
}

export { esc, qrUrl, stageName };
