// Trang in tem: "In tem" mở hộp in của máy (máy tính, điện thoại); "Lưu ảnh tem" vẽ từng tem
// thành ảnh PNG đúng khổ (8 điểm ảnh mỗi mm) để in bằng app của máy in tem cầm tay.
(function () {
  var D = {};
  try { D = JSON.parse(document.getElementById('temData').textContent); } catch (e) { D = { items: [] }; }
  var msg = document.getElementById('msg');
  var say = function (t) { if (msg) msg.textContent = t; };
  var codes = (D.items || []).map(function (x) { return x.code; });

  function markPrinted() {
    var list = codes.filter(function (c) { return !/-L\d+$/.test(c); });
    if (!list.length) return;
    fetch('/api/tags/printed', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'x-txc': '1' },
      body: JSON.stringify({ codes: list }),
    }).catch(function () {});
  }

  var inBtn = document.getElementById('inNgay');
  if (inBtn) inBtn.addEventListener('click', function () { window.print(); markPrinted(); });

  // Chia dòng chữ cho vừa bề ngang.
  function wrap(ctx, text, maxW) {
    var words = String(text).split(' '), out = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = words[i]; }
    }
    if (cur) out.push(cur);
    // Từ quá dài (mã): cắt theo ký tự.
    var res = [];
    out.forEach(function (ln) {
      if (ctx.measureText(ln).width <= maxW) { res.push(ln); return; }
      var part = '';
      for (var j = 0; j < ln.length; j++) {
        if (ctx.measureText(part + ln[j]).width > maxW && part) { res.push(part); part = ln[j]; } else part += ln[j];
      }
      if (part) res.push(part);
    });
    return res;
  }

  function draw(item) {
    var mm = 8, W = D.w * mm, H = D.h * mm, pad = (D.h <= 30 ? 1.5 : D.h <= 50 ? 2.5 : 4) * mm;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    // Mã QR bên trái.
    var n = item.qr.length, qs = Math.min(H - 2 * pad, W * 0.44), cell = Math.floor(qs / n);
    qs = cell * n;
    var qy = Math.round((H - qs) / 2);
    ctx.fillStyle = '#000';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (item.qr[y][x] === '1') ctx.fillRect(pad + x * cell, qy + y * cell, cell, cell);
    // Chữ bên phải, tự thu nhỏ cho vừa.
    var x0 = pad + qs + 2.5 * mm, tw = W - x0 - pad;
    var scale = D.h <= 30 ? 0.62 : D.h <= 50 ? 0.72 : D.h <= 70 ? 0.86 : 1;
    var lay;
    for (var k = 0; k < 12; k++) {
      lay = []; var total = 0;
      item.lines.forEach(function (ln) {
        var px = Math.max(9, ln.s * scale * 0.3528 * mm);
        ctx.font = (ln.i ? 'italic ' : '') + (ln.b ? 'bold ' : '') + px + 'px Arial, Helvetica, sans-serif';
        wrap(ctx, ln.t, tw).forEach(function (t) { lay.push({ t: t, px: px, f: ctx.font }); total += px * 1.22; });
      });
      if (total <= H - 2 * pad) break;
      scale *= 0.9;
    }
    var hsum = lay.reduce(function (a, l) { return a + l.px * 1.22; }, 0);
    var yy = Math.max(pad, (H - hsum) / 2);
    ctx.fillStyle = '#000'; ctx.textBaseline = 'top';
    lay.forEach(function (l) { ctx.font = l.f; ctx.fillText(l.t, x0, yy); yy += l.px * 1.22; });
    return c;
  }
  function toBlob(c) { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); }

  var saveBtn = document.getElementById('luuAnh');
  if (saveBtn) saveBtn.addEventListener('click', function () {
    var items = D.items || [];
    if (!items.length) return;
    saveBtn.disabled = true;
    say('Đang tạo ảnh tem…');
    Promise.all(items.map(function (it) { return toBlob(draw(it)).then(function (b) { return new File([b], it.code + '.png', { type: 'image/png' }); }); }))
      .then(function (files) {
        var canShare = navigator.canShare && navigator.canShare({ files: files.slice(0, 1) }) && /Android|iPhone|iPad/i.test(navigator.userAgent);
        if (canShare) {
          return navigator.share({ files: files, title: 'Tem QR' }).then(function () { say('Đã gửi ' + files.length + ' ảnh tem. Mở trong app máy in để in.'); markPrinted(); })
            .catch(function () { say('Chưa gửi ảnh. Bấm lại Lưu ảnh tem.'); });
        }
        files.forEach(function (f, i) {
          setTimeout(function () {
            var a = document.createElement('a');
            a.href = URL.createObjectURL(f); a.download = f.name;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
          }, i * 250);
        });
        say('Đã lưu ' + files.length + ' ảnh tem vào máy (thư mục Tải về).');
        markPrinted();
      })
      .catch(function () { say('Không tạo được ảnh tem trên máy này. Dùng nút In tem.'); })
      .then(function () { saveBtn.disabled = false; });
  });
})();
