/* ============================================================
   32-dauthau.js — Tổng hợp gói thầu, hợp đồng do Sở làm chủ đầu tư; việc cần xử lý, lịch hạn
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, L = A.L, Sc = A.Schema;

  L.dtLoc = f => {
    f = f || {};
    const okGT = g => (!f.duan || g.duAnId === f.duan) && (!f.cb || g.canBoId === f.cb) && (!f.nam || !g.qdKHNgay || +g.qdKHNgay.slice(0, 4) === +f.nam || ['nhucau', 'dutoan', 'trinhkh', 'khlcnt', 'danglcnt'].includes(g.trangThai || 'nhucau'));
    const gts = S.all('goithau').filter(okGT), ids = new Set(gts.map(g => g.id));
    const hds = S.all('hopdong').filter(h => (!f.duan || h.duAnId === f.duan) && (!f.cb || h.canBoId === f.cb) && (!f.nam || !h.goiThauId || ids.has(h.goiThauId) || !S.get('goithau', h.goiThauId)));
    return { gts, hds };
  };

  L.dtTong = f => {
    const { gts, hds } = L.dtLoc(f), gx = gts.map(g => ({ g, x: L.gt(g) })), hx = hds.map(h => ({ h, x: L.hd(h) }));
    const byTT = A.OPT.ttGT.map(o => ({ k: o[0], ten: o[1], n: gts.filter(g => (g.trangThai || 'nhucau') === o[0]).length, gia: U.sum(gts.filter(g => (g.trangThai || 'nhucau') === o[0]), g => g.giaGoiThau) }));
    const coKQ = gts.filter(g => U.num(g.giaTrung) > 0 && U.num(g.giaGoiThau) > 0);
    const tietKiem = U.sum(coKQ, g => U.num(g.giaGoiThau) - U.num(g.giaTrung)), giaCoKQ = U.sum(coKQ, g => g.giaGoiThau);
    const dang = hx.filter(o => (o.h.trangThai || 'dang') === 'dang');
    const o = {
      gts, hds, gx, hx, byTT,
      soGT: gts.length, giaGT: U.sum(gts, g => g.giaGoiThau), soChuaTC: gts.filter(g => ['nhucau', 'dutoan', 'trinhkh', 'khlcnt'].includes(g.trangThai || 'nhucau')).length,
      soDangLC: gts.filter(g => g.trangThai === 'danglcnt').length, soCoKQ: gts.filter(g => ['cokq', 'dakyhd'].includes(g.trangThai)).length,
      giaTrung: U.sum(gts, g => g.giaTrung), tietKiem, tyLeTK: U.pct(tietKiem, giaCoKQ),
      soHD: hds.length, soHDDang: dang.length, giaHD: U.sum(hx, o => o.x.giaTriHL), daTT: U.sum(hx, o => o.x.thanhToan), daNT: U.sum(hx, o => o.x.nghiemThu),
      tamUngCon: U.sum(hx, o => o.x.tamUngCon), conPhaiTT: U.sum(hx.filter(o => o.h.trangThai !== 'chamdut'), o => Math.max(0, o.x.conLai)),
      quaHanLC: gx.filter(o => o.x.over).length, quaHanHD: hx.filter(o => o.x.over).length, sapHetHD: hx.filter(o => o.x.near).length,
      chuaTL: hx.filter(o => o.x.chuaThanhLy).length, chuaHD: gx.filter(o => o.x.chuaHD).length,
      blCanhBao: hx.reduce((s, o) => s + o.x.canhBao.filter(c => /Bảo/.test(c.t)).length, 0)
    };
    o.tyLeTT = U.pct(o.daTT, o.giaHD);
    return o;
  };

  // Danh sách việc cần xử lý về đấu thầu, hợp đồng (sắp theo mức độ)
  L.dtViec = f => {
    const t = L.dtTong(f), out = [], add = (sev, title, detail, coll, id) => out.push({ sev, loai: coll === 'hopdong' ? 'hopdong' : 'dauthau', title, detail, coll, id });
    t.gx.forEach(({ g, x }) => {
      const ten = 'Gói thầu: ' + U.trunc(g.ten, 90);
      if (x.over) add(3, ten, x.note + ' (hạn ' + U.fmtDate(g.hanLCNT) + ')', 'goithau', g.id);
      else if (x.near) add(2, ten, x.note, 'goithau', g.id);
      if (x.chuaHD) add(2, ten, 'Đã có kết quả lựa chọn nhà thầu, chưa nhập hợp đồng', 'goithau', g.id);
      if ((g.trangThai || 'nhucau') === 'khlcnt' && !g.hanLCNT && !g.tgBatDauLCNT) add(1, ten, 'Đã phê duyệt KHLCNT nhưng chưa ghi thời gian bắt đầu tổ chức lựa chọn nhà thầu', 'goithau', g.id);
    });
    t.hx.forEach(({ h, x }) => {
      const ten = 'Hợp đồng ' + (h.so || '') + (h.ten ? ': ' + U.trunc(h.ten, 80) : '');
      if (x.over) add(3, ten, x.note + ' (hạn ' + U.fmtDate(x.han) + (x.giaHan ? ', đã gia hạn' : '') + ')', 'hopdong', h.id);
      else if (x.near) add(2, ten, x.note + ' (hạn ' + U.fmtDate(x.han) + ')', 'hopdong', h.id);
      if (x.chuaThanhLy) add(1, ten, x.note, 'hopdong', h.id);
      x.canhBao.forEach(c => add(c.sev, ten, c.t, 'hopdong', h.id));
    });
    return out.sort((a, b) => b.sev - a.sev);
  };

  // Lịch các mốc hạn trong n ngày tới (kể cả đã quá hạn chưa xử lý)
  L.dtLich = (f, n) => {
    const t = L.dtTong(f), today = U.today(), den = U.addDays(today, n || 60), out = [];
    const push = (d, loai, ten, coll, id) => { if (U.isISO(d) && d <= den) out.push({ d, loai, ten, coll, id, qua: d < today }); };
    t.gx.forEach(({ g }) => { if (['nhucau', 'dutoan', 'trinhkh', 'khlcnt', 'danglcnt'].includes(g.trangThai || 'nhucau')) push(g.hanLCNT, 'Hạn lựa chọn nhà thầu', g.ten, 'goithau', g.id); });
    t.hx.forEach(({ h, x }) => {
      const xong = ['thanhly', 'chamdut'].includes(h.trangThai);
      if ((h.trangThai || 'dang') === 'dang') push(x.han, 'Hết thời hạn hợp đồng', (h.so || '') + ' ' + (h.ten || ''), 'hopdong', h.id);
      if (!xong) push(h.baoLanhTHHan, 'Hết hiệu lực bảo đảm thực hiện HĐ', (h.so || '') + ' ' + (h.ten || ''), 'hopdong', h.id);
      if (!xong && x.tamUngCon > 0.5) push(h.baoLanhTUHan, 'Hết hiệu lực bảo lãnh tạm ứng', (h.so || '') + ' ' + (h.ten || ''), 'hopdong', h.id);
    });
    return out.sort((a, b) => a.d < b.d ? -1 : 1);
  };
})(App);
/* Liên kết nguồn kinh phí (dòng dự toán) ↔ gói thầu ↔ hợp đồng */
(function (A) {
  const U = A.U, S = A.Store, L = A.L;
  L.hdNsId = h => h.nsId || ((S.get('goithau', h.goiThauId) || {}).nsId) || '';
  // Tóm tắt gói thầu, hợp đồng theo từng dòng dự toán (dùng hiển thị trên các bảng tài chính, giải ngân)
  L.nsLKMap = () => {
    const m = new Map(), lay = id => m.get(id) || m.set(id, { gt: 0, giaGT: 0, hd: 0, giaHD: 0, tt: 0 }).get(id);
    S.all('goithau').forEach(g => { if (g.nsId && g.trangThai !== 'huy') { const o = lay(g.nsId); o.gt++; o.giaGT += U.num(g.giaGoiThau); } });
    S.all('hopdong').forEach(h => { const id = L.hdNsId(h); if (!id || h.trangThai === 'chamdut') return; const o = lay(id), x = L.hd(h); o.hd++; o.giaHD += x.giaTriHL; o.tt += x.thanhToan; });
    return m;
  };
  L.nsLienKet = nsId => {
    const r = S.get('ngansach', nsId); if (!r) return null;
    const gts = S.all('goithau').filter(g => g.nsId === nsId), hds = S.all('hopdong').filter(h => L.hdNsId(h) === nsId), hx = hds.map(h => ({ h, x: L.hd(h) }));
    const node = L.nsTree(+r.nam, r.donViId).flat.find(n => n.r.id === nsId), tong = node ? node.sum.tong : L.nsTong(r), gn = node ? node.sum.giaiNgan : U.num(r.giaiNgan);
    const o = { r, gts, hds, hx, tong, gn, giaGT: U.sum(gts.filter(g => g.trangThai !== 'huy'), g => g.giaGoiThau), giaHD: U.sum(hx.filter(o => o.h.trangThai !== 'chamdut'), o => o.x.giaTriHL), daTT: U.sum(hx, o => o.x.thanhToan), canhBao: [] };
    o.chuaBoTri = o.tong - Math.max(o.giaHD, U.sum(gts.filter(g => !['dakyhd', 'huy'].includes(g.trangThai)), g => U.num(g.giaTrung) || U.num(g.giaGoiThau)) + o.giaHD);
    if (o.giaHD > o.tong + 0.5) o.canhBao.push({ sev: 3, t: 'Tổng giá trị hợp đồng (' + U.fmtShort(o.giaHD) + ') vượt kinh phí được sử dụng của dòng dự toán (' + U.fmtShort(o.tong) + ')' });
    else if (o.giaGT > o.tong + 0.5) o.canhBao.push({ sev: 2, t: 'Tổng giá gói thầu (' + U.fmtShort(o.giaGT) + ') vượt kinh phí được sử dụng (' + U.fmtShort(o.tong) + ')' });
    if (o.daTT > o.tong + 0.5) o.canhBao.push({ sev: 3, t: 'Đã thanh toán các hợp đồng dùng nguồn này (' + U.fmtShort(o.daTT) + ') vượt kinh phí được sử dụng của dòng dự toán (' + U.fmtShort(o.tong) + ')' });
    else if (o.daTT > o.gn + 0.5) o.canhBao.push({ sev: 1, t: 'Đã thanh toán hợp đồng ' + U.fmtShort(o.daTT) + ' nhưng số giải ngân của dòng dự toán mới ' + U.fmtShort(o.gn) + ' — cần cập nhật số giải ngân' });
    return o;
  };
  // Đưa cảnh báo nguồn kinh phí vào danh sách việc cần xử lý đấu thầu
  const base = L.dtViec;
  L.dtViec = f => {
    const out = base(f), ids = new Set(L.dtLoc(f).gts.map(g => g.nsId).concat(L.dtLoc(f).hds.map(L.hdNsId)).filter(Boolean));
    ids.forEach(id => { const lk = L.nsLienKet(id); if (lk) lk.canhBao.forEach(c => out.push({ sev: c.sev, loai: 'dauthau', title: 'Nguồn kinh phí: ' + U.trunc(A.Schema.C.ngansach.title(lk.r), 90), detail: c.t, coll: 'ngansach', id })); });
    return out.sort((a, b) => b.sev - a.sev);
  };
})(App);

