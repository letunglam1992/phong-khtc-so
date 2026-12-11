/* ============================================================
   nhac-viec.js — Bản tin nhắc việc (hợp đồng sắp hết hạn, bảo lãnh sắp hết hiệu lực, nội dung giải ngân chậm),
   dùng chung trình duyệt (xem trước) và Code.gs (gửi email sáng thứ Hai). UMD: var NhacViec. ES5 để chạy được trên Apps Script.
   Quy tắc trùng với phần mềm: thời hạn HĐ = ngày kết thúc hoặc ngày gia hạn muộn nhất ở phụ lục (L.hdHan);
   bảo lãnh xét như L.hd; nội dung chậm = còn phải giải ngân và tỷ lệ thấp hơn mốc so sánh (mục tiêu tháng nếu đã đặt,
   nếu không thì tỷ lệ thời gian) từ ngưỡng "gnLech" điểm % trở lên (như L.gnDong).
   ============================================================ */
var NhacViec = (function () {
  'use strict';
  function num(v) { var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; }
  function iso(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }
  function ngay(a, b) { return Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))) / 86400000); }
  function dd(d) { return iso(d) ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function tien(v) { var n = num(v), a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + ' tỷ' : a >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' triệu' : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sum(a, f) { var t = 0; (a || []).forEach(function (x) { t += num(f(x)); }); return t; }
  function nsTong(x) { return num(x.chuyenNguon) + num(x.duToan) + num(x.boSung) + num(x.dcTang) - num(x.dcGiam) - num(x.thuHoi) - num(x.tietKiem); }
  // Dòng dự toán đã có quyết định thu hồi: không tính là giải ngân chậm. Ưu tiên ô "Quyết định thu hồi" (qdThuHoi, qdThuHoiNgay);
  // dữ liệu cũ chưa nhập ô này thì đọc chữ ở Tiến độ, Ghi chú, Ghi chú trên biểu. "Đề nghị thu hồi" chưa có QĐ thì vẫn tính chậm.
  function chuQD(r) { return [r.tienDo, r.ghiChu, r.ghiChuBieu].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' '); }
  function daQDThuHoi(r) { return !!(r.qdThuHoi || r.qdThuHoiNgay) || /(\bqd|quyet dinh)( so [^ ]+)? thu hoi?\b/.test(chuQD(r)); }
  // Tách số, ngày QĐ thu hồi từ chữ ghi chú (để điền vào ô riêng). Trả null nếu không thấy QĐ thu hồi.
  function tachQDThuHoi(r) {
    var s = chuQD(r), m = /(\bqd|quyet dinh)( so [^ ]+)? thu hoi?\b(.{0,80})/.exec(s); if (!m) return null;
    var w = (m[2] || '') + ' ' + m[3], so = /(\d+[\w./-]*\/qd[\w./-]*)/.exec(w), d = /ngay (\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(w);
    var goc = /\d+[\w./-]*\/Q[ĐD][\wĐđ./-]*/i.exec([r.tienDo, r.ghiChu, r.ghiChuBieu].join(' ')); // giữ đúng chữ Đ của số, ký hiệu gốc
    return { so: goc ? goc[0] : so ? so[1].toUpperCase() : '', ngay: d ? d[3] + '-' + ('0' + d[2]).slice(-2) + '-' + ('0' + d[1]).slice(-2) : '' };
  }
  function hdHan(h) { var g = (h.phuLuc || []).map(function (x) { return x.giaHanDen; }).filter(iso).sort().pop(); return g && (!h.ngayKT || g > h.ngayKT) ? g : (h.ngayKT || ''); }

  /**
   * data: { hopdong:[], ngansach:[], canbo:[], donvi:[] }
   * o: { today:'YYYY-MM-DD', sapHet: số ngày (mặc định 30), gnLech: điểm % (mặc định 20), mucTieu: {nam:[12 số %]} , canBoId: lọc theo cán bộ }
   * Trả về { hd:[], bl:[], gn:[], nam, asOf }
   */
  function tomTat(data, o) {
    o = o || {};
    var today = o.today, sapHet = o.sapHet || 30, gnLech = o.gnLech || 20, cb = o.canBoId || '';
    var dv = {}; (data.donvi || []).forEach(function (d) { dv[d.id] = d.tenTat || d.ten; });
    var cbTen = {}; (data.canbo || []).forEach(function (c) { cbTen[c.id] = c.hoTen; });
    var out = { hd: [], bl: [], gn: [], nam: +today.slice(0, 4), asOf: '' };
    (data.hopdong || []).forEach(function (h) {
      if (cb && h.canBoId !== cb) return;
      var tt = h.trangThai || 'dang', ten = (h.so || '') + (h.ten ? ' — ' + h.ten : ''), nguoi = cbTen[h.canBoId] || '';
      var han = hdHan(h);
      if (tt === 'dang' && iso(han)) { var con = ngay(han, today); if (con <= sapHet) out.hd.push({ ten: ten, nhaThau: h.nhaThau || '', han: han, con: con, cb: nguoi }); }
      var chuaTL = tt !== 'thanhly' && tt !== 'chamdut', tuCon = Math.max(0, num(h.tamUng) - num(h.tamUngThuHoi));
      var xet = function (d, loai) { if (!iso(d)) return; var c = ngay(d, today); if (c <= sapHet) out.bl.push({ ten: ten, loai: loai, han: d, con: c, cb: nguoi }); };
      if (chuaTL && tt !== 'nghiemthu') xet(h.baoLanhTHHan, 'Bảo đảm thực hiện hợp đồng');
      if (chuaTL && tuCon > 0.5) xet(h.baoLanhTUHan, 'Bảo lãnh tạm ứng (còn ' + tien(tuCon) + ' chưa thu hồi)');
    });
    out.hd.sort(function (a, b) { return a.con - b.con; }); out.bl.sort(function (a, b) { return a.con - b.con; });
    // Mục 9: việc đấu thầu, hợp đồng còn tồn (theo hồ sơ đã nhập; không tự suy ra thời hạn pháp định)
    out.dt = [];
    var hdTheoGoi = {}; (data.hopdong || []).forEach(function (h) { if (h.goiThauId) hdTheoGoi[h.goiThauId] = 1; });
    var khongDang = /dat hang|giao nhiem vu|tu thuc hien/;
    (data.goithau || []).forEach(function (g) {
      if (cb && g.canBoId !== cb) return;
      var tt = g.trangThai || 'nhucau', ten = g.ten || '', nguoi = cbTen[g.canBoId] || '', ht = chuQD({ tienDo: g.hinhThuc });
      if (['nhucau', 'dutoan', 'trinhkh', 'khlcnt', 'danglcnt'].indexOf(tt) >= 0 && iso(g.hanLCNT)) { var c1 = ngay(g.hanLCNT, today); if (c1 <= sapHet) out.dt.push({ ten: ten, viec: c1 < 0 ? 'Quá hạn lựa chọn nhà thầu' : 'Sắp đến hạn lựa chọn nhà thầu', han: g.hanLCNT, con: c1, cb: nguoi }); }
      if (tt === 'cokq' && !hdTheoGoi[g.id]) { var dKQ = g.qdKQNgay || g.qdDHNgay; out.dt.push({ ten: ten, viec: 'Đã có kết quả' + (dKQ ? ' từ ' + dd(dKQ) : '') + ', chưa nhập hợp đồng', han: dKQ || '', con: iso(dKQ) ? -ngay(today, dKQ) : 0, cb: nguoi, khongHan: true }); }
      if ((tt === 'cokq' || tt === 'dakyhd') && (g.qdKQSo || g.qdKQNgay) && !khongDang.test(ht) && !(g.tienTrinh || []).some(function (x) { return /dang tai ket qua/.test(chuQD({ tienDo: x.buoc })); })) out.dt.push({ ten: ten, viec: 'Chưa ghi bước "Đăng tải kết quả lựa chọn nhà thầu" (QĐ kết quả ' + (g.qdKQSo || '') + ')', han: g.qdKQNgay || '', con: 0, cb: nguoi, khongHan: true });
    });
    (data.hopdong || []).forEach(function (h) {
      if (cb && h.canBoId !== cb) return;
      if ((h.trangThai || 'dang') !== 'nghiemthu') return;
      var nt = (h.nghiemThu || []).map(function (x) { return x.ngay; }).filter(iso).sort().pop();
      var qua = iso(nt) ? ngay(today, nt) : 0;
      out.dt.push({ ten: (h.so || '') + (h.ten ? ' — ' + h.ten : ''), viec: 'Đã nghiệm thu' + (nt ? ' ngày ' + dd(nt) + ' (' + qua + ' ngày)' : '') + ', chưa thanh lý' + (num(h.giaTri) && sum(h.thanhToan, function (x) { return x.soTien; }) < num(h.giaTri) - 0.5 ? ', còn ' + tien(num(h.giaTri) - sum(h.thanhToan, function (x) { return x.soTien; })) + ' chưa thanh toán' : ''), han: nt || '', con: -qua, cb: cbTen[h.canBoId] || '', khongHan: true });
    });
    out.dt.sort(function (a, b) { return a.con - b.con; });
    // Giải ngân: các dòng chi tiết (không có dòng con) của năm hiện hành
    var nam = out.nam, ns = (data.ngansach || []).filter(function (r) { return +r.nam === nam; }), cha = {};
    ns.forEach(function (r) { if (r.parentId) cha[r.parentId] = 1; });
    var la = ns.filter(function (r) { return !cha[r.id]; });
    var ds = []; la.forEach(function (r) { (r.gnHist || []).forEach(function (x) { if (iso(x.ngay) && +x.ngay.slice(0, 4) === nam) ds.push(x.ngay); }); if (iso(r.ngayGN) && +r.ngayGN.slice(0, 4) === nam) ds.push(r.ngayGN); });
    ds.sort(); var asOf = ds.length ? ds[ds.length - 1] : today; out.asOf = asOf;
    var d0 = nam + '-01-01', soNgay = ngay(nam + '-12-31', d0) + 1, daQua = Math.max(0, Math.min(soNgay, ngay(asOf, d0) + 1)), tyLeTG = daQua / soNgay * 100;
    var mt = (o.mucTieu || {})[nam], tuDat = mt && mt.length === 12 && mt.some(function (v) { return num(v) > 0; }), thang = +asOf.slice(5, 7);
    var chuan = tuDat ? num(mt[thang - 1]) : tyLeTG; out.chuan = chuan; out.tuDat = !!tuDat;
    var tong = 0, gn = 0;
    la.forEach(function (r) {
      var t = nsTong(r), g = num(r.giaiNgan); if (!(t > 0)) return;
      if (!cb || r.canBoId === cb) { tong += t; gn += g; }
      var ty = g / t * 100, conLai = t - g;
      if (conLai > 0.5 && ty - chuan <= -gnLech && !daQDThuHoi(r) && (!cb || r.canBoId === cb)) out.gn.push({ ten: (r.stt ? r.stt + ' ' : '') + r.noiDung, dv: dv[r.donViId] || '', tong: t, gn: g, con: conLai, ty: ty, cb: cbTen[r.canBoId] || '' });
    });
    out.gn.sort(function (a, b) { return b.con - a.con; });
    out.tong = tong; out.daGN = gn; out.tyLe = tong ? gn / tong * 100 : 0;
    // Cuối năm (tháng 9 đến hết tháng 01 năm sau): nội dung dự báo dưới 80% đến 31/01, và mục tiêu tuần nếu đã đặt
    var thg = +today.slice(5, 7);
    if (thg >= 9 || thg === 1) {
      var namNC = thg === 1 ? nam - 1 : nam, ns2 = (data.ngansach || []).filter(function (r) { return +r.nam === namNC; }), cha2 = {};
      ns2.forEach(function (r) { if (r.parentId) cha2[r.parentId] = 1; });
      var la2 = ns2.filter(function (r) { return !cha2[r.id] && nsTong(r) > 0 && (!cb || r.canBoId === cb); });
      var ds2 = []; la2.forEach(function (r) { lichSu(r).forEach(function (x) { if (+x.ngay.slice(0, 4) === namNC) ds2.push(x.ngay); }); }); ds2.sort();
      var asOf2 = ds2.length ? ds2[ds2.length - 1] : (namNC < nam ? namNC + '-12-31' : today), c12b = namNC + '-12-31';
      var con2 = Math.max(0, ngay(c12b, asOf2)), them2 = Math.max(0, ngay((namNC + 1) + '-01-31', asOf2 > c12b ? asOf2 : c12b));
      out.namNC = namNC; out.nc = [];
      la2.forEach(function (r) {
        var t = nsTong(r), x = duBaoDong(r, t, num(r.giaiNgan), namNC, asOf2, con2, them2);
        if (x.muc === 'cao' && !daQDThuHoi(r)) out.nc.push({ ten: (r.stt ? r.stt + ' ' : '') + r.noiDung, dv: dv[r.donViId] || '', tong: t, gn: num(r.giaiNgan), db01: x.db01, ty01: x.ty01, thieu: x.thieu, cb: cbTen[r.canBoId] || '' });
      });
      out.nc.sort(function (a, b) { return b.thieu - a.thieu; });
      out.tuan = tuanGN(la2, namNC, (o.mucTieuTuan || {})[namNC], today);
    }
    return out;
  }

  /* ---- Dự báo cuối năm theo từng dòng, mục tiêu giải ngân theo tuần (dùng chung L.gnDuBao và email thứ Hai) ---- */
  function addD(d, n) { return new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) + n * 864e5).toISOString().slice(0, 10); }
  function lichSu(r) {
    var h = (r.gnHist || []).filter(function (x) { return iso(x.ngay); });
    if (!h.length && num(r.giaiNgan) && iso(r.ngayGN)) h = [{ ngay: r.ngayGN, giaiNgan: num(r.giaiNgan) }];
    return h.slice().sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : 0; });
  }
  function giaTriTai(h, d) { var v = 0; for (var i = 0; i < h.length; i++) { if (h[i].ngay <= d) v = num(h[i].giaiNgan); else break; } return v; }
  /** Một dòng: tốc độ ~60 ngày gần nhất (một kỳ số liệu: bình quân từ đầu năm), giữ đến 31/12 rồi thêm ngayThem01 ngày; không vượt kế hoạch. */
  function duBaoDong(r, tong, gn, nam, asOf, conNgay, ngayThem01) {
    var h = lichSu(r), dTruoc = addD(asOf, -60), ky = h.filter(function (x) { return +x.ngay.slice(0, 4) === nam && x.ngay <= asOf; });
    var truoc = ky.filter(function (x) { return x.ngay <= dTruoc; }), ref = truoc.length ? truoc[truoc.length - 1] : (ky.length > 1 ? ky[0] : null);
    var tuDau = ngay(asOf, nam + '-01-01') + 1;
    var tocDo = ref && ref.ngay < asOf ? Math.max(0, (gn - giaTriTai(h, ref.ngay)) / Math.max(1, ngay(asOf, ref.ngay))) : (tuDau > 0 ? gn / tuDau : 0);
    var db12 = Math.min(tong, gn + tocDo * conNgay), db01 = Math.min(tong, db12 + tocDo * ngayThem01), ty01 = tong > 0 ? db01 / tong * 100 : 0, thieu = Math.max(0, tong - db01);
    return { tocDo: tocDo, db12: db12, db01: db01, ty01: ty01, thieu: thieu, muc: thieu <= 0.5 ? 'dat' : ty01 < 80 ? 'cao' : ty01 < 95 ? 'tb' : 'thap', ls: !!ref };
  }
  /**
   * Mục tiêu giải ngân theo tuần đến 31/01 năm sau. la: các dòng chi tiết; cfg: { tuNgay, ty12 (% đến 31/12), ty01 (% đến 31/01) }.
   * Mục tiêu lũy kế tăng đều từ số thực tế tại ngày bắt đầu đến ty12 × kế hoạch vào 31/12, rồi đến ty01 × kế hoạch vào 31/01.
   * Thực tế: lũy kế theo lịch sử giải ngân (gồm số liệu tháng 01 năm sau) tại cuối mỗi tuần (Chủ nhật) đã có số liệu.
   */
  function tuanGN(la, nam, cfg, today) {
    if (!cfg || !iso(cfg.tuNgay)) return null;
    var c12 = nam + '-12-31', c01 = (nam + 1) + '-01-31', d0 = nam + '-01-01', hs = la.map(lichSu), tong = sum(la, nsTong);
    if (!(tong > 0)) return null;
    var lk = function (d) { var t = 0; hs.forEach(function (h) { t += giaTriTai(h, d); }); return t; };
    var asOf = ''; hs.forEach(function (h) { h.forEach(function (x) { if (x.ngay >= d0 && x.ngay <= c01 && x.ngay > asOf) asOf = x.ngay; }); });
    var tu = cfg.tuNgay, gn0 = lk(tu), T12 = tong * (cfg.ty12 === '' || cfg.ty12 == null ? 100 : num(cfg.ty12)) / 100, T01 = Math.max(T12, tong * (cfg.ty01 === '' || cfg.ty01 == null ? 100 : num(cfg.ty01)) / 100);
    var mtTai = function (d) {
      if (d <= tu) return gn0;
      if (tu >= c12) return gn0 + (T01 - gn0) * Math.min(1, ngay(d, tu) / Math.max(1, ngay(c01, tu)));
      if (d <= c12) return gn0 + (T12 - gn0) * ngay(d, tu) / Math.max(1, ngay(c12, tu));
      return T12 + (T01 - T12) * Math.min(1, ngay(d, c12) / 31);
    };
    var mocs = [], den = addD(tu, 1); while (new Date(den + 'T00:00:00Z').getUTCDay() !== 0) den = addD(den, 1);
    for (; den < c01; den = addD(den, 7)) mocs.push(den);
    if (tu < c12 && mocs.indexOf(c12) < 0) mocs.push(c12);
    mocs.push(c01); mocs.sort();
    var tuan = [], truoc = tu;
    mocs.forEach(function (d) { tuan.push({ tu: truoc, den: d, mt: mtTai(d), tt: asOf && d <= asOf ? lk(d) : asOf && truoc < asOf ? lk(asOf) : null, nay: today >= addD(truoc, 1) && today <= d }); truoc = d; });
    var gnNay = asOf ? lk(asOf) : gn0, mtNay = mtTai(asOf || tu), tuanNay = tuan.filter(function (x) { return x.nay; })[0] || null;
    return { tong: tong, tu: tu, gn0: gn0, T12: T12, T01: T01, asOf: asOf, gnNay: gnNay, mtNay: mtNay, lech: gnNay - mtNay, tuan: tuan, tuanNay: tuanNay, mtTai: mtTai };
  }

  /** Thư HTML (và tiêu đề) từ kết quả tomTat. o: { ten: tên người nhận, coQuan, url } */
  function thu(t, o) {
    o = o || {};
    var n = t.hd.length + t.bl.length + t.gn.length + (t.dt || []).length + (t.nc || []).length;
    var td = 'Nhắc việc tuần ' + dd(o.today || '') + ': ' + t.hd.length + ' hợp đồng, ' + t.bl.length + ' bảo lãnh, ' + t.gn.length + ' nội dung giải ngân chậm' + ((t.dt || []).length ? ', ' + t.dt.length + ' việc đấu thầu, hợp đồng' : '') + ((t.nc || []).length ? ', ' + t.nc.length + ' nội dung nguy cơ không giải ngân hết' : '');
    var th = 'style="border:1px solid #d9d9d9;padding:6px 8px;background:#f3f5f2;text-align:left;font-size:13px"', tdS = 'style="border:1px solid #d9d9d9;padding:6px 8px;font-size:13px;vertical-align:top"', tdR = 'style="border:1px solid #d9d9d9;padding:6px 8px;font-size:13px;text-align:right;white-space:nowrap"';
    var bang = function (cols, rows) { return '<table style="border-collapse:collapse;width:100%;margin:6px 0 16px">' + '<tr>' + cols.map(function (c) { return '<th ' + th + '>' + c + '</th>'; }).join('') + '</tr>' + rows.join('') + '</table>'; };
    var conTxt = function (c) { return c < 0 ? '<b style="color:#b42318">Quá ' + (-c) + ' ngày</b>' : c === 0 ? '<b style="color:#b42318">Hôm nay</b>' : 'Còn ' + c + ' ngày'; };
    var h = '<div style="font-family:Arial,sans-serif;color:#1c2521;max-width:900px">';
    h += '<p>Kính gửi ' + esc(o.ten || 'anh/chị') + ',</p><p>Phần mềm Phòng KH-TC số tổng hợp các việc cần chú ý trong tuần' + (o.coQuan ? ' (' + esc(o.coQuan) + ')' : '') + ':</p>';
    if (!n) h += '<p style="color:#2e7d32"><b>Không có hợp đồng sắp hết hạn, bảo lãnh sắp hết hiệu lực hay nội dung giải ngân chậm.</b></p>';
    if (t.hd.length) h += '<h3 style="font-size:15px;margin:12px 0 4px">1. Hợp đồng sắp hết hạn, quá hạn (' + t.hd.length + ')</h3>' + bang(['Hợp đồng', 'Nhà thầu', 'Thời hạn', 'Tình trạng', 'Cán bộ'], t.hd.map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + esc(x.nhaThau) + '</td><td ' + tdS + '>' + dd(x.han) + '</td><td ' + tdS + '>' + conTxt(x.con) + '</td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; }));
    if (t.bl.length) h += '<h3 style="font-size:15px;margin:12px 0 4px">2. Bảo lãnh sắp hết hiệu lực (' + t.bl.length + ')</h3>' + bang(['Hợp đồng', 'Loại bảo lãnh', 'Hiệu lực đến', 'Tình trạng', 'Cán bộ'], t.bl.map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + esc(x.loai) + '</td><td ' + tdS + '>' + dd(x.han) + '</td><td ' + tdS + '>' + conTxt(x.con) + '</td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; }));
    if (t.gn.length) h += '<h3 style="font-size:15px;margin:12px 0 4px">3. Nội dung giải ngân chậm năm ' + t.nam + ' (' + t.gn.length + ')</h3><p style="font-size:13px;margin:0">Số liệu đến ngày ' + dd(t.asOf) + '. Đã giải ngân ' + t.tyLe.toFixed(1).replace('.', ',') + '% (' + tien(t.daGN) + '/' + tien(t.tong) + '); mốc so sánh ' + t.chuan.toFixed(1).replace('.', ',') + '% (' + (t.tuDat ? 'mục tiêu tháng' : 'tỷ lệ thời gian') + ').</p>' +
      bang(['Nội dung', 'Đơn vị', 'Được sử dụng', 'Đã giải ngân', 'Còn lại', 'Tỷ lệ', 'Cán bộ'], t.gn.slice(0, 40).map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + esc(x.dv) + '</td><td ' + tdR + '>' + tien(x.tong) + '</td><td ' + tdR + '>' + tien(x.gn) + '</td><td ' + tdR + '>' + tien(x.con) + '</td><td ' + tdR + '>' + x.ty.toFixed(1).replace('.', ',') + '%</td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; })) + (t.gn.length > 40 ? '<p style="font-size:13px">… và ' + (t.gn.length - 40) + ' nội dung khác.</p>' : '');
    if ((t.dt || []).length) h += '<h3 style="font-size:15px;margin:12px 0 4px">4. Gói thầu, hợp đồng cần xử lý tiếp (' + t.dt.length + ')</h3>' + bang(['Gói thầu, hợp đồng', 'Việc cần làm', 'Ngày', 'Cán bộ'], t.dt.slice(0, 40).map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + (x.khongHan ? esc(x.viec) : esc(x.viec) + ' — ' + conTxt(x.con)) + '</td><td ' + tdS + '>' + dd(x.han) + '</td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; }));
    if ((t.nc || []).length || t.tuan) {
      var tu5 = t.tuan, pc = function (v) { return (v || 0).toFixed(1).replace('.', ','); };
      h += '<h3 style="font-size:15px;margin:12px 0 4px">5. Giải ngân dự toán năm ' + t.namNC + ' đến 31/01/' + (t.namNC + 1) + '</h3>';
      if (tu5) h += '<p style="font-size:13px;margin:0 0 6px">Mục tiêu theo tuần: đến ' + dd(tu5.asOf || tu5.tu) + ' cần lũy kế ' + tien(tu5.mtNay) + ' (' + pc(tu5.mtNay / tu5.tong * 100) + '%), thực tế ' + tien(tu5.gnNay) + ' (' + pc(tu5.gnNay / tu5.tong * 100) + '%) — ' + (tu5.lech >= -0.5 ? '<b style="color:#2e7d32">đạt</b>' : '<b style="color:#b42318">thiếu ' + tien(-tu5.lech) + '</b>') + (tu5.tuanNay ? '. Mục tiêu đến hết tuần này (' + dd(tu5.tuanNay.den) + '): ' + tien(tu5.tuanNay.mt) + '.' : '.') + '</p>';
      if ((t.nc || []).length) h += '<p style="font-size:13px;margin:0">Nội dung dự báo đến 31/01 giải ngân dưới 80% nếu giữ tốc độ hiện tại (' + t.nc.length + '):</p>' + bang(['Nội dung', 'Đơn vị', 'Được sử dụng', 'Đã giải ngân', 'Dự báo 31/01', 'Có thể còn lại', 'Cán bộ'], t.nc.slice(0, 40).map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + esc(x.dv) + '</td><td ' + tdR + '>' + tien(x.tong) + '</td><td ' + tdR + '>' + tien(x.gn) + '</td><td ' + tdR + '>' + tien(x.db01) + ' (' + pc(x.ty01) + '%)</td><td ' + tdR + '><b>' + tien(x.thieu) + '</b></td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; }));
    }
    h += (o.url ? '<p><a href="' + esc(o.url) + '">Mở phần mềm để xem chi tiết</a></p>' : '') + '<p style="color:#667;font-size:12px">Thư gửi tự động mỗi sáng thứ Hai từ dữ liệu đã đồng bộ lên máy chủ. Số liệu chỉ đúng tới lần đồng bộ gần nhất.</p></div>';
    return { tieuDe: td, html: h, soViec: n };
  }
  /**
   * Nhắc theo mốc (gửi hằng ngày nhưng chỉ khi có việc chạm mốc): bảo lãnh, hợp đồng còn đúng 30, 15, 7 ngày hoặc hết hạn hôm nay.
   * Dùng lại kết quả tomTat (sapHet đủ lớn để gồm mốc 30). o.mocs: mảng số ngày (mặc định [30, 15, 7, 0]).
   */
  var MOC = [30, 15, 7, 0];
  function mocHomNay(t, o) {
    var mocs = (o && o.mocs) || MOC, la = function (x) { return mocs.indexOf(x.con) >= 0; };
    return { bl: t.bl.filter(la), hd: t.hd.filter(la) };
  }
  function thuMoc(m, o) {
    o = o || {};
    var n = m.bl.length + m.hd.length;
    var th = 'style="border:1px solid #d9d9d9;padding:6px 8px;background:#f3f5f2;text-align:left;font-size:13px"', tdS = 'style="border:1px solid #d9d9d9;padding:6px 8px;font-size:13px;vertical-align:top"';
    var moc = function (c) { return c === 0 ? '<b style="color:#b42318">Hết hiệu lực hôm nay</b>' : c <= 7 ? '<b style="color:#b42318">Còn ' + c + ' ngày</b>' : c <= 15 ? '<b style="color:#b54708">Còn ' + c + ' ngày</b>' : 'Còn ' + c + ' ngày'; };
    var bang = function (cols, rows) { return '<table style="border-collapse:collapse;width:100%;margin:6px 0 16px"><tr>' + cols.map(function (c) { return '<th ' + th + '>' + c + '</th>'; }).join('') + '</tr>' + rows.join('') + '</table>'; };
    var h = '<div style="font-family:Arial,sans-serif;color:#1c2521;max-width:900px"><p>Kính gửi ' + esc(o.ten || 'anh/chị') + ',</p><p>Các bảo lãnh, hợp đồng dưới đây chạm mốc nhắc (30, 15, 7 ngày hoặc hết hạn hôm nay). Đề nghị kiểm tra, yêu cầu nhà thầu gia hạn bảo lãnh hoặc ký phụ lục gia hạn hợp đồng trước khi hết hiệu lực:</p>';
    if (m.bl.length) h += '<h3 style="font-size:15px;margin:12px 0 4px">Bảo lãnh (' + m.bl.length + ')</h3>' + bang(['Hợp đồng', 'Loại bảo lãnh', 'Hiệu lực đến', 'Mốc', 'Cán bộ'], m.bl.map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + esc(x.loai) + '</td><td ' + tdS + '>' + dd(x.han) + '</td><td ' + tdS + '>' + moc(x.con) + '</td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; }));
    if (m.hd.length) h += '<h3 style="font-size:15px;margin:12px 0 4px">Thời hạn hợp đồng (' + m.hd.length + ')</h3>' + bang(['Hợp đồng', 'Nhà thầu', 'Thời hạn', 'Mốc', 'Cán bộ'], m.hd.map(function (x) { return '<tr><td ' + tdS + '>' + esc(x.ten) + '</td><td ' + tdS + '>' + esc(x.nhaThau) + '</td><td ' + tdS + '>' + dd(x.han) + '</td><td ' + tdS + '>' + moc(x.con) + '</td><td ' + tdS + '>' + esc(x.cb) + '</td></tr>'; }));
    h += (o.url ? '<p><a href="' + esc(o.url) + '">Mở phần mềm để xem chi tiết</a></p>' : '') + '<p style="color:#667;font-size:12px">Thư gửi tự động khoảng 7 giờ sáng, chỉ vào ngày có việc chạm mốc.</p></div>';
    return { tieuDe: 'Nhắc mốc ' + dd(o.today || '') + ': ' + m.bl.length + ' bảo lãnh, ' + m.hd.length + ' hợp đồng', html: h, soViec: n };
  }
  /**
   * Báo cáo tuần của Phòng gửi Lãnh đạo Sở (tệp Word đính kèm thư sáng thứ Hai), thể thức NĐ 30/2020: ký hiệu BC-<khPhong>.
   * Kỳ báo cáo: tuần trước (thứ Hai đến Chủ nhật liền trước ngày gửi). Số liệu lấy từ tomTat (cùng nguồn với thư).
   * o: { today, vb: { chuQuan, tenSo, tenPhong, khPhong, diaDanh, cv, ten }, noiNhan: [] }. Trả { ten, tenTep, html } (html là tài liệu Word hoàn chỉnh).
   */
  /**
   * Kỳ báo cáo liền trước ngày gửi: 'tuan' (thứ Hai - Chủ nhật tuần trước), 'thang' (tháng trước), 'quy' (quý trước).
   * Trả { loai, tu, den, nhan ('tuần từ ngày … đến ngày …' / 'tháng 11 năm 2026' / 'quý IV năm 2026'), ma (dùng đặt tên tệp) }.
   */
  function kyBaoCao(today, loai) {
    var y = +today.slice(0, 4), m = +today.slice(5, 7), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    if (loai === 'thang') { var ym = m === 1 ? y - 1 : y, mm = m === 1 ? 12 : m - 1, tu = ym + '-' + p2(mm) + '-01'; return { loai: loai, tu: tu, den: addD(y + '-' + p2(m) + '-01', -1), nhan: 'tháng ' + mm + ' năm ' + ym, ma: 'thang-' + p2(mm) + '-' + ym }; }
    if (loai === 'quy') { var q = Math.floor((m - 1) / 3), yq = q === 0 ? y - 1 : y, qq = q === 0 ? 4 : q, tq = yq + '-' + p2(qq * 3 - 2) + '-01'; return { loai: loai, tu: tq, den: addD(y + '-' + p2(q * 3 + 1) + '-01', -1), nhan: 'quý ' + ['I', 'II', 'III', 'IV'][qq - 1] + ' năm ' + yq, ma: 'quy-' + qq + '-' + yq }; }
    var den = addD(today, -1), tw = addD(today, -7); return { loai: 'tuan', tu: tw, den: den, nhan: 'tuần từ ngày ' + dd(tw) + ' đến ngày ' + dd(den), ma: 'tuan-' + tw + '-den-' + den };
  }
  /** Các kỳ báo cáo cần đính kèm thư sáng thứ Hai: tuần (mỗi tuần), tháng (thứ Hai đầu tiên của tháng), quý (thứ Hai đầu tiên của tháng 1, 4, 7, 10). c: { baoCaoTuan, baoCaoThang, baoCaoQuy } */
  function kyCanGui(today, c) {
    var d = +today.slice(8, 10), m = +today.slice(5, 7), ds = [];
    if (c.baoCaoTuan) ds.push('tuan');
    if (c.baoCaoThang && d <= 7) ds.push('thang');
    if (c.baoCaoQuy && d <= 7 && m % 3 === 1) ds.push('quy');
    return ds;
  }
  function baoCaoTuan(t, o) {
    o = o || {}; var v = o.vb || {}, today = o.today, K = kyBaoCao(today, o.ky || 'tuan'), den = K.den, tu = K.tu, nam = today.slice(0, 4), kyTxt = K.nhan, tenKy = { tuan: 'tuần', thang: 'tháng', quy: 'quý' }[K.loai];
    var dong = function (x) { return String(Math.round(num(x))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }, pc = function (x) { return (num(x)).toFixed(1).replace('.', ','); };
    var P = function (s) { return '<p>' + s + '</p>'; }, tenPhong = v.tenPhong || 'Phòng Kế hoạch - Tài chính';
    var bang = function (cols, rows, phai) { return '<table class="bt"><tr>' + ['TT'].concat(cols).map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>' + (rows.length ? rows.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td>' + r.map(function (c, j) { return '<td' + (phai && phai.indexOf(j) >= 0 ? ' class="r"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + (cols.length + 1) + '" class="c">Không phát sinh.</td></tr>') + '</table>'; };
    var tinhTrang = function (c) { return c < 0 ? 'Quá ' + (-c) + ' ngày' : c === 0 ? 'Hết hạn hôm nay' : 'Còn ' + c + ' ngày'; };
    var mucI = 0, H = function (s) { mucI++; return '<p class="h">' + ['I', 'II', 'III', 'IV', 'V', 'VI'][mucI - 1] + '. ' + s + '</p>'; };
    var than = P(tenPhong + ' báo cáo tình hình giải ngân, đấu thầu, hợp đồng ' + kyTxt + ' (số liệu tổng hợp từ phần mềm Phòng KH-TC số đến ngày ' + dd(today) + '), cụ thể như sau:');
    // I. Giải ngân
    than += H('TÌNH HÌNH GIẢI NGÂN DỰ TOÁN NĂM ' + (t.nam || nam));
    if (t.tong > 0) {
      than += P('Tổng kinh phí được sử dụng ' + dong(t.tong) + ' đồng; đã giải ngân đến ngày ' + dd(t.asOf) + ' là ' + dong(t.daGN) + ' đồng, đạt ' + pc(t.tyLe) + '% (mốc so sánh ' + pc(t.chuan) + '% theo ' + (t.tuDat ? 'mục tiêu tháng' : 'tỷ lệ thời gian') + ').');
      if (t.tuan) { var w = t.tuan; than += P('Theo mục tiêu giải ngân theo tuần, đến ngày ' + dd(w.asOf || w.tu) + ' cần lũy kế ' + dong(w.mtNay) + ' đồng (' + pc(w.mtNay / w.tong * 100) + '%), thực tế ' + dong(w.gnNay) + ' đồng (' + pc(w.gnNay / w.tong * 100) + '%), ' + (w.lech >= -0.5 ? 'đạt mục tiêu.' : 'còn thiếu ' + dong(-w.lech) + ' đồng so với mục tiêu.') + (w.tuanNay ? ' Mục tiêu đến hết tuần này (' + dd(w.tuanNay.den) + '): lũy kế ' + dong(w.tuanNay.mt) + ' đồng.' : '')); }
      than += P(t.gn.length ? 'Có ' + t.gn.length + ' nội dung giải ngân chậm so với mốc so sánh' + (t.gn.length > 20 ? ' (bảng dưới nêu 20 nội dung còn lại nhiều kinh phí nhất)' : '') + ':' : 'Không có nội dung giải ngân chậm so với mốc so sánh.');
      if (t.gn.length) than += '<p class="dv">Đơn vị tính: đồng</p>' + bang(['Nội dung', 'Đơn vị', 'Được sử dụng', 'Đã giải ngân', 'Còn lại', 'Tỷ lệ (%)'], t.gn.slice().sort(function (a, b) { return b.con - a.con; }).slice(0, 20).map(function (x) { return [esc(x.ten), esc(x.dv), dong(x.tong), dong(x.gn), dong(x.con), pc(x.ty)]; }), [2, 3, 4, 5]);
      if ((t.nc || []).length) than += P('Dự báo đến ngày 31/01/' + (t.namNC + 1) + ', nếu giữ tốc độ giải ngân hiện tại, có ' + t.nc.length + ' nội dung giải ngân dưới 80%, tổng số kinh phí có thể không sử dụng hết khoảng ' + dong(sum(t.nc, function (x) { return x.thieu; })) + ' đồng.');
    } else than += P('Chưa có số liệu dự toán, giải ngân năm ' + (t.nam || nam) + ' trên phần mềm.');
    // II. Hợp đồng, bảo lãnh
    than += H('HỢP ĐỒNG, BẢO LÃNH CẦN XỬ LÝ');
    var qh = t.hd.filter(function (x) { return x.con < 0; });
    than += P('Có ' + t.hd.length + ' hợp đồng quá hạn hoặc sắp hết thời hạn thực hiện' + (qh.length ? ' (trong đó ' + qh.length + ' hợp đồng đã quá hạn)' : '') + '; ' + t.bl.length + ' bảo lãnh sắp hết hoặc đã hết hiệu lực.');
    if (t.hd.length) than += bang(['Hợp đồng', 'Nhà thầu', 'Thời hạn', 'Tình trạng'], t.hd.slice(0, 30).map(function (x) { return [esc(x.ten), esc(x.nhaThau), dd(x.han), tinhTrang(x.con)]; }));
    if (t.bl.length) than += bang(['Hợp đồng', 'Loại bảo lãnh', 'Hiệu lực đến', 'Tình trạng'], t.bl.slice(0, 30).map(function (x) { return [esc(x.ten), esc(x.loai), dd(x.han), tinhTrang(x.con)]; }));
    // III. Đấu thầu
    than += H('ĐẤU THẦU, LỰA CHỌN NHÀ THẦU');
    than += (t.dt || []).length ? P('Có ' + t.dt.length + ' gói thầu, hợp đồng cần xử lý tiếp:') + bang(['Gói thầu, hợp đồng', 'Việc cần xử lý', 'Ngày'], t.dt.slice(0, 30).map(function (x) { return [esc(x.ten), esc(x.viec) + (x.khongHan ? '' : ' (' + tinhTrang(x.con).toLowerCase() + ')'), dd(x.han)]; })) : P('Không có gói thầu, hợp đồng cần xử lý tiếp.');
    // IV. Đề xuất (chỉ nêu khi có số liệu tương ứng)
    var dx = [];
    if (t.gn.length || (t.nc || []).length) dx.push('Chỉ đạo các đơn vị có nội dung giải ngân chậm tập trung hoàn thành khối lượng, nghiệm thu, hoàn thiện hồ sơ thanh toán gửi Kho bạc Nhà nước; báo cáo rõ nguyên nhân, đề xuất xử lý đối với kinh phí không có khả năng giải ngân hết.');
    if (qh.length) dx.push('Yêu cầu các nhà thầu có hợp đồng quá hạn báo cáo nguyên nhân, cam kết thời gian hoàn thành; xem xét gia hạn hoặc xử lý theo điều khoản hợp đồng.');
    if (t.bl.length) dx.push('Yêu cầu nhà thầu gia hạn bảo lãnh trước khi hết hiệu lực theo quy định của hợp đồng.');
    if ((t.dt || []).length) dx.push('Đôn đốc hoàn thành các bước lựa chọn nhà thầu, ký kết, thanh lý hợp đồng còn tồn đọng nêu tại Mục III.');
    than += H('ĐỀ XUẤT, KIẾN NGHỊ') + (dx.length ? dx.map(function (s, i) { return P((i + 1) + '. ' + s); }).join('') : P('Không có kiến nghị phát sinh trong ' + tenKy + '.'));
    than += P('Trên đây là báo cáo tình hình giải ngân, đấu thầu, hợp đồng ' + kyTxt + '. ' + tenPhong + ' kính báo cáo Lãnh đạo Sở xem xét, chỉ đạo./.');
    var nn = (o.noiNhan && o.noiNhan.length ? o.noiNhan : ['Lãnh đạo Sở (để báo cáo)', 'Lưu: ' + (v.khPhong || 'KHTC')]);
    var hd = '<table class="k"><tr><td style="width:42%">' + esc(v.tenSo || 'SỞ NÔNG NGHIỆP VÀ MÔI TRƯỜNG') + '<br><b>' + esc(tenPhong.toUpperCase()) + '</b><br>_______<br>Số:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/BC-' + esc(v.khPhong || 'KHTC') + '</td><td><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập - Tự do - Hạnh phúc</b><br>_______________________<br><i>' + esc(v.diaDanh || 'Sơn La') + ', ngày&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;tháng&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;năm ' + nam + '</i></td></tr></table>';
    var tl = '<p class="tl">BÁO CÁO</p><p class="ty">Tình hình giải ngân, đấu thầu, hợp đồng ' + kyTxt + '</p><p class="tl" style="margin:0">_______</p>';
    var ky = '<table class="k"><tr><td class="nn"><b><i>Nơi nhận:</i></b><br>' + nn.map(function (x, i) { return '- ' + esc(x) + (i === nn.length - 1 ? '.' : ';'); }).join('<br>') + '</td><td><b>' + esc(v.cv || 'TRƯỞNG PHÒNG') + '</b><br><br><br><br><br><b>' + esc(v.ten || '') + '</b></td></tr></table>';
    var css = '@page Section1{size:21cm 29.7cm;margin:2cm 1.5cm 2cm 3cm}div.Section1{page:Section1}body{font-family:"Times New Roman";font-size:14pt;line-height:1.3}p{margin:0 0 6pt;text-align:justify;text-indent:1cm}table{border-collapse:collapse}' +
      '.k{width:100%}.k td{text-align:center;vertical-align:top;font-size:13pt}.k td.nn{text-align:left;font-size:11pt;width:50%}.tl{text-align:center;text-indent:0;font-weight:bold;margin:14pt 0 0}.ty{text-align:center;text-indent:0;font-weight:bold;margin:0}' +
      'p.h{font-weight:bold;text-indent:1cm;margin-top:8pt}p.dv{text-align:right;text-indent:0;font-style:italic;font-size:12pt;margin:0}.bt{width:100%;margin:4pt 0 8pt}.bt th,.bt td{border:1px solid #000;padding:2pt 4pt;font-size:11pt;vertical-align:top}.bt th{text-align:center}.bt td.c{text-align:center}.bt td.r{text-align:right;white-space:nowrap}';
    var ten = K.loai === 'tuan' ? 'Báo cáo tuần ' + dd(tu) + ' - ' + dd(den) : 'Báo cáo ' + kyTxt;
    return { ten: ten, ky: K.loai, tenTep: 'bao-cao-' + K.ma + '.doc', html: '﻿<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + esc(ten) + '</title><style>' + css + '</style></head><body><div class="Section1">' + hd + tl + '<div style="margin-top:10pt">' + than + '</div>' + ky + '</div></body></html>' };
  }
  return { tomTat: tomTat, thu: thu, baoCaoTuan: baoCaoTuan, kyBaoCao: kyBaoCao, kyCanGui: kyCanGui, duBaoDong: duBaoDong, tuanGN: tuanGN, lichSu: lichSu, mocHomNay: mocHomNay, thuMoc: thuMoc, MOC: MOC, hdHan: hdHan, daQDThuHoi: daQDThuHoi, tachQDThuHoi: tachQDThuHoi };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = NhacViec;
