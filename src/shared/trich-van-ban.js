/* ============================================================
   trich-van-ban.js — Nhận dạng loại văn bản và bóc tách thông tin
   Dùng chung: trình duyệt (phần mềm) và Google Apps Script (máy chủ quét thư mục Drive).
   - phanLoai(text): đoán loại văn bản theo câu chữ đặc trưng
   - trichQuyTac(text): bóc tách theo mẫu câu (không cần AI) — dự phòng khi AI không dùng được
   - LOI_NHAC_HE_THONG + loiNhacNguoiDung(text): lời nhắc cho AI, yêu cầu trả JSON theo cấu trúc cố định
   - docJson(text): đọc JSON trả về từ AI (chịu được ``` và chữ thừa)
   - chuanHoa(obj) / ghep(ai, quyTac): chuẩn hóa số tiền, ngày; bổ sung trường AI bỏ sót bằng kết quả quy tắc
   Không chứa khóa API, không gọi mạng.
   ============================================================ */
var TrichVB = (function () {
  'use strict';
  var LOAI = [
    ['khlcnt_qd', 'Quyết định phê duyệt kế hoạch lựa chọn nhà thầu'],
    ['khlcnt_trinh', 'Tờ trình, kế hoạch lựa chọn nhà thầu (chưa phê duyệt)'],
    ['lcnt_buoc', 'Văn bản trong quá trình lựa chọn nhà thầu (HSMT, HSYC, danh sách đáp ứng kỹ thuật…)'],
    ['kqlcnt_qd', 'Quyết định phê duyệt kết quả lựa chọn nhà thầu'],
    ['dat_hang_qd', 'Quyết định đặt hàng, giao nhiệm vụ cung cấp dịch vụ sự nghiệp công'],
    ['thuong_thao', 'Biên bản thương thảo, hoàn thiện hợp đồng'],
    ['hop_dong', 'Hợp đồng'],
    ['phu_luc_hd', 'Phụ lục hợp đồng'],
    ['nghiem_thu', 'Biên bản nghiệm thu'],
    ['thanh_ly_hd', 'Biên bản thanh lý hợp đồng'],
    ['hoa_don', 'Hóa đơn giá trị gia tăng (bên bán lập để thanh toán hợp đồng)'],
    ['ban_giao', 'Biên bản bàn giao sản phẩm, hồ sơ'],
    ['du_toan_qd', 'Quyết định giao, bổ sung, điều chỉnh, thu hồi dự toán'],
    ['khac', 'Văn bản khác']
  ];
  var MA_LOAI = LOAI.map(function (x) { return x[0]; });

  function boDau(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }
  function gon(s) { return String(s == null ? '' : s).replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ngayHopLe(y, m, d) {
    if (!(y >= 1990 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return false;
    var t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
  }
  /** "05/11/2026" | "5-11-2026" | "ngày 5 tháng 11 năm 2026" | "2026-11-05" → "2026-11-05"; không đọc được → "" */
  function ngayISO(v) {
    if (v == null) return '';
    var s = String(v).trim(), m;
    if ((m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) { if (ngayHopLe(+m[1], +m[2], +m[3])) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]); }
    if ((m = boDau(s).match(/ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})\s*nam\s*(\d{4})/))) { if (ngayHopLe(+m[3], +m[2], +m[1])) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    if ((m = s.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/))) { if (ngayHopLe(+m[3], +m[2], +m[1])) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    return '';
  }
  /** "1.234.567.890 đồng" | "1,5 tỷ đồng" | "350 triệu" | 1234 → số nguyên đồng; không đọc được → null */
  function soTien(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
    var s = boDau(v).replace(/\s+/g, ' ').trim(), nhan = 1;
    var m = s.match(/-?\d[\d.,\s]*/); if (!m) return null;
    var sauSo = s.slice(m.index + m[0].length, m.index + m[0].length + 12);   // đơn vị phải đứng ngay sau con số
    if (/^\s*ty\b/.test(sauSo)) nhan = 1e9; else if (/^\s*trieu/.test(sauSo)) nhan = 1e6; else if (/^\s*(nghin|ngan)\b/.test(sauSo)) nhan = 1e3;
    var t = m[0].replace(/\s/g, '');
    if (nhan > 1) { t = t.replace(/\./g, '').replace(',', '.'); }   // "1,5 tỷ"
    else {
      var dots = (t.match(/\./g) || []).length, commas = (t.match(/,/g) || []).length;
      if (dots && commas) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
      else if (dots > 1 || (dots === 1 && /\.\d{3}$/.test(t))) t = t.replace(/\./g, '');
      else if (commas > 1 || (commas === 1 && /,\d{3}$/.test(t))) t = t.replace(/,/g, '');
      else t = t.replace(',', '.');
    }
    var n = parseFloat(t); if (!isFinite(n)) return null;
    return Math.round(n * nhan);
  }

  /* ---------- Nhận dạng loại văn bản ---------- */
  // Văn bản các bước giữa KHLCNT và kết quả: [mẫu không dấu, tên bước (trùng danh mục "Bước" của phần mềm)]
  var BUOC_LCNT = [
    [/phe duyet danh sach nha thau dap ung (yeu cau )?(ve )?ky thuat/, 'Phê duyệt danh sách nhà thầu đáp ứng yêu cầu kỹ thuật'],
    [/phe duyet danh sach ngan/, 'Phê duyệt danh sách ngắn'],
    [/phe duyet ho so (moi thau|yeu cau|moi quan tam|moi so tuyen)/, 'Phê duyệt hồ sơ mời thầu, hồ sơ yêu cầu'],
    [/(phe duyet|thanh lap) to chuyen gia|thanh lap to tham dinh/, 'Thành lập tổ chuyên gia, tổ thẩm định']
  ];
  function buocLCNT(text) { var d = boDau(text).replace(/\s+/g, ' ').slice(0, 1500); for (var i = 0; i < BUOC_LCNT.length; i++) if (BUOC_LCNT[i][0].test(d)) return BUOC_LCNT[i][1]; return null; }
  /** Tên gói thầu nằm trong trích yếu: "…của gói thầu Tư vấn xây dựng…" */
  function tenGoiTuTrichYeu(ty) { var m = String(ty || '').match(/g[óo]i\s+th[ầa]u\s*(?:s[ốô]\s*\d+\s*[:.-]?\s*)?[:：]?\s*(.{6,})$/i); return m ? gon(m[1]).replace(/[.;,]\s*$/, '') : null; }
  // Phần tiêu đề: từ "QUYẾT ĐỊNH/TỜ TRÌNH…" đến trước "Căn cứ"/"GIÁM ĐỐC"/"Kính gửi" (không gồm phần căn cứ)
  function tieuDe(text) {
    var t = String(text).slice(0, 4000), m = t.match(/(QUYẾT ĐỊNH|TỜ TRÌNH|BIÊN BẢN|HỢP ĐỒNG|PHỤ LỤC HỢP ĐỒNG|THÔNG BÁO|CÔNG VĂN)\s*\n([\s\S]{0,900}?)(?:\n\s*(?:Căn cứ|GIÁM ĐỐC|CHỦ TỊCH|Kính gửi|Hôm nay|- Căn cứ)|$)/);
    return m ? m[1] + ' ' + m[2] : t.slice(0, 600);
  }
  // Tên loại văn bản viết hoa ở đầu (hợp đồng, phụ lục, biên bản): nhận cả bản quét OCR sai dấu ("HỢP ĐÒNG")
  function loaiTheoTieuDe(text) {
    var dong = String(text).split('\n').slice(0, 18);
    for (var i = 0; i < dong.length; i++) {
      var l = gon(dong[i]), b = boDau(l).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), chu = l.replace(/[^A-Za-zÀ-ỹĐđ]/g, '');
      if (!b || /cong hoa|doc lap/.test(b) || chu.length < 6 || chu.split('').filter(function (c) { return c !== c.toUpperCase(); }).length > chu.length * 0.25) continue;
      if (/^phu luc (so \S+ )?(cua |kem theo |bo sung )?hop dong/.test(b)) return 'phu_luc_hd';
      if (/^bien ban (thuong thao|dam phan|hoan thien hop dong)/.test(b)) return 'thuong_thao';
      if (/^bien ban (thanh ly|thanh ly va quyet toan)/.test(b)) return 'thanh_ly_hd';
      if (/^bien ban (kiem tra )?nghiem thu/.test(b)) return 'nghiem_thu';
      if (/^bien ban (ban giao|giao nhan)/.test(b)) return 'ban_giao';
      if (/^hop dong\b/.test(b)) return 'hop_dong';
      if (/^(quyet dinh|to trinh|bao cao|cong van|thong bao|ke hoach)\b/.test(b)) return null;
    }
    return null;
  }
  function phanLoai(text) {
    // Hóa đơn GTGT (hóa đơn điện tử, bản thể hiện): dòng đầu ghi "HÓA ĐƠN GIÁ TRỊ GIA TĂNG" cạnh "Ký hiệu"
    var d6 = boDau(String(text).slice(0, 600)).replace(/\s+/g, ' ');
    if (/hoa don (gia tri gia tang|gtgt|ban hang)|vat invoice/.test(d6) && /tong (cong )?tien thanh toan|total payment/.test(boDau(text))) return 'hoa_don';
    var tdl = loaiTheoTieuDe(text); if (tdl) return tdl;
    var d = boDau(text).replace(/\s+/g, ' '), td = boDau(tieuDe(text)).replace(/\s+/g, ' ');
    // Ưu tiên phân loại theo tiêu đề
    if (/quyet dinh/.test(td) && /(ve viec |^|\s)(dat hang|giao nhiem vu)\b/.test(td) && !/ke hoach lua chon nha thau|ket qua lua chon/.test(td)) return 'dat_hang_qd';
    if (/quyet dinh/.test(td) || /to trinh/.test(td)) {
      if (/phe duyet (dieu chinh )?(noi dung )?ket qua (lua chon nha thau|dau thau|chi dinh thau|chao hang)/.test(td)) return 'kqlcnt_qd';
      if (BUOC_LCNT.some(function (b) { return b[0].test(td); })) return 'lcnt_buoc';
      if (/ke hoach lua chon nha thau/.test(td)) return /to trinh/.test(td) || /de nghi (tham dinh|phe duyet)/.test(td) ? 'khlcnt_trinh' : 'khlcnt_qd';
      if (/(giao|bo sung|dieu chinh|thu hoi|phan bo)[^.]{0,40}du toan (ngan sach|chi|kinh phi)|du toan ngan sach/.test(td)) return 'du_toan_qd';
    }
    var dau = d.slice(0, 2500);
    if (/thanh ly hop dong/.test(dau) && /bien ban/.test(dau)) return 'thanh_ly_hd';
    if (/phu luc hop dong/.test(dau)) return 'phu_luc_hd';
    if (/bien ban (kiem tra,? )?nghiem thu/.test(dau)) return 'nghiem_thu';
    if (/bien ban (ban giao|giao nhan)/.test(dau.slice(0, 900))) return 'ban_giao';
    if (BUOC_LCNT.some(function (b) { return b[0].test(dau.slice(0, 1500)); })) return 'lcnt_buoc';
    if (/phe duyet ket qua lua chon nha thau|phe duyet ket qua (dau thau|chi dinh thau|chao hang)/.test(dau)) return 'kqlcnt_qd';
    if (/quyet dinh/.test(dau.slice(0, 1500)) && /(dat hang|giao nhiem vu) (cung cap|thuc hien|cho)/.test(dau.slice(0, 1500)) && !/phe duyet ke hoach lua chon nha thau/.test(dau.slice(0, 1500))) return 'dat_hang_qd';
    if (/quyet dinh/.test(dau) && /phe duyet ke hoach lua chon nha thau/.test(dau)) return 'khlcnt_qd';
    if (/ke hoach lua chon nha thau/.test(dau) && /to trinh|de nghi (tham dinh|phe duyet)/.test(dau)) return 'khlcnt_trinh';
    if (/quyet dinh/.test(dau) && /(giao|bo sung|dieu chinh|thu hoi|phan bo)[^.]{0,40}du toan/.test(dau)) return 'du_toan_qd';
    if (/bien ban thuong thao/.test(dau.slice(0, 900))) return 'thuong_thao';
    if (/hop dong/.test(dau.slice(0, 900)) && /ben (a|giao thau)/.test(d) && /ben (b|nhan thau)/.test(d)) return 'hop_dong';
    return 'khac';
  }

  /* ---------- Đọc bảng trong văn bản có giữ bố cục (pdftotext -layout, pdf.js dựng theo toạ độ) ----------
     Cột được xác định bằng khoảng trắng dọc chung của các dòng trong một hàng bảng; loại cột nhận theo nội dung ô. */
  var RE_TIEN = /\b\d{1,3}(?:\.\d{3}){2,}\b/;
  function cotDoc(dong) {   // các cột (khoảng x liên tục có chữ) của nhóm dòng
    var w = 0; dong.forEach(function (l) { if (l.length > w) w = l.length; });
    var co = []; for (var x = 0; x < w; x++) { co[x] = dong.some(function (l) { return l[x] && l[x] !== ' '; }); }
    // ranh giới cột: khoảng trống dọc rộng ≥ 2 ký tự (khoảng trắng đơn giữa các từ trong ô không tách cột)
    for (x = 1; x < w - 1; x++) if (!co[x] && co[x - 1] && co[x + 1]) co[x] = true;
    var cot = [], a = -1;
    for (x = 0; x <= w; x++) { if (co[x] && a < 0) a = x; if (!co[x] && a >= 0) { cot.push([a, x]); a = -1; } }
    return cot.map(function (c) { return { a: c[0], b: c[1], text: gon(dong.map(function (l) { return l.slice(c[0], c[1]).trim(); }).filter(Boolean).join(' ')).replace(/\s+/g, ' ') }; });
  }
  function docKhoang(dong, a, b) { return gon(dong.map(function (l) { return l.slice(a, b).trim(); }).filter(Boolean).join(' ')).replace(/\s+/g, ' '); }
  function laDongSoTrang(l) { return /^\s{20,}\d{1,3}\s*$/.test(l); }
  function coBoCuc(text) { return (String(text).match(/\S {3,}\S/g) || []).length > 20; }
  // Bảng danh mục gói thầu trong phụ lục KHLCNT
  function bangGoiThau(text) {
    if (!coBoCuc(text)) return [];
    var L = String(text).split('\n'), h = -1;
    for (var i = 0; i < L.length; i++) if (/Giá gói thầu/i.test(L[i]) || (/Tên gói thầu/.test(L[i]) && /Tóm tắt/.test(L[i]))) { h = i; break; }
    if (h < 0) return [];
    // hết phần tiêu đề bảng: các dòng sau chỉ gồm từ của tiêu đề cột
    var TU = /^(ST|STT|T|Tên|chủ|đầu|tư|gói|thầu|Tóm|tắt|công|việc|chính|của|Giá|\(đồng\)|đồng|Nguồn|vốn|Hình|thức|lựa|chọn|nhà|Phương|Thời|gian|tổ|chức|bắt|Loại|hợp|thực|hiện|Tùy|Tuỳ|mua|thêm|số|lượng|phạm|vi|cung|cấp|thầu\)?)$/i;
    var cuoiTD = h, coTomTat = /Tóm tắt/.test(L.slice(Math.max(0, h - 12), h + 12).join(' ')), coChuDT = /(^|\s)chủ(\s|$)/m.test(L.slice(Math.max(0, h - 12), h + 12).join('\n'));
    for (i = h + 1; i < Math.min(L.length, h + 30); i++) { var ws = L[i].trim().split(/\s+/).filter(Boolean); if (ws.length && ws.every(function (w) { return TU.test(w); })) cuoiTD = i; else if (ws.length) break; }
    var het = L.length; for (i = cuoiTD + 1; i < L.length; i++) if (/Tổng (giá gói thầu|cộng)/i.test(L[i]) || /^\s*(Ghi chú|Nơi nhận)/.test(L[i])) { het = i; break; }
    var dongTien = []; for (i = cuoiTD + 1; i < het; i++) if (RE_TIEN.test(L[i])) dongTien.push(i);
    var out = [];
    dongTien.forEach(function (m, k) {
      var a = k === 0 ? cuoiTD + 1 : Math.floor((dongTien[k - 1] + m) / 2) + 1, b = k === dongTien.length - 1 ? Math.min(het, m + 15) : Math.floor((m + dongTien[k + 1]) / 2) + 1;
      var dong = L.slice(a, b).filter(function (l) { return !laDongSoTrang(l); }), cot = cotDoc(dong);
      var mx = L[m].search(RE_TIEN), ci = -1;
      cot.forEach(function (c, j) { if (c.a <= mx && mx < c.b) ci = j; });
      if (ci < 0) return;
      var trai = cot.slice(0, ci).filter(function (c) { return !/^\d{1,3}$/.test(c.text); }), phai = cot.slice(ci + 1);
      if (coChuDT && trai.length > 1) trai = trai.slice(1);
      if (coTomTat && trai.length > 1) { var rong = 0, iw = trai.length - 1; trai.forEach(function (c, j) { if (j > 0 && c.b - c.a > rong) { rong = c.b - c.a; iw = j; } }); trai = trai.slice(0, iw); }
      var g = { ten: trai.length ? docKhoang(dong, trai[0].a, trai[trai.length - 1].b).replace(/^["“]|["”]$/g, '').trim() || null : null, gia_goi_thau: soTien(cot[ci].text.match(RE_TIEN)[0]), nguon_von: null, hinh_thuc_lcnt: null, phuong_thuc: null, thoi_gian_bat_dau_lcnt: null, loai_hop_dong: null, thoi_gian_thuc_hien_hd: null };
      var daLoai = false;
      phai.forEach(function (c) {
        var t = c.text, d = boDau(t);
        if (!g.nguon_von && /ngan sach|von |nguon|ns /.test(d + ' ')) g.nguon_von = t;
        else if (!g.hinh_thuc_lcnt && /dau thau|chi dinh|chao hang|mua sam truc tiep|tu thuc hien|dat hang|giao nhiem vu|dac biet|tham gia thuc hien/.test(d)) g.hinh_thuc_lcnt = t;
        else if (!g.phuong_thuc && /giai doan|tui ho so/.test(d)) g.phuong_thuc = t;
        else if (!g.thoi_gian_bat_dau_lcnt && /(thang|quy)\s*[\divx]+\s*\/\s*\d{4}/.test(d)) g.thoi_gian_bat_dau_lcnt = t;
        else if (!g.loai_hop_dong && /tron goi|don gia|theo thoi gian|ty le phan tram|hon hop/.test(d)) { g.loai_hop_dong = t; daLoai = true; }
        else if (daLoai && !g.thoi_gian_thuc_hien_hd && /\d+\s*(ngay|thang|nam)/.test(d)) g.thoi_gian_thuc_hien_hd = t;
      });
      if (g.ten || g.gia_goi_thau) out.push(g);
    });
    return out;
  }
  // Bảng "Thông tin về nhà thầu trúng thầu" trong phụ lục QĐ phê duyệt kết quả
  function bangTrungThau(text) {
    if (!coBoCuc(text)) return null;
    var L = String(text).split('\n'), h = -1, i;
    for (i = 0; i < L.length; i++) if (/NHÀ THẦU TRÚNG THẦU/i.test(L[i]) && i > 5) { h = i; break; }
    if (h < 0) return null;
    var r = -1; for (i = h + 1; i < Math.min(L.length, h + 40); i++) if (/^\s*1\s{2,}\S/.test(L[i]) && /\d{10}/.test(L[i] + (L[i + 1] || ''))) { r = i; break; }
    if (r < 0) return null;
    var b = r + 1; while (b < L.length && b < r + 6 && L[b].trim() && !/^\s*\d+\s{2,}\S/.test(L[b])) b++;
    var cot = cotDoc(L.slice(r, b)), im = -1;
    cot.forEach(function (c, j) { if (im < 0 && /\d{10}/.test(c.text.replace(/\s/g, ''))) im = j; });
    if (im < 0) return null;
    // tên nhà thầu: từ cột sau STT đến hết cột mã số thuế, bỏ các cụm số (mã số thuế có thể sát tên, cách 1 ký tự)
    var ct = cot.slice(0, im + 1).filter(function (c) { return !/^\d{1,3}$/.test(c.text); }), ten = ct.length ? docKhoang(L.slice(r, b), ct[0].a, cot[im].b).replace(/(^|\s)[\d][\d-]*(?=\s|$)/g, ' ').replace(/(\D)\d{6,}[\d-]*/g, '$1') : '';
    var mst = cot[im].text.replace(/[^\d-]/g, '').match(/\d{10}(?:-?\d{3})?/), tien = [], sau = [];
    cot.slice(im + 1).forEach(function (c) { var m = c.text.match(RE_TIEN); if (m) tien.push(soTien(m[0])); else if (tien.length) sau.push(c.text); });
    var tg = sau.filter(function (t) { return /^\d+\s*(ngày|tháng)/i.test(t); })[0] || null;
    return { nha_thau: gon(ten).replace(/\s+/g, ' ') || null, ma_so_thue: mst ? mst[0] : null, gia_trung_thau: tien.length ? tien[tien.length - 1] : null, thoi_gian_thuc_hien_hd: tg };
  }

  /* ---------- Dựng văn bản giữ bố cục từ bảng có cấu trúc (Word .docx, Google Docs sau OCR) ----------
     rows: [[ô, ô, …], …]; mỗi ô có thể nhiều dòng. Kết quả: các cột canh thẳng, cách nhau ≥ 3 khoảng trắng — đọc được bằng bangGoiThau/bangTrungThau. */
  function veBang(rows) {
    var nc = 0; rows.forEach(function (r) { if (r.length > nc) nc = r.length; });
    var chia = function (t, w) { var out = []; String(t || '').split('\n').forEach(function (p) { var ws = p.trim().split(/\s+/).filter(Boolean), d = ''; ws.forEach(function (x) { if (d && (d + ' ' + x).length > w) { out.push(d); d = x; } else d = d ? d + ' ' + x : x; }); if (d) out.push(d); }); return out; };
    var rong = []; for (var c = 0; c < nc; c++) { var m = 4; rows.forEach(function (r) { String(r[c] || '').split(/\s+/).forEach(function (x) { if (x.length > m) m = x.length; }); var dai = String(r[c] || '').replace(/\s+/g, ' ').trim().length; if (dai > m) m = Math.min(dai, 28); }); rong.push(Math.min(m, 40)); }
    var dong = [];
    rows.forEach(function (r) {
      var o = rong.map(function (w, c) { return chia(r[c], w); }), h = 1; o.forEach(function (x) { if (x.length > h) h = x.length; });
      for (var k = 0; k < h; k++) dong.push(o.map(function (x, c) { var t = x[k] || ''; while (t.length < rong[c]) t += ' '; return t; }).join('    ').replace(/\s+$/, ''));
    });
    return dong.join('\n');
  }
  /** Chữ của word/document.xml (.docx): đoạn văn giữ nguyên, bảng dựng thành cột canh thẳng */
  function docxText(xml) {
    var giai = function (x) { return x.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"); };
    var doan = function (x) { return (x.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map(giai).join('\n'); };
    var body = (String(xml).match(/<w:body>([\s\S]*)<\/w:body>/) || [0, String(xml)])[1], out = [], re = /<w:tbl>[\s\S]*?<\/w:tbl>/g, last = 0, m;
    while ((m = re.exec(body))) {
      out.push(doan(body.slice(last, m.index)));
      var rows = (m[0].match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).map(function (tr) { return (tr.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(doan); });
      out.push(veBang(rows)); last = m.index + m[0].length;
    }
    out.push(doan(body.slice(last)));
    return out.join('\n');
  }

  /* ---------- Bóc tách theo mẫu câu ---------- */
  function sau(text, nhan, toiDa) {   // giá trị sau nhãn "Tên gói thầu:" trên cùng dòng
    var re = new RegExp('(?:^|\\n)\\s*(?:[-+•*_]\\s*|\\d+(?:\\.\\d+)*[.)]\\s*|[a-zđ][.)]\\s*)?(?:' + nhan + ')(?:\\s*\\([^)\\n]{0,80}\\))?(?:\\s+là)?\\s*[:：]\\s*([^\\n]{2,' + (toiDa || 300) + '})', 'i');
    var m = String(text).match(re); return m ? gon(m[1]).replace(/[\s~=_|<>«»`^]+$/, '').replace(/[;.,]\s*$/, '') : '';
  }
  function soVB(text) {
    var m = String(text).slice(0, 1500).match(/\bS[ốô]\s*[:：]?\s*([0-9]{1,6}\s*\/\s*[0-9]{0,4}\s*\/?\s*[A-ZĐ][A-ZĐ0-9\-–&]*(?:\s*-\s*[A-ZĐ0-9&]+)*)/);
    return m ? m[1].replace(/\s+/g, '').replace(/–/g, '-') : '';
  }
  function ngayVB(text) { return ngayVBct(text).ngay; }
  // {ngay, dau: 'co' (đọc từ dòng địa danh, ngày) | 'trong' (dòng ngày để trống — văn bản ký số) | 'khong'}
  function ngayVBct(text) {
    var t = String(text), dau = t.slice(0, 2500), m;
    var ky = t.match(/(?:Thời gian ký|Ngày ký|Ký ngày|Signing time|Date)\s*[:：]?\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i), ngayKy = ky ? ngayISO(ky[1].replace(/\./g, '/')) : '';
    if ((m = dau.match(/[A-ZĐÂ][^\n,]{1,30},\s*ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/))) { var v = ngayISO('ngày ' + m[1] + ' tháng ' + m[2] + ' năm ' + m[3]); if (v) return { ngay: v, dau: 'co' }; }
    if (/[A-ZĐÂ][^\n,]{1,30},\s*ngày\s*(tháng|\.{2,}|…)/.test(dau) || /,\s*ngày\s+tháng\s+(\d{1,2}\s+)?năm/.test(dau)) return { ngay: ngayKy, dau: 'trong' };
    if (ngayKy) return { ngay: ngayKy, dau: 'khong' };
    // Không có dòng địa danh: lấy ngày đầu tiên không nằm sau "từ", "đến", "áp dụng"
    var re = /(từ|đến|trước|sau|áp dụng|kể từ)?\s*ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/gi, x;
    while ((x = re.exec(dau))) { if (!x[1]) { var w = ngayISO('ngày ' + x[2] + ' tháng ' + x[3] + ' năm ' + x[4]); if (w) return { ngay: w, dau: 'khong' }; } }
    return { ngay: '', dau: 'khong' };
  }
  function coQuan(text) {
    var dong = String(text).split('\n').slice(0, 10).map(function (l) { return gon(l.replace(/C[ỘO]NG\s+H[OÒ][AÀ]\s+X.{0,30}?VI[ỆE]T\s+NAM/i, '').replace(/Độc lập\s*-\s*Tự do\s*-\s*Hạnh phúc/i, '').replace(/\s(Số|S[ốô])\s*[:：].*$/, '')); }).filter(Boolean), kq = '', xong = false;
    for (var i = 0; i < dong.length; i++) {
      if (/^(Số|S[ốô])\s*[:：]/.test(dong[i]) || /, ngày/.test(dong[i])) { if (kq) break; continue; }
      if (xong) { if (/^VÀ\s+[A-ZĐÀ-Ỹ ]+$/.test(dong[i])) kq += ' ' + dong[i]; break; }
      if (/^(UBND|ỦY BAN|UỶ BAN|SỞ|BAN|PHÒNG|TRUNG TÂM|CHI CỤC|VĂN PHÒNG|CÔNG TY|BỘ)(?=\s|$)/.test(dong[i])) { kq = kq ? kq + ' ' + dong[i] : dong[i]; if (/^(SỞ|BAN|PHÒNG|TRUNG TÂM|CHI CỤC|VĂN PHÒNG|CÔNG TY|BỘ)(?=\s|$)/.test(dong[i])) xong = true; }
    }
    return kq.replace(/\s+/g, ' ');
  }
  function trichYeu(text) {
    var t = String(text), m = t.match(/(?:QUYẾT ĐỊNH|TỜ TRÌNH|BIÊN BẢN|HỢP ĐỒNG|PHỤ LỤC HỢP ĐỒNG)\s*\n\s*([^\n]{8,240}(?:\n[^\n]{3,200}){0,2})/);
    if (m) { var s = gon(m[1]).split('\n'); var out = []; for (var i = 0; i < s.length; i++) { if (/^(Căn cứ|GIÁM ĐỐC|CHỦ TỊCH|Kính gửi|Số:|Hôm nay|Điều\s+\d|QUYẾT ĐỊNH|[-+•*]\s)/i.test(s[i])) break; out.push(s[i]); } if (out.length) return out.join(' ').replace(/\s+/g, ' '); }
    var v = t.match(/V\/v\s*([^\n]{5,240})/i); return v ? gon(v[1]) : '';
  }
  function tien(text, nhan) { var s = sau(text, nhan, 200); return s ? soTien(s) : null; }
  // Như sau() nhưng nối thêm các dòng tiếp theo (đến gạch đầu dòng, mục số hoặc "Điều" kế tiếp)
  function sauNhieuDong(text, nhan, soDong) {
    var re = new RegExp('(?:^|\\n)\\s*(?:[-+•*_]\\s*|\\d+(?:\\.\\d+)*[.)]\\s*|[a-zđ][.)]\\s*)?(?:' + nhan + ')(?:\\s*\\([^)\\n]{0,80}\\))?\\s*[:：]\\s*([^\\n]{2,300}(?:\\n(?!\\s*(?:[-+•*_]|\\d+[.)]|[a-zđ][.)]\\s|Điều\\s|S[ốô]\\s*[:：]|Căn cứ|Hôm nay|\\d+\\s*$))[^\\n]{2,300}){0,' + (soDong || 2) + '})', 'i');
    var m = String(text).match(re); return m ? gon(m[1]).replace(/\s*\n\s*/g, ' ').replace(/[;.,]\s*$/, '') : '';
  }
  // Ngày ký hợp đồng trong câu "Hôm nay, ngày 05 tháng 11 năm 2026" (bản quét: số viết tay hay bị đọc thành "ngày0 5", "L1")
  function ngayHomNay(text) {
    var m = String(text).match(/H[ôo]m\s*nay\s*,?\s*(?:ng[àa]y)?([^\n]{0,60})/i); if (!m) return '';
    var s = m[1].split(/,|chúng|tại/i)[0].replace(/th[áa]ng/gi, ' T ').replace(/n[ăa]m/gi, ' N ').replace(/[lLIi|!\]]/g, '1').replace(/[oO]/g, '0').replace(/[^\dTN]/g, ' ');
    var x = s.match(/^\s*([\d ]{1,8})T([\d ]{1,8})N([\d ]{4,9})/); if (!x) return '';
    var k = function (v) { return v.replace(/\s/g, ''); };
    return ngayISO('ngày ' + k(x[1]) + ' tháng ' + k(x[2]) + ' năm ' + k(x[3]));
  }
  // Tên gói thầu ở tiêu đề hợp đồng "Gói thầu: …" (có thể xuống dòng, đến dòng "Số:")
  function tenGoiHD(text) {
    var m = String(text).slice(0, 3000).match(/(?:^|\n)\s*G[óo]i\s*th[ầâa]u\s*(?:s[ốô]\s*[\w.]+\s*)?[:：]\s*([^\n]{4,}(?:\n(?!\s*(?:S[ốô]\s*[:：]|Căn cứ|Hôm nay|[-+•]|\d+[.)]))[^\n]{2,}){0,3})/i);
    return m ? gon(m[1]).replace(/\s*\n\s*/g, ' ').replace(/[.;,]\s*$/, '') : '';
  }
  // Thời gian thực hiện hợp đồng: "…trong thời gian 49 ngày kể từ ngày ký hợp đồng"
  function thoiGianHD(text) {
    var d = boDau(text).replace(/\s+/g, ' '), p = d.search(/thoi gian thuc hien (hop dong|goi thau|cong viec)/); if (p < 0) return null;
    var m = d.slice(p, p + 600).match(/(?:trong (?:thoi gian|vong)|thoi gian thuc hien[^:.]{0,40}(?:la|:))\s*(\d{1,4})\s*(?:\([^)]{0,30}\)\s*)?(ngay lam viec|ngay|thang|nam)\b(.{0,40})/);
    if (!m) return null;
    return { chu: m[1] + ' ' + { 'ngay lam viec': 'ngày làm việc', ngay: 'ngày', thang: 'tháng', nam: 'năm' }[m[2]], tuNgayKy: /ke tu ngay (ky|hop dong co hieu luc)/.test(m[3]) };
  }
  // Mã số thuế của bên nhận thầu (mục Bên B)
  function mstBenB(text) {
    var t = String(text), p = t.search(/g[ọo]i\s*(?:t[ắa]t\s*)?l[àa]\s*B[êe]n\s*B|(?:^|\n)\s*B[êe]n\s*B\s*[:：(]/i); if (p < 0) return null;
    var m = t.slice(p, p + 900).match(/M[ãa]\s*s[ốô]\s*thu[ếê][^\d\n]{0,3}(\d[\d ]{8,14}\d(?:\s*-\s*\d{3})?)/i); if (!m) return null;
    var v = m[1].replace(/\s/g, ''); return /^\d{10}(-\d{3})?$|^\d{13}$/.test(v) ? v : null;
  }
  // Tên Bên B; tên công ty viết hoa xuống dòng ("CÔNG TY TNHH DỊCH VỤ CHUYỂN\nĐỔI SỐ EAS") thì nối
  function tenBenB(t) {
    var m = String(t).match(/(?:^|\n)\s*(?:[-+•_]\s*)?(?:Bên B|Bên nhận thầu|Nhà thầu|Bên nhận)(?:\s*\([^)\n]{0,80}\))?\s*[:：]\s*([^\n]{2,250})(?:\n([^\n]{2,60}))?/i); if (!m) return '';
    var a = gon(m[1]), b = m[2] ? gon(m[2]) : '';
    if (b && b === b.toUpperCase() && /[A-ZĐÀ-Ỹ]{2}/.test(b) && !/[:：]/.test(b) && a === a.toUpperCase()) a += ' ' + b;
    return a.replace(/[\s~=_|<>«»`^]+$/, '').replace(/[;.,]\s*$/, '');
  }
  function loaiHDXuong(t) {   // "Loại hợp đồng:\n- Hợp đồng trọn gói."
    var m = String(t).match(/Lo[ạa]i\s*h[ợo]p\s*đ[ồòo]ng[\s:：\-]*(?:H[ợo]p\s*đ[ồòo]ng\s*)?(trọn gói|theo đơn giá cố định|theo đơn giá điều chỉnh|theo thời gian|theo tỷ lệ phần trăm|theo kết quả đầu ra|hỗn hợp)/i);
    return m ? m[1].toLowerCase() : null;
  }
  function soHopDongTrong(t) {   // "Căn cứ Hợp đồng số 01/2026/HĐ… ngày …" (không có dấu hai chấm)
    var v = sau(t, 'Hợp đồng số|Căn cứ Hợp đồng số', 80); if (v) return v.split(/\s+ng[àa]y\b/i)[0];
    var m = String(t).match(/h[ợo]p\s*đ[ồòóo]ng\s*(?:kinh tế\s*|dịch vụ tư vấn\s*|thi công\s*)?s[ốô]\s*[:：]?\s*(\d[^\s,;]{3,60})/i); return m ? m[1].replace(/[.;,]$/, '') : null;
  }
  // Biên bản sản phẩm đo đạc: "Hạng mục công trình: …" (có thể xuống dòng), đến dòng "Thuộc …"
  function hangMucBB(t) {
    var m = String(t).slice(0, 3000).match(/(?:^|\n)\s*(?:Hạng mục công trình|Tên công trình|Công trình)\s*[:：]\s*([^\n]{4,}(?:\n(?!\s*(?:Thuộc|Được phê duyệt|Căn cứ|Địa điểm|[-+•]|\d+[.)]))[^\n]{2,}){0,2})/i);
    return m ? gon(m[1]).replace(/\s*\n\s*/g, ' ').replace(/[.;,]\s*$/, '') : '';
  }
  // Bỏ phần người đại diện dính vào tên đơn vị ("… Lam Kinh „ ® Ông: Bùi Văn Sơn …")
  function catNguoi(s) { return String(s || '').replace(/\s*[„"®+\-–.:]*\s*(?:Ông|Bà)\s*[:：]?\s+[A-ZĐÀ-Ỹ].*$/, '').replace(/[\s„"®~=_|<>«»`^]+$/, '').replace(/[;.,]\s*$/, ''); }
  // Đơn vị thi công trong biên bản: ưu tiên dòng "Đại diện đơn vị thi công" (bản quét ít nhiễu hơn), nối tối đa 1 dòng
  function donViThiCong(t) {
    return catNguoi(sauNhieuDong(t, 'Đại diện (?:đơn vị thi công|nhà thầu|đơn vị thực hiện)', 1)) || catNguoi(sauNhieuDong(t, 'Đơn vị thi công|Nhà thầu thi công|Đơn vị thực hiện', 1)) || '';
  }
  // Ngày ở dòng địa danh khi bản quét đọc số viết tay thành ký hiệu ("ngày 3© tháng 6")
  function ngayBBOCR(t) {
    var m = String(t).slice(0, 1500).replace(/[©®]/g, '0').match(/[A-ZĐ][^\n,]{1,30},\s*ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/);
    return m ? ngayISO('ngày ' + m[1] + ' tháng ' + m[2] + ' năm ' + m[3]) : '';
  }
  /* Mục 15: sửa lỗi dấu hay gặp khi nhận dạng chữ bản scan (chỉ sửa cụm từ chắc chắn sai trong văn bản hành chính, giữ chữ hoa/thường) */
  var CHU = 'A-Za-zÀ-ỹĐđ';
  var SUA_OCR = [['hợp đ[òôóõo]ng', 'hợp đồng'], ['th[ẳâầấ]m định', 'thẩm định'], ['đ[ắâằấ]t đ[aạ]i', 'đất đai'], ['đất đại', 'đất đai'],
    ['gói thâu', 'gói thầu'], ['nhà thâu', 'nhà thầu'], ['đ[âầấ]u thâu', 'đấu thầu'], ['đ[âầ]u thầu', 'đấu thầu'], ['dự thâu', 'dự thầu'], ['mời thâu', 'mời thầu'], ['trúng thâu', 'trúng thầu'],
    ['quyêt định', 'quyết định'], ['b[ồô] sung', 'bổ sung'], ['sửa đ[ồôóò]i', 'sửa đổi'], ['thuê giá trị gia tăng', 'thuế giá trị gia tăng'], ['chuy[êề]n khoản', 'chuyển khoản'],
    ['chuyển đ[ôóò]i s[ôóố]', 'chuyển đổi số'], ['kê từ', 'kể từ'], ['tiên hành', 'tiến hành'], ['tiên độ', 'tiến độ']
  ].map(function (x) { return [new RegExp('(^|[^' + CHU + '])(' + x[0].replace(/ /g, '\\s+') + ')(?=$|[^' + CHU + '])', 'gi'), x[1]]; });
  // giữ kiểu chữ: VIẾT HOA HẾT / Viết hoa chữ đầu / viết thường
  function kieuChu(goc, dung) { return goc === goc.toUpperCase() && goc !== goc.toLowerCase() ? dung.toUpperCase() : goc.charAt(0) !== goc.charAt(0).toLowerCase() ? dung.charAt(0).toUpperCase() + dung.slice(1) : dung; }
  // them: từ điển người dùng bổ sung [[sai, đúng], …] (Thiết lập) — so khớp cả cụm, không phân biệt hoa thường, giữ kiểu chữ
  function suaOCR(text, them) {
    var t = String(text == null ? '' : text);
    var ds = SUA_OCR.concat((them || []).filter(function (x) { return x && x[0] && x[1] !== undefined; }).map(function (x) {
      var p = String(x[0]).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      return [new RegExp('(^|[^' + CHU + '])(' + p + ')(?=$|[^' + CHU + '])', 'gi'), String(x[1]).trim()];
    }));
    ds.forEach(function (x) { t = t.replace(x[0], function (m, dau, goc) { return dau + kieuChu(goc, x[1]); }); });
    return t.replace(new RegExp('(^|[^' + CHU + '])([Ss])ô(\\s+\\d)', 'g'), '$1$2ố$3');
  }
  // "sai => đúng" (hoặc "sai -> đúng", "sai = đúng"), mỗi dòng một cặp
  function docTuDien(s) { return String(s || '').split('\n').map(function (l) { var m = l.match(/^\s*(\S.*?)\s*(?:=>|->|→|=)\s*([^\s>].*?)\s*$/); return m ? [m[1], m[2]] : null; }).filter(Boolean); }
  function trichQuyTac(text) {
    text = suaOCR(text);
    var t = gon(text), loai = phanLoai(t), nv = ngayVBct(t), r = { loai: loai, so_van_ban: soVB(t) || null, ngay_van_ban: nv.ngay || null, ngay_dau: nv.dau, so_trong: /\bS[ốô]\s*[:：]?\s*\/\s*[A-ZĐ]/.test(t.slice(0, 1500)) || undefined, co_quan_ban_hanh: coQuan(t) || null, trich_yeu: trichYeu(t) || null, nguon_trich: 'quy_tac' };
    var tenDA = sau(t, 'Tên dự án|Tên nhiệm vụ|Tên dự toán|Dự án|Nhiệm vụ', 250); if (tenDA) r.ten_du_an_nhiem_vu = tenDA;
    var goi = { ten: sau(t, 'Tên gói thầu', 300) || null, gia_goi_thau: tien(t, 'Giá gói thầu'), nguon_von: sau(t, 'Nguồn vốn', 200) || null, hinh_thuc_lcnt: sau(t, 'Hình thức lựa chọn nhà thầu', 150) || null, phuong_thuc: sau(t, 'Phương thức lựa chọn nhà thầu', 150) || null, thoi_gian_bat_dau_lcnt: sau(t, 'Thời gian (?:bắt đầu )?tổ chức lựa chọn nhà thầu', 150) || null, loai_hop_dong: sau(t, 'Loại hợp đồng', 100) || null, thoi_gian_thuc_hien_hd: sau(t, 'Thời gian thực hiện (?:gói thầu|hợp đồng)', 150) || null };
    if (loai === 'dat_hang_qd') {
      // Theo mẫu QĐ đặt hàng của Sở (432/QĐ-STNMT, 1166/QĐ-SNNMT): "Điều 1. Đặt hàng … cho <đơn vị>" hoặc "Tên nhà cung cấp dịch vụ: …",
      // "Tên danh mục dịch vụ …: …", "Dự toán kinh phí đặt hàng: …" / "… tổng dự toán kinh phí được giao: …", "Thời gian triển khai và thời gian hoàn thành: …"
      var d3 = boDau(tieuDe(t) + ' ' + (r.trich_yeu || '')), gnv = /giao nhiem vu/.test(d3) && !/dat hang/.test(d3);
      var dieu1 = (t.match(/Điều\s*1\s*[.:][\s\S]{0,4000}?(?=\nĐiều\s*2\s*[.:]|$)/) || [t])[0];
      var nhan = sauNhieuDong(dieu1, 'Tên nhà cung cấp dịch vụ|Tên đơn vị cung cấp dịch vụ|Nhà cung cấp dịch vụ|Đơn vị (?:được |nhận )?(?:đặt hàng|giao nhiệm vụ)|Tên đơn vị (?:được |nhận )?(?:đặt hàng|giao nhiệm vụ)|Đơn vị (?:thực hiện|cung cấp)(?: dịch vụ)?|Bên nhận đặt hàng', 2)
        || ((dieu1.replace(/\n/g, ' ').match(/(?:đặt hàng|giao nhiệm vụ)[^.;]{0,200}?\bcho\s+((?:Văn phòng|Trung tâm|Chi cục|Ban quản lý|Ban|Công ty|Viện|Trường|Hợp tác xã|Đơn vị)[^(,;.:]{3,150})/i) || [])[1]) || null;
      var tenDM = (dieu1.match(/Tên danh mục dịch vụ[^:：]{0,160}[:：]\s*([\s\S]{5,400}?)(?:\n\s*(?:[a-zđ]\)|\d+\.\s|Điều\s)|$)/i) || [])[1];
      var giaM = t.replace(/\n/g, ' ').match(/(?:tổng dự toán kinh phí(?: được giao)?|dự toán kinh phí (?:đặt hàng|giao nhiệm vụ)|giá trị (?:đặt hàng|giao nhiệm vụ)|kinh phí (?:đặt hàng|giao nhiệm vụ)|tổng kinh phí)[^:：]{0,80}[:：]\s*(\d{1,3}(?:[.,]\d{3})+)\s*(?:đồng|đ\b|VNĐ)/i);
      var nguon = (dieu1.match(/\n\s*(Ngân sách (?:cấp )?(?:tỉnh|trung ương|địa phương|nhà nước)[^\n]{0,200}(?:\n(?!\s*(?:[a-zđ]\)|\d+\.\s))[^\n]{0,200})?)/) || [])[1];
      // "Nhiệm vụ: …" dưới trích yếu; bỏ dòng chức danh viết hoa nối vào cuối (GIÁM ĐỐC SỞ …)
      var nv = sauNhieuDong(t.slice(0, 2500), 'Nhiệm vụ', 2).split(' ');
      while (nv.length > 1 && /[A-ZĐ]/.test(nv[nv.length - 1]) && nv[nv.length - 1] === nv[nv.length - 1].toUpperCase()) nv.pop();
      nv = nv.join(' ').replace(/[,;.]\s*$/, '');
      r.dat_hang = { hinh_thuc: gnv ? 'Giao nhiệm vụ' : 'Đặt hàng', don_vi_nhan: nhan ? gon(nhan).replace(/\s*\n\s*/g, ' ').replace(/\s*\(.*$/, '').replace(/\s+(thực hiện|cung cấp|để|với (?:tổng )?(?:kinh phí|giá trị)).*$/i, '').replace(/[,;.]\s*$/, '') : null,
        ten_dich_vu: tenDM ? gon(tenDM).replace(/\s*\n\s*/g, ' ').replace(/[.;]\s*$/, '') : null, nhiem_vu: nv || null,
        gia_tri: giaM ? soTien(giaM[1]) : tien(t, '(?:Tổng )?(?:giá trị|kinh phí|dự toán) (?:đặt hàng|giao nhiệm vụ|thực hiện)|Tổng kinh phí|Giá đặt hàng|Tổng giá trị'),
        thoi_gian: sauNhieuDong(dieu1, 'Thời gian (?:thực hiện|hoàn thành|cung cấp|triển khai)[^:：\n]{0,60}', 2) || null,
        nguon_von: nguon ? gon(nguon).replace(/\s*\n\s*/g, ' ').replace(/[.;]\s*$/, '') : (sau(t, 'Nguồn (?:vốn|kinh phí)', 200) || null),
        khoi_luong: sauNhieuDong(dieu1, 'Số lượng, khối lượng[^:：\n]{0,80}', 1) || null, loai_hop_dong: loaiHDXuong(t) || (goi.loai_hop_dong ? goi.loai_hop_dong.replace(/^[-+•\s]*(?:Hợp đồng\s+)?/i, '').split(/[.;]/)[0] : null) };
      var bg2 = bangGoiThau(text); r.goi_thau = bg2.length ? bg2 : [];
    }
    if (loai === 'khlcnt_qd' || loai === 'khlcnt_trinh') { var bg = bangGoiThau(text); r.goi_thau = bg.length ? bg : (goi.ten || goi.gia_goi_thau ? [goi] : []); }
    var tenTY = tenGoiTuTrichYeu(r.trich_yeu);
    if (loai === 'lcnt_buoc') r.lcnt_buoc = { ten_goi_thau: goi.ten || tenTY, buoc: buocLCNT(t) };
    if (loai === 'kqlcnt_qd') {
      var bt = bangTrungThau(text), tg = goi.thoi_gian_thuc_hien_hd || sau(t, 'Thời gian thực hiện(?: gói thầu| hợp đồng)?', 150) || null;
      r.ket_qua = { ten_goi_thau: goi.ten || tenTY, nha_thau: sau(t, 'Tên nhà thầu (?:được chỉ định|trúng thầu|được lựa chọn)|Nhà thầu (?:trúng thầu|được chỉ định|được lựa chọn)|Đơn vị (?:được )?chỉ định|Đơn vị trúng thầu|Tên đơn vị (?:được )?chỉ định', 250) || (bt && bt.nha_thau) || null,
        gia_trung_thau: tien(t, 'Giá trúng thầu|Giá đề nghị trúng thầu|Giá trị chỉ định thầu|Giá chỉ định thầu|Giá trị trúng thầu') || (bt && bt.gia_trung_thau) || null,
        gia_goi_thau: goi.gia_goi_thau, so_tbmt: ((t.match(/E-?TBMT\s*[:：]?\s*([A-Z]{2}\d{6,})/) || [])[1]) || null, hinh_thuc_lcnt: goi.hinh_thuc_lcnt || (/chỉ định thầu/i.test(tieuDe(t)) ? 'Chỉ định thầu' : null),
        thoi_gian_thuc_hien_hd: tg ? tg.replace(/\s*\(.*$/, '').replace(/\s+kể từ.*$/i, '').trim() : (bt && bt.thoi_gian_thuc_hien_hd) || null, loai_hop_dong: goi.loai_hop_dong ? goi.loai_hop_dong.replace(/^Hợp đồng\s+/i, '') : null, ma_so_thue: (bt && bt.ma_so_thue) || ((t.match(/Mã số thuế\s*[:：]?\s*(\d{10}(?:-\d{3})?)/) || [])[1]) || null };
    }
    if (false) r.ket_qua = { ten_goi_thau: goi.ten || tenTY, nha_thau: sau(t, 'Tên nhà thầu(?: trúng thầu)?|Nhà thầu trúng thầu|Đơn vị trúng thầu', 250) || null, gia_trung_thau: tien(t, 'Giá trúng thầu|Giá đề nghị trúng thầu'), thoi_gian_thuc_hien_hd: goi.thoi_gian_thuc_hien_hd, loai_hop_dong: goi.loai_hop_dong };
    if (loai === 'hop_dong') {
      var so = (t.match(/H[ỢO]P Đ[ỒO]NG[^\n]*\n?\s*S[ốô]\s*[:：]?\s*([^\n]{3,60})/i) || [])[1] || r.so_van_ban || '';
      var ngayKy = ngayHomNay(t) || r.ngay_van_ban, tenG = tenGoiHD(t), tgHD = thoiGianHD(t), tuChu = sau(t, 'Tạm ứng|Giá trị tạm ứng|Mức tạm ứng', 200);
      if (!r.ngay_van_ban && ngayKy) r.ngay_van_ban = ngayKy;
      if (!r.trich_yeu && tenG) r.trich_yeu = 'Gói thầu: ' + tenG;
      r.hop_dong = { so_hop_dong: gon(so).replace(/\s+/g, '') || null, ngay_ky: ngayKy || null, ten: sau(t, 'Tên hợp đồng', 300) || tenG || sau(t, 'Gói thầu|Tên gói thầu', 300) || r.trich_yeu, ten_goi_thau: goi.ten || tenG || tenTY, nha_thau: tenBenB(t) || null, ben_a: sau(t, 'Bên A|Bên giao thầu|Chủ đầu tư', 250) || null,
        gia_tri: tien(t, 'Giá (?:trị )?(?:thực hiện )?hợp đồng|Tổng giá trị hợp đồng|Giá hợp đồng'), loai_hop_dong: goi.loai_hop_dong ? goi.loai_hop_dong.replace(/^[-+•\s]*(?:Hợp đồng\s+)?/i, '') : loaiHDXuong(t), thoi_gian_thuc_hien: goi.thoi_gian_thuc_hien_hd || (tgHD && tgHD.chu) || null, ngay_bat_dau: tgHD && tgHD.tuNgayKy && ngayKy ? ngayKy : null,
        tam_ung: tuChu ? soTien(tuChu) : null, tam_ung_ghi: tuChu && /^không\b/i.test(tuChu) ? 'Không tạm ứng' : null, bao_lanh_thuc_hien: tien(t, 'Bảo đảm thực hiện hợp đồng|Bảo lãnh thực hiện hợp đồng'),
        ma_so_thue: mstBenB(t), nguon_von: sauNhieuDong(t, 'Nguồn vốn(?: thanh toán)?|Nguồn kinh phí', 3) || null, phuong_thuc_thanh_toan: sau(t, 'Phương thức thanh toán|Hình thức thanh toán', 200) || null };
    }
    if (loai === 'thuong_thao') {
      var tenTT = tenGoiHD(t), tgTT = thoiGianHD(t), tgChu = sauNhieuDong(t, 'Thời gian thực hiện (?:hợp đồng|gói thầu)', 2), tuTT = sau(t, 'Tạm ứng(?: hợp đồng)?|Giá trị tạm ứng|Mức tạm ứng', 200);
      var ktTT = tgChu && (tgChu.match(/đến\s*(?:hết\s*)?ngày\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i) || [])[1];
      if (!r.ngay_van_ban) r.ngay_van_ban = ngayHomNay(t) || null;
      if (!r.trich_yeu && tenTT) r.trich_yeu = 'Thương thảo, hoàn thiện hợp đồng gói thầu: ' + tenTT;
      r.thuong_thao = { ten_goi_thau: goi.ten || tenTT || tenTY, nha_thau: tenBenB(t) || null, ma_so_thue: mstBenB(t),
        gia_du_thau: tien(t, 'Giá dự thầu|Giá đề xuất|Giá chào(?: thầu)?|Giá đề nghị'), gia_sau_thuong_thao: tien(t, 'Giá (?:trị )?hợp đồng(?: sau (?:thương thảo|đàm phán|hoàn thiện))?|Giá sau thương thảo|Giá trị sau thương thảo|Giá thương thảo'),
        thoi_gian_thuc_hien: (tgTT && tgTT.chu) || (tgChu ? tgChu.replace(/\s*\(.*$/, '') : null), ngay_ket_thuc: ktTT ? ngayISO(ktTT) || null : null, loai_hop_dong: goi.loai_hop_dong ? goi.loai_hop_dong.replace(/^[-+•\s]*(?:Hợp đồng\s+)?/i, '') : loaiHDXuong(t),
        tam_ung_ghi: tuTT ? (/^không\b/i.test(tuTT) ? 'Không tạm ứng' : 'Tạm ứng: ' + tuTT) : null, phuong_thuc_thanh_toan: sau(t, 'Hình thức thanh toán|Phương thức thanh toán', 200) || null };
    }
    if (loai === 'phu_luc_hd') {
      var gh = sau(t, 'Gia hạn (?:thời gian thực hiện )?(?:hợp đồng )?đến', 80) || ((t.match(/gia\s*hạn[^\n]{0,120}?đến\s*(?:hết\s*)?ngày\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}|\d{1,2}\s*tháng\s*\d{1,2}\s*năm\s*\d{4})/i) || [])[1]);
      r.phu_luc = { so_hop_dong: soHopDongTrong(t), so_phu_luc: r.so_van_ban || ((t.slice(0, 1500).match(/PH[ỤU]\s*L[ỤU]C(?:\s*H[ỢO]P\s*Đ[ỒÒO]NG)?\s*S[ỐO]\s*[:：]?\s*([0-9][^\s,;]{0,40})/i) || [])[1]) || null, noi_dung: r.trich_yeu, gia_tri_dieu_chinh: tien(t, 'Giá trị (?:hợp đồng )?điều chỉnh|Giá trị (?:tăng|giảm)(?: thêm)?|Giá trị phát sinh'), gia_han_den: ngayISO(gh) || null };
    }
    if (loai === 'nghiem_thu' || loai === 'thanh_ly_hd') {
      // Biên bản: ngày ở câu "Hôm nay, ngày …"; gói thầu, nhà thầu để tìm hợp đồng khi không ghi số hợp đồng
      // Mẫu BB kiểm tra, nghiệm thu chất lượng, khối lượng sản phẩm đo đạc (TT 14/2017, phụ lục mẫu): "Hạng mục công trình: …", "Đơn vị thi công: …"
      var tenBB = tenGoiHD(t), hmBB = !tenBB && hangMucBB(t), dd2 = boDau(t).replace(/\s+/g, ' ');
      if (hmBB) tenBB = hmBB;
      if (!r.ngay_van_ban) r.ngay_van_ban = ngayHomNay(t) || ngayBBOCR(t) || null;
      if (!r.trich_yeu && tenBB) r.trich_yeu = (loai === 'nghiem_thu' ? 'Nghiệm thu' : 'Thanh lý hợp đồng') + (hmBB ? ': ' : ' gói thầu: ') + tenBB;
      var chung = { so_hop_dong: soHopDongTrong(t), ten_goi_thau: goi.ten || tenBB || tenTY, nha_thau: tenBenB(t) || donViThiCong(t) || null, gia_tri_hop_dong: tien(t, 'Giá (?:trị )?hợp đồng(?: đã ký| sau điều chỉnh)?|Giá trị hợp đồng theo (?:hợp đồng|phụ lục)') };
      if (loai === 'nghiem_thu') { var bd = sau(t, 'Bắt đầu', 60), kt = sau(t, 'Kết thúc', 60); chung.tu_ngay = bd ? ngayISO(bd) || null : null; chung.den_ngay = kt ? ngayISO(kt) || null : null; }
      if (loai === 'nghiem_thu') {
        var lan = dd2.slice(0, 2500).match(/nghiem thu (?:khoi luong |thanh toan )?(?:hoan thanh )?(?:dot|lan|giai doan) (?:thu )?(\d+)/);
        r.nghiem_thu = Object.assign(chung, { noi_dung: r.trich_yeu, lan: lan ? +lan[1] : null, hoan_thanh: /nghiem thu (hoan thanh|ban giao) (hop dong|toan bo|goi thau|cong trinh|san pham)|nghiem thu hoan thanh,? dua vao su dung/.test(dd2.slice(0, 3000)) || null,
          gia_tri: tien(t, 'Giá trị (?:khối lượng )?(?:nghiệm thu|hoàn thành)(?: (?:đợt|lần) \\d+)?|Tổng giá trị nghiệm thu|Giá trị (?:khối lượng )?(?:công việc )?(?:hoàn thành )?đề nghị thanh toán|Giá trị đề nghị thanh toán|Giá trị thanh toán(?: (?:đợt|lần) \\d+)?') });
      } else {
        r.thanh_ly = Object.assign(chung, { gia_tri_quyet_toan: tien(t, 'Giá trị (?:quyết toán|thanh lý|hoàn thành|thực hiện)(?: hợp đồng)?|Giá trị quyết toán'), da_thanh_toan: tien(t, 'Đã thanh toán|Giá trị đã thanh toán|Số tiền đã thanh toán|Bên A đã (?:tạm ứng, )?thanh toán(?: cho Bên B)?|Đã tạm ứng và thanh toán'),
          con_phai_thanh_toan: tien(t, 'Giá trị còn (?:lại )?phải thanh toán|Số tiền còn (?:lại )?phải thanh toán|Bên A (?:còn )?phải thanh toán(?: (?:tiếp )?cho Bên B)?|Còn phải thanh toán|Giá trị còn lại'), thu_hoi: tien(t, 'Số tiền (?:phải )?thu hồi|Giá trị (?:phải )?thu hồi|Bên B phải hoàn trả(?: cho Bên A)?') });
      }
    }
    if (loai === 'hoa_don') {
      // Hóa đơn điện tử (NĐ 123/2020/NĐ-CP): bỏ phần tiếng Anh trong ngoặc "(Serial)", "(Tax code)" rồi đọc theo nhãn
      var h = t.replace(/\s*\((?:[A-Za-z][A-Za-z .,'\/&-]{1,40})\)/g, ''), soH = function (re) { var m = h.match(re); return m ? soTien(m[1].replace(/^'/, '')) : null; };
      var pBan = h.search(/Đơn vị bán(?: hàng)?\s*[:：]/i), pMua = h.search(/(?:Họ tên người mua|Tên đơn vị|Đơn vị mua)/i);
      var mst = function (p) { if (p < 0) return null; var m = h.slice(p, p + 600).match(/M[ãa]\s*s[ốô]\s*thu[ếê]\s*[:：]\s*(\d[\d ]{8,14}\d(?:\s*-\s*\d{3})?)/i); return m ? m[1].replace(/\s/g, '') : null; };
      var nd = [], vao = false;
      h.split('\n').forEach(function (l) {
        if (/Tên hàng hóa/i.test(l)) { vao = true; return; }
        if (/Cộng tiền hàng|Tổng cộng|Thuế suất/i.test(l)) vao = false;
        var m = vao && l.match(/^\s*\d{1,3}\s+(\S.*?\S)\s+\S+\s+[\d.,]+\s+[\d.,]+\s+[\d.,]+\s*$/); if (m && /[a-zà-ỹ]/i.test(m[1])) nd.push(m[1]);
      });
      var ng = h.match(/Ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i);
      r.hoa_don = { ky_hieu: (h.match(/K[ýy]\s*hi[ệe]u\s*[:：]\s*([0-9A-Z]{6,9})\b/) || [])[1] || null, so_hoa_don: (h.match(/\bS[ốô]\s*[:：]\s*0*(\d{1,8})\b/) || [])[1] || null,
        ngay: ng ? ngayISO('ngày ' + ng[1] + ' tháng ' + ng[2] + ' năm ' + ng[3]) || null : null,
        nha_thau: pBan >= 0 ? (h.slice(pBan).match(/[:：]\s*([^\n]{3,200})/) || [])[1] || null : null, ma_so_thue: mst(pBan),
        ben_mua: ((h.match(/Tên đơn vị\s*[:：]\s*([^\n]{3,200})/i) || [])[1] || '').replace(/^[\s:：]+/, '') || null, mst_ben_mua: mst(pMua),
        noi_dung: nd.join('; ') || null, cong_tien_hang: soH(/Cộng tiền hàng\s*[:：]\s*([\d.,']+)/i), thue_suat: (h.match(/Thuế suất(?: GTGT)?\s*[:：]\s*(\d{1,2}\s*%|KCT|KKKNT)/i) || [])[1] || null,
        tien_thue: soH(/Tiền thuế(?: GTGT)?\s*[:：]\s*([\d.,']+)/i), tong_thanh_toan: soH(/Tổng (?:cộng )?(?:số )?tiền thanh toán\s*[:：]\s*([\d.,']+)/i), so_hop_dong: soHopDongTrong(h) };
      if (r.hoa_don.ngay) { r.ngay_van_ban = r.hoa_don.ngay; r.ngay_dau = 'co'; }
      r.so_van_ban = r.hoa_don.so_hoa_don; r.co_quan_ban_hanh = r.hoa_don.nha_thau;
      r.trich_yeu = 'Hóa đơn GTGT số ' + (r.hoa_don.so_hoa_don || '…') + (r.hoa_don.ky_hieu ? ', ký hiệu ' + r.hoa_don.ky_hieu : '') + (r.hoa_don.noi_dung ? ': ' + r.hoa_don.noi_dung : '');
    }
    if (loai === 'ban_giao') {
      if (!r.ngay_van_ban) r.ngay_van_ban = ngayBBOCR(t) || ngayHomNay(t) || null;
      var spBG = (t.replace(/\n/g, ' ').match(/(?:giao,?\s*nhận|bàn giao)\s*s[ảa]n\s*ph[aâẩ]m\s*[:：]\s*(.{5,300}?)(?:\s*,?\s*gồm\s*[:：]|\s+\d+\.\s)/i) || [])[1]
        || (t.match(/BIÊN BẢN (?:BÀN GIAO|GIAO NHẬN)\s*\n\s*([^\n]{5,200})/) || [])[1];
      var bg = { ten_goi_thau: tenGoiHD(t) || (spBG ? gon(spBG).replace(/^S[ẢA]N PH[ẨAÂ]M\s+/i, '') : null), so_hop_dong: soHopDongTrong(t),
        nha_thau: catNguoi(sauNhieuDong(t, 'Bên (?:bàn )?giao', 1)) || null, ben_nhan: catNguoi(sauNhieuDong(t, 'Bên nhận(?: bàn giao)?', 1)) || null };
      r.ban_giao = bg;
      if (!r.trich_yeu && bg.ten_goi_thau) r.trich_yeu = 'Bàn giao sản phẩm: ' + bg.ten_goi_thau;
    }
    if (loai === 'du_toan_qd') { var dd = boDau(t.slice(0, 1500)); r.du_toan = { loai_dieu_chinh: /thu hoi/.test(dd) ? 'thu_hoi' : /bo sung/.test(dd) ? 'bo_sung' : /dieu chinh/.test(dd) ? 'dieu_chinh' : 'giao', dong: [], tong_so_tien: tien(t, 'Tổng (?:số )?(?:kinh phí|dự toán|số tiền)') } ; }
    return r;
  }

  /* ---------- Lời nhắc AI ---------- */
  var LOI_NHAC_HE_THONG = [
    'Bạn là chuyên viên Phòng Kế hoạch - Tài chính, Sở Nông nghiệp và Môi trường tỉnh Sơn La. Nhiệm vụ: đọc văn bản và trích thông tin để nhập vào phần mềm quản lý.',
    'Trả về DUY NHẤT một đối tượng JSON hợp lệ, không giải thích, không dùng ```.',
    'Quy tắc bắt buộc:',
    '1. Chỉ lấy thông tin có trong văn bản. Không có thì để null. Không suy đoán, không tự tính.',
    '2. Số tiền ghi số nguyên, đơn vị đồng, không dấu chấm, dấu phẩy (ví dụ 1250000000).',
    '3. Ngày ghi dạng dd/mm/yyyy. "ngay_van_ban" là ngày ban hành ở dòng "<địa danh>, ngày … tháng … năm …" dưới số văn bản, KHÔNG lấy ngày nằm trong trích yếu hay nội dung (ví dụ "áp dụng từ ngày …"). Văn bản ký số để trống số hoặc ngày thì để null.',
    '4. "loai" là một trong: khlcnt_qd (QĐ phê duyệt kế hoạch lựa chọn nhà thầu), khlcnt_trinh (tờ trình/KHLCNT chưa phê duyệt), lcnt_buoc (QĐ, văn bản các bước giữa KHLCNT và kết quả: phê duyệt hồ sơ mời thầu/hồ sơ yêu cầu, danh sách nhà thầu đáp ứng yêu cầu kỹ thuật, danh sách ngắn, thành lập tổ chuyên gia), kqlcnt_qd (QĐ phê duyệt kết quả lựa chọn nhà thầu), thuong_thao (biên bản thương thảo, hoàn thiện hợp đồng — KHÔNG phải hợp đồng), hop_dong, phu_luc_hd, nghiem_thu, thanh_ly_hd, hoa_don (hóa đơn GTGT do nhà thầu, bên bán lập), ban_giao (biên bản bàn giao, giao nhận sản phẩm, hồ sơ), dat_hang_qd (QĐ đặt hàng, giao nhiệm vụ cung cấp dịch vụ sự nghiệp công), du_toan_qd (QĐ giao/bổ sung/điều chỉnh/thu hồi dự toán), khac.',
    '5. Bảng danh mục gói thầu (thường ở phụ lục): mỗi dòng gói thầu là một phần tử của "goi_thau", giữ nguyên tên gói thầu. QĐ điều chỉnh KHLCNT vẫn là khlcnt_qd. Phần "Căn cứ" chỉ để tham khảo, không lấy số liệu từ đó.',
    '5c. QĐ đặt hàng hoặc giao nhiệm vụ cung cấp dịch vụ sự nghiệp công (sử dụng NSNN từ nguồn chi thường xuyên) là dat_hang_qd, KHÔNG phải khlcnt_qd; mỗi dịch vụ, sản phẩm được đặt hàng là một phần tử "goi_thau" (ten, gia_goi_thau = kinh phí đặt hàng); "dat_hang.don_vi_nhan" là đơn vị nhận đặt hàng, nhận nhiệm vụ.',
    '5b. QĐ phê duyệt kết quả chỉ định thầu là kqlcnt_qd; "giá trúng thầu" là giá trúng/giá chỉ định thầu; nhà thầu có thể nằm trong bảng phụ lục "Thông tin về nhà thầu trúng thầu".',
    '6. "trich_dan": với mỗi số tiền, ghi nguyên văn ngắn (dưới 120 ký tự) câu chứa số tiền đó để người duyệt đối chiếu.',
    'Cấu trúc JSON (chỉ điền phần đúng với loại văn bản, phần khác để null):',
    '{"loai":"","so_van_ban":null,"ngay_van_ban":null,"co_quan_ban_hanh":null,"trich_yeu":null,"ten_du_an_nhiem_vu":null,',
    '"goi_thau":[{"ten":null,"gia_goi_thau":null,"nguon_von":null,"hinh_thuc_lcnt":null,"phuong_thuc":null,"thoi_gian_bat_dau_lcnt":null,"loai_hop_dong":null,"thoi_gian_thuc_hien_hd":null}],',
    '"lcnt_buoc":{"ten_goi_thau":null,"buoc":null},',
    '"dat_hang":{"hinh_thuc":null,"don_vi_nhan":null,"ten_dich_vu":null,"nhiem_vu":null,"gia_tri":null,"thoi_gian":null,"nguon_von":null,"khoi_luong":null,"loai_hop_dong":null},',
    '"ket_qua":{"ten_goi_thau":null,"gia_goi_thau":null,"so_tbmt":null,"hinh_thuc_lcnt":null,"nha_thau":null,"ma_so_thue":null,"gia_trung_thau":null,"thoi_gian_thuc_hien_hd":null,"loai_hop_dong":null},',
    '"hop_dong":{"so_hop_dong":null,"ngay_ky":null,"ten":null,"ten_goi_thau":null,"ben_a":null,"nha_thau":null,"gia_tri":null,"loai_hop_dong":null,"ngay_bat_dau":null,"ngay_ket_thuc":null,"thoi_gian_thuc_hien":null,"tam_ung":null,"bao_lanh_thuc_hien":null,"bao_lanh_thuc_hien_den":null,"ma_so_thue":null,"nguon_von":null,"phuong_thuc_thanh_toan":null},',
    '"thuong_thao":{"ten_goi_thau":null,"nha_thau":null,"ma_so_thue":null,"gia_du_thau":null,"gia_sau_thuong_thao":null,"thoi_gian_thuc_hien":null,"ngay_ket_thuc":null,"loai_hop_dong":null,"tam_ung_ghi":null,"phuong_thuc_thanh_toan":null},',
    '"phu_luc":{"so_hop_dong":null,"so_phu_luc":null,"noi_dung":null,"gia_tri_dieu_chinh":null,"gia_han_den":null},',
    '"nghiem_thu":{"so_hop_dong":null,"ten_goi_thau":null,"nha_thau":null,"gia_tri_hop_dong":null,"noi_dung":null,"lan":null,"hoan_thanh":null,"gia_tri":null,"tu_ngay":null,"den_ngay":null},',
    '"hoa_don":{"ky_hieu":null,"so_hoa_don":null,"ngay":null,"nha_thau":null,"ma_so_thue":null,"ben_mua":null,"mst_ben_mua":null,"noi_dung":null,"so_hop_dong":null,"cong_tien_hang":null,"thue_suat":null,"tien_thue":null,"tong_thanh_toan":null},',
    '"ban_giao":{"ten_goi_thau":null,"so_hop_dong":null,"nha_thau":null,"ben_nhan":null},',
    '"thanh_ly":{"so_hop_dong":null,"ten_goi_thau":null,"nha_thau":null,"gia_tri_hop_dong":null,"gia_tri_quyet_toan":null,"da_thanh_toan":null,"con_phai_thanh_toan":null,"thu_hoi":null},',
    '"du_toan":{"loai_dieu_chinh":null,"tong_so_tien":null,"dong":[{"don_vi":null,"noi_dung":null,"so_tien":null}]},',
    '"trich_dan":{}}'
  ].join('\n');
  var TOI_DA_KY_TU = 14000;
  function loiNhacNguoiDung(text, tenTep) {
    var t = gon(text), cat = t.length > TOI_DA_KY_TU;
    return 'Văn bản' + (tenTep ? ' "' + tenTep + '"' : '') + (cat ? ' (đã cắt, chỉ gửi ' + TOI_DA_KY_TU + ' ký tự đầu)' : '') + ':\n\n' + t.slice(0, TOI_DA_KY_TU);
  }

  /* ---------- Đọc, chuẩn hóa kết quả ---------- */
  function docJson(text) {
    var s = String(text || '').replace(/```(?:json)?/gi, '').trim(), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0) throw new Error('AI không trả về JSON');
    if (b <= a) return JSON.parse(vaJson(s.slice(a).replace(/[“”]/g, '"')));
    var j = s.slice(a, b + 1);
    try { return JSON.parse(j); }
    catch (e) { }
    try { return JSON.parse(j.replace(/,\s*([}\]])/g, '$1').replace(/[“”]/g, '"')); }
    catch (e) { return JSON.parse(vaJson(s.slice(a).replace(/[“”]/g, '"'))); }
  }
  // Vá JSON hỏng thường gặp: xuống dòng trong chuỗi, bị cắt giữa chừng (hết token) → đóng chuỗi, bỏ cặp khóa dở, đóng ngoặc
  function vaJson(j) {
    var out = '', st = [], inS = false, esc = false, dauChuoi = 0, i, ch;
    for (i = 0; i < j.length; i++) {
      ch = j.charAt(i);
      if (inS) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inS = false; else if (ch === '\n' || ch === '\r' || ch === '\t') { out += ch === '\t' ? '\\t' : '\\n'; continue; } out += ch; continue; }
      if (ch === '"') { inS = true; dauChuoi = out.length; } else if (ch === '{') st.push('}'); else if (ch === '[') st.push(']'); else if (ch === '}' || ch === ']') { if (!st.length) break; st.pop(); }
      out += ch; if (!st.length && (ch === '}' || ch === ']')) return out.replace(/,\s*([}\]])/g, '$1');
    }
    if (inS) out = out.slice(0, dauChuoi);   // chuỗi bị cắt dở (vd. số tiền thiếu chữ số) → bỏ hẳn, không giữ giá trị sai
    out = out.replace(/\s+$/, '');
    for (var k = 0; k < 3; k++) out = out.replace(/,\s*"[^"]*"\s*:?\s*$/, '').replace(/[,:]\s*$/, '').replace(/\{\s*"[^"]*"\s*:?\s*$/, '{');
    return (out + st.reverse().join('')).replace(/,\s*([}\]])/g, '$1');
  }
  var TRUONG_TIEN = { goi_thau: ['gia_goi_thau'], ket_qua: ['gia_trung_thau', 'gia_goi_thau'], hop_dong: ['gia_tri', 'tam_ung', 'bao_lanh_thuc_hien'], thuong_thao: ['gia_du_thau', 'gia_sau_thuong_thao'], dat_hang: ['gia_tri'], phu_luc: ['gia_tri_dieu_chinh'], nghiem_thu: ['gia_tri', 'gia_tri_hop_dong'], hoa_don: ['cong_tien_hang', 'tien_thue', 'tong_thanh_toan'], thanh_ly: ['gia_tri_quyet_toan', 'da_thanh_toan', 'con_phai_thanh_toan', 'thu_hoi', 'gia_tri_hop_dong'], du_toan: ['tong_so_tien'] };
  var TRUONG_NGAY = { hop_dong: ['ngay_ky', 'ngay_bat_dau', 'ngay_ket_thuc', 'bao_lanh_thuc_hien_den'], phu_luc: ['gia_han_den'], thuong_thao: ['ngay_ket_thuc'], nghiem_thu: ['tu_ngay', 'den_ngay'], hoa_don: ['ngay'] };
  function rong(v) { return v == null || v === '' || (typeof v === 'string' && /^(null|không có|khong co|n\/a|-)$/i.test(v.trim())); }
  function chuanHoa(o) {
    o = o && typeof o === 'object' ? o : {};
    var r = {};
    Object.keys(o).forEach(function (k) { r[k] = o[k]; });
    if (MA_LOAI.indexOf(r.loai) < 0) r.loai = 'khac';
    ['so_van_ban', 'co_quan_ban_hanh', 'trich_yeu', 'ten_du_an_nhiem_vu'].forEach(function (k) { r[k] = rong(r[k]) ? null : gon(r[k]); });
    if (r.so_van_ban) r.so_van_ban = r.so_van_ban.replace(/^S[ốô]\s*[:：]?\s*/i, '').replace(/\s+/g, '');
    if (r.so_van_ban && !/^\d/.test(r.so_van_ban)) { r.so_van_ban = null; r.so_trong = true; }   // "/QĐ-SNNMT": văn bản ký số, số nằm ở chữ ký
    r.ngay_van_ban = rong(r.ngay_van_ban) ? null : (ngayISO(r.ngay_van_ban) || null);
    var lam = function (obj, sec) {
      if (!obj || typeof obj !== 'object') return obj;
      Object.keys(obj).forEach(function (k) { if (rong(obj[k])) obj[k] = null; else if (typeof obj[k] === 'string') obj[k] = gon(obj[k]); });
      (TRUONG_TIEN[sec] || []).forEach(function (k) { if (obj[k] != null) obj[k] = soTien(obj[k]); });
      (TRUONG_NGAY[sec] || []).forEach(function (k) { if (obj[k] != null) obj[k] = ngayISO(obj[k]) || null; });
      return obj;
    };
    if (Array.isArray(r.goi_thau)) r.goi_thau = r.goi_thau.map(function (g) { return lam(g, 'goi_thau'); }).filter(function (g) { return g && (g.ten || g.gia_goi_thau); }); else r.goi_thau = [];
    ['lcnt_buoc', 'ket_qua', 'dat_hang', 'thuong_thao', 'hop_dong', 'phu_luc', 'nghiem_thu', 'thanh_ly', 'hoa_don', 'ban_giao', 'du_toan'].forEach(function (k) { if (r[k] && typeof r[k] === 'object') r[k] = lam(r[k], k); else r[k] = null; });
    if (r.du_toan && Array.isArray(r.du_toan.dong)) r.du_toan.dong = r.du_toan.dong.map(function (d) { return { don_vi: rong(d && d.don_vi) ? null : gon(d.don_vi), noi_dung: rong(d && d.noi_dung) ? null : gon(d.noi_dung), so_tien: soTien(d && d.so_tien) }; }).filter(function (d) { return d.noi_dung || d.so_tien; });
    if (r.trich_dan && typeof r.trich_dan !== 'object') r.trich_dan = {};
    return r;
  }
  /** Ưu tiên AI; trường AI để trống thì lấy từ quy tắc. Ghi lại trường nào lấy từ đâu. */
  function ghep(ai, qt) {
    var a = chuanHoa(ai), q = chuanHoa(qt), bu = [];
    if (a.so_van_ban && q.so_van_ban && a.so_van_ban !== q.so_van_ban && /^\d/.test(q.so_van_ban)) { a.so_van_ban = q.so_van_ban; bu.push('so_van_ban'); }
    if (a.loai === 'khac' && q.loai !== 'khac') { a.loai = q.loai; bu.push('loai'); }
    ['so_van_ban', 'ngay_van_ban', 'co_quan_ban_hanh', 'trich_yeu', 'ten_du_an_nhiem_vu'].forEach(function (k) { if (!a[k] && q[k]) { a[k] = q[k]; bu.push(k); } });
    if (qt && qt.ngay_dau === 'co' && q.ngay_van_ban && a.ngay_van_ban !== q.ngay_van_ban) { a.ngay_van_ban = q.ngay_van_ban; bu.push('ngay_van_ban'); }
    if (qt && qt.ngay_dau === 'trong') { a.ngay_van_ban = q.ngay_van_ban || null; a.ngay_trong = true; }
    if (qt && qt.so_trong) a.so_trong = true;
    if (q.loai === 'lcnt_buoc' && a.loai === 'kqlcnt_qd') { a.loai = 'lcnt_buoc'; bu.push('loai'); }
    if (q.loai === 'dat_hang_qd' && /^khlcnt/.test(a.loai)) { a.loai = 'dat_hang_qd'; bu.push('loai'); }
    ['lcnt_buoc', 'ket_qua', 'dat_hang', 'thuong_thao', 'hop_dong', 'phu_luc', 'nghiem_thu', 'thanh_ly', 'hoa_don', 'ban_giao', 'du_toan'].forEach(function (k) {
      if (!q[k]) return; if (!a[k]) { a[k] = q[k]; bu.push(k); return; }
      Object.keys(q[k]).forEach(function (f) { if (a[k][f] == null && q[k][f] != null && f !== 'dong') { a[k][f] = q[k][f]; bu.push(k + '.' + f); } });
    });
    if (!a.goi_thau.length && q.goi_thau.length) { a.goi_thau = q.goi_thau; bu.push('goi_thau'); }
    a.bo_sung_quy_tac = bu; a.nguon_trich = 'ai';
    return a;
  }
  /** Mức giống nhau của hai tên (0..1) theo tập từ — dùng để gợi ý gói thầu, hợp đồng đã có */
  /* ---------- Kết quả LCNT dán/tải từ Hệ thống mạng đấu thầu quốc gia ----------
     Nhận: (1) bảng (dòng tiêu đề + các dòng, phân cách bằng tab hoặc mảng 2 chiều từ Excel/CSV);
           (2) văn bản chép từ trang chi tiết: "Nhãn: giá trị" hoặc nhãn một dòng, giá trị dòng sau; nhiều gói thì mỗi gói bắt đầu bằng Mã/Số TBMT.
     Trả [{ soTBMT, ten, nhaThau, mst, giaTrung, giaGoiThau, qdKQSo, qdKQNgay, hinhThuc, tgHD }] (bỏ dòng không có tên gói lẫn số TBMT). */
  var KQ_NHAN = [
    ['soTBMT', /^(ma|so) (tbmt|thong bao moi thau|e-?tbmt)|^ma goi thau|^ma tbmt|^so tbmt|^ma khlcnt/],
    ['ten', /^ten goi thau/],
    ['nhaThau', /^(ten )?nha thau trung thau|^ten nha thau|^nha thau duoc (de nghi|lua chon)|^nha thau$|^ten lien danh/],
    ['mst', /^ma (so thue|dinh danh)|^so dkkd|^ma so doanh nghiep/],
    ['giaTrung', /^gia trung thau|^gia (hop dong|de nghi trung thau)|^gia trung/],
    ['giaGoiThau', /^gia goi thau|^du toan goi thau/],
    ['qdKQSo', /^so (quyet dinh|qd)( phe duyet)?( ket qua)?|^quyet dinh phe duyet( ket qua)?$|^so hieu quyet dinh/],
    ['qdKQNgay', /^ngay (phe duyet|quyet dinh|ban hanh)( ket qua)?|^ngay phe duyet kqlcnt/],
    ['hinhThuc', /^hinh thuc (lua chon nha thau|lcnt)/],
    ['tgHD', /^thoi gian (thuc hien hop dong|thuc hien goi thau)/]
  ];
  var MA_TBMT = /\b(I[BCRP]|P[LR]|C[RB])\d{8,12}(?:-\d{2})?\b/;
  function nhanKQ(s) { var k = boDau(String(s || '')).replace(/[*:•\-–]+\s*$/, '').replace(/\s+/g, ' ').trim(); if (!k || k.length > 60) return ''; for (var i = 0; i < KQ_NHAN.length; i++) if (KQ_NHAN[i][1].test(k)) return KQ_NHAN[i][0]; return ''; }
  function chuanKQ(o) {
    var r = {}; Object.keys(o).forEach(function (k) { var v = o[k]; r[k] = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v; });
    if (r.soTBMT) { var m = String(r.soTBMT).match(MA_TBMT); r.soTBMT = m ? m[0] : String(r.soTBMT).trim(); }
    ['giaTrung', 'giaGoiThau'].forEach(function (k) { if (r[k] != null && r[k] !== '') r[k] = soTien(r[k]); });
    if (r.qdKQNgay) r.qdKQNgay = ngayISO(r.qdKQNgay) || '';
    if (r.qdKQSo) { var q = String(r.qdKQSo).match(/\d+[\w\/.\-Đđ]*/); r.qdKQSo = q ? q[0] : r.qdKQSo; }
    if (r.mst) r.mst = String(r.mst).replace(/[^\d\-]/g, '');
    return r;
  }
  function ketQuaLCNT(dl) {
    var rows = Array.isArray(dl) ? dl : String(dl || '').replace(/\r/g, '').split('\n').map(function (l) { return l.indexOf('\t') >= 0 ? l.split('\t') : [l]; });
    // (1) Bảng: tìm dòng tiêu đề có ít nhất 2 nhãn nhận ra, trong đó có tên gói hoặc số TBMT
    for (var h = 0; h < Math.min(rows.length, 15); h++) {
      var cot = (rows[h] || []).map(nhanKQ), co = cot.filter(Boolean);
      if (co.length >= 2 && (co.indexOf('ten') >= 0 || co.indexOf('soTBMT') >= 0)) {
        var out = [];
        for (var i = h + 1; i < rows.length; i++) { var o = {}; cot.forEach(function (k, j) { if (k && !o[k] && rows[i][j] != null && String(rows[i][j]).trim() !== '') o[k] = rows[i][j]; }); if (o.ten || o.soTBMT) out.push(chuanKQ(o)); }
        return out.filter(function (x) { return x.ten || x.soTBMT; });
      }
    }
    // (2) Nhãn - giá trị
    var L = rows.map(function (r) { return r.map(function (c) { return c == null ? '' : String(c); }).join('\t'); }).map(function (l) { return l.trim(); }), kq = [], cur = null;
    for (var n = 0; n < L.length; n++) {
      var l = L[n]; if (!l) continue;
      var m = l.match(/^([^:\t]{2,60})\s*[:\t]\s*(.*)$/), k = '', v = '';
      if (m && (k = nhanKQ(m[1]))) v = m[2];
      else if ((k = nhanKQ(l))) { var j = n + 1; while (j < L.length && !L[j]) j++; if (j < L.length && !nhanKQ(L[j].split(/[:\t]/)[0])) { v = L[j]; n = j; } }
      if (!k) { if (!cur && MA_TBMT.test(l)) { cur = { soTBMT: l }; kq.push(cur); } continue; }
      if (!cur || (k === 'soTBMT' && cur.soTBMT) || (k === 'ten' && cur.ten)) { cur = {}; kq.push(cur); }
      if (v && !cur[k]) cur[k] = v;
    }
    return kq.map(chuanKQ).filter(function (x) { return x.ten || x.soTBMT; });
  }
  function giongTen(a, b) {
    var ta = boDau(a).split(/[^a-z0-9]+/).filter(function (x) { return x.length > 1; }), tb = boDau(b).split(/[^a-z0-9]+/).filter(function (x) { return x.length > 1; });
    if (!ta.length || !tb.length) return 0;
    var sb = {}; tb.forEach(function (x) { sb[x] = 1; }); var chung = ta.filter(function (x) { return sb[x]; }).length;
    return 2 * chung / (ta.length + tb.length);
  }
  return { LOAI: LOAI, veBang: veBang, docxText: docxText, tieuDe: tieuDe, bangGoiThau: bangGoiThau, bangTrungThau: bangTrungThau, buocLCNT: buocLCNT, tenGoiTuTrichYeu: tenGoiTuTrichYeu, ngayVBct: ngayVBct, boDau: boDau, ngayISO: ngayISO, soTien: soTien, phanLoai: phanLoai, trichQuyTac: trichQuyTac, LOI_NHAC_HE_THONG: LOI_NHAC_HE_THONG, loiNhacNguoiDung: loiNhacNguoiDung, suaOCR: suaOCR, docTuDien: docTuDien, docJson: docJson, chuanHoa: chuanHoa, ghep: ghep, giongTen: giongTen, ketQuaLCNT: ketQuaLCNT, TOI_DA_KY_TU: TOI_DA_KY_TU };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TrichVB;