/* Tính thời hạn hoàn thành hợp đồng từ ngày bắt đầu và thời gian thực hiện ("30 ngày", "6 tháng", "1 năm", "30") */
(function (A) {
  const U = A.U, L = A.L, S = A.Store;
  // caNgayDau: true = tính cả ngày bắt đầu (01/11 + 30 ngày → 30/11);
  // mặc định không tính ngày bắt đầu, thời hạn tháng/năm kết thúc vào ngày tương ứng (Điều 147, 148 Bộ luật Dân sự 2015): 01/11 + 30 ngày → 01/12
  L.congThoiHan = (tu, chu, caNgayDau) => {
    if (!U.isISO(tu) || chu === undefined || chu === null || String(chu).trim() === '') return '';
    const s = U.norm(chu), tru = caNgayDau ? 1 : 0;
    const so = (s.match(/(\d+)/) || [])[1]; if (!so) return '';
    const n = +so;
    if (/thang/.test(s) || /nam\b/.test(s)) {
      const thang = /thang/.test(s) ? n : n * 12, y0 = +tu.slice(0, 4), m0 = +tu.slice(5, 7) - 1 + thang, y = y0 + Math.floor(m0 / 12), m = m0 % 12 + 1;
      const d = y + '-' + U.pad(m) + '-' + U.pad(Math.min(+tu.slice(8, 10), U.lastDayOfMonth(y, m)));
      return tru ? U.addDays(d, -1) : d;
    }
    if (/tuan/.test(s)) return U.addDays(tu, n * 7 - tru);
    return U.addDays(tu, n - tru);   // "30 ngày" hoặc chỉ ghi số
  };
  L.vbCongThoiGian = (tu, chu) => L.congThoiHan(tu, chu, false);

  /* ---------- Chuẩn hóa tên nhà thầu ----------
     Khóa so khớp: bỏ dấu, bỏ loại hình doanh nghiệp (công ty, TNHH, cổ phần, MTV…), bỏ dấu câu, khoảng trắng.
     Cùng mã số thuế (ghi ở ghi chú hợp đồng, dạng "MST 0101234567") cũng coi là một nhà thầu. */
  L.ntKhoa = ten => U.norm(ten || '').replace(/[.,;:()"'“”&-]/g, ' ')
    .replace(/\b(cong ty|cty|tnhh|trach nhiem huu han|co phan|cp|jsc|mtv|mot thanh vien|hai thanh vien tro len|doanh nghiep tu nhan|dntn|tap doan|chi nhanh)\b/g, ' ')
    .replace(/\s+/g, '').trim();
  const mstCua = s => { const m = /\b(?:mst|ma so thue)\s*:?\s*(\d{10}(?:-\d{3})?)\b/.exec(U.norm(s || '')); return m ? m[1] : ''; };
  // Trả về các nhóm có từ 2 cách viết trở lên: [{ khoa, mst, ten: [{ ten, n, refs:[[coll,id]] }], tong }]
  L.ntNhom = () => {
    const ds = [];
    S.all('goithau').forEach(g => { if (g.nhaThau) ds.push({ c: 'goithau', r: g, ten: g.nhaThau.trim(), mst: '' }); });
    S.all('hopdong').forEach(h => { if (h.nhaThau) ds.push({ c: 'hopdong', r: h, ten: h.nhaThau.trim(), mst: mstCua(h.ghiChu) }); });
    // Gộp theo khóa tên; khóa có cùng MST nối vào nhau
    const theoKhoa = new Map(), mstKhoa = new Map();
    ds.forEach(x => { const k = L.ntKhoa(x.ten); if (!k) return; x.k = k; if (x.mst) { if (mstKhoa.has(x.mst) && mstKhoa.get(x.mst) !== k) x.k = mstKhoa.get(x.mst); else mstKhoa.set(x.mst, k); } (theoKhoa.get(x.k) || theoKhoa.set(x.k, []).get(x.k)).push(x); });
    const out = [];
    theoKhoa.forEach((xs, k) => {
      const m = new Map(); xs.forEach(x => { const o = m.get(x.ten) || m.set(x.ten, { ten: x.ten, n: 0, refs: [] }).get(x.ten); o.n++; o.refs.push([x.c, x.r.id]); });
      if (m.size < 2) return;
      out.push({ khoa: k, mst: (xs.find(x => x.mst) || {}).mst || '', ten: Array.from(m.values()).sort((a, b) => b.n - a.n || b.ten.length - a.ten.length), tong: xs.length });
    });
    return out.sort((a, b) => b.tong - a.tong);
  };

  /* Mục 9: tổng hợp theo cán bộ năm y — nhiệm vụ (đang mở, quá hạn), dự toán phụ trách (được sử dụng, đã giải ngân, dự báo nguy cơ cao),
     hợp đồng (đang thực hiện, quá hạn hoặc có cảnh báo mức cao), gói thầu (chưa ký hợp đồng, quá hạn LCNT). Cán bộ HĐ: canBoId của HĐ, không có thì của gói thầu, dòng dự toán. */
  L.cbTongHop = y => {
    const m = new Map(), lay = id => { id = id || ''; if (!m.has(id)) m.set(id, { id, nvMo: 0, nvQH: 0, tong: 0, gn: 0, nc: 0, ncTien: 0, hd: 0, hdGT: 0, hdQH: 0, hdCB: 0, gt: 0, gtQH: 0, viec: [] }); return m.get(id); };
    S.all('canbo').filter(c => c.trangThai !== 'nghi').forEach(c => lay(c.id));
    L.nvOfYear(y).forEach(t => { if (!L.open(t)) return; const o = lay(t.chuTriId), x = L.nv(t); o.nvMo++; if (x.st === 'quahan') { o.nvQH++; o.viec.push('Nhiệm vụ quá hạn ' + (x.late || 0) + ' ngày: ' + t.ten); } });
    L.gnDuBao(y, {}).rows.forEach(x => { const o = lay(x.r.canBoId); o.tong += x.tong; o.gn += x.gn; if (x.muc === 'cao' && !NhacViec.daQDThuHoi(x.r)) { o.nc++; o.ncTien += x.thieu; } });
    S.all('hopdong').forEach(h => {
      if (['thanhly', 'chamdut'].includes(h.trangThai)) return;
      const gtt = h.goiThauId && S.get('goithau', h.goiThauId), ns = S.get('ngansach', L.hdNsId(h)), o = lay(h.canBoId || (gtt && gtt.canBoId) || (ns && ns.canBoId)), x = L.hd(h);
      o.hd++; o.hdGT += x.giaTriHL;
      if (x.st === 'quahan') { o.hdQH++; o.viec.push('Hợp đồng ' + (h.so || h.ten || '') + ': ' + x.note); }
      else if (x.canhBao.some(c => c.sev >= 2)) o.hdCB++;
    });
    S.all('goithau').forEach(g => {
      if (['dakyhd', 'huy'].includes(g.trangThai)) return;
      const o = lay(g.canBoId), x = L.gt(g); o.gt++;
      if (x.st === 'quahan') { o.gtQH++; o.viec.push('Gói thầu ' + g.ten + ': ' + x.note); }
    });
    const ten = id => id ? A.Schema.refName('canbo', id) || '(cán bộ đã xóa)' : 'Chưa phân công';
    return Array.from(m.values()).filter(o => o.id || o.nvMo || o.tong || o.hd || o.gt).map(o => Object.assign(o, { ten: ten(o.id), tyLe: o.tong > 0 ? o.gn / o.tong * 100 : null, quaHan: o.nvQH + o.hdQH + o.gtQH }))
      .sort((a, b) => (!a.id) - (!b.id) || b.quaHan - a.quaHan || b.ncTien - a.ncTien || U.cmp(a.ten, b.ten));
  };
  /* Mục 11: hồ sơ nhà thầu — gộp gói trúng thầu, hợp đồng theo nhà thầu (khóa tên chuẩn hóa, cùng MST coi là một).
     Kết quả từng hợp đồng: 'dung' (nghiệm thu lần cuối không muộn hơn thời hạn sau gia hạn), 'tre' (nghiệm thu sau thời hạn),
     'quahan' (đang thực hiện, đã quá thời hạn), 'dang', 'xong' (đã nghiệm thu/thanh lý nhưng thiếu ngày để so), 'dung_lai' (tạm dừng, chấm dứt). */
  L.hdKetQua = (h, x) => {
    x = x || L.hd(h);
    if (['tamdung', 'chamdut'].includes(h.trangThai)) return 'dung_lai';
    if (['nghiemthu', 'thanhly'].includes(h.trangThai)) { const nt = (h.nghiemThu || []).map(n => n.ngay).filter(U.isISO).sort().pop(); return nt && U.isISO(x.han) ? (nt <= x.han ? 'dung' : 'tre') : 'xong'; }
    return x.over ? 'quahan' : 'dang';
  };
  L.ntHoSo = () => {
    const m = new Map(), mstKhoa = new Map();
    const lay = (ten, mst) => {
      let k = L.ntKhoa(ten); if (!k) return null;
      if (mst) { if (mstKhoa.has(mst)) k = mstKhoa.get(mst); else mstKhoa.set(mst, k); }
      if (!m.has(k)) m.set(k, { khoa: k, mst: '', tenMap: {}, gts: [], hds: [], giaTrung: 0, soHD: 0, giaTri: 0, thanhToan: 0, dung: 0, tre: 0, quahan: 0, dang: 0, xong: 0, dung_lai: 0, giaHan: 0 });
      const o = m.get(k); o.tenMap[ten] = (o.tenMap[ten] || 0) + 1; if (mst && !o.mst) o.mst = mst; return o;
    };
    S.all('hopdong').forEach(h => { if (!h.nhaThau) return; const o = lay(h.nhaThau.trim(), mstCua(h.ghiChu)); if (!o) return; const x = L.hd(h), kq = L.hdKetQua(h, x);
      o.hds.push({ h, x, kq }); o.soHD++; if (h.trangThai !== 'chamdut') { o.giaTri += x.giaTriHL; o.thanhToan += x.thanhToan; } o[kq]++; if (x.giaHan) o.giaHan++; });
    S.all('goithau').forEach(g => { if (!g.nhaThau || !['cokq', 'dakyhd'].includes(g.trangThai)) return; const o = lay(g.nhaThau.trim(), ''); if (!o) return; o.gts.push(g); o.giaTrung += U.num(g.giaTrung); });
    return Array.from(m.values()).map(o => {
      const ten = Object.keys(o.tenMap).sort((a, b) => o.tenMap[b] - o.tenMap[a] || b.length - a.length);
      const xet = o.dung + o.tre;
      return Object.assign(o, { ten: ten[0], cachViet: ten, tyLeDung: xet ? o.dung / xet * 100 : null, ngayCuoi: o.hds.map(z => z.h.ngayKy).filter(U.isISO).sort().pop() || '' });
    }).sort((a, b) => b.giaTri - a.giaTri || b.giaTrung - a.giaTrung || U.cmp(a.ten, b.ten));
  };
})(App);
