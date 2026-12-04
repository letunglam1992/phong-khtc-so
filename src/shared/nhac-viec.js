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
    return out;
  }

  /** Thư HTML (và tiêu đề) từ kết quả tomTat. o: { ten: tên người nhận, coQuan, url } */
  function thu(t, o) {
    o = o || {};
    var n = t.hd.length + t.bl.length + t.gn.length + (t.dt || []).length;
    var td = 'Nhắc việc tuần ' + dd(o.today || '') + ': ' + t.hd.length + ' hợp đồng, ' + t.bl.length + ' bảo lãnh, ' + t.gn.length + ' nội dung giải ngân chậm' + ((t.dt || []).length ? ', ' + t.dt.length + ' việc đấu thầu, hợp đồng' : '');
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
  return { tomTat: tomTat, thu: thu, mocHomNay: mocHomNay, thuMoc: thuMoc, MOC: MOC, hdHan: hdHan, daQDThuHoi: daQDThuHoi, tachQDThuHoi: tachQDThuHoi };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = NhacViec;
