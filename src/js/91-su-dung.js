/* ============================================================
   91-su-dung.js — Đếm số lần mở từng trang (không ghi ai mở), ẩn trang ít dùng khỏi menu
   Trên máy: meta 'suDung' { dem: {tuần: {trang: n}}, cho: phần chưa gửi }. Máy chủ (thao tác suDung) chỉ cộng dồn số đếm, không lưu tài khoản.
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, UI = A.UI, e = U.esc, MC = A.MC;
  const GIU_TUAN = 10, XEM_TUAN = 5, KHONG_AN = ['tongquan', 'thietlap'];
  const dauTuan = d => { const t = new Date(d + 'T00:00:00Z').getUTCDay(); return U.addDays(d, -((t + 6) % 7)); };   // thứ Hai
  let o = null, nap = null, chung = null, lanGui = 0, dangGui = false;
  const doc = () => nap || (nap = S.adapter.getMeta('suDung').catch(() => null).then(v => { o = v && v.dem ? v : { dem: {}, cho: {} }; return o; }));
  const cong = (b, t, r, n) => { (b[t] || (b[t] = {}))[r] = (b[t][r] || 0) + n; };
  const ghi = () => S.adapter.setMeta('suDung', o).catch(() => { });
  const dem = async r => {
    if (S.cfg.suDungTat) return; await doc(); const t = dauTuan(U.today()); cong(o.dem, t, r, 1); cong(o.cho, t, r, 1);
    Object.keys(o.dem).sort().slice(0, -GIU_TUAN).forEach(k => { delete o.dem[k]; }); Object.keys(o.cho).sort().slice(0, -GIU_TUAN).forEach(k => { delete o.cho[k]; }); await ghi();
  };
  const go0 = A.go; A.go = (...a) => { const cu = A.route; go0(...a); if (A.route !== cu) dem(A.route).catch(() => { }); };

  // Gửi phần chưa gửi, nhận số cộng dồn của mọi máy. Lỗi (mất mạng, Code.gs cũ) thì giữ lại, lần sau gửi tiếp
  const gui = async epBuoc => {
    if (!MC || !MC.coCauHinh() || dangGui || (!epBuoc && Date.now() - lanGui < 3600e3)) return false;
    dangGui = true;
    try {
      await doc(); const d = o.cho; o.cho = {};
      try { const j = await MC.goi({ action: 'suDung', dem: S.cfg.suDungTat ? {} : d }); chung = j.suDung || {}; lanGui = Date.now(); await ghi(); return true; }
      catch (er) { Object.keys(d).forEach(t => Object.keys(d[t]).forEach(r => cong(o.cho, t, r, d[t][r]))); await ghi(); if (epBuoc) throw er; return false; }
    } finally { dangGui = false; }
  };
  if (MC) { const db0 = MC.dongBo; MC.dongBo = async x => { const r = await db0(x); if (r) gui().catch(() => { }); return r; }; }

  /* ---------- Ẩn trang khỏi menu (trên máy này); trang vẫn mở được qua tìm kiếm, liên kết ---------- */
  const apAn = () => { const an = S.cfg.menuAn || []; document.querySelectorAll('.nav-item[data-r]').forEach(b => b.classList.toggle('hide', an.includes(b.dataset.r))); };
  S.on(i => { if (i.cfg || i.bulk) apAn(); });
  const start0 = A.render; A.render = (...a) => { const r = start0(...a); apAn(); return r; };

  const tong = b => { const tu = U.addDays(dauTuan(U.today()), -7 * (XEM_TUAN - 1)), m = {}; Object.keys(b || {}).forEach(t => { if (t >= tu) Object.keys(b[t]).forEach(r => { m[r] = (m[r] || 0) + b[t][r]; }); }); return m; };
  const bang = () => {
    const may = tong(o && o.dem), all = chung ? tong(chung) : null, an = S.cfg.menuAn || [], ds = Array.from(document.querySelectorAll('.nav-item[data-r]')).map(b => ({ r: b.dataset.r, ten: b.title }));
    const so = x => (all ? all[x.r] : may[x.r]) || 0; ds.sort((a, b) => so(b) - so(a));
    return '<p class="small soft">' + XEM_TUAN + ' tuần gần nhất, tính cả tuần này. ' + (all ? 'Cột "Mọi máy" cộng dồn trên máy chủ, không ghi tài khoản nào mở.' : 'Mới có số của máy này' + (MC && MC.coCauHinh() ? '; chưa nhận được số của mọi máy.' : '; kết nối máy chủ để có số của mọi máy.')) + '</p>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Trang</th>' + (all ? '<th class="num">Mọi máy</th>' : '') + '<th class="num">Máy này</th><th>Hiện trên menu</th></tr></thead><tbody>' + ds.map(x => '<tr' + (so(x) ? '' : ' class="muted"') + '><td>' + e(x.ten) + '</td>' + (all ? '<td class="num">' + (all[x.r] || 0) + '</td>' : '') + '<td class="num">' + (may[x.r] || 0) + '</td><td><input type="checkbox" data-sd-hien="' + e(x.r) + '" aria-label="Hiện ' + e(x.ten) + ' trên menu"' + (an.includes(x.r) ? '' : ' checked') + (KHONG_AN.includes(x.r) ? ' disabled' : '') + '></td></tr>').join('') + '</tbody></table></div>';
  };
  if (A.theThietLap) A.theThietLap.dangKy({ ma: 'sudung', html: () => '<div class="card" data-sd-the><div class="card-h"><h3>Mức sử dụng các trang</h3></div><div class="card-b"><div data-sd-bang></div><p class="small muted mt">Bỏ chọn để ẩn trang ít dùng khỏi menu của máy này. Dữ liệu giữ nguyên, trang vẫn mở được qua tìm kiếm và liên kết.</p><label class="check"><input type="checkbox" data-sd-tat' + (S.cfg.suDungTat ? '' : ' checked') + '> Đếm số lần mở trang trên máy này</label></div></div>',
    gan: bo => {
      const box = bo.querySelector('[data-sd-bang]'), ve = () => { box.innerHTML = bang(); };
      doc().then(() => { ve(); if (MC && MC.coCauHinh() && !chung) gui(true).then(k => { if (k) ve(); }).catch(() => { }); });
      box.addEventListener('change', x => { const r = x.target.dataset.sdHien; if (!r) return; const an = new Set(S.cfg.menuAn || []); if (x.target.checked) an.delete(r); else an.add(r); S.setCfg({ menuAn: Array.from(an) }); });
      bo.querySelector('[data-sd-tat]').onchange = x => S.setCfg({ suDungTat: !x.target.checked });
    } });
  A.suDung = { gui, doc, dem, dauTuan };
})(App);
