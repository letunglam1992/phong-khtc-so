/* ============================================================
   56-view-taichinh.js — Tài chính, ngân sách · Tài sản công · Mua sắm, đấu thầu, hợp đồng
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, L = A.L, UI = A.UI, Sc = A.Schema, e = U.esc, ic = A.icon, $ = UI.$, $$ = UI.$$;
  const cbOpts = () => [['__none', 'Chưa phân công']].concat(S.all('canbo').filter(c => c.trangThai !== 'nghi').map(c => [c.id, c.hoTen]));
  const dvOpts = () => S.all('donvi').map(d => [d.id, d.tenTat || d.ten]);

  Sc.C.ngansach.sections = [
    { t: 'Vị trí trong biểu', keys: ['donViId', 'nam', 'parentId', 'stt', 'noiDung', 'nhomKP', 'chuongKhoan', 'quyetDinh'] },
    { t: 'Dự toán — cột 3 đến 8 của biểu (chỉ nhập ở dòng chi tiết; dòng có dòng con tự cộng)', keys: ['chuyenNguon', 'duToan', 'boSung', 'dcTang', 'dcGiam', 'thuHoi', 'tietKiem'] },
    { t: 'Thực hiện — cột 10 của biểu, quyết toán', keys: ['giaiNgan', 'ngayGN', 'quyetToan', 'tienDo'] },
    { t: 'Quyết định thu hồi kinh phí', keys: ['qdThuHoi', 'qdThuHoiNgay', 'qdThuHoiTien'] },
    { t: 'Theo dõi', keys: ['ghiChuBieu', 'canBoId', 'duAnId', 'ghiChu'] }];
  Sc.C.taisan.sections = [
    { t: 'Tài sản', keys: ['ten', 'ma', 'loai', 'donViId', 'thongSo', 'nguon', 'namSD', 'soLuong'] },
    { t: 'Giá trị, tình trạng', keys: ['nguyenGia', 'conLai', 'tinhTrang', 'ngayKiemKe'] },
    { t: 'Cơ sở nhà, đất (theo Phụ biểu 0A.01-T.STC)', key: 'nhadat', keys: ['donViGiao', 'ndNgay', 'dtNha', 'dtDat', 'htSD', 'gcnTT', 'gcnSo', 'gcnNgay', 'hsDayDu', 'hsThieu', 'chuaDKBD', 'nguyenNhanHS', 'ghiChuBieu'] },
    { t: 'Biến động và hồ sơ', keys: ['bienDong', 'dinhKem', 'ghiChu'] }];
  Sc.C.goithau.sections = [
    { t: 'Gói thầu, nhu cầu mua sắm', keys: ['ten', 'duAnId', 'donViId', 'loai', 'nguonVon', 'nsId', 'duToan', 'giaGoiThau'] },
    { t: 'Kế hoạch lựa chọn nhà thầu', keys: ['hinhThuc', 'phuongThuc', 'loaiHD', 'tgBatDauLCNT', 'tgThucHienHD', 'qdKHSo', 'qdKHNgay', 'hanLCNT'] },
    { t: 'Tổ chức lựa chọn nhà thầu', keys: ['soTBMT', 'tienTrinh', 'trangThai'] },
    { t: 'Kết quả lựa chọn nhà thầu', keys: ['nhaThau', 'giaTrung', 'qdKQSo', 'qdKQNgay'] },
    { t: 'Theo dõi', keys: ['canBoId', 'dinhKem', 'ghiChu'] }];
  Sc.C.hopdong.sections = [
    { t: 'Hợp đồng', keys: ['so', 'ngayKy', 'ten', 'goiThauId', 'duAnId', 'nhaThau', 'loaiHD', 'giaTri', 'nsId'] },
    { t: 'Thời gian thực hiện', keys: ['ngayBD', 'thoiGianTH', 'cachTinhTH', 'ngayKT'] },
    { t: 'Bảo lãnh, tạm ứng', keys: ['baoLanhTH', 'baoLanhTHHan', 'tamUng', 'baoLanhTU', 'baoLanhTUHan', 'tamUngThuHoi'] },
    { t: 'Phụ lục, điều chỉnh hợp đồng', keys: ['phuLuc'] },
    { t: 'Thực hiện, nghiệm thu, thanh toán', keys: ['tienDoKL', 'keHoachTT', 'nghiemThu', 'thanhToan'] },
    { t: 'Thanh lý, quyết toán, theo dõi', keys: ['trangThai', 'thanhLyNgay', 'thanhLySo', 'quyetToanHD', 'canBoId', 'dinhKem', 'ghiChu'] }];

  /* ================= TÀI CHÍNH, NGÂN SÁCH ================= */
  // Tên cột thống nhất với biểu "Báo cáo tình hình thực hiện giải ngân thanh toán nguồn chi thường xuyên" (cột 3–11)
  const NS_COLS = [['chuyenNguon', 'KP chuyển nguồn năm trước sang', 3], ['duToan', 'Dự toán giao đầu năm', 4], ['boSung', 'KP bổ sung trong năm', 5], ['dcTang', 'Điều chỉnh tăng', 6], ['dcGiam', 'Điều chỉnh giảm', 7], ['thuHoi', 'KP thu hồi trong năm', 8], ['tietKiem', 'Chỉ tiêu tiết kiệm', ''], ['tong', 'Tổng KP được sử dụng', 9], ['giaiNgan', 'Kinh phí đã giải ngân', 10], ['conLai', 'Kinh phí còn lại', 11]];
  A.NS_COLS = NS_COLS;
  A.openers.ngansach = id => UI.detail({
    coll: 'ngansach', id,
    actions: [{ label: 'Liên kết gói thầu', icon: 'link', on: (r, a, reopen) => A.lkGoiThau(r, reopen) }, { label: 'Tạo gói thầu từ dòng này', icon: 'gavel', on: (r, a) => { a.close(true); UI.form({ coll: 'goithau', rec: { nsId: r.id, ten: r.noiDung || '', trangThai: 'nhucau' }, onSaved: g => A.open('goithau', g.id) }); } }],
    head: r => { const kids = S.all('ngansach').filter(x => x.parentId === r.id); return '<div class="kpis mb"><div class="kpi acc static"><span class="k-l">Tổng kinh phí được sử dụng</span><span class="k-v"><small>' + U.fmtMoney(L.nsTong(r)) + '</small></span><span class="k-s">= chuyển nguồn + dự toán + bổ sung + tăng − giảm − thu hồi − tiết kiệm</span></div><div class="kpi ok static"><span class="k-l">Đã giải ngân</span><span class="k-v">' + U.fmtPct(U.pct(U.num(r.giaiNgan), L.nsTong(r))) + '</span><span class="k-s">' + U.fmtMoney(U.num(r.giaiNgan)) + ' đồng</span></div></div>' + (kids.length ? '<div class="note warn mb">Dòng này có ' + kids.length + ' dòng con. Trên bảng, số của dòng được tính bằng tổng các dòng con; số nhập trực tiếp ở dòng này không được cộng.</div>' : A.gnHistHtml(r)) + A.nsLKHtml(r.id, 'ns'); }
  });

  async function importBudget() {
    const y0 = A.year() || +U.today().slice(0, 4);
    const m = UI.modal({
      title: 'Nhập biểu giải ngân, thanh toán NSNN từ Excel', size: 'lg',
      body: '<p class="soft">Dùng cho biểu "Báo cáo tình hình thực hiện giải ngân thanh toán ngân sách nhà nước" Phòng đang lập (cột: TT, Nội dung, Quyết định, Chuyển nguồn, Dự toán giao đầu năm, Bổ sung, Điều chỉnh tăng/giảm, Thu hồi, Tiết kiệm, Tổng kinh phí, Đã giải ngân…). Phần mềm đọc giá trị đã tính của ô công thức, dựng lại cấp bậc theo số thứ tự (I → 1 → 3.1 → (1) → -) và đối chiếu số tổng với các dòng chi tiết. Số liệu gốc trong tệp không bị thay đổi.</p><div class="gap"><button class="btn primary" data-pick>' + ic('upload', 16) + 'Chọn tệp Excel</button></div><div data-step class="mt"></div>',
      buttons: [{ label: 'Đóng', on: a => a.close() }]
    });
    let wb = null, parsed = null, fname = '';
    const step = $('[data-step]', m.body);
    const parseSheet = name => {
      const ws = wb.Sheets[name];
      parsed = L.parseBudget(XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }), XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: null }));
      const leaf = parsed.items.filter(i => !i.isGroup), tong = U.sum(leaf, L.nsTong), gn = U.sum(leaf, i => i.giaiNgan);
      const dm = (parsed.title.match(/(\d{1,2}\/\d{1,2}\/\d{4})/) || [])[1], dIso = (dm ? U.parseDate(dm) : '') || parsed.ngaySoLieu || '', namBieu = parsed.nam || (dIso ? +dIso.slice(0, 4) : y0);
      const dv = L.dvDuToan(), raw0 = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }).slice(0, Math.max(0, parsed.headerRow)).flat().filter(c => typeof c === 'string');
      const dvBieu = (raw0.find(c => /^\s*đơn vị\s*:/i.test(c)) || '').replace(/^\s*đơn vị\s*:\s*/i, '');
      const guess = L.nsDoanDonVi([dvBieu, parsed.title, (parsed.items.find(x => x.level === 0) || {}).noiDung, fname.replace(/[_-]+/g, ' ')].join(' '), dv);
      $('[data-out]', step).innerHTML = !parsed.items.length ? '<div class="note bad">' + e(parsed.warnings.join(' ') || 'Không đọc được dòng dữ liệu nào.') + '</div>' :
        '<div class="note">' + e(parsed.title || 'Biểu không có tiêu đề') + ' — đọc được <b>' + parsed.items.length + '</b> dòng (' + leaf.length + ' dòng chi tiết, ' + (parsed.items.length - leaf.length) + ' dòng tổng).</div>' +
        '<div class="kpis mt"><div class="kpi acc static"><span class="k-l">Tổng kinh phí được sử dụng</span><span class="k-v"><small>' + U.fmtShort(tong) + '</small></span><span class="k-s">Cộng các dòng chi tiết</span></div><div class="kpi ok static"><span class="k-l">Đã giải ngân</span><span class="k-v"><small>' + U.fmtShort(gn) + '</small></span><span class="k-s">' + U.fmtPct(U.pct(gn, tong)) + '</span></div><div class="kpi ' + (parsed.warnings.length ? 'warn' : 'ok') + ' static"><span class="k-l">Điểm cần đối chiếu</span><span class="k-v">' + parsed.warnings.length + '</span><span class="k-s">Số tổng khác tổng chi tiết</span></div></div>' +
        (parsed.warnings.length ? '<div class="note warn mt"><b>Kết quả đối chiếu số học trên biểu</b> (vẫn nhập được; phần mềm dùng tổng các dòng chi tiết và đánh dấu chỗ lệch để anh/chị rà soát):<ul style="margin:4px 0 0;padding-left:18px">' + parsed.warnings.slice(0, 10).map(w => '<li>' + e(w) + '</li>').join('') + (parsed.warnings.length > 10 ? '<li>… và ' + (parsed.warnings.length - 10) + ' điểm khác</li>' : '') + '</ul></div>' : '') +
        '<div class="form mt"><div class="fld"><label for="ib_dv">Đơn vị dự toán</label><select class="sel" id="ib_dv"><option value="">— Chọn đơn vị —</option>' + dv.map(d => '<option value="' + d.id + '"' + (guess && d.id === guess.id ? ' selected' : '') + '>' + e(d.ten) + '</option>').join('') + '</select></div><div class="fld"><label for="ib_y">Năm ngân sách</label><input class="inp" id="ib_y" type="number" value="' + namBieu + '"></div><div class="fld"><label for="ib_d">Số giải ngân tính đến ngày</label><input class="inp" id="ib_d" type="date" value="' + e(dIso || '') + '">' + (dIso && dIso > U.today() ? '<div class="help" style="color:var(--warn-fg)">Ngày trên biểu (' + U.fmtDate(dIso) + ') sau hôm nay — kiểm tra lại ngày số liệu.</div>' : '') + '</div><div class="fld full"><label class="check"><input type="checkbox" id="ib_giu"> Giữ lại các dòng dự toán cũ (cùng đơn vị, năm) không có trên biểu này</label><div class="help">Mặc định biểu mới thay toàn bộ dự toán của đơn vị trong năm: dòng khớp được cập nhật (giữ lịch sử giải ngân, cán bộ theo dõi), dòng không còn trên biểu bị xóa. Chỉ chọn "giữ lại" khi biểu chỉ gồm một phần nguồn kinh phí và phần còn lại nằm ở mục riêng — dòng cũ treo dưới dòng tổng của biểu mới sẽ làm lệch số tổng (⚠).</div></div></div>' +
        '<div style="max-height:260px;overflow:auto" class="tbl-wrap mt"><table class="tbl"><thead><tr><th>TT</th><th>Nội dung</th><th class="num">Dự toán đầu năm</th><th class="num">Tổng được sử dụng</th><th class="num">Đã giải ngân</th></tr></thead><tbody>' + parsed.items.slice(0, 200).map(i => '<tr class="lv' + Math.min(i.level, 3) + '"><td class="nowrap">' + e(i.stt) + '</td><td style="padding-left:' + (12 + i.level * 16) + 'px">' + e(U.trunc(i.noiDung, 110)) + '</td><td class="num">' + U.fmtMoney(i.duToan) + '</td><td class="num">' + (i.isGroup ? '<span class="muted">(tổng)</span>' : U.fmtMoney(L.nsTong(i))) + '</td><td class="num">' + U.fmtMoney(i.giaiNgan) + '</td></tr>').join('') + '</tbody></table></div>';
      m.setFooter(parsed.items.length ? [{ label: 'Đóng', on: a => a.close() }, { label: 'Nhập ' + parsed.items.length + ' dòng', cls: 'primary', icon: 'check', on: commit }] : [{ label: 'Đóng', on: a => a.close() }]);
    };
    const commit = async () => {
      const dvId = $('#ib_dv', m.body).value, nam = +$('#ib_y', m.body).value, ngay = $('#ib_d', m.body).value;
      if (!dvId) { UI.toast('Chưa có đơn vị dự toán. Thêm đơn vị ở trang Cán bộ và phân công.', 'bad'); return; }
      if (!(nam >= 2000 && nam <= 2100)) { UI.toast('Năm ngân sách không hợp lệ.', 'bad'); return; }
      const old = S.all('ngansach').filter(r => r.donViId === dvId && +r.nam === nam);
      // Ghép với dòng cũ theo số thứ tự + nội dung: giữ mã dòng, lịch sử giải ngân, cán bộ theo dõi, số quyết toán
      const match = L.nsGhepDong(parsed.items, old), used = new Set(match.filter(Boolean).map(r => r.id));
      const xoaCu = !($('#ib_giu', m.body) && $('#ib_giu', m.body).checked), bo = xoaCu ? old.filter(r => !used.has(r.id)) : [], giu = old.length - used.size - bo.length;
      const cn = L.nsDoiChieuCN(parsed.items, old, match), fmC = U.fmtMoney;
      const cnMsg = !cn ? '' : '\n\nĐối chiếu với ' + cn.cn.length + ' dòng chuyển nguồn đã lập (' + fmC(cn.tongCN) + ' đồng); cột chuyển nguồn trên biểu ' + fmC(cn.tongBieu) + ' đồng:\n• ' + cn.ghep.length + ' dòng khớp với biểu (cập nhật theo biểu).' +
        (cn.chua.length ? '\n• ' + cn.chua.length + ' dòng chưa khớp (' + fmC(cn.tongChua) + ' đồng)' + (cn.trung ? ': biểu đã có số chuyển nguồn, nếu đã gồm các nội dung này thì chọn XÓA các dòng đó ở bước sau để không tính trùng.' : ': được giữ lại.') + '\n  ' + cn.chua.slice(0, 8).map(r => '- ' + U.trunc(r.noiDung, 60) + ': ' + fmC(r.chuyenNguon)).join('\n  ') + (cn.chua.length > 8 ? '\n  … và ' + (cn.chua.length - 8) + ' dòng' : '') : '');
      if (old.length && !await UI.confirm({ title: 'Cập nhật số liệu giải ngân?', msg: 'Đơn vị "' + Sc.refName('donvi', dvId) + '" năm ' + nam + ' đã có ' + old.length + ' dòng dự toán.\n\n• ' + used.size + ' dòng khớp: cập nhật số mới, ghi thêm mốc giải ngân ngày ' + (U.fmtDate(ngay) || 'hôm nay') + ' vào lịch sử, giữ cán bộ theo dõi.\n• ' + (parsed.items.length - used.size) + ' dòng mới được thêm.' + (bo.length ? '\n• ' + bo.length + ' dòng cũ không còn trên biểu sẽ bị xóa.' : '') + (giu ? '\n• ' + giu + ' dòng cũ không có trên biểu được giữ nguyên.' : '') + cnMsg + '\n\nPhần mềm tự lưu một bản chụp dữ liệu trước khi cập nhật (khôi phục tại Thiết lập).', ok: 'Cập nhật' })) return;
      try {
        const xoa = bo.length ? await chonXoa([{ dvId, nam, bo }]) : xoaCu; if (xoa === null) return;
        if (old.length) await S.snapshot('Trước khi nhập lại biểu dự toán ' + nam);
        const n = await luuBieu(parsed, dvId, nam, ngay, xoa, fname);
        if (!A.Store.cfg.nam || A.Store.cfg.nam !== nam) await S.setCfg({ nam });
        A.vs.nsSel = { dv: dvId, lv: 9, tab: 'tq' };
        m.close(); UI.toast('Đã nhập ' + n + ' dòng dự toán.', 'ok');
      } catch (er) { UI.fail(er); }
    };
    $('[data-pick]', m.body).onclick = async () => {
      const file = await UI.pickFile('.xlsx,.xls'); if (!file) return;
      try {
        wb = await UI.readWorkbook(file); fname = file.name;
        const pref = L.nsTrangBieu(wb);
        step.innerHTML = '<div class="fld"><label for="ib_s">Trang tính (tệp có ' + wb.SheetNames.length + ' trang — chọn trang chứa số liệu mới nhất)</label><select class="sel" id="ib_s">' + wb.SheetNames.map(n => '<option' + (n === pref ? ' selected' : '') + '>' + e(n) + '</option>').join('') + '</select></div><div data-out class="mt"></div>';
        $('#ib_s', step).onchange = x => parseSheet(x.target.value);
        parseSheet(pref);
      } catch (er) { UI.fail(er); }
    };
  }

  /* Mục 1: trước khi xóa các dòng không còn trên biểu mới, liệt kê để chọn. Mặc định GIỮ dòng tự thêm (không có mốc từ biểu),
     dòng đã chuyển từ đơn vị khác, dòng đang gắn quyết định dự toán, hợp đồng, gói thầu. ds: [{dvId, nam, bo:[dòng]}] → Set id xóa, null = hủy */
  function lyDoGiu(r) {
    const ly = [];
    if (!r.goc && !(r.gnHist || []).some(h => h.nguon === 'excel')) ly.push('dòng tự thêm');
    if (r.tuNamTruocId) ly.push('lập từ đề nghị chuyển nguồn năm trước');
    if (r.chuyenTu) ly.push('chuyển từ ' + (Sc.refName('donvi', r.chuyenTu) || 'đơn vị khác'));
    const qd = S.all('qddt').filter(q => (q.dong || []).some(d => d.nsId === r.id)); if (qd.length) ly.push('gắn QĐ ' + qd.map(q => q.so).join(', '));
    const hd = S.all('hopdong').filter(h => h.nsId === r.id); if (hd.length) ly.push('gắn hợp đồng ' + hd.map(h => h.so).join(', '));
    const gt = S.all('goithau').filter(g => g.nsId === r.id); if (gt.length) ly.push('gắn ' + gt.length + ' gói thầu');
    return ly;
  }
  A.nsLyDoGiu = lyDoGiu;
  function chonXoa(ds) {
    const all = []; ds.forEach(d => d.bo.forEach(r => all.push({ r, d, ly: lyDoGiu(r) })));
    if (!all.length) return Promise.resolve(new Set());
    return new Promise(res => {
      let xong = false;
      const nGiu = all.filter(x => x.ly.length).length;
      const m = UI.modal({ title: all.length + ' dòng cũ không còn trên biểu mới', size: 'lg', onClose: () => { if (!xong) res(null); },
        body: '<p class="small soft">Đánh dấu dòng cần <b>xóa</b>. ' + (nGiu ? nGiu + ' dòng có lý do giữ (dòng tự thêm, đã chuyển đơn vị, có liên kết) đang được bỏ chọn — phần mềm sẽ giữ nguyên các dòng đó.' : 'Các dòng dưới đây đều lấy từ biểu cũ.') + '</p>' +
          '<div class="tbl-wrap" style="max-height:420px;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" data-all aria-label="Chọn tất cả"></th><th>Đơn vị</th><th>Nội dung</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th>Lý do nên giữ</th></tr></thead><tbody>' +
          all.map((x, i) => '<tr><td><input type="checkbox" data-x="' + i + '"' + (x.ly.length ? '' : ' checked') + ' aria-label="Xóa dòng ' + e(U.trunc(x.r.noiDung, 40)) + '"></td><td class="small">' + e(Sc.refName('donvi', x.d.dvId)) + '</td><td class="wrap">' + e((x.r.stt ? x.r.stt + ' ' : '') + U.trunc(x.r.noiDung, 90)) + '</td><td class="num">' + U.fmtMoney(L.nsTong(x.r)) + '</td><td class="num">' + U.fmtMoney(x.r.giaiNgan) + '</td><td class="small">' + (x.ly.length ? '<span style="color:var(--warn-fg)">' + e(x.ly.join('; ')) + '</span>' : '<span class="muted">lấy từ biểu cũ</span>') + '</td></tr>').join('') + '</tbody></table></div>',
        buttons: [{ label: 'Hủy nhập', on: a => a.close() }, 'sp', { label: 'Tiếp tục nhập', cls: 'primary', icon: 'check', on: a => { const set = new Set(); $$('[data-x]', m.body).forEach(c => { if (c.checked) set.add(all[+c.dataset.x].r.id); }); xong = true; a.close(true); res(set); } }] });
      $('[data-all]', m.body).onchange = x => $$('[data-x]', m.body).forEach(c => { c.checked = x.target.checked; });
    });
  }

  // Ghi một biểu đã đọc vào dự toán của đơn vị/năm (dùng chung cho nhập một tệp và nhập nhiều đơn vị). Trả về số dòng đã ghi.
  async function luuBieu(parsed, dvId, nam, ngay, xoaCu, fname, vb) {
      const old = S.all('ngansach').filter(r => r.donViId === dvId && +r.nam === nam);
      const match = L.nsGhepDong(parsed.items, old), used = new Set(match.filter(Boolean).map(r => r.id));
      const bo = xoaCu instanceof Set ? old.filter(r => !used.has(r.id) && xoaCu.has(r.id)) : xoaCu ? old.filter(r => !used.has(r.id)) : [];
      {
        if (bo.length) await S.removeMany(bo.map(r => ['ngansach', r.id]), 'Xóa ' + bo.length + ' dòng dự toán không còn trên biểu mới của ' + Sc.refName('donvi', dvId) + ' năm ' + nam);
        const ids = parsed.items.map((_, i) => match[i] ? match[i].id : U.uid('ns')), cbs = S.all('canbo'), ngayHS = U.isISO(ngay) ? ngay : U.today();
        const items = parsed.items.map((it, i) => {
          const n = U.norm(it.noiDung), kt = U.norm(it.keToan).replace(/^d\/c\s*/, '');
          const cb = kt ? cbs.find(c => U.norm(c.tenGoi) === kt || U.norm(c.hoTen) === kt) : null;
          const cu = match[i];
          const rec = { id: ids[i], nam, donViId: dvId, parentId: it.parent >= 0 ? ids[it.parent] : '', stt: it.stt, noiDung: it.noiDung, thuTu: i, quyetDinh: it.quyetDinh, tienDo: it.tienDo || (cu && cu.tienDo) || '', ghiChuBieu: it.ghiChuBieu || '', canBoId: cb ? cb.id : (cu && cu.canBoId) || '', ghiChu: it.keToan && !cb ? 'Người thực hiện ghi trên biểu: ' + it.keToan : (cu && cu.ghiChu) || '', ngayGN: ngay, bieuNgay: ngay || U.today(), nhomKP: (cu && cu.nhomKP) || '' };
          if (!cu) rec.createdAt = U.nowStamp();
          if (!it.isGroup) { rec.gnHist = L.gnPush(cu ? (cu.gnHist && cu.gnHist.length ? cu.gnHist : L.gnHistOf(cu)) : [], ngayHS, it.giaiNgan, 'excel'); const mc = rec.gnHist.find(x => x.ngay === ngayHS); if (mc) { mc.tep = fname || ''; if (vb) mc.vb = vb; } }
          ['chuyenNguon', 'duToan', 'boSung', 'dcTang', 'dcGiam', 'thuHoi', 'tietKiem', 'giaiNgan'].forEach(k => { rec[k] = it[k]; });
          if (it.tamUng !== undefined) rec.tamUng = it.tamUng;
          if (it.level <= 1 && !rec.nhomKP) rec.nhomKP = n.includes('khong tu chu') ? 'Kinh phí không thường xuyên (không tự chủ)' : (n.includes('tu chu') || n.includes('tien thuong') || n.includes('tien luong')) ? 'Kinh phí thường xuyên (tự chủ)' : n.includes('chuong trinh') ? 'Kinh phí chương trình, đề án' : '';
          if (it.isGroup) { rec.goc = { tong: it.tongGoc }; ['chuyenNguon', 'duToan', 'boSung', 'dcTang', 'dcGiam', 'thuHoi', 'tietKiem', 'giaiNgan'].forEach(k => { rec.goc[k] = it[k]; }); }
          const m2 = it.noiDung.match(/Ch[ưu]ơng\s*\d+[;,\s-]*(Kho[ảa]n|Lo[ạa]i)\s*\d+/i); if (m2) rec.chuongKhoan = m2[0];
          return { c: 'ngansach', rec };
        });
        await S.saveMany(items, { note: 'Nhập ' + items.length + ' dòng dự toán năm ' + nam + ' của ' + Sc.refName('donvi', dvId) + ' từ tệp ' + fname });
        return items.length;
      }
  }

  // Mục 6: nhập cùng lúc biểu Phụ lục II của nhiều đơn vị (Văn phòng Sở, chi cục, trung tâm…)
  // opt.dvId: mở từ nút "Cập nhật biểu" của một đơn vị: biểu một đơn vị (không phải biểu tổng hợp) gán cho đơn vị đó
  // Đọc các tệp biểu thành danh sách phần nhập (mỗi phần: một đơn vị) — dùng chung cho nhập tay và tự cập nhật từ biểu trên Drive
  async function docCacTep(files, dvs, dvChon) {
    const ds = [];
    // Đọc một trang tính thành một phần nhập (đoán đơn vị theo dòng "ĐƠN VỊ:", tiêu đề, tên tệp, tên trang)
    const docTrang = (f, wb, sh, kemTenTrang) => {
      const o = { fname: f.name, parsed: null, loi: '' };
      try {
        const ws = wb.Sheets[sh];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }), fmt = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: null });
        o.parsed = L.parseBudget(raw, fmt);
        if (!o.parsed.items.length) o.loi = o.parsed.warnings.join(' ') || 'Không đọc được dòng dữ liệu nào.';
        const tren = raw.slice(0, Math.max(0, o.parsed.headerRow)).flat().filter(c => typeof c === 'string');
        o.dvBieu = (tren.find(c => /^\s*đơn vị\s*:/i.test(c)) || '').replace(/^\s*đơn vị\s*:\s*/i, '').trim();
        const d = L.nsDoanDonVi([o.dvBieu, o.parsed.title, (o.parsed.items.find(x => x.level === 0) || {}).noiDung, kemTenTrang ? sh : f.name.replace(/[_-]+/g, ' ')].join(' '), dvs);
        // Không khớp đúng tên: so tỷ lệ từ chung với tên, tên viết tắt ("Nguồn vốn viện trợ…" ↔ "Nguồn viện trợ…")
        const tu = s => new Set(U.norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 1)), dice = (a, b) => { let c = 0; a.forEach(w => { if (b.has(w)) c++; }); return a.size + b.size ? 2 * c / (a.size + b.size) : 0; };
        const d2 = d || (o.dvBieu ? (dvs.map(v => ({ v, k: Math.max(dice(tu(o.dvBieu), tu(v.ten)), v.tenTat ? dice(tu(o.dvBieu), tu(v.tenTat)) : 0) })).filter(x => x.k >= 0.8).sort((a, b) => b.k - a.k)[0] || {}).v : null);
        o.dvId = d2 ? d2.id : '';
        const dm = (o.parsed.title.match(/(\d{1,2}\/\d{1,2}\/\d{4})/) || [])[1];
        o.ngay = (dm ? U.parseDate(dm) : '') || o.parsed.ngaySoLieu || '';
        o.nam = o.parsed.nam || (o.ngay ? +o.ngay.slice(0, 4) : (A.year() || +U.today().slice(0, 4)));
        const leaf = o.parsed.items.filter(i => !i.isGroup); o.tong = U.sum(leaf, L.nsTong); o.gn = U.sum(leaf, i => i.giaiNgan);
        o.fname = f.name + ' [trang "' + sh + '"]';
        if (!o.loi && !o.parsed.items.some(x => L.nsTong(x) || x.giaiNgan)) o.loi = 'Trang này chưa có số liệu: bỏ qua, giữ nguyên số đã có của đơn vị.';
      } catch (er) { o.loi = er.message || String(er); }
      return o;
    };
    for (const f of Array.from(files)) {
      // Tệp tổng hợp của Phòng: mỗi đơn vị một trang (dòng "ĐƠN VỊ: …" khác nhau) → mỗi trang là một phần nhập
      try {
        const wb0 = await UI.readWorkbook(f), cacTrang = wb0.SheetNames.filter(n => { try { return L.parseBudget(XLSX.utils.sheet_to_json(wb0.Sheets[n], { header: 1, raw: true, defval: null })).items.length > 0; } catch (x) { return false; } });
        if (cacTrang.length >= 3) {
          const phan = cacTrang.map(n => docTrang(f, wb0, n, true)), dvKhac = new Set(phan.filter(x => x.dvId).map(x => x.dvId));
          if (dvKhac.size >= 2 && !phan.some(x => !x.loi && L.nsTachDonVi(x.parsed, dvs))) {
            const daCo = new Set();
            phan.forEach(x => { if (!x.loi && x.dvId) { if (daCo.has(x.dvId)) x.loi = 'Trang khác trong tệp đã có số liệu của cùng đơn vị: bỏ qua trang này.'; else daCo.add(x.dvId); } });
            phan.forEach(x => { if (dvChon && !x.loi) x.dvId = x.dvId || dvChon; ds.push(x); });
            continue;
          }
        }
      } catch (er) { /* đọc lại theo cách một trang bên dưới */ }
      const o = { fname: f.name, parsed: null, loi: '' };
      try {
        const wb = await UI.readWorkbook(f), sh = L.nsTrangBieu(wb), ws = wb.Sheets[sh];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }), fmt = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: null });
        o.parsed = L.parseBudget(raw, fmt);
        if (!o.parsed.items.length) o.loi = o.parsed.warnings.join(' ') || 'Không đọc được dòng dữ liệu nào.';
        // Dòng "ĐƠN VỊ: …" phía trên tiêu đề bảng (nếu có)
        const tren = raw.slice(0, Math.max(0, o.parsed.headerRow)).flat().filter(c => typeof c === 'string');
        o.dvBieu = (tren.find(c => /^\s*đơn vị\s*:/i.test(c)) || '').replace(/^\s*đơn vị\s*:\s*/i, '').trim();
        const hay = U.norm([o.dvBieu, o.parsed.title, f.name.replace(/[_-]+/g, ' '), (o.parsed.items.find(x => x.level === 0) || {}).noiDung].join(' '));
        o.dvId = (dvs.map(d => ({ d, k: [d.ten, d.tenTat].filter(Boolean).map(U.norm).filter(t => t && hay.includes(t)).sort((a, b) => b.length - a.length)[0] || '' })).filter(x => x.k).sort((a, b) => b.k.length - a.k.length)[0] || {}).d;
        o.dvId = o.dvId ? o.dvId.id : '';
        const dm = (o.parsed.title.match(/(\d{1,2}\/\d{1,2}\/\d{4})/) || [])[1];
        o.ngay = (dm ? U.parseDate(dm) : '') || o.parsed.ngaySoLieu || '';
        o.nam = o.parsed.nam || (o.ngay ? +o.ngay.slice(0, 4) : (A.year() || +U.today().slice(0, 4)));
        const leaf = o.parsed.items.filter(i => !i.isGroup); o.tong = U.sum(leaf, L.nsTong); o.gn = U.sum(leaf, i => i.giaiNgan);
        o.mtqg = L.nsMTQGTongHop(wb, dvs);
        if (wb.SheetNames.length > 1) o.fname = f.name + ' [trang "' + sh + '"]';
      } catch (er) { o.loi = er.message || String(er); }
      // Biểu tổng hợp của Sở (mục I, II… là đơn vị): tách từng đơn vị; phần chưa có số liệu bỏ qua để không ghi đè số đã có
      const tach = !o.loi && L.nsTachDonVi(o.parsed, dvs);
      if (tach && o.mtqg) tach.forEach(x => { if (x.dvId) x.themMTQG = L.nsGanMTQG(x, o.mtqg[x.dvId]); });
      if (tach) tach.forEach(x => ds.push(Object.assign({}, o, { fname: o.fname + ' — mục ' + x.parsed.items[0].stt + ' ' + x.ten, parsed: x.parsed, dvId: x.dvId, dvBieu: x.ten, tong: x.tong, gn: x.gn, loi: x.rong ? 'Phần này trên biểu chưa có số liệu: bỏ qua, giữ nguyên số đã có của đơn vị.' : x.parsed.warnings.some(w => w.includes('không ghi nội dung')) ? 'Có dòng ghi số tiền nhưng không ghi nội dung (' + x.parsed.warnings.filter(w => w.includes('không ghi nội dung')).map(w => w.split(' có số')[0]).join(', ') + '): bỏ qua phần này, sửa biểu rồi nhập lại.' : '' })));
      else { if (dvChon && !o.loi) o.dvId = dvChon; ds.push(o); }
    }
    return ds;
  }
  A.nsDocCacTep = docCacTep;
  A.nsLuuBieu = (...a) => luuBieu(...a);
  A.nsLyDoGiuDong = r => lyDoGiu(r);
  async function importNhieu(opt) {
    const dvChon = opt && opt.dvId;
    const dvs = L.dvDuToan();
    if (!dvs.length) { UI.toast('Chưa có đơn vị dự toán. Thêm đơn vị ở trang Cán bộ và phân công.', 'bad'); return; }
    const files = await UI.pickFile('.xlsx,.xls', true); if (!files || !files.length) return;
    const ds = await docCacTep(files, dvs, dvChon);
    const dvOpt = v => '<option value="">— Chọn đơn vị —</option><option value="-"' + (v === '-' ? ' selected' : '') + '>— Không nhập phần này —</option><option value="+">＋ Thêm đơn vị theo dõi mới…</option>' + dvs.map(d => '<option value="' + d.id + '"' + (d.id === v ? ' selected' : '') + '>' + e(d.ten) + '</option>').join('');
    const m = UI.modal({
      title: 'Nhập biểu giải ngân nhiều đơn vị', sub: ds.length + ' tệp', size: 'lg',
      body: '<p class="small soft">Phần mềm đoán đơn vị theo dòng "Đơn vị:" trên biểu, tiêu đề hoặc tên tệp — kiểm tra lại cột Đơn vị trước khi nhập. Mỗi biểu thay toàn bộ dự toán năm đó của đơn vị (dòng khớp được cập nhật, giữ lịch sử giải ngân, cán bộ theo dõi; dòng cũ không còn trên biểu được liệt kê để chọn xóa hay giữ). Trước khi nhập phần mềm tự lưu một bản chụp dữ liệu.</p>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tệp</th><th style="min-width:200px">Đơn vị</th><th style="width:90px">Năm</th><th>Số liệu đến ngày</th><th style="min-width:220px">So với số đang có</th><th class="num">Dòng</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th></tr></thead><tbody>' +
        ds.map((o, i) => '<tr data-i="' + i + '"><td class="wrap small">' + e(o.fname) + (o.loi ? '<div class="t2" style="color:var(--bad-fg)">' + e(o.loi) + '</div>' : o.parsed.warnings.length ? '<details class="t2" style="color:var(--warn-fg)"><summary>' + o.parsed.warnings.length + ' điểm cần rà soát trên biểu</summary>' + o.parsed.warnings.slice(0, 8).map(w => '<div>• ' + e(w) + '</div>').join('') + '</details>' : '') + (o.dvBieu ? '<div class="t2">Trên biểu: ' + e(o.dvBieu) + '</div>' : '') + (o.loi ? '' : '<input class="inp mt" data-vb style="height:30px" placeholder="Văn bản gửi biểu (số, ngày), không bắt buộc" aria-label="Văn bản gửi biểu của tệp ' + e(o.fname) + '">') + '</td>' +
          (o.loi ? '<td colspan="7" class="small muted">Bỏ qua tệp này</td>' : '<td><select class="sel" data-dv aria-label="Đơn vị của tệp ' + e(o.fname) + '">' + dvOpt(o.dvId) + '</select></td><td><input class="inp" type="number" data-nam value="' + o.nam + '" aria-label="Năm"></td><td><input class="inp" type="date" data-ngay value="' + e(o.ngay) + '" aria-label="Ngày số liệu"></td><td data-ss></td><td class="num">' + o.parsed.items.length + '</td><td class="num">' + U.fmtShort(o.tong) + '</td><td class="num">' + U.fmtShort(o.gn) + '</td>') + '</tr>').join('') + '</tbody></table></div><div data-canh class="mt"></div>',
      buttons: [{ label: 'Hủy', on: a => a.close() }, 'sp', { label: 'Nhập các biểu', cls: 'primary', icon: 'check', on: async a => {
        const chon = ds.map((o, i) => { const tr = $('tr[data-i="' + i + '"]', m.body); return o.loi ? null : Object.assign(o, { dvId: $('[data-dv]', tr).value, nam: +$('[data-nam]', tr).value, ngay: $('[data-ngay]', tr).value, vb: ($('[data-vb]', tr) || {}).value || '' }); }).filter(o => o && o.dvId !== '-');
        if (!chon.length) { UI.toast('Chưa có phần nào được chọn để nhập.', 'bad'); return; }
        const thieu = chon.filter(o => !o.dvId), trung = chon.filter((o, i) => o.dvId && chon.findIndex(x => x.dvId === o.dvId && x.nam === o.nam) !== i);
        if (thieu.length) { UI.toast('Chưa chọn đơn vị cho ' + thieu.length + ' tệp.', 'bad'); return; }
        if (trung.length) { UI.toast('Có hai tệp cùng đơn vị, cùng năm: ' + trung.map(o => o.fname).join(', ') + '. Bỏ bớt một tệp hoặc sửa đơn vị.', 'bad'); return; }
        if (chon.some(o => !(o.nam >= 2000 && o.nam <= 2100))) { UI.toast('Năm ngân sách không hợp lệ.', 'bad'); return; }
        try {
          const xoa = await chonXoa(chon.map(o => { const old = S.all('ngansach').filter(r => r.donViId === o.dvId && +r.nam === o.nam), used = new Set(L.nsGhepDong(o.parsed.items, old).filter(Boolean).map(r => r.id)); return { dvId: o.dvId, nam: o.nam, bo: old.filter(r => !used.has(r.id)) }; }));
          if (xoa === null) return;
          await S.snapshot('Trước khi nhập biểu nhiều đơn vị');
          let n = 0; for (const o of chon) n += await luuBieu(o.parsed, o.dvId, o.nam, o.ngay, xoa, o.fname, o.vb);
          A.vs.nsSel = Object.assign(A.vs.nsSel || {}, { dv: '', tab: 'dv' });
          a.close(true); UI.toast('Đã nhập ' + chon.length + ' biểu, ' + n + ' dòng dự toán.', 'ok'); A.render();
        } catch (er) { UI.fail(er); }
      } }]
    });
    // Mục 1: cột "So với số đang có" — tính lại khi đổi đơn vị, năm, ngày
    const fm = U.fmtMoney, chenh = v => (v > 0 ? '+' : '') + fm(v);
    const veSS = tr => {
      const o = ds[+tr.dataset.i], cell = $('[data-ss]', tr); if (!cell || o.loi) return;
      const dvId = $('[data-dv]', tr).value, nam = +$('[data-nam]', tr).value, ngay = $('[data-ngay]', tr).value;
      if (!dvId || dvId === '-' || dvId === '+') { cell.innerHTML = '<span class="muted">—</span>'; return; }
      const c = L.nsSoSanhBieu(o.parsed, dvId, nam);
      if (!c.coCu) { cell.innerHTML = '<span class="small">Chưa có số năm ' + nam + ': nhập mới ' + o.parsed.items.length + ' dòng.</span>'; return; }
      const dT = c.tongMoi - c.tongCu, dG = c.gnMoi - c.gnCu, trung = c.ngayCu && ngay && c.ngayCu === ngay;
      const kq = !c.moi.length && !c.bo.length && !c.doi.length ? '<b style="color:var(--ok-fg)">Không thay đổi</b>' :
        [Math.abs(dT) > 0.5 ? 'Được sử dụng ' + chenh(dT) : '', Math.abs(dG) > 0.5 ? 'Giải ngân ' + chenh(dG) : '', c.moi.length ? c.moi.length + ' dòng mới' : '', c.bo.length ? c.bo.length + ' dòng không còn' : '', c.doi.length ? c.doi.length + ' dòng đổi số' : ''].filter(Boolean).join(' · ');
      const ct = c.moi.map(x => '<div>+ Mới: ' + e(U.trunc((x.stt ? x.stt + ' ' : '') + x.noiDung, 80)) + ' — ' + fm(L.nsTong(x)) + '</div>').concat(c.doi.map(d => '<div>~ ' + e(U.trunc((d.it.stt ? d.it.stt + ' ' : '') + d.it.noiDung, 70)) + ': ' + d.ds.map(k => k.ten + ' ' + fm(k.cu) + ' → ' + fm(k.moi)).join('; ') + '</div>'), c.bo.map(r => '<div>− Không còn: ' + e(U.trunc((r.stt ? r.stt + ' ' : '') + r.noiDung, 80)) + '</div>'));
      cell.innerHTML = '<div class="small">' + kq + '</div>' + (ct.length ? '<details class="t2"><summary>Xem ' + ct.length + ' thay đổi</summary>' + ct.slice(0, 60).join('') + (ct.length > 60 ? '<div>… và ' + (ct.length - 60) + ' thay đổi khác</div>' : '') + '</details>' : '') +
        (c.cn ? '<div class="t2"' + (c.cn.trung ? ' style="color:var(--warn-fg)"' : '') + '>Dòng chuyển nguồn đã lập: ' + c.cn.ghep.length + '/' + c.cn.cn.length + ' khớp biểu' + (c.cn.chua.length ? '; ' + c.cn.chua.length + ' dòng chưa khớp (' + fm(c.cn.tongChua) + ')' + (c.cn.trung ? ' — biểu đã có ' + fm(c.cn.tongBieu) + ' chuyển nguồn, kiểm tra tránh tính trùng' : '') : '') + '.</div>' : '') +
        (trung ? '<div class="t2" style="color:var(--warn-fg)">Ngày số liệu giải ngân trùng lần nhập trước (' + U.fmtDate(c.ngayCu) + ')' + (Math.abs(dG) < 0.5 ? ': số giải ngân không đổi' : '') + '.</div>' : c.ngayCu ? '<div class="t2">Lần trước: số liệu đến ' + U.fmtDate(c.ngayCu) + '</div>' : '');
    };
    $$('tr[data-i]', m.body).forEach(tr => { veSS(tr); ['[data-nam]', '[data-ngay]'].forEach(s => { const el = $(s, tr); if (el) el.addEventListener('change', () => veSS(tr)); }); });
    // Phần không khớp đơn vị nào (vd. "Nguồn viện trợ không hoàn lại"): tạo đơn vị theo dõi mới, tên sửa được; tên trên biểu lưu làm tên viết tắt để lần sau tự nhận
    UI.on(m.body, 'change', '[data-dv]', async sel => {
      const tr = sel.closest('tr'), o = ds[+tr.dataset.i];
      if (sel.value !== '+') { veSS(tr); return; }
      const goiY = String(o.dvBieu || '').toLowerCase().replace(/^./, c => c.toUpperCase());
      const ten = await new Promise(res => { let xong = false; const mm = UI.modal({ title: 'Thêm đơn vị theo dõi', size: 'sm', onClose: () => { if (!xong) res(null); },
        body: '<div class="fld"><label for="dvm_t">Tên đơn vị, nguồn theo dõi</label><input class="inp" id="dvm_t" value="' + e(goiY) + '"><div class="help">Sửa tên tùy ý (ví dụ "Nguồn viện trợ không hoàn lại — Ban QLDA …"). Lần nhập sau, mục "' + e(o.dvBieu || '') + '" trên biểu tự nhận đơn vị này. Đổi tên sau ở danh mục đơn vị hoặc nút "Sửa tên" tại thẻ Theo đơn vị.</div></div>',
        buttons: [{ label: 'Hủy', on: a => a.close() }, { label: 'Thêm', cls: 'primary', on: a => { const v = $('#dvm_t', mm.body).value.trim(); if (!v) { UI.toast('Nhập tên đơn vị.', 'bad'); return; } xong = true; a.close(true); res(v); } }] }); });
      if (!ten) { sel.value = ''; veSS(tr); return; }
      try {
        const d = await S.save('donvi', { ten, tenTat: o.dvBieu && U.norm(o.dvBieu) !== U.norm(ten) ? goiY : '', loai: 'dutoan', ghiChu: 'Tạo khi nhập biểu' + (o.dvBieu ? ' (mục trên biểu: ' + o.dvBieu + ')' : '') });
        dvs.push(d);
        $$('[data-dv]', m.body).forEach(s => { const op = document.createElement('option'); op.value = d.id; op.textContent = d.ten; s.appendChild(op); });
        sel.value = d.id; veSS(tr); UI.toast('Đã thêm đơn vị "' + ten + '".', 'ok');
      } catch (er) { UI.fail(er); sel.value = ''; }
    });
    return m;
  }

  // Chuyển toàn bộ dòng dự toán một năm của đơn vị sang đơn vị khác (sửa trường hợp nhập biểu nhầm đơn vị)
  function chuyenDonVi(tuId, y) {
    const rs = S.all('ngansach').filter(r => r.donViId === tuId && +r.nam === y), ds = L.dvDuToan().filter(d => d.id !== tuId && !L.laPhong(d));
    if (!rs.length) return;
    const m = UI.modal({ title: 'Chuyển dự toán sang đơn vị khác', sub: Sc.refName('donvi', tuId) + ' · năm ' + y + ' · ' + rs.length + ' dòng', size: 'sm',
      body: '<p class="small soft">Dùng khi nhập biểu nhầm đơn vị. Các dòng giữ nguyên số tiền, lịch sử giải ngân, cán bộ theo dõi; chỉ đổi đơn vị dự toán. Đơn vị nhận đã có dự toán năm này thì các dòng được thêm vào, không thay dòng cũ.</p><div class="fld"><label for="cdv_den">Chuyển sang</label><select class="sel" id="cdv_den"><option value="">— Chọn đơn vị —</option>' + ds.map(d => '<option value="' + d.id + '">' + e(d.ten) + '</option>').join('') + '</select></div>',
      buttons: [{ label: 'Hủy', on: a => a.close() }, 'sp', { label: 'Chuyển', cls: 'primary', icon: 'check', on: async a => {
        const den = $('#cdv_den', m.body).value; if (!den) { UI.toast('Chọn đơn vị nhận.', 'bad'); return; }
        try {
          await S.snapshot('Trước khi chuyển dự toán năm ' + y + ' của ' + Sc.refName('donvi', tuId));
          await S.saveMany(rs.map(r => ({ c: 'ngansach', rec: { id: r.id, donViId: den, chuyenTu: tuId } })), { note: 'Chuyển ' + rs.length + ' dòng dự toán năm ' + y + ' từ ' + Sc.refName('donvi', tuId) + ' sang ' + Sc.refName('donvi', den) });
          a.close(); UI.toast('Đã chuyển ' + rs.length + ' dòng sang ' + Sc.refName('donvi', den) + '.', 'ok'); A.render();
        } catch (er) { UI.fail(er); }
      } }]
    });
  }

  // Sổ nhận biểu: mỗi lần nhập biểu đơn vị gửi về là một kỳ; lọc theo đơn vị
  function soNhanBieu(y, Sel, dvs) {
    const ds = L.nsKyBieu(y, Sel.skDv || null), ten = id => (S.get('donvi', id) || {}).ten || '(không rõ đơn vị)';
    return '<div class="card mt"><div class="card-h" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div class="grow"><h3>Sổ nhận biểu giải ngân</h3><div class="sub">Mỗi lần nhập biểu đơn vị gửi về là một kỳ. Lũy kế tính lại từ lịch sử từng dòng; tỷ lệ so với kinh phí được sử dụng hiện tại.</div></div>' +
      '<select class="sel" data-sk-dv aria-label="Lọc sổ nhận biểu theo đơn vị" style="max-width:280px"><option value="">Tất cả đơn vị</option>' + dvs.map(d => '<option value="' + d.id + '"' + (d.id === Sel.skDv ? ' selected' : '') + '>' + e(d.ten) + '</option>').join('') + '</select></div>' +
      (ds.length ? '<div class="tbl-wrap" style="max-height:52vh;overflow:auto"><table class="tbl"><thead><tr><th>Số liệu đến ngày</th><th>Đơn vị</th><th>Văn bản, tệp</th><th class="num">Lũy kế giải ngân</th><th class="num">Tăng so với kỳ trước</th><th style="min-width:120px">Tỷ lệ</th><th>Người nhập</th></tr></thead><tbody>' +
        ds.map(k => '<tr><td class="nowrap">' + U.fmtDate(k.ngay) + '</td><td>' + e(ten(k.dvId)) + '</td><td class="small wrap">' + (k.vb ? '<b>' + e(k.vb) + '</b>' : '') + (k.tep ? '<div class="t2">' + e(k.tep) + '</div>' : (k.vb ? '' : '<span class="muted">—</span>')) + '</td><td class="num">' + U.fmtMoney(k.gn) + '</td><td class="num">' + (k.tang === null ? '<span class="muted">Kỳ đầu</span>' : (k.tang >= 0 ? '+' : '') + U.fmtMoney(k.tang)) + '</td><td>' + UI.pbar(k.ty || 0) + '</td><td class="small">' + e(k.by || '') + '</td></tr>').join('') + '</tbody></table></div>'
        : '<div class="card-b">' + UI.empty('Chưa có kỳ nhận biểu' + (Sel.skDv ? ' của đơn vị này' : ''), 'Bấm "Cập nhật biểu" ở dòng đơn vị, hoặc "Nhập biểu nhiều đơn vị", mỗi khi đơn vị gửi biểu về.') + '</div>') + '</div>';
  }

  // Tình hình gửi biểu của các đơn vị: kỳ số liệu mới nhất toàn ngành và đơn vị chưa gửi kỳ đó
  A.nsGuiBieu = y => {
    const rs = S.all('ngansach').filter(r => +r.nam === y), ky = rs.map(r => r.ngayGN || r.bieuNgay).filter(U.isISO).sort().pop() || '';
    return { ky, ds: L.dvDuToan().map(d => { const mine = rs.filter(r => r.donViId === d.id), ngay = mine.map(r => r.ngayGN || r.bieuNgay).filter(U.isISO).sort().pop() || ''; return { d, n: mine.length, ngay, chua: !mine.length || (ky && ngay < ky) }; }) };
  };
  A.importNhieu = importNhieu;
  A.nsXuatToanNganh = y => {
    const rows = L.nsByDonVi(y); if (!rows.length) { UI.toast('Chưa có dữ liệu năm ' + y + '.', 'bad'); return; }
    const gb = A.nsGuiBieu(y), cols = NS_COLS;
    const hd = ['TT', 'Đơn vị, nội dung'].concat(cols.map(c => c[1])).concat(['Tỷ lệ giải ngân %', 'Số liệu đến ngày']);
    const th = [['BÁO CÁO TỔNG HỢP TÌNH HÌNH GIẢI NGÂN THANH TOÁN NSNN NĂM ' + y + ' — TOÀN NGÀNH'], [A.cfg('coQuan').toUpperCase()], ['ĐVT: Đồng'], hd];
    rows.forEach((x, i) => th.push([i + 1, x.dv.ten].concat(cols.map(c => x.total[c[0]] || 0)).concat([x.total.tyLe === null ? '' : Math.round(x.total.tyLe * 100) / 100, U.fmtDate((gb.ds.find(o => o.d.id === x.dv.id) || {}).ngay)])));
    const T = {}; cols.forEach(c => { T[c[0]] = U.sum(rows, x => x.total[c[0]]); });
    th.push(['', 'CỘNG TOÀN NGÀNH'].concat(cols.map(c => T[c[0]])).concat([Math.round((U.pct(T.giaiNgan, T.tong) || 0) * 100) / 100, '']));
    const chua = gb.ds.filter(o => o.chua); if (chua.length) { th.push([]); th.push(['', 'Đơn vị chưa gửi biểu' + (gb.ky ? ' kỳ số liệu đến ' + U.fmtDate(gb.ky) : '') + ':']); chua.forEach(o => th.push(['', o.d.ten + (o.ngay ? ' (số liệu gần nhất đến ' + U.fmtDate(o.ngay) + ')' : ' (chưa có số liệu năm ' + y + ')')])); }
    const ct = [['CHI TIẾT THEO ĐƠN VỊ — NĂM ' + y], [], hd];
    rows.forEach(x => {
      const tree = L.nsTree(y, x.dv.id); ct.push(['', x.dv.ten.toUpperCase()].concat(cols.map(c => x.total[c[0]] || 0)).concat([x.total.tyLe === null ? '' : Math.round(x.total.tyLe * 100) / 100, '']));
      tree.flat.forEach(n => ct.push([n.r.stt || '', '  '.repeat(n.level + 1) + n.r.noiDung].concat(cols.map(c => n.sum[c[0]] || 0)).concat([n.sum.tyLe === null ? '' : Math.round(n.sum.tyLe * 100) / 100, U.fmtDate(n.r.ngayGN)])));
    });
    const w = [6, 60].concat(cols.map(() => 17)).concat([10, 14]);
    UI.xlsx('giai-ngan-toan-nganh-' + y + '-' + UI.stamp() + '.xlsx', [{ name: 'Tong hop ' + y, aoa: th, widths: w }, { name: 'Chi tiet don vi', aoa: ct, widths: w }]);
    UI.toast('Đã xuất báo cáo toàn ngành ' + rows.length + ' đơn vị.', 'ok');
  };

  /* Rà soát dòng có dấu ⚠: tìm dòng còn sót của lần nhập biểu trước, dòng tổng lệch; xóa dòng sót hoặc chấp nhận số tính từ dòng chi tiết */
  function raSoatLech(y, dv) {
    const rs = L.nsRaSoat(y, dv || null), fs = U.fmtMoney;
    const body = '<p class="soft">Dấu ⚠ xuất hiện khi số trên dòng tổng (đọc từ biểu Excel) khác tổng các dòng chi tiết đang có trên phần mềm.</p>' +
      (rs.sot.length ? '<div class="card mb"><div class="card-h"><h3>1. Dòng còn sót từ lần nhập biểu trước (' + rs.sot.length + ' dòng)</h3><div class="sub">Không có trên biểu nhập gần nhất ' + rs.dvs.map(x => '(' + e(x.ten) + ': ngày ' + U.fmtDate(x.moi) + ')').join(', ') + ' nhưng vẫn nằm dưới các dòng tổng của biểu mới → làm lệch số tổng. Đây là nguyên nhân chính.</div></div><div class="card-b"><div class="tbl-wrap" style="max-height:260px;overflow:auto"><table class="tbl"><thead><tr><th>TT</th><th>Nội dung</th><th>Thuộc dòng</th><th class="num">Tổng được sử dụng</th><th class="num">Đã giải ngân</th><th>Biểu ngày</th></tr></thead><tbody>' +
        rs.sot.map(x => '<tr><td>' + e(x.r.stt || '') + '</td><td class="wrap">' + e(U.trunc(x.r.noiDung, 90)) + '</td><td class="small wrap">' + e(U.trunc(x.cha ? (x.cha.stt ? x.cha.stt + ' ' : '') + x.cha.noiDung : '(cấp cao nhất)', 50)) + '</td><td class="num">' + fs(x.tong) + '</td><td class="num">' + fs(x.gn) + '</td><td class="small">' + U.fmtDate(x.ngay) + '</td></tr>').join('') + '</tbody></table></div><div class="gap mt"><button class="btn primary" data-xoasot>' + ic('trash', 15) + 'Xóa ' + rs.sot.length + ' dòng còn sót</button><span class="small muted">Phần mềm lưu bản chụp dữ liệu trước khi xóa (khôi phục tại Thiết lập).</span></div></div></div>' : '') +
      '<div class="card"><div class="card-h"><h3>' + (rs.sot.length ? '2. ' : '') + 'Dòng tổng lệch ' + (rs.sot.length ? 'còn lại sau khi xóa dòng sót' : '') + ' (' + rs.lechSau.length + ' dòng)</h3><div class="sub">Nếu biểu gốc cộng sai hoặc anh/chị đã sửa số dòng chi tiết trên phần mềm: chấp nhận số tổng tính từ các dòng chi tiết (bỏ đánh dấu ⚠, số gốc trên biểu vẫn ghi trong nhật ký).</div></div><div class="card-b">' +
      (rs.lechSau.length ? '<div class="tbl-wrap" style="max-height:220px;overflow:auto"><table class="tbl"><thead><tr><th>Dòng tổng</th><th>Chênh lệch (biểu → tính từ chi tiết)</th></tr></thead><tbody>' + rs.lechSau.map(x => '<tr><td class="wrap">' + e((x.r.stt ? x.r.stt + ' ' : '') + U.trunc(x.r.noiDung, 70)) + '</td><td class="small wrap">' + e(x.lech.map(l => (A.NS_COLS.find(c => c[0] === l.f) || [0, l.f])[1] + ': ' + fs(l.goc) + ' → ' + fs(l.tinh)).join('; ')) + '</td></tr>').join('') + '</tbody></table></div><div class="gap mt"><button class="btn" data-chapnhan>' + ic('check', 15) + 'Chấp nhận số tính từ dòng chi tiết</button></div>' : '<div class="note ok">' + (rs.sot.length ? 'Sau khi xóa dòng còn sót, mọi dòng tổng khớp với biểu — hết cảnh báo ⚠.' : 'Không còn dòng tổng lệch.') + '</div>') + '</div></div>';
    const m = UI.modal({ title: 'Rà soát cảnh báo ⚠ — dự toán năm ' + y, size: 'lg', body, buttons: [{ label: 'Đóng', on: x => x.close() }] });
    const xs = $('[data-xoasot]', m.body);
    if (xs) xs.onclick = async () => {
      if (!await UI.confirm({ title: 'Xóa ' + rs.sot.length + ' dòng còn sót?', msg: 'Các dòng này không có trên biểu nhập gần nhất. Lịch sử giải ngân của chúng bị xóa theo; bản chụp dữ liệu được lưu trước khi xóa.', ok: 'Xóa', danger: true })) return;
      try { await S.snapshot('Trước khi xóa dòng dự toán còn sót năm ' + y); await S.removeMany(rs.sot.map(x => ['ngansach', x.r.id]), 'Rà soát: xóa ' + rs.sot.length + ' dòng dự toán còn sót từ lần nhập biểu trước, năm ' + y); m.close(); UI.toast('Đã xóa ' + rs.sot.length + ' dòng còn sót.', 'ok'); const con = L.nsRaSoat(y, dv || null); if (con.lechSau.length) raSoatLech(y, dv); }
      catch (er) { UI.fail(er); }
    };
    const cn = $('[data-chapnhan]', m.body);
    if (cn) cn.onclick = async () => {
      if (rs.sot.length && !await UI.confirm({ title: 'Chưa xóa dòng còn sót', msg: 'Nên xóa dòng còn sót trước — phần lớn chênh lệch do chúng. Vẫn chấp nhận số tính từ dòng chi tiết cho ' + rs.lechSau.length + ' dòng?', ok: 'Vẫn chấp nhận' })) return;
      const ds = rs.sot.length ? rs.lechNay : rs.lechSau;
      try { await S.saveMany(ds.map(x => ({ c: 'ngansach', rec: { id: x.r.id, goc: null, gocBo: x.r.goc } })), { note: 'Rà soát: chấp nhận số tổng tính từ dòng chi tiết cho ' + ds.length + ' dòng (bỏ đánh dấu ⚠)' }); m.close(); UI.toast('Đã bỏ đánh dấu ⚠ cho ' + ds.length + ' dòng.', 'ok'); }
      catch (er) { UI.fail(er); }
    };
  }

  A.views.ngansach = {
    title: 'Tài chính, ngân sách', sub: 'Dự toán, phân bổ, điều chỉnh, giải ngân thanh toán và quyết toán kinh phí của các đơn vị dự toán thuộc Sở',
    render(root) {
      const y = A.year() || +U.today().slice(0, 4), Sel = A.vs.nsSel || (A.vs.nsSel = { dv: '', lv: 9, tab: 'tq' });
      const dvs = L.dvDuToan(); if (Sel.dv && !S.get('donvi', Sel.dv)) Sel.dv = '';
      const tree = L.nsTree(y, Sel.dv || null), T = tree.total, has = tree.count > 0;
      const nLech = tree.flat.filter(n => n.lech.length).length;
      const tyCM = () => { const c = L.nsTyLeCM(tree.flat.filter(n => !n.children.length)); return c.boQua ? ' · nhiệm vụ chuyên môn ' + U.fmtPct(c.ty) : ''; };
      const years = Array.from(new Set(S.all('ngansach').map(r => +r.nam))).sort();
      let h = (!A.year() ? '<div class="note mb">Đang chọn "Tất cả các năm" — dự toán luôn xem theo từng năm, nên trang này hiển thị năm ' + y + '.' + (years.length ? ' Các năm có dữ liệu: ' + years.join(', ') + '.' : '') + '</div>' : '') +
        '<div class="kpis mb"><div class="kpi" role="button" tabindex="0" title="Bấm để xem các nội dung chi tiết" data-ct="dt"><span class="k-l">Dự toán giao đầu năm ' + y + '</span><span class="k-v"><small>' + (has ? U.fmtShort(T.duToan) : '—') + '</small></span><span class="k-s">' + (has ? 'Chuyển nguồn ' + U.fmtShort(T.chuyenNguon) : '') + '</span></div><div class="kpi" role="button" tabindex="0" title="Bấm để xem các nội dung chi tiết" data-ct="dc"><span class="k-l">Điều chỉnh, bổ sung trong năm</span><span class="k-v"><small>' + (has ? U.fmtShort(T.boSung + T.dcTang - T.dcGiam - T.thuHoi) : '—') + '</small></span><span class="k-s">' + (has ? 'Bổ sung ' + U.fmtShort(T.boSung) + ' · thu hồi ' + U.fmtShort(T.thuHoi) : '') + '</span></div><div class="kpi acc" role="button" tabindex="0" title="Bấm để xem các nội dung chi tiết" data-ct="tong"><span class="k-l">Tổng kinh phí được sử dụng</span><span class="k-v"><small>' + (has ? U.fmtShort(T.tong) : '—') + '</small></span><span class="k-s">' + (has ? 'Tiết kiệm ' + U.fmtShort(T.tietKiem) : '') + '</span></div><div class="kpi ok" role="button" tabindex="0" title="Bấm để xem các nội dung chi tiết" data-ct="gn"><span class="k-l">Đã giải ngân, thanh toán</span><span class="k-v">' + (has ? U.fmtPct(T.tyLe) : '—') + '</span><span class="k-s">' + (has ? U.fmtShort(T.giaiNgan) + tyCM() : '') + '</span></div><div class="kpi warn" role="button" tabindex="0" title="Bấm để xem các nội dung chi tiết" data-ct="con"><span class="k-l">Kinh phí còn lại</span><span class="k-v"><small>' + (has ? U.fmtShort(T.conLai) : '—') + '</small></span></div><div class="kpi teal" role="button" tabindex="0" title="Bấm để xem các nội dung chi tiết" data-ct="qt"><span class="k-l">Đã quyết toán</span><span class="k-v"><small>' + (has && T.quyetToan ? U.fmtShort(T.quyetToan) : '—') + '</small></span><span class="k-s">' + (has && T.quyetToan ? U.fmtPct(U.pct(T.quyetToan, T.tong)) + ' so với được sử dụng' : 'Chưa nhập số quyết toán') + '</span></div></div>' +
        '<div class="tabs" role="tablist">' + [['tq', 'Tổng quan giải ngân'], ['cn', 'Cập nhật giải ngân'], ['ct', 'Chi tiết dự toán'], ['dv', 'Theo đơn vị'], ['nhom', 'Dự toán – thực hiện – quyết toán'], ['ss', 'So sánh các kỳ'], ['dc', 'Đối chiếu'], ['db', 'Dự báo cuối năm'], ['kb', 'Kịch bản giải ngân'], ['qd', 'Quyết định dự toán'], ['cuoinam', 'Cuối năm'], ['ls', 'Lịch sử giải ngân']].map(t => '<button role="tab" data-tab="' + t[0] + '" class="' + (Sel.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>';
      if (Sel.tab === 'ct') {
        h += '<div class="toolbar"><select class="sel" data-dv aria-label="Đơn vị dự toán"><option value="">Tất cả đơn vị</option>' + dvs.map(d => '<option value="' + d.id + '"' + (d.id === Sel.dv ? ' selected' : '') + '>' + e(d.ten) + '</option>').join('') + '</select><div class="seg" aria-label="Mức chi tiết">' + [[0, 'Cấp 1'], [1, 'Cấp 2'], [2, 'Cấp 3'], [9, 'Tất cả']].map(s => '<button data-lv="' + s[0] + '" class="' + (Sel.lv === s[0] ? 'on' : '') + '">' + s[1] + '</button>').join('') + '</div><div class="seg" aria-label="Kiểu bảng">' + [['gon', 'Gọn'], ['du', 'Đủ cột biểu']].map(s => '<button data-md="' + s[0] + '" class="' + ((Sel.md || 'gon') === s[0] ? 'on' : '') + '" title="' + (s[0] === 'gon' ? 'Vừa khung: tổng, giải ngân, còn lại, tiến độ; cơ cấu kinh phí gộp một cột' : 'Đủ 10 cột số như biểu Phụ lục II (kéo ngang để xem)') + '">' + s[1] + '</button>').join('') + '</div><div class="search" style="max-width:260px">' + ic('search', 16) + '<input class="inp" type="search" data-q placeholder="Tìm nội dung…" aria-label="Tìm nội dung"></div><span class="sp"></span><button class="btn" data-xls>' + ic('download', 16) + 'Xuất Excel</button><button class="btn" data-imp>' + ic('upload', 16) + 'Nhập biểu giải ngân</button><button class="btn primary" data-add>' + ic('plus', 16) + 'Thêm dòng dự toán</button></div>' +
          (nLech ? '<div class="note warn mb" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="grow" style="min-width:240px"><b>' + nLech + ' dòng tổng có số trên biểu Excel khác tổng các dòng chi tiết</b> (đánh dấu ⚠, rê chuột để xem chênh lệch).</span><button class="btn sm primary" data-rasoat>' + ic('check', 15) + 'Rà soát, xử lý cảnh báo</button></div>' : '') + '<div data-tree></div>';
      } else if (Sel.tab === 'dv') {
        const rows = L.nsByDonVi(y), gb = A.nsGuiBieu(y), ngayDV = id => (gb.ds.find(o => o.d.id === id) || {}).ngay || '', chua = gb.ds.filter(o => o.chua);
        h += '<div data-bn></div><div class="toolbar"><span class="small soft">Kỳ số liệu mới nhất toàn ngành: <b>' + (gb.ky ? U.fmtDate(gb.ky) : '—') + '</b> · ' + (gb.ds.length - chua.length) + '/' + gb.ds.length + ' đơn vị đã gửi</span><span class="sp"></span><button class="btn" data-tn-xls>' + ic('download', 16) + 'Xuất báo cáo toàn ngành</button><button class="btn" data-tn-pl title="Excel 2 trang: Phụ lục I tổng hợp theo nguồn và đơn vị, Phụ lục II chi tiết — cùng cột như biểu của Sở">' + ic('download', 16) + 'Xuất theo mẫu Phụ lục I, II</button><button class="btn primary" data-tn-imp>' + ic('upload', 16) + 'Nhập biểu nhiều đơn vị</button></div>';
        h += rows.length ? '<div class="grid-21"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Đơn vị dự toán</th><th>Số liệu đến ngày</th><th class="num">Dự toán đầu năm</th><th class="num">Tổng được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Còn lại</th><th class="num">Quyết toán</th><th>Tỷ lệ giải ngân</th></tr></thead><tbody>' + rows.map(x => { const nd = ngayDV(x.dv.id), cu = gb.ky && nd < gb.ky; return '<tr class="click" data-pick="' + x.dv.id + '"><td><b>' + e(x.dv.ten) + '</b><div><button class="btn sm mt" data-capnhat="' + x.dv.id + '" title="Nhập biểu mới đơn vị vừa gửi">' + ic('upload', 14) + 'Cập nhật biểu</button> <button class="btn sm" data-chuyendv="' + x.dv.id + '" title="Chuyển toàn bộ dự toán năm này sang đơn vị khác (khi nhập nhầm đơn vị)">Chuyển đơn vị</button> <button class="btn sm" data-suadv="' + x.dv.id + '" title="Sửa tên, tên viết tắt (tên trên biểu), thứ tự trên báo cáo">Sửa tên</button></div></td><td class="nowrap">' + (nd ? U.fmtDate(nd) : '—') + (cu ? ' <span class="chip plain quahan">Chưa gửi kỳ mới</span>' : '') + '</td><td class="num">' + U.fmtMoney(x.total.duToan) + '</td><td class="num">' + U.fmtMoney(x.total.tong) + '</td><td class="num">' + U.fmtMoney(x.total.giaiNgan) + '</td><td class="num">' + U.fmtMoney(x.total.conLai) + '</td><td class="num">' + U.fmtMoney(x.total.quyetToan) + '</td><td style="min-width:130px">' + UI.pbar(x.total.tyLe || 0) + '</td></tr>'; }).join('') + '</tbody><tfoot><tr><td>Toàn ngành (' + rows.length + ' đơn vị có dữ liệu)</td><td></td><td class="num">' + U.fmtMoney(U.sum(rows, x => x.total.duToan)) + '</td><td class="num">' + U.fmtMoney(U.sum(rows, x => x.total.tong)) + '</td><td class="num">' + U.fmtMoney(U.sum(rows, x => x.total.giaiNgan)) + '</td><td class="num">' + U.fmtMoney(U.sum(rows, x => x.total.conLai)) + '</td><td class="num">' + U.fmtMoney(U.sum(rows, x => x.total.quyetToan)) + '</td><td>' + U.fmtPct(U.pct(U.sum(rows, x => x.total.giaiNgan), U.sum(rows, x => x.total.tong))) + '</td></tr></tfoot></table></div>' +
          '<div class="card"><div class="card-h"><h3>Đơn vị chưa gửi biểu (' + chua.length + ')</h3><div class="sub">' + (gb.ky ? 'So với kỳ số liệu đến ' + U.fmtDate(gb.ky) : 'Năm ' + y) + '</div></div><div class="card-b">' + (chua.map(o => '<div class="small" style="padding:3px 0;display:flex;gap:8px;align-items:center"><div class="grow"><b>' + e(o.d.ten) + '</b><div class="t2">' + (o.ngay ? 'Số liệu gần nhất đến ' + U.fmtDate(o.ngay) : 'Chưa có số liệu năm ' + y) + '</div></div><button class="btn sm" data-capnhat="' + o.d.id + '">' + ic('upload', 14) + 'Nhập biểu</button></div>').join('') || '<div class="note ok">Mọi đơn vị đã gửi biểu kỳ này.</div>') + '</div></div></div>' : '<div class="card">' + UI.empty('Chưa có dự toán năm ' + y, 'Bấm "Nhập biểu nhiều đơn vị" và chọn cùng lúc các tệp Phụ lục II do Văn phòng Sở, chi cục, trung tâm gửi về.') + '</div>';
        h += soNhanBieu(y, Sel, dvs);
      } else if (Sel.tab === 'nhom') {
        const g = L.nsByNhom(y), ty = v => U.fmtNum(v / 1e9, v >= 1e10 ? 0 : 1);
        h += g.length ? '<div class="grid2"><div class="card"><div class="card-h"><h3>So sánh dự toán, thực hiện, quyết toán</h3><div class="sub">Tỷ đồng — theo nhóm kinh phí, năm ' + y + '</div></div><div class="card-b">' + UI.bars({ cats: g.map(x => U.trunc(x.k.replace('Kinh phí ', ''), 22)), fmt: ty, labels: true, series: [{ name: 'Được sử dụng', color: 'var(--violet)', vals: g.map(x => x.tong) }, { name: 'Đã giải ngân', color: 'var(--accent)', vals: g.map(x => x.giaiNgan) }, { name: 'Quyết toán', color: 'var(--teal)', vals: g.map(x => x.quyetToan) }] }) + '</div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nhóm kinh phí</th><th class="num">Dự toán đầu năm</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Quyết toán</th><th class="num">Giải ngân − quyết toán</th></tr></thead><tbody>' + g.map(x => '<tr><td>' + e(x.k) + '</td><td class="num">' + U.fmtMoney(x.duToan) + '</td><td class="num">' + U.fmtMoney(x.tong) + '</td><td class="num">' + U.fmtMoney(x.giaiNgan) + '</td><td class="num">' + U.fmtMoney(x.quyetToan) + '</td><td class="num">' + (x.quyetToan ? U.fmtMoney(x.giaiNgan - x.quyetToan) : '—') + '</td></tr>').join('') + '</tbody><tfoot><tr><td>Cộng</td><td class="num">' + U.fmtMoney(U.sum(g, x => x.duToan)) + '</td><td class="num">' + U.fmtMoney(U.sum(g, x => x.tong)) + '</td><td class="num">' + U.fmtMoney(U.sum(g, x => x.giaiNgan)) + '</td><td class="num">' + U.fmtMoney(U.sum(g, x => x.quyetToan)) + '</td><td></td></tr></tfoot></table></div></div><div class="note mt">Nhóm kinh phí lấy theo trường "Nhóm kinh phí" của dòng hoặc của dòng cấp trên gần nhất. Dòng chưa phân nhóm được gộp vào "(chưa phân nhóm)".</div>' : '<div class="card">' + UI.empty('Chưa có dự toán năm ' + y, '') + '</div>';
        h += A.nsBangMa(y, Sel.dv || null);
      } else h += '<div data-gn></div>';
      root.innerHTML = h;
      // Thẻ số liệu đầu trang: bấm để xem các dòng chi tiết tạo nên con số (cùng phạm vi đơn vị đang chọn)
      { const lv = tree.flat.filter(n => !n.children.length), S_ = k => n => n.sum[k], pv = (Sel.dv ? Sc.refName('donvi', Sel.dv) : 'Tất cả đơn vị') + ' · năm ' + y;
        const cT = ['Được sử dụng', S_('tong'), 'money', 1], cG = ['Đã giải ngân', S_('giaiNgan'), 'money', 1], cY = ['Tỷ lệ', n => n.sum.tyLe, 'pct'], tyL = l => U.pct(U.sum(l, S_('giaiNgan')), U.sum(l, S_('tong')));
        const ct = (title, list, cols, sortCol) => () => A.nsChiTiet({ title, sub: pv, nodes: list, cols, sortCol, tyLe: tyL });
        A.nsGanThe($('.kpis', root), {
          dt: ct('Dự toán giao đầu năm và chuyển nguồn', lv.filter(n => n.sum.duToan || n.sum.chuyenNguon), [['Chuyển nguồn', S_('chuyenNguon'), 'money', 1], ['Dự toán đầu năm', S_('duToan'), 'money', 1], ['Quyết định', n => n.r.quyetDinh || '', 'text']]),
          dc: ct('Điều chỉnh, bổ sung, thu hồi trong năm', lv.filter(n => n.sum.boSung || n.sum.dcTang || n.sum.dcGiam || n.sum.thuHoi), [['Bổ sung', S_('boSung'), 'money', 1], ['Điều chỉnh tăng', S_('dcTang'), 'money', 1], ['Điều chỉnh giảm', S_('dcGiam'), 'money', 1], ['Thu hồi', S_('thuHoi'), 'money', 1], ['Quyết định', n => [n.r.quyetDinh, n.r.qdThuHoi].filter(Boolean).join('; '), 'text']]),
          tong: ct('Tổng kinh phí được sử dụng', lv.filter(n => n.sum.tong), [['Chuyển nguồn', S_('chuyenNguon'), 'money', 1], ['Dự toán đầu năm', S_('duToan'), 'money', 1], ['Bổ sung, điều chỉnh, thu hồi', n => n.sum.boSung + n.sum.dcTang - n.sum.dcGiam - n.sum.thuHoi, 'money', 1], ['Tiết kiệm', S_('tietKiem'), 'money', 1], cT]),
          gn: ct('Đã giải ngân, thanh toán', lv.filter(n => n.sum.giaiNgan), [cT, cG, cY, ['Ngày số liệu', n => n.r.ngayGN, 'date']], 1),
          con: ct('Kinh phí còn lại', lv.filter(n => n.sum.conLai > 0.5), [cT, cG, ['Còn lại', S_('conLai'), 'money', 1], cY], 2),
          qt: ct('Đã quyết toán', lv.filter(n => n.sum.quyetToan), [cT, cG, ['Quyết toán', S_('quyetToan'), 'money', 1]], 2)
        }); }
      $$('[data-tab]', root).forEach(b => b.onclick = () => { Sel.tab = b.dataset.tab; A.render(); });
      $$('[data-pick]', root).forEach(tr => tr.onclick = () => { Sel.dv = tr.dataset.pick; Sel.tab = 'ct'; A.render(); });
      if ($('[data-tn-imp]', root)) $('[data-tn-imp]', root).onclick = () => importNhieu();
      if ($('[data-bn]', root) && A.bnVe) A.bnVe($('[data-bn]', root), y);
      $$('[data-capnhat]', root).forEach(b => b.onclick = ev => { ev.stopPropagation(); importNhieu({ dvId: b.dataset.capnhat }); });
      $$('[data-chuyendv]', root).forEach(b => b.onclick = ev => { ev.stopPropagation(); chuyenDonVi(b.dataset.chuyendv, y); });
      $$('[data-suadv]', root).forEach(b => b.onclick = ev => { ev.stopPropagation(); const d = S.get('donvi', b.dataset.suadv); if (d) UI.form({ coll: 'donvi', rec: d, onSaved: () => A.render() }); });
      if ($('[data-sk-dv]', root)) $('[data-sk-dv]', root).onchange = ev => { Sel.skDv = ev.target.value; A.render(); };
      if ($('[data-tn-xls]', root)) $('[data-tn-xls]', root).onclick = () => A.nsXuatToanNganh(y);
      if ($('[data-tn-pl]', root)) $('[data-tn-pl]', root).onclick = () => A.nsXuatMauPLHoi(y);
      if ($('[data-gn]', root)) { A.gnPane(Sel.tab, $('[data-gn]', root), y, Sel, { importBudget }); return; }
      if (Sel.tab !== 'ct') return;
      const box = $('[data-tree]', root);
      const draw = q => {
        if (!has) { box.innerHTML = '<div class="card">' + UI.empty('Chưa có dự toán năm ' + y + (Sel.dv ? ' của đơn vị này' : ''), 'Cách nhanh nhất: bấm "Nhập biểu giải ngân" và chọn tệp Excel theo dõi giải ngân Phòng đang dùng. Phần mềm không tạo sẵn số liệu tài chính.') + '</div>'; return; }
        const nq = U.norm(q || ''); let list = tree.flat.filter(n => n.level <= Sel.lv);
        if (nq) list = tree.flat.filter(n => U.norm(n.r.stt + ' ' + n.r.noiDung + ' ' + (n.r.quyetDinh || '') + ' ' + (n.r.tienDo || '')).includes(nq));
        const multi = !Sel.dv, lkM = L.nsLKMap();
        if ((Sel.md || 'gon') === 'gon') {
          // Kiểu gọn: vừa khung, đọc nhanh — cơ cấu kinh phí gộp một cột, màu tiến độ so với mục tiêu tháng (hoặc tỷ lệ thời gian)
          const gq = L.giaiNgan(y, { dv: Sel.dv }), chuan = gq.mt.tuDat ? gq.mtNay : gq.tyLeTG, ng = A.nguong('gnLech');
          const mau = t => t === null ? '' : t >= 99.5 ? 'xong' : t >= chuan ? 'dat' : t >= chuan - ng ? 'cham' : 'rat';
          const fs = v => U.fmtShort(v), coCau = x => {
            const p = [];
            if (x.chuyenNguon) p.push(['CN', 'KP chuyển nguồn năm trước sang', fs(x.chuyenNguon)]);
            if (x.duToan) p.push(['DT', 'Dự toán giao đầu năm', fs(x.duToan)]);
            if (x.boSung) p.push(['BS', 'KP bổ sung trong năm', fs(x.boSung)]);
            if (x.dcTang || x.dcGiam) p.push(['ĐC', 'Điều chỉnh tăng / giảm', (x.dcTang ? '+' + fs(x.dcTang) : '') + (x.dcTang && x.dcGiam ? ' ' : '') + (x.dcGiam ? '−' + fs(x.dcGiam) : '')]);
            if (x.thuHoi) p.push(['TH', 'KP thu hồi trong năm', '−' + fs(x.thuHoi)]);
            if (x.tietKiem) p.push(['TK', 'Chỉ tiêu tiết kiệm', '−' + fs(x.tietKiem)]);
            return p.map(c => '<span class="cc" title="' + c[1] + '"><i>' + c[0] + '</i> ' + c[2] + '</span>').join('');
          };
          box.innerHTML = '<div class="gn-legend small"><span class="muted">Cơ cấu: CN chuyển nguồn · DT dự toán đầu năm · BS bổ sung · ĐC điều chỉnh · TH thu hồi · TK tiết kiệm</span></div><div class="gn-legend small"><span><i class="d dat"></i>Đạt mục tiêu (' + U.fmtPct(chuan, 0) + (gq.mt.tuDat ? ', mục tiêu tháng' : ', tỷ lệ thời gian') + ')</span><span><i class="d cham"></i>Chậm dưới ' + ng + ' điểm</span><span><i class="d rat"></i>Chậm từ ' + ng + ' điểm</span><span><i class="d xong"></i>Đã giải ngân hết</span><span class="muted">· Bấm dòng để xem chi tiết, lịch sử, gói thầu dùng nguồn</span></div>' +
            '<div class="tbl-wrap" style="max-height:74vh;overflow:auto"><table class="tbl ns-gon"><thead><tr><th style="width:52px">TT</th><th>Nội dung</th><th>Cơ cấu kinh phí</th><th class="num">Tổng được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Còn lại</th><th style="width:150px">Tiến độ</th></tr></thead><tbody>' +
            list.map(n => { const t = n.sum.tong > 0 ? (n.sum.tyLe || 0) : null, qdTH = !n.children.length && NhacViec.daQDThuHoi(n.r), ghi = [n.r.ghiChuBieu, n.r.tienDo].filter(Boolean).join(' · ');
              return '<tr class="click lv' + Math.min(n.level, 3) + '" data-id="' + n.r.id + '" tabindex="0"><td class="nowrap">' + e(n.r.stt || '') + '</td><td class="wrap" style="padding-left:' + (10 + (nq ? 0 : n.level) * 14) + 'px"><div class="t1">' + e(n.r.noiDung) + (multi && n.level === 0 ? ' <span class="tag">' + e(Sc.refName('donvi', n.r.donViId)) + '</span>' : '') + (qdTH ? ' <span class="chip plain tamdung" title="' + e(n.r.qdThuHoi ? 'QĐ ' + n.r.qdThuHoi + (n.r.qdThuHoiNgay ? ' ngày ' + U.fmtDate(n.r.qdThuHoiNgay) : '') : 'Theo ghi chú') + '">Đã có QĐ thu hồi</span>' : '') + (n.lech.length ? ' <span class="lech" title="' + e('Số trên biểu Excel khác tổng các dòng con — ' + n.lech.map(l => (NS_COLS.find(c => c[0] === l.f) || [0, l.f])[1] + ': biểu ' + U.fmtMoney(l.goc) + ', tính ' + U.fmtMoney(l.tinh)).join('; ')) + '">⚠</span>' : '') + '</div>' + (ghi || n.r.canBoId ? '<div class="t2">' + e(U.trunc(ghi, 140)) + (n.r.canBoId ? (ghi ? ' · ' : '') + e(Sc.refName('canbo', n.r.canBoId)) : '') + '</div>' : '') + A.nsLKTag(n.r.id, lkM) + '</td>' +
                '<td class="cc-col">' + coCau(n.sum) + '</td><td class="num"><b>' + U.fmtMoney(n.sum.tong) + '</b></td><td class="num">' + (n.sum.giaiNgan ? U.fmtMoney(n.sum.giaiNgan) : '<span class="muted">0</span>') + '</td><td class="num">' + U.fmtMoney(n.sum.conLai) + '</td><td>' + (t === null ? '<span class="muted small">—</span>' : '<div class="tdo ' + (qdTH && t < 99.5 ? 'th' : mau(t)) + '"><span class="b"><i style="width:' + Math.min(100, t) + '%"></i><em style="left:' + Math.min(100, chuan) + '%" title="Mục tiêu ' + U.fmtPct(chuan, 0) + '"></em></span><b>' + U.fmtPct(t, t % 1 ? 1 : 0) + '</b></div>') + '</td></tr>'; }).join('') +
            '</tbody>' + (nq ? '' : '<tfoot><tr><td></td><td>TỔNG CỘNG</td><td class="cc-col">' + coCau(T) + '</td><td class="num">' + U.fmtMoney(T.tong) + '</td><td class="num">' + U.fmtMoney(T.giaiNgan) + '</td><td class="num">' + U.fmtMoney(T.conLai) + '</td><td>' + U.fmtPct(T.tyLe) + '</td></tr></tfoot>') + '</table></div><div class="pager"><span>' + list.length + ' / ' + tree.flat.length + ' dòng</span></div>';
        } else {
          box.innerHTML = '<div class="tbl-wrap" style="max-height:74vh;overflow:auto"><table class="tbl"><thead><tr><th>TT</th><th>Nội dung</th>' + NS_COLS.map(c => '<th class="num">' + c[1] + '</th>').join('') + '<th>Tỷ lệ giải ngân</th><th>Ghi chú, theo dõi</th></tr></thead><tbody>' +
          list.map(n => '<tr class="click lv' + Math.min(n.level, 3) + '" data-id="' + n.r.id + '" tabindex="0"><td class="nowrap">' + e(n.r.stt || '') + '</td><td class="wrap" style="min-width:300px;padding-left:' + (12 + (nq ? 0 : n.level) * 16) + 'px">' + e(n.r.noiDung) + (multi && n.level === 0 ? ' <span class="tag">' + e(Sc.refName('donvi', n.r.donViId)) + '</span>' : '') + (n.lech.length ? ' <span class="lech" title="' + e('Số trên biểu Excel khác tổng các dòng con — ' + n.lech.map(l => (NS_COLS.find(c => c[0] === l.f) || [0, l.f])[1] + ': biểu ' + U.fmtMoney(l.goc) + ', tính ' + U.fmtMoney(l.tinh)).join('; ')) + '">⚠</span>' : '') + '</td>' + NS_COLS.map(c => '<td class="num">' + (n.sum[c[0]] ? U.fmtMoney(n.sum[c[0]]) : '<span class="muted">0</span>') + '</td>').join('') + '<td style="min-width:110px">' + (n.sum.tong > 0 ? UI.pbar(n.sum.tyLe || 0) : '') + '</td><td class="small" style="min-width:180px;max-width:280px">' + e(U.trunc([n.r.ghiChuBieu, n.r.tienDo].filter(Boolean).join(' · '), 110)) + (n.r.canBoId ? '<div class="t2">' + e(Sc.refName('canbo', n.r.canBoId)) + '</div>' : '') + A.nsLKTag(n.r.id, lkM) + '</td></tr>').join('') +
          '</tbody>' + (nq ? '' : '<tfoot><tr><td></td><td>TỔNG CỘNG</td>' + NS_COLS.map(c => '<td class="num">' + U.fmtMoney(T[c[0]]) + '</td>').join('') + '<td>' + U.fmtPct(T.tyLe) + '</td><td></td></tr></tfoot>') + '</table></div><div class="pager"><span>' + list.length + ' / ' + tree.flat.length + ' dòng</span></div>';
        }
        $$('tr[data-id]', box).forEach(tr => { tr.onclick = () => A.open('ngansach', tr.dataset.id); tr.onkeydown = x => { if (x.key === 'Enter') A.open('ngansach', tr.dataset.id); }; });
      };
      draw('');
      $('[data-dv]', root).onchange = x => { Sel.dv = x.target.value; A.render(); };
      $$('[data-md]', root).forEach(b => b.onclick = () => { Sel.md = b.dataset.md; $$('[data-md]', root).forEach(x => x.classList.toggle('on', x === b)); draw($('[data-q]', root).value); });
      $$('[data-lv]', root).forEach(b => b.onclick = () => { Sel.lv = +b.dataset.lv; $$('[data-lv]', root).forEach(x => x.classList.toggle('on', x === b)); draw($('[data-q]', root).value); });
      $('[data-q]', root).addEventListener('input', U.debounce(x => draw(x.target.value), 160));
      $('[data-add]', root).onclick = () => UI.form({ coll: 'ngansach', rec: { nam: y, donViId: Sel.dv || (dvs[0] || {}).id || '' } });
      $('[data-imp]', root).onclick = importBudget;
      if ($('[data-rasoat]', root)) $('[data-rasoat]', root).onclick = () => raSoatLech(y, Sel.dv);
      $('[data-xls]', root).onclick = () => {
        if (!has) { UI.toast('Chưa có dữ liệu để xuất.', 'bad'); return; }
        const ngayGN = tree.flat.map(n => n.r.ngayGN).filter(U.isISO).sort().pop();
        const hd = ['TT', 'Nội dung'].concat(NS_COLS.map(c => c[0] === 'giaiNgan' && ngayGN ? 'Kinh phí đã giải ngân đến ' + U.fmtDate(ngayGN) : c[0] === 'chuyenNguon' ? 'KP chuyển nguồn năm ' + (y - 1) + ' sang năm ' + y : c[0] === 'duToan' ? 'Dự toán giao đầu năm ' + y : c[0] === 'tietKiem' ? 'Chỉ tiêu tiết kiệm năm ' + y : c[0] === 'tong' ? 'Tổng KP được sử dụng trong năm ' + y : c[1])).concat(['Tỷ lệ giải ngân %', 'Ghi chú', 'Quyết định giao, điều chỉnh', 'Tiến độ triển khai', 'Cán bộ theo dõi', 'Quyết toán']);
        const aoa = [['BÁO CÁO TÌNH HÌNH THỰC HIỆN GIẢI NGÂN THANH TOÁN NGUỒN CHI THƯỜNG XUYÊN NĂM ' + y], ['ĐƠN VỊ: ' + (Sel.dv ? S.get('donvi', Sel.dv).ten : A.cfg('coQuan')).toUpperCase()], ['ĐVT: Đồng'], hd, ['1', '2'].concat(NS_COLS.map(c => String(c[2]))).concat(['12', '', '', '', '', ''])];
        tree.flat.forEach(n => aoa.push([n.r.stt || '', '  '.repeat(n.level) + n.r.noiDung].concat(NS_COLS.map(c => n.sum[c[0]])).concat([n.sum.tyLe === null ? '' : Math.round(n.sum.tyLe * 100) / 100, n.r.ghiChuBieu || '', n.r.quyetDinh || '', n.r.tienDo || '', Sc.refName('canbo', n.r.canBoId), n.sum.quyetToan || ''])));
        aoa.push(['', 'TỔNG CỘNG'].concat(NS_COLS.map(c => T[c[0]])).concat([T.tyLe === null ? '' : Math.round(T.tyLe * 100) / 100, '', '', '', '', T.quyetToan || '']));
        UI.xlsx('giai-ngan-nsnn-' + y + '-' + UI.stamp() + '.xlsx', [{ name: 'Giai ngan ' + y, aoa, widths: [7, 70].concat(NS_COLS.map(() => 18)).concat([10, 40, 30, 50, 18, 18]) }]);
        UI.toast('Đã xuất ' + tree.flat.length + ' dòng.', 'ok');
      };
    }
  };

  /* ================= TÀI SẢN CÔNG ================= */
  function bienDongDialog(t, reopen) {
    const m = UI.modal({
      title: 'Ghi biến động tài sản', sub: t.ten,
      body: '<div class="form"><div class="fld"><label for="bd_d">Ngày</label><input class="inp" type="date" id="bd_d" value="' + U.today() + '"></div><div class="fld"><label for="bd_l">Loại biến động</label><select class="sel" id="bd_l">' + A.list('loaiBienDongTS').map(x => '<option>' + e(x) + '</option>').join('') + '</select></div><div class="fld full"><label for="bd_n">Nội dung</label><input class="inp" id="bd_n"></div><div class="fld"><label for="bd_q">Số quyết định</label><input class="inp" id="bd_q"></div><div class="fld"><label for="bd_g">Giá trị (đồng)</label><input class="inp num" id="bd_g" data-money inputmode="numeric"></div>' +
        '<div class="fsec">Cập nhật tài sản sau biến động (bỏ trống là giữ nguyên)</div><div class="fld"><label for="bd_t">Tình trạng sử dụng mới</label><select class="sel" id="bd_t"><option value="">— Giữ nguyên: ' + e(t.tinhTrang || 'chưa ghi') + ' —</option>' + A.list('tinhTrangTS').map(x => '<option>' + e(x) + '</option>').join('') + '</select></div><div class="fld"><label for="bd_dv">Đơn vị sử dụng mới (khi điều chuyển)</label><select class="sel" id="bd_dv"><option value="">— Giữ nguyên —</option>' + dvOpts().map(o => '<option value="' + o[0] + '">' + e(o[1]) + '</option>').join('') + '</select></div><div class="fld"><label for="bd_c">Giá trị còn lại mới (đồng)</label><input class="inp num" id="bd_c" data-money inputmode="numeric"></div></div>',
      buttons: [{ label: 'Hủy', on: a => a.close() }, {
        label: 'Ghi biến động', cls: 'primary', icon: 'check', on: async a => {
          const g = id => $('#' + id, a.body).value.trim(), ngay = g('bd_d');
          if (!U.isISO(ngay)) { UI.toast('Ngày không hợp lệ.', 'bad'); return; }
          const gv = U.parseNum(g('bd_g')), cl = U.parseNum(g('bd_c'));
          if (gv === null || cl === null) { UI.toast('Giá trị phải là số.', 'bad'); return; }
          const r = Object.assign({}, t, { bienDong: (t.bienDong || []).concat([{ ngay, loai: g('bd_l'), noiDung: g('bd_n'), soQD: g('bd_q'), giaTri: gv }]) });
          if (g('bd_t')) r.tinhTrang = g('bd_t'); if (g('bd_dv')) r.donViId = g('bd_dv'); if (cl !== '') r.conLai = cl;
          if (g('bd_l') === 'Kiểm kê') r.ngayKiemKe = ngay;
          const chk = Sc.check('taisan', r); if (chk.errors.length) { UI.toast(chk.errors[0], 'bad'); return; }
          try { await S.save('taisan', r); a.close(); UI.toast('Đã ghi biến động.', 'ok'); if (reopen) reopen(); } catch (er) { UI.fail(er); }
        }
      }]
    });
    UI.on(m.body, 'input', '[data-money]', el => { el.value = el.value.replace(/[^\d]/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); });
  }
  A.openers.taisan = id => UI.detail({
    coll: 'taisan', id,
    head: t => {
      let h = '<div class="gap mb">' + UI.chip(t.tinhTrang === 'Đang sử dụng' ? 'hoanthanh' : ['Đã thanh lý', 'Đã điều chuyển'].includes(t.tinhTrang) ? '' : t.tinhTrang ? 'saphan' : '', t.tinhTrang || 'Chưa ghi tình trạng') + '<span class="tag">' + e(t.loai || '') + '</span>' + (U.num(t.nguyenGia) ? '<span class="tag">Hao mòn lũy kế: ' + U.fmtMoney(U.num(t.nguyenGia) - U.num(t.conLai)) + ' đồng</span>' : '') + '</div>';
      if (L.isNhaDat(t)) {
        const hs = L.ndHoSo(t), w = A.Schema.C.taisan.warn(t);
        h += '<div class="kpis mb"><div class="kpi teal static"><span class="k-l">Diện tích đất</span><span class="k-v">' + (t.dtDat === '' || t.dtDat === undefined ? '—' : U.fmtNum(t.dtDat)) + '<small> m²</small></span></div><div class="kpi static"><span class="k-l">Diện tích nhà</span><span class="k-v">' + (t.dtNha === '' || t.dtNha === undefined ? '—' : U.fmtNum(t.dtNha)) + '<small> m²</small></span></div><div class="kpi ' + (t.gcnTT === 'dacap' ? 'ok' : t.gcnTT ? 'bad' : '') + ' static"><span class="k-l">Giấy chứng nhận</span><span class="k-v" style="font-size:16px">' + e(hs[1]) + '</span><span class="k-s">' + e(t.gcnSo || '') + '</span></div><div class="kpi ' + (t.chuaDKBD || t.hsThieu ? 'warn' : 'ok') + ' static"><span class="k-l">Hồ sơ</span><span class="k-v" style="font-size:16px">' + (t.hsThieu ? 'Thiếu hồ sơ' : t.hsDayDu ? 'Đầy đủ hồ sơ' : 'Chưa ghi') + '</span><span class="k-s">' + (t.chuaDKBD ? 'Chưa đăng ký biến động đất đai' : '&nbsp;') + '</span></div></div>' +
          (w.length ? '<div class="note warn mb">' + w.map(e).join('<br>') + '</div>' : '') + (t.nd ? '<div class="small muted mb">Nguồn: Phụ biểu 0A.01-T.STC, dòng ' + t.nd.dong + (t.nd.tep ? ' tệp ' + e(t.nd.tep) : '') + (t.ndNgay ? ', hiện trạng đến ' + U.fmtDate(t.ndNgay) : '') + '.</div>' : '');
      }
      return h;
    },
    actions: [{ label: 'Ghi biến động', icon: 'history', on: (t, a, reopen) => bienDongDialog(t, reopen) }]
  });

  /* ---------- Nhập Phụ biểu 0A.01-T.STC ---------- */
  const tokens = s => new Set(U.norm(s).split(/[^a-z0-9]+/).filter(x => x && x !== 'va'));
  const suggestDV = name => {   // chỉ gợi ý khi tên trên biểu chứa đủ các từ của tên đơn vị dự toán — không suy diễn quan hệ cấp trên
    const tk = tokens(name); let best = null, bn = 0;
    S.all('donvi').forEach(d => { const dt = tokens(d.ten); if (dt.size && [...dt].every(x => tk.has(x)) && dt.size > bn) { best = d; bn = dt.size; } });
    return best ? best.id : '';
  };
  async function importNhaDat() {
    const m = UI.modal({
      title: 'Nhập biểu hiện trạng tài sản nhà, đất', sub: 'Phụ biểu 0A.01-T.STC — Tổng hợp hiện trạng tài sản nhà, đất', size: 'lg',
      body: '<p class="soft">Mỗi dòng của biểu là một cơ sở nhà, đất. Phần mềm nhận cột theo tiêu đề (chịu được việc chèn, đổi vị trí cột), đọc giá trị đã tính của ô công thức, đối chiếu với dòng tổng. Nhập lại biểu kỳ sau sẽ cập nhật đúng cơ sở theo đơn vị được giao và tên tài sản, không tạo trùng; mã tài sản, biến động, hồ sơ đính kèm đã nhập tại phần mềm được giữ nguyên.</p><div class="gap"><button class="btn primary" data-pick>' + ic('upload', 16) + 'Chọn tệp Excel</button></div><div data-step class="mt"></div>',
      buttons: [{ label: 'Đóng', on: a => a.close() }]
    });
    let wb = null, fname = '', parsed = null, map = {}, ngay = '';
    const step = $('[data-step]', m.body);
    const plan = () => {
      const exist = new Map(S.all('taisan').filter(L.isNhaDat).map(t => [L.ndKey(t), t])), out = { items: [], them: 0, sua: 0, giu: 0, vangMat: [] }, seen = new Set();
      parsed.items.forEach(it => {
        const old = exist.get(it.ndKey) || exist.get(U.norm(it.donViGiao) + '|' + U.norm(it.ten)); seen.add(old ? old.id : null);
        const src = { ten: it.ten, donViGiao: it.donViGiao, donViId: map[U.norm(it.donViGiao)] || '', dtNha: it.dtNha, dtDat: it.dtDat, nguyenGia: it.nguyenGia, conLai: it.conLai, htSD: it.htSD, gcnTT: it.gcnTT, gcnSo: it.gcnSo, gcnNgay: it.gcnNgay, hsDayDu: it.hsDayDu, hsThieu: it.hsThieu, chuaDKBD: it.chuaDKBD, nguyenNhanHS: it.nguyenNhanHS, ghiChuBieu: it.ghiChuBieu, ndNgay: ngay, ndKey: it.ndKey, ndThuTu: it.stt, nd: { bieu: '0A.01-T.STC', dong: it.row, tep: fname } };
        let rec;
        if (old) { rec = Object.assign({}, old, src); if (!map[U.norm(it.donViGiao)] && old.donViId) rec.donViId = old.donViId; }
        else rec = Object.assign({ loai: 'Cơ sở nhà, đất', soLuong: 1, tinhTrang: it.htSD ? 'Đang sử dụng' : '', bienDong: [], dinhKem: [], ghiChu: '' }, src);
        const real = !old || A.Schema.diff('taisan', old, rec).length > 0;
        if (!old) out.them++; else if (real) out.sua++; else out.giu++;
        out.items.push({ rec, real, isNew: !old });
      });
      exist.forEach(t => { if (t.nd && !seen.has(t.id)) out.vangMat.push(t); });
      return out;
    };
    const draw = () => {
      const s = L.ndStats(parsed.items), units = U.groupBy(parsed.items, x => U.norm(x.donViGiao)), dvs = S.all('donvi'), p = plan();
      const after = parsed.items.filter(x => x.gcnNgay && ngay && x.gcnNgay > ngay);
      $('[data-out]', step).innerHTML = !parsed.items.length ? '<div class="note bad">' + e(parsed.warnings.join(' ') || 'Không đọc được dòng tài sản nào.') + '</div>' :
        '<div class="note">' + e(parsed.title || 'Biểu không có tiêu đề') + ' — đọc được <b>' + parsed.items.length + '</b> cơ sở nhà, đất của <b>' + units.size + '</b> đơn vị được giao quản lý.</div>' +
        '<div class="kpis mt"><div class="kpi teal static"><span class="k-l">Diện tích đất</span><span class="k-v"><small>' + U.fmtNum(s.dtDat, 1) + ' m²</small></span></div><div class="kpi static"><span class="k-l">Diện tích nhà</span><span class="k-v"><small>' + U.fmtNum(s.dtNha, 1) + ' m²</small></span></div><div class="kpi acc static"><span class="k-l">Nguyên giá</span><span class="k-v"><small>' + U.fmtShort(s.nguyenGia) + '</small></span><span class="k-s">Còn lại ' + U.fmtShort(s.conLai) + '</span></div><div class="kpi ok static"><span class="k-l">Đã cấp GCN</span><span class="k-v">' + s.daCap + '</span><span class="k-s">Chưa cấp ' + s.chuaCap + ' · chưa ghi ' + s.chuaRo + '</span></div><div class="kpi warn static"><span class="k-l">Chưa ĐK biến động · thiếu hồ sơ</span><span class="k-v">' + s.chuaDK + ' · ' + s.hsThieu + '</span></div></div>' +
        '<div class="kpis mt"><div class="kpi ok static"><span class="k-l">Thêm mới</span><span class="k-v">' + p.them + '</span></div><div class="kpi info static"><span class="k-l">Cập nhật</span><span class="k-v">' + p.sua + '</span></div><div class="kpi static"><span class="k-l">Không đổi</span><span class="k-v">' + p.giu + '</span></div></div>' +
        '<div class="form mt"><div class="fld"><label for="nd_ngay">Hiện trạng tính đến ngày</label><input class="inp" type="date" id="nd_ngay" value="' + e(ngay) + '"><div class="help">Lấy từ tên tệp nếu có; sửa nếu khác.</div></div></div>' +
        (parsed.warnings.length || after.length ? '<div class="note warn mt"><b>Kết quả kiểm tra biểu</b> (vẫn nhập được; các điểm này được ghi lại để rà soát):<ul style="margin:4px 0 0;padding-left:18px">' + parsed.warnings.map(w => '<li>' + e(w) + '</li>').join('') + after.map(x => '<li>Dòng ' + x.row + ': ngày cấp GCN ' + U.fmtDate(x.gcnNgay) + ' sau ngày lập biểu ' + U.fmtDate(ngay) + ' — khả năng bị đảo ngày, tháng.</li>').join('') + '</ul></div>' : '') +
        (p.vangMat.length ? '<div class="note mt">' + p.vangMat.length + ' cơ sở nhập từ biểu trước không có trong biểu này (được giữ lại, không xóa): ' + e(p.vangMat.slice(0, 4).map(t => U.trunc(t.ten, 50)).join('; ')) + (p.vangMat.length > 4 ? '…' : '') + '</div>' : '') +
        '<div class="eyebrow">Gắn đơn vị được giao quản lý với đơn vị dự toán (tùy chọn)</div><p class="small soft" style="margin-top:-4px">Dùng để tổng hợp theo đơn vị dự toán. Phần mềm chỉ gợi ý khi tên trên biểu chứa đủ tên đơn vị dự toán; các đơn vị cấp dưới (Hạt Kiểm lâm, Ban quản lý rừng…) anh/chị tự chọn — phần mềm không suy đoán quan hệ trực thuộc. Lựa chọn được nhớ cho lần nhập sau.</p>' +
        '<div class="gap mb"><span class="small">Gán các đơn vị chưa gán vào</span><select class="sel" style="width:auto" data-bulk aria-label="Đơn vị dự toán để gán hàng loạt"><option value="">— chọn —</option>' + dvs.map(d => '<option value="' + d.id + '">' + e(d.ten) + '</option>').join('') + '</select></div>' +
        '<div class="tbl-wrap" style="max-height:260px;overflow:auto"><table class="tbl"><thead><tr><th>Đơn vị được giao quản lý (theo biểu)</th><th class="num">Số cơ sở</th><th>Đơn vị dự toán</th></tr></thead><tbody>' + [...units.entries()].map(([k, l]) => '<tr><td class="wrap">' + e(l[0].donViGiao) + '</td><td class="num">' + l.length + '</td><td><select class="sel" style="height:32px;min-width:220px" data-map="' + e(k) + '" aria-label="Đơn vị dự toán của ' + e(l[0].donViGiao) + '"><option value="">— Chưa gán —</option>' + dvs.map(d => '<option value="' + d.id + '"' + (map[k] === d.id ? ' selected' : '') + '>' + e(d.ten) + '</option>').join('') + '</select></td></tr>').join('') + '</tbody></table></div>';
      $$('[data-map]', step).forEach(s2 => s2.onchange = () => { map[s2.dataset.map] = s2.value; draw(); });
      const bulk = $('[data-bulk]', step); if (bulk) bulk.onchange = () => { if (!bulk.value) return; units.forEach((_, k) => { if (!map[k]) map[k] = bulk.value; }); draw(); };
      const nd = $('#nd_ngay', step); if (nd) nd.onchange = () => { ngay = U.isISO(nd.value) ? nd.value : ''; draw(); };
      m.setFooter(parsed.items.length ? [{ label: 'Đóng', on: a => a.close() }, { label: 'Nhập ' + parsed.items.length + ' cơ sở nhà, đất', cls: 'primary', icon: 'check', on: commit }] : [{ label: 'Đóng', on: a => a.close() }]);
    };
    const commit = async a => {
      if (!ngay) { UI.toast('Nhập ngày tính hiện trạng của biểu.', 'bad'); return; }
      const p = plan();
      try {
        if (p.sua) await S.snapshot('Trước khi nhập lại biểu nhà, đất');
        const items = p.items.filter(x => x.real || x.isNew).map(x => ({ c: 'taisan', rec: x.rec }));
        let seq = 0; const base = A.Schema.nextMa('taisan');
        items.forEach(x => { if (!x.rec.ma) x.rec.ma = base.replace(/(\d+)$/, d => String(+d + seq++).padStart(3, '0')); });
        // giữ thứ tự dòng của biểu cho cả bản ghi không đổi
        const keep = p.items.filter(x => !x.real && !x.isNew).map(x => x.rec);
        if (items.length) await S.saveMany(items, { note: 'Nhập biểu hiện trạng nhà, đất (0A.01-T.STC) tệp ' + fname + ': ' + p.them + ' thêm, ' + p.sua + ' cập nhật' });
        if (keep.length) await S.saveMany(keep.map(r => ({ c: 'taisan', rec: r })), { silent: true });
        const ndMap = Object.assign({}, S.cfg.ndMap || {}, map); await S.setCfg({ ndMap });
        a.close(); UI.toast('Đã nhập: ' + p.them + ' cơ sở thêm, ' + p.sua + ' cập nhật, ' + p.giu + ' không đổi.', 'ok');
        A.vs.tsG = { g: 'dvg' };
      } catch (er) { UI.fail(er); }
    };
    $('[data-pick]', m.body).onclick = async () => {
      const file = await UI.pickFile('.xlsx,.xls'); if (!file) return;
      try {
        wb = await UI.readWorkbook(file); fname = file.name;
        const fm = fname.match(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/); ngay = fm ? (U.parseDate(fm[1] + '/' + fm[2] + '/' + fm[3]) || '') : '';
        const rowsOf = n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null });
        const pref = wb.SheetNames.find(n => L.parseNhaDat(rowsOf(n)).items.length) || wb.SheetNames[0];
        step.innerHTML = '<div class="fld"><label for="nd_s">Trang tính</label><select class="sel" id="nd_s">' + wb.SheetNames.map(n => '<option' + (n === pref ? ' selected' : '') + '>' + e(n) + '</option>').join('') + '</select></div><div data-out class="mt"></div>';
        const load = n => { parsed = L.parseNhaDat(rowsOf(n)); map = {}; const saved = S.cfg.ndMap || {}; parsed.items.forEach(x => { const k = U.norm(x.donViGiao); if (map[k] === undefined) map[k] = saved[k] !== undefined ? saved[k] : suggestDV(x.donViGiao); }); draw(); };
        $('#nd_s', step).onchange = x => load(x.target.value);
        load(pref);
      } catch (er) { UI.fail(er); }
    };
  }

  /* ---------- Xuất đúng mẫu Phụ biểu 0A.01-T.STC ---------- */
  A.exportNhaDat = list => {
    list = list.slice().sort((a, b) => (U.num(a.ndThuTu) || 1e9) - (U.num(b.ndThuTu) || 1e9) || U.cmp(L.ndDonVi(a), L.ndDonVi(b)) || U.cmp(a.ten, b.ten));
    const x = v => v ? 'x' : '', n = v => (v === '' || v === undefined || v === null) ? '' : +v, s = L.ndStats(list);
    const ngay = list.map(t => t.ndNgay).filter(Boolean).sort().pop();
    const aoa = [
      ['', '', '', '', '', '', '', '', 'Phụ biểu số 0A.01-T.STC'],
      ['TỔNG HỢP HIỆN TRẠNG TÀI SẢN NHÀ, ĐẤT'],
      ['(' + A.cfg('coQuan') + (ngay ? ' — hiện trạng đến ngày ' + U.fmtDate(ngay) : '') + '; xuất từ phần mềm ngày ' + U.fmtDate(U.today()) + ')'],
      [],
      ['STT', 'Tên cơ quan, đơn vị đang được giao quản lý', 'Tên tài sản', 'Diện tích nhà (m²)', 'Diện tích đất (m²)', 'Giá trị tài sản (đồng)', '', 'Hiện trạng sử dụng (tích dấu X vào ô tương ứng)', '', 'Hồ sơ pháp lý (tích dấu X vào ô tương ứng)', '', '', '', '', '', '', 'Ghi chú'],
      ['', '', '', '', '', 'Nguyên giá', 'Giá trị còn lại', 'Tiếp tục sử dụng', '', 'Đã được cấp giấy chứng nhận QSD đất, tài sản', 'Đầy đủ hồ sơ hình thành tài sản', 'Đã được cấp GCN, hồ sơ tài sản nhưng mất mát, thất lạc', 'Chưa được cấp giấy chứng nhận QSD đất, tài sản', 'Chưa đăng ký hồ sơ biến động đất đai', 'Thiếu hồ sơ hình thành tài sản', 'Nguyên nhân chưa đăng ký biến động, chưa đầy đủ hồ sơ tài sản', ''],
      ['', '', '', '', '', '', '', 'Đúng mục đích', 'Không đúng mục đích', '', '', '', '', '', '', '', ''],
      ['', A.cfg('coQuan').replace(/ tỉnh .*$/i, '').toUpperCase(), '', s.dtNha, s.dtDat, s.nguyenGia, s.conLai, '', '', '', '', '', '', '', '', '', '']
    ].concat(list.map((t, i) => [i + 1, L.ndDonVi(t), t.ten, n(t.dtNha), n(t.dtDat), n(t.nguyenGia), n(t.conLai), x(t.htSD === 'dung'), x(t.htSD === 'khongdung'), t.gcnTT === 'dacap' ? (t.gcnSo || 'x') : '', x(t.hsDayDu), x(t.gcnTT === 'matmat'), x(t.gcnTT === 'chuacap'), x(t.chuaDKBD), x(t.hsThieu), t.nguyenNhanHS || '', t.ghiChuBieu || '']));
    const M = (r1, c1, r2, c2) => ({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
    UI.xlsx('hien-trang-nha-dat-0A01-' + UI.stamp() + '.xlsx', [{
      name: 'A01-STC', aoa, widths: [5, 34, 46, 12, 12, 17, 17, 9, 9, 24, 10, 12, 12, 12, 10, 30, 28],
      merges: [M(1, 0, 1, 16), M(2, 0, 2, 16), M(4, 0, 6, 0), M(4, 1, 6, 1), M(4, 2, 6, 2), M(4, 3, 6, 3), M(4, 4, 6, 4), M(4, 5, 4, 6), M(5, 5, 6, 5), M(5, 6, 6, 6), M(4, 7, 4, 8), M(5, 7, 5, 8), M(4, 9, 4, 15)].concat([9, 10, 11, 12, 13, 14, 15].map(c => M(5, c, 6, c))).concat([M(4, 16, 6, 16)])
    }]);
    UI.toast('Đã xuất ' + list.length + ' cơ sở nhà, đất theo mẫu 0A.01-T.STC.', 'ok');
  };

  // Đơn vị đang quản lý tài sản: đơn vị được giao (biểu nhà, đất) hoặc đơn vị dự toán
  const CHUA_DV = '(chưa xác định đơn vị quản lý)';
  // gộp tên chỉ khác chữ hoa/thường, khoảng trắng, gạch nối ("Hạt Kiểm lâm khu vực I" = "Hạt kiểm lâm khu vực I")
  const tenChuan = new Map(), chuanHoaTen = x => { const k = U.norm(x).replace(/[\s\-–]+/g, ' ').trim(); if (!tenChuan.has(k)) tenChuan.set(k, x.replace(/\s+/g, ' ').trim()); return tenChuan.get(k); };
  const dvQL = t => chuanHoaTen((L.isNhaDat(t) && t.donViGiao ? String(t.donViGiao).trim() : '') || Sc.refName('donvi', t.donViId) || CHUA_DV);
  A.dvQL = dvQL;
  const nhomTS = (k, ts) => { const nd = ts.filter(L.isNhaDat), ng = U.sum(ts, t => t.nguyenGia), cl = U.sum(ts, t => t.conLai), chuaGCN = nd.filter(t => ['chuacap', 'matmat'].includes(t.gcnTT)).length;
    return '<span class="grp-h"><span class="grp-t">' + e(k) + '</span><span class="grp-s"><b>' + ts.length + '</b> tài sản' + (nd.length ? ' (' + nd.length + ' nhà, đất · đất ' + U.fmtNum(U.sum(nd, t => t.dtDat), 1) + ' m²)' : '') + ' · nguyên giá <b>' + U.fmtShort(ng) + '</b> · còn lại <b>' + U.fmtShort(cl) + '</b> (' + U.fmtPct(U.pct(cl, ng), 0) + ')' + (chuaGCN ? ' · <span style="color:var(--bad-fg)">' + chuaGCN + ' chưa cấp GCN</span>' : '') + '</span></span>'; };
  A.views.taisan = {
    title: 'Tài sản công', sub: 'Tài sản của các đơn vị thuộc phạm vi tổng hợp, tham mưu của Phòng: nhà, đất, phương tiện, máy móc; nguyên giá, giá trị còn lại, hồ sơ pháp lý, biến động',
    render(root, p) {
      const all = S.all('taisan'), G = A.vs.tsG || (A.vs.tsG = { g: 'dv' }), nd = all.filter(L.isNhaDat), ns = L.ndStats(nd);
      const kf = { dv: dvQL, dvg: t => L.isNhaDat(t) ? L.ndDonVi(t) : Sc.refName('donvi', t.donViId), loai: t => t.loai, tt: t => t.tinhTrang, nguon: t => t.nguon, gcn: t => L.isNhaDat(t) ? L.ndHoSo(t)[1] : '(không phải nhà, đất)' };
      const groups = L.tsGroup(G.g === 'dvg' || G.g === 'gcn' ? nd : all, kf[G.g] || kf.dv), cho = L.tsCanXuLy();
      const y = +U.today().slice(0, 4), bd = all.flatMap(t => (t.bienDong || []).filter(b => U.yearOf(b.ngay) === y).map(b => ({ t, b })));
      const ndNgay = nd.map(t => t.ndNgay).filter(Boolean).sort().pop();
      const k = (cls, label, val, sub, f) => '<button class="kpi ' + cls + '"' + (f ? ' data-ndf="' + f + '"' : ' tabindex="-1"') + '><span class="k-l">' + label + '</span><span class="k-v">' + val + '</span><span class="k-s">' + (sub || '&nbsp;') + '</span></button>';
      const top = '<div class="kpis mb"><div class="kpi acc static"><span class="k-l">Tổng số tài sản</span><span class="k-v">' + (all.length ? U.fmtNum(U.sum(all, t => U.num(t.soLuong) || 1), 0) : '—') + '</span><span class="k-s">' + all.length + ' dòng theo dõi</span></div><div class="kpi static"><span class="k-l">Tổng nguyên giá</span><span class="k-v"><small>' + (all.length ? U.fmtShort(U.sum(all, t => t.nguyenGia)) : '—') + '</small></span></div><div class="kpi static"><span class="k-l">Giá trị còn lại</span><span class="k-v"><small>' + (all.length ? U.fmtShort(U.sum(all, t => t.conLai)) : '—') + '</small></span><span class="k-s">' + (all.length ? U.fmtPct(U.pct(U.sum(all, t => t.conLai), U.sum(all, t => t.nguyenGia))) + ' nguyên giá' : '') + '</span></div><div class="kpi ' + (cho.length ? 'warn' : 'ok') + ' static"><span class="k-l">Chờ xử lý</span><span class="k-v">' + cho.length + '</span><span class="k-s">Hư hỏng, chờ điều chuyển, thanh lý</span></div><div class="kpi info static"><span class="k-l">Biến động năm ' + y + '</span><span class="k-v">' + bd.length + '</span><span class="k-s">' + ['Mua sắm, tiếp nhận', 'Điều chuyển', 'Thanh lý'].map(q => bd.filter(x => x.b.loai === q).length + ' ' + q.split(',')[0].toLowerCase()).join(' · ') + '</span></div></div>' +
        '<div class="card mb"><div class="card-h"><h3>Tài sản nhà, đất</h3><span class="grow"></span><button class="btn sm" data-ndimp>' + ic('upload', 15) + 'Nhập biểu 0A.01</button><button class="btn sm" data-ndexp' + (nd.length ? '' : ' disabled') + '>' + ic('download', 15) + 'Xuất theo mẫu 0A.01</button><div class="sub">Theo Phụ biểu 0A.01-T.STC "Tổng hợp hiện trạng tài sản nhà, đất"' + (ndNgay ? ' — hiện trạng đến ' + U.fmtDate(ndNgay) : '') + '. Bấm thẻ để lọc danh sách.</div></div><div class="card-b">' +
        (nd.length ? '<div class="kpis">' + k('teal', 'Cơ sở nhà, đất', ns.n, ns.soDonVi + ' đơn vị được giao quản lý', 'nd') + k('', 'Diện tích đất', '<small>' + U.fmtNum(ns.dtDat, 1) + ' m²</small>', 'Diện tích nhà ' + U.fmtNum(ns.dtNha, 1) + ' m²') + k('acc', 'Nguyên giá nhà, đất', '<small>' + U.fmtShort(ns.nguyenGia) + '</small>', 'Còn lại ' + U.fmtShort(ns.conLai)) + k('ok', 'Đã cấp GCN', ns.daCap + '<small>/' + ns.n + '</small>', ns.chuaRo ? ns.chuaRo + ' cơ sở chưa ghi tình trạng GCN' : '', 'dacap') + k(ns.chuaCap ? 'bad' : 'ok', 'Chưa cấp GCN', ns.chuaCap, ns.matMat ? ns.matMat + ' GCN mất, thất lạc' : '', 'chuacap') + k(ns.chuaDK ? 'warn' : 'ok', 'Chưa đăng ký biến động', ns.chuaDK, '', 'chuadk') + k(ns.hsThieu ? 'warn' : 'ok', 'Thiếu hồ sơ hình thành', ns.hsThieu, ns.hsDayDu + ' cơ sở đủ hồ sơ', 'thieu') + k(ns.khongDung ? 'bad' : 'ok', 'Sử dụng không đúng mục đích', ns.khongDung, ns.dung + ' đúng mục đích', 'khongdung') + '</div>'
          : '<div class="empty" style="padding:16px"><p>Chưa có dữ liệu nhà, đất. Bấm "Nhập biểu 0A.01" để đưa biểu tổng hợp hiện trạng nhà, đất của Sở vào, hoặc thêm từng tài sản với loại "Cơ sở nhà, đất".</p></div>') + '</div></div>' +
        (all.length ? '<div class="card mb"><div class="card-h"><h3>Tổng hợp tài sản</h3><span class="grow"></span><div class="seg">' + [['dv', 'Đơn vị quản lý'], ['dvg', 'Đơn vị được giao (nhà, đất)'], ['gcn', 'Hồ sơ pháp lý (nhà, đất)'], ['loai', 'Loại'], ['tt', 'Tình trạng'], ['nguon', 'Nguồn hình thành']].map(s => '<button data-g="' + s[0] + '" class="' + (G.g === s[0] ? 'on' : '') + '">' + s[1] + '</button>').join('') + '</div></div><div class="card-b"><div style="max-height:380px;overflow:auto"><table class="tbl"><thead><tr><th>Nhóm</th><th class="num">Số lượng</th>' + (nd.length ? '<th class="num">Diện tích đất (m²)</th><th class="num">Diện tích nhà (m²)</th>' : '') + '<th class="num">Nguyên giá</th><th class="num">Giá trị còn lại</th><th>Tỷ lệ còn lại</th></tr></thead><tbody>' + groups.map(g => '<tr><td>' + e(g.k) + '</td><td class="num">' + U.fmtNum(g.n, 0) + '</td>' + (nd.length ? '<td class="num">' + (g.dtDat ? U.fmtNum(g.dtDat, 1) : '') + '</td><td class="num">' + (g.dtNha ? U.fmtNum(g.dtNha, 1) : '') + '</td>' : '') + '<td class="num">' + U.fmtMoney(g.nguyenGia) + '</td><td class="num">' + U.fmtMoney(g.conLai) + '</td><td style="min-width:130px">' + (g.nguyenGia ? UI.pbar(U.pct(g.conLai, g.nguyenGia)) : '') + '</td></tr>').join('') + '</tbody><tfoot><tr><td>Cộng</td><td class="num">' + U.fmtNum(U.sum(groups, g => g.n), 0) + '</td>' + (nd.length ? '<td class="num">' + U.fmtNum(U.sum(groups, g => g.dtDat), 1) + '</td><td class="num">' + U.fmtNum(U.sum(groups, g => g.dtNha), 1) + '</td>' : '') + '<td class="num">' + U.fmtMoney(U.sum(groups, g => g.nguyenGia)) + '</td><td class="num">' + U.fmtMoney(U.sum(groups, g => g.conLai)) + '</td><td></td></tr></tfoot></table></div></div></div>' : '');
      const ND_F = [['nd', 'Chỉ nhà, đất'], ['khac', 'Tài sản khác'], ['dacap', 'Nhà, đất — đã cấp GCN'], ['chuacap', 'Nhà, đất — chưa cấp GCN'], ['matmat', 'Nhà, đất — GCN mất, thất lạc'], ['chuaro', 'Nhà, đất — chưa ghi GCN'], ['chuadk', 'Nhà, đất — chưa ĐK biến động'], ['thieu', 'Nhà, đất — thiếu hồ sơ'], ['khongdung', 'Nhà, đất — không đúng mục đích']];
      const ndTest = (r, v) => { const isN = L.isNhaDat(r); if (v === 'khac') return !isN; if (!isN) return false; return v === 'nd' || (v === 'chuaro' ? !r.gcnTT : v === 'chuadk' ? !!r.chuaDKBD : v === 'thieu' ? !!r.hsThieu : v === 'khongdung' ? r.htSD === 'khongdung' : r.gcnTT === v); };
      const lv = UI.listView(root, {
        key: 'taisan', coll: 'taisan', top, preset: p && p.preset, rows: () => S.all('taisan'), addLabel: 'Thêm tài sản', groupDefault: 'dvql',
        groups: [{ k: 'dvql', label: 'Đơn vị quản lý', key: dvQL, order: (a, b, ra, rb) => (a === CHUA_DV) - (b === CHUA_DV) || U.sum(rb, t => t.nguyenGia) - U.sum(ra, t => t.nguyenGia),
            dongMacDinh: () => true, head: nhomTS },
          { k: 'loai', label: 'Loại tài sản', key: t => t.loai || '(chưa ghi loại)', order: (a, b) => U.cmp(a, b), head: nhomTS },
          { k: 'gcn', label: 'Hồ sơ pháp lý nhà đất', key: t => L.isNhaDat(t) ? L.ndHoSo(t)[1] : '(không phải nhà, đất)', order: (a, b) => U.cmp(a, b), head: nhomTS }],
        empty: { t: 'Chưa có tài sản nào', p: 'Nhập biểu hiện trạng nhà, đất (0A.01), thêm từng tài sản hoặc nhập danh sách từ Excel.' },
        filters: [
          { k: 'nd', label: 'Nhà, đất', opts: () => ND_F, test: ndTest },
          { k: 'dvg', label: 'Đơn vị được giao', opts: () => [...new Set(S.all('taisan').filter(L.isNhaDat).map(L.ndDonVi))].sort(U.cmp).map(x => [x, x]), test: (r, v) => L.isNhaDat(r) && L.ndDonVi(r) === v },
          { k: 'dv', label: 'Đơn vị dự toán', opts: dvOpts, test: (r, v) => r.donViId === v },
          { k: 'loai', label: 'Loại', opts: () => A.list('loaiTaiSan').map(x => [x, x]), test: (r, v) => r.loai === v },
          { k: 'tt', label: 'Tình trạng', opts: () => A.list('tinhTrangTS').map(x => [x, x]), test: (r, v) => r.tinhTrang === v }],
        searchText: t => [t.ma, t.ten, t.loai, t.thongSo, t.donViGiao, Sc.refName('donvi', t.donViId), t.gcnSo, t.nguyenNhanHS, t.ghiChuBieu, t.ghiChu].join(' '),
        sort: { k: 'stt', dir: 1 },
        cols: [
          { k: 'stt', label: 'Mã', cls: 'nowrap', val: t => (U.num(t.ndThuTu) || 1e6) + (t.ma ? 0 : 0.5), html: t => '<span class="muted small">' + e(t.ma || '') + '</span>' + (t.ndThuTu ? '<div class="t2">Dòng biểu ' + t.ndThuTu + '</div>' : '') },
          { k: 'ten', label: 'Tài sản', cls: 'wrap', html: t => '<div class="t1">' + e(t.ten) + '</div><div class="t2">' + e(L.isNhaDat(t) ? [t.dtDat !== '' && t.dtDat !== undefined ? 'Đất ' + U.fmtNum(t.dtDat) + ' m²' : '', t.dtNha !== '' && t.dtNha !== undefined ? 'nhà ' + U.fmtNum(t.dtNha) + ' m²' : '', t.gcnSo].filter(Boolean).join(' · ') : [t.loai, t.thongSo].filter(Boolean).join(' · ')) + '</div>' },
          { k: 'donViId', label: 'Đơn vị', cls: 'wrap', val: t => L.isNhaDat(t) ? L.ndDonVi(t) : Sc.refName('donvi', t.donViId), html: t => { const g = L.isNhaDat(t) && t.donViGiao, d = Sc.refName('donvi', t.donViId); return (g ? e(t.donViGiao) + (d && U.norm(d) !== U.norm(t.donViGiao) ? '<div class="t2">' + e(d) + '</div>' : '') : (d ? e(d) : '<span class="muted">—</span>')); } },
          { k: 'nguyenGia', label: 'Nguyên giá', cls: 'num', val: t => U.num(t.nguyenGia), html: t => U.fmtMoney(t.nguyenGia) },
          { k: 'conLai', label: 'Giá trị còn lại', cls: 'num', val: t => U.num(t.conLai), html: t => U.fmtMoney(t.conLai) },
          { k: 'hoso', label: 'Hồ sơ pháp lý', val: t => L.isNhaDat(t) ? L.ndHoSo(t)[1] : '', html: t => { if (!L.isNhaDat(t)) return '<span class="muted small">—</span>'; const h = L.ndHoSo(t); return UI.chip(h[0], h[1]) + (t.chuaDKBD ? '<div class="t2" style="color:var(--warn-fg)">Chưa ĐK biến động</div>' : '') + (t.hsThieu ? '<div class="t2" style="color:var(--warn-fg)">Thiếu hồ sơ</div>' : '') + (t.htSD === 'khongdung' ? '<div class="t2 lech">Không đúng mục đích</div>' : ''); } },
          { k: 'tinhTrang', label: 'Tình trạng', html: t => UI.chip(t.tinhTrang === 'Đang sử dụng' ? 'hoanthanh' : ['Đã thanh lý', 'Đã điều chuyển'].includes(t.tinhTrang) ? '' : t.tinhTrang ? 'saphan' : '', t.tinhTrang || 'Chưa ghi') }],
        onRow: t => A.open('taisan', t.id),
        foot: rs => '<tr><td colspan="3">Cộng ' + rs.length + ' dòng' + (rs.some(L.isNhaDat) ? ' · đất ' + U.fmtNum(U.sum(rs, t => t.dtDat), 1) + ' m² · nhà ' + U.fmtNum(U.sum(rs, t => t.dtNha), 1) + ' m²' : '') + '</td><td class="num">' + U.fmtMoney(U.sum(rs, t => t.nguyenGia)) + '</td><td class="num">' + U.fmtMoney(U.sum(rs, t => t.conLai)) + '</td><td colspan="2"></td></tr>'
      });
      $$('[data-g]', root).forEach(b => b.onclick = () => { G.g = b.dataset.g; A.render(); });
      $('[data-ndimp]', root).onclick = importNhaDat;
      $('[data-ndexp]', root).onclick = () => { const rows = lv.rows().filter(L.isNhaDat); A.exportNhaDat(rows.length ? rows : nd); };
      UI.on(root, 'click', '[data-ndf]', b => A.go('taisan', { preset: { nd: b.dataset.ndf } }));
    }
  };

  /* ================= MUA SẮM, ĐẤU THẦU, HỢP ĐỒNG ================= */
  function payDialog(h, reopen, kind) {
    const isNT = kind === 'nt', x = L.hd(h);
    // Mục 8: dòng dự toán nguồn của hợp đồng — số được sử dụng, đơn vị báo giải ngân, các hợp đồng cùng nguồn đã thanh toán
    const nsId = L.hdNsId(h), lk = !isNT && nsId ? L.nsLienKet(nsId) : null;
    const nguonHtml = !isNT ? (lk ? '<div class="note mb small" data-nguon>Nguồn: <b>' + e(U.trunc((lk.r.stt ? lk.r.stt + ' ' : '') + lk.r.noiDung, 80)) + '</b> (' + e(Sc.refName('donvi', lk.r.donViId)) + ')<br>Được sử dụng ' + U.fmtMoney(lk.tong) + ' · đơn vị báo giải ngân ' + U.fmtMoney(lk.gn) + ' · ' + lk.hds.length + ' hợp đồng cùng nguồn đã thanh toán ' + U.fmtMoney(lk.daTT) + ' · còn ' + U.fmtMoney(lk.tong - lk.daTT) + ' đồng.<div data-ktnguon></div></div>' : '<div class="note mb small">Hợp đồng chưa gắn dòng dự toán nguồn kinh phí nên chưa đối chiếu được với số giải ngân. Gắn bằng nút "Liên kết nguồn kinh phí".</div>') : '';
    const m = UI.modal({
      title: isNT ? 'Ghi nghiệm thu' : 'Ghi thanh toán', sub: 'Hợp đồng ' + h.so, size: 'sm',
      body: '<div class="note mb">Giá trị hợp đồng ' + U.fmtMoney(h.giaTri) + ' · đã thanh toán ' + U.fmtMoney(x.thanhToan) + ' · đã nghiệm thu ' + U.fmtMoney(x.nghiemThu) + ' đồng.</div>' + nguonHtml + '<div class="fld"><label for="pd_d">Ngày</label><input class="inp" type="date" id="pd_d" value="' + U.today() + '"></div><div class="fld mt"><label for="pd_v">' + (isNT ? 'Giá trị nghiệm thu' : 'Số tiền thanh toán') + ' (đồng)</label><input class="inp num" id="pd_v" data-money inputmode="numeric"></div><div class="fld mt"><label for="pd_n">Nội dung</label><input class="inp" id="pd_n"></div>' + (lk ? '<label class="check mt"><input type="checkbox" id="pd_gn"> Cập nhật số giải ngân của dòng nguồn khi tổng thanh toán hợp đồng lớn hơn số đơn vị đã báo</label>' : ''),
      buttons: [{ label: 'Hủy', on: a => a.close() }, {
        label: 'Lưu', cls: 'primary', icon: 'check', on: async a => {
          const ngay = $('#pd_d', a.body).value, v = U.parseNum($('#pd_v', a.body).value), nd = $('#pd_n', a.body).value.trim();
          if (!U.isISO(ngay)) { UI.toast('Ngày không hợp lệ.', 'bad'); return; }
          if (!isNT && (v === '' || v === null || v <= 0)) { UI.toast('Nhập số tiền thanh toán.', 'bad'); return; }
          const r = Object.assign({}, h); if (isNT) r.nghiemThu = (h.nghiemThu || []).concat([{ ngay, noiDung: nd, giaTri: v === null ? '' : v }]); else r.thanhToan = (h.thanhToan || []).concat([{ ngay, soTien: v, noiDung: nd }]);
          const w = Sc.C.hopdong.validate(r);
          if (lk && lk.daTT + v > lk.tong + 0.5) w.push('Tổng thanh toán các hợp đồng dùng nguồn này sẽ là ' + U.fmtMoney(lk.daTT + v) + ' đồng, vượt kinh phí được sử dụng của dòng dự toán (' + U.fmtMoney(lk.tong) + ' đồng).');
          if (w.length && !await UI.confirm({ title: 'Kiểm tra lại số liệu', msg: w.map(q => '• ' + q).join('\n') + '\n\nVẫn lưu?', ok: 'Vẫn lưu', cancel: 'Quay lại sửa' })) return;
          try {
            const ds = [{ c: 'hopdong', rec: r }], capGN = lk && $('#pd_gn', a.body) && $('#pd_gn', a.body).checked && lk.daTT + v > lk.gn + 0.5;
            if (capGN) { const ns = lk.r, moi = lk.daTT + v; ds.push({ c: 'ngansach', rec: { id: ns.id, giaiNgan: moi, gnHist: L.gnPush(ns.gnHist && ns.gnHist.length ? ns.gnHist : L.gnHistOf(ns), ngay, moi, 'hopdong') } }); }
            await S.saveMany(ds, { note: 'Ghi thanh toán hợp đồng ' + h.so + (capGN ? '; cập nhật giải ngân dòng nguồn theo thanh toán hợp đồng' : '') });
            a.close(); UI.toast('Đã lưu' + (capGN ? ', đã cập nhật số giải ngân của dòng nguồn.' : '.'), 'ok'); if (reopen) reopen();
          } catch (er) { UI.fail(er); }
        }
      }]
    });
    UI.on(m.body, 'input', '[data-money]', el => {
      el.value = el.value.replace(/[^\d]/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      const kt = $('[data-ktnguon]', m.body); if (!kt || !lk) return;
      const v = U.parseNum(el.value) || 0, sau = lk.daTT + v;
      kt.innerHTML = !v ? '' : sau > lk.tong + 0.5 ? '<b style="color:var(--bad-fg)">Sau lần này: thanh toán ' + U.fmtMoney(sau) + ' vượt kinh phí được sử dụng ' + U.fmtMoney(sau - lk.tong) + ' đồng.</b>' : sau > lk.gn + 0.5 ? '<span style="color:var(--warn-fg)">Sau lần này: thanh toán ' + U.fmtMoney(sau) + ' lớn hơn số đơn vị đã báo giải ngân ' + U.fmtMoney(sau - lk.gn) + ' đồng — cần cập nhật số giải ngân (tích ô bên dưới hoặc nhập biểu mới).</span>' : 'Sau lần này: thanh toán ' + U.fmtMoney(sau) + ', trong số đã giải ngân.';
    });
  }
  A.openers.goithau = id => UI.detail({
    coll: 'goithau', id,
    head: g => { const x = L.gt(g), hd = S.all('hopdong').filter(h => h.goiThauId === g.id); return '<div class="gap mb">' + UI.chip(x.st, x.label) + (x.note ? '<span class="chip plain ' + (x.over ? 'quahan' : 'saphan') + '">' + e(x.note) + '</span>' : '') + (x.chuaHD ? '<span class="chip plain saphan">Đã có kết quả, chưa nhập hợp đồng</span>' : '') + (U.num(g.giaTrung) && U.num(g.giaGoiThau) ? '<span class="tag">Chênh lệch so với giá gói thầu: ' + U.fmtMoney(U.num(g.giaGoiThau) - U.num(g.giaTrung)) + ' đồng (' + U.fmtPct(U.pct(U.num(g.giaGoiThau) - U.num(g.giaTrung), U.num(g.giaGoiThau))) + ')</span>' : '') + '</div>' + A.gtStepper(g) + A.nsLKHtml(g.nsId); },
    // Hợp đồng đã ký của gói thầu: hiện ngay dưới Giá trúng thầu, bấm để mở chi tiết hợp đồng
    dlThem: g => { const hd = S.all('hopdong').filter(h => h.goiThauId === g.id).sort((a, b) => U.cmp(a.ngayKy, b.ngayKy)); return [{ sau: 'giaTrung', nhan: 'Hợp đồng đã ký', html: hd.map(h => { const x = L.hd(h); return '<div class="hd-lk"><a href="#" data-open="hopdong:' + e(h.id) + '"><b>' + e(h.so || 'Hợp đồng chưa có số') + '</b></a>' + (h.ngayKy ? ' · ký ' + U.fmtDate(h.ngayKy) : '') + (U.num(x.giaTriHL) ? ' · ' + U.fmtMoney(x.giaTriHL) + ' đồng' : '') + ' · đã thanh toán ' + U.fmtPct(x.tyLeTT, 0) + ' ' + UI.chip(x.st, x.label) + (h.nhaThau && h.nhaThau !== g.nhaThau ? '<div class="small muted">' + e(h.nhaThau) + '</div>' : '') + '</div>'; }).join('') }]; },
    actions: [{ label: 'Soạn văn bản', icon: 'doc', on: g => { const m = UI.modal({ title: 'Soạn văn bản từ gói thầu', size: 'sm', footer: false, body: '<button class="cmd-i" data-vb="tt">' + ic('doc', 17) + '<span class="ct">Tờ trình phê duyệt kế hoạch lựa chọn nhà thầu</span></button><button class="cmd-i" data-vb="qd">' + ic('doc', 17) + '<span class="ct">Quyết định phê duyệt kế hoạch lựa chọn nhà thầu</span></button>' }); UI.on(m.body, 'click', '[data-vb]', b => { m.close(true); A.vbGoiThau(g, b.dataset.vb); }); } }, { label: 'Liên kết nguồn kinh phí', icon: 'link', on: (g, a, reopen) => A.lkNguon('goithau', g, reopen) }, { label: 'Quét hợp đồng, biên bản', icon: 'spark', on: (g, a) => { a.close(true); A.VBD.quetHD({ goiThauId: g.id }, () => A.open('goithau', g.id)); } }, { label: 'Tạo hợp đồng', icon: 'plus', on: (g, a) => { a.close(true); UI.form({ coll: 'hopdong', rec: { goiThauId: g.id, duAnId: g.duAnId, nsId: g.nsId || '', nhaThau: g.nhaThau, giaTri: g.giaTrung || '', ten: g.ten, canBoId: g.canBoId, loaiHD: g.loaiHD || '', thoiGianTH: g.tgThucHienHD || '' }, onSaved: async h => { if (g.trangThai !== 'dakyhd') await S.save('goithau', { id: g.id, trangThai: 'dakyhd' }); A.open('hopdong', h.id); } }); } }]
  });
  /* Xử lý hợp đồng quá (sắp hết) thời hạn: soạn công văn đôn đốc nhà thầu, ghi gia hạn bằng phụ lục, chuyển "đã nghiệm thu, chờ thanh lý" */
  A.hdXuLy = (id, xong) => {
    const h = typeof id === 'string' ? S.get('hopdong', id) : id; if (!h) return;
    const x = L.hd(h), sau = () => { if (xong) xong(); else A.render(); };
    const m = UI.modal({
      title: 'Xử lý thời hạn hợp đồng', sub: (h.so || '') + (h.ten ? ' — ' + U.trunc(h.ten, 90) : ''), size: 'sm', footer: false,
      body: (x.note ? '<div class="note ' + (x.over ? 'bad' : '') + ' mb">' + e(x.note) + (x.han ? ' (hạn ' + U.fmtDate(x.han) + ')' : '') + '</div>' : '') +
        '<button class="cmd-i" data-xl="dd">' + ic('doc', 17) + '<span class="ct">Soạn công văn đôn đốc nhà thầu<span class="small muted" style="display:block;white-space:normal">Gửi ' + e(h.nhaThau || 'nhà thầu') + ', yêu cầu báo cáo nguyên nhân, cam kết thời gian hoàn thành</span></span></button>' +
        '<button class="cmd-i" data-xl="gh">' + ic('calendar', 17) + '<span class="ct">Ghi nhận gia hạn (phụ lục hợp đồng)<span class="small muted" style="display:block;white-space:normal">Thời hạn mới được dùng để tính cảnh báo</span></span></button>' +
        (h.trangThai === 'nghiemthu' ? '' : '<button class="cmd-i" data-xl="nt">' + ic('check', 17) + '<span class="ct">Đã nghiệm thu, chuyển sang chờ thanh lý<span class="small muted" style="display:block;white-space:normal">Hết cảnh báo quá hạn; theo dõi việc thanh lý, thanh toán còn lại</span></span></button>')
    });
    UI.on(m.body, 'click', '[data-xl]', async b => {
      const k = b.dataset.xl;
      if (k === 'dd') { m.close(true); A.vbHopDong(h, 'dd'); return; }
      if (k === 'nt') {
        if (!await UI.confirm({ title: 'Chuyển sang chờ thanh lý', msg: 'Chuyển hợp đồng ' + (h.so || '') + ' sang trạng thái "Đã nghiệm thu, chưa thanh lý"?' + (!(h.nghiemThu || []).length ? '\n\nHợp đồng chưa ghi lần nghiệm thu nào; nên ghi nghiệm thu để theo dõi thanh toán.' : ''), ok: 'Chuyển' })) return;
        try { await S.save('hopdong', { id: h.id, trangThai: 'nghiemthu' }, { note: 'Chuyển chờ thanh lý' }); m.close(true); UI.toast('Đã chuyển sang chờ thanh lý.', 'ok'); sau(); } catch (er) { UI.fail(er); }
        return;
      }
      m.close(true);
      const g = UI.modal({
        title: 'Ghi nhận gia hạn hợp đồng', sub: (h.so || '') + ' · thời hạn hiện tại ' + (x.han ? U.fmtDate(x.han) : 'chưa có'), size: 'sm',
        body: '<div class="fld"><label for="gh_so">Số phụ lục</label><input class="inp" id="gh_so" value="' + e('PL' + String((h.phuLuc || []).length + 1).padStart(2, '0')) + '"></div>' +
          '<div class="fld"><label for="gh_ng">Ngày ký phụ lục</label><input class="inp" type="date" id="gh_ng" value="' + U.today() + '"></div>' +
          '<div class="fld"><label for="gh_den">Gia hạn đến ngày</label><input class="inp" type="date" id="gh_den"></div>' +
          '<div class="fld"><label for="gh_nd">Nội dung, lý do</label><input class="inp" id="gh_nd" value="Gia hạn thời gian thực hiện hợp đồng"></div>',
        buttons: ['sp', { label: 'Hủy', on: a => a.close() }, { label: 'Lưu gia hạn', cls: 'primary', icon: 'check', on: async a => {
          const v = i => $('#' + i, a.body).value.trim(), den = v('gh_den');
          if (!v('gh_so')) { UI.toast('Nhập số phụ lục.', 'bad'); return; }
          if (!U.isISO(den)) { UI.toast('Chọn ngày gia hạn đến.', 'bad'); return; }
          if (x.han && den <= x.han) { UI.toast('Ngày gia hạn phải sau thời hạn hiện tại (' + U.fmtDate(x.han) + ').', 'bad'); return; }
          try { await S.save('hopdong', { id: h.id, phuLuc: (h.phuLuc || []).concat([{ so: v('gh_so'), ngay: v('gh_ng'), noiDung: v('gh_nd'), giaHanDen: den }]) }, { note: 'Gia hạn đến ' + U.fmtDate(den) }); a.close(); UI.toast('Đã ghi gia hạn đến ' + U.fmtDate(den) + '.', 'ok'); sau(); } catch (er) { UI.fail(er); }
        } }]
      });
    });
  };
  A.openers.hopdong = id => UI.detail({
    coll: 'hopdong', id,
    head: h => { const x = L.hd(h), K = (c, l, v, sub) => '<div class="kpi ' + c + ' static"><span class="k-l">' + l + '</span><span class="k-v">' + v + '</span><span class="k-s">' + (sub || '&nbsp;') + '</span></div>';
      return '<div class="gap mb">' + UI.chip(x.st, x.label) + (x.note ? '<span class="chip plain ' + (x.over ? 'quahan' : 'saphan') + '">' + e(x.note) + '</span>' : '') + (x.giaHan ? '<span class="chip plain">Đã gia hạn đến ' + U.fmtDate(x.han) + '</span>' : '') + (x.tamUngCao ? '<span class="chip plain saphan">Tạm ứng lớn hơn số đã thanh toán</span>' : '') + '</div>' +
        (x.canhBao.length ? '<div class="mb">' + x.canhBao.map(c => '<div class="issue s' + c.sev + '" style="cursor:default"><span class="lv"></span><span><span class="t">' + e(c.t) + '</span></span></div>').join('') + '</div>' : '') +
        '<div class="kpis mb">' + K('acc', 'Giá trị hợp đồng' + ((h.phuLuc || []).length ? ' sau ' + h.phuLuc.length + ' phụ lục' : ''), '<small>' + U.fmtShort(x.giaTriHL) + '</small>', (h.phuLuc || []).length ? 'Ký ban đầu ' + U.fmtShort(h.giaTri) : (h.loaiHD || '')) +
        K('', 'Tạm ứng còn phải thu hồi', '<small>' + U.fmtShort(x.tamUngCon) + '</small>', 'Đã tạm ứng ' + U.fmtShort(h.tamUng)) +
        K('teal', 'Đã nghiệm thu', '<small>' + U.fmtShort(x.nghiemThu) + '</small>', (h.nghiemThu || []).length + ' lần' + (x.ntChuaTT > 0.5 ? ' · chưa thanh toán ' + U.fmtShort(x.ntChuaTT) : '')) +
        K('ok', 'Đã thanh toán', U.fmtPct(x.tyLeTT), U.fmtShort(x.thanhToan) + ' · còn ' + U.fmtShort(x.conLai)) +
        K(x.over ? 'bad' : x.near ? 'warn' : 'info', 'Thời hạn hợp đồng', x.han ? '<small>' + U.fmtDate(x.han) + '</small>' : '—', h.tienDoKL ? 'Khối lượng thực hiện ' + U.fmtPct(h.tienDoKL, 0) : '') + '</div>' + A.nsLKHtml(L.hdNsId(h)); },
    extraTabs: [{ t: 'Tiến độ thanh toán', html: h => A.hdTTHtml(h), bind: (body, h) => A.hdTTBind(body, h) }],
    actions: [{ label: 'Xử lý thời hạn', icon: 'calendar', on: (h, a, reopen) => { a.close(true); A.hdXuLy(h.id, () => A.open('hopdong', h.id)); } }, { label: 'Soạn văn bản', icon: 'doc', on: h => { const m = UI.modal({ title: 'Soạn văn bản từ hợp đồng', size: 'sm', footer: false, body: '<button class="cmd-i" data-vb="dd">' + ic('doc', 17) + '<span class="ct">Công văn đôn đốc nhà thầu</span></button><button class="cmd-i" data-vb="nt">' + ic('doc', 17) + '<span class="ct">Biên bản nghiệm thu</span></button><button class="cmd-i" data-vb="tl">' + ic('doc', 17) + '<span class="ct">Biên bản thanh lý hợp đồng</span></button>' }); UI.on(m.body, 'click', '[data-vb]', b => { m.close(true); A.vbHopDong(h, b.dataset.vb); }); } }, { label: 'Liên kết nguồn kinh phí', icon: 'link', on: (h, a, reopen) => A.lkNguon('hopdong', h, reopen) }, { label: 'Quét phụ lục, biên bản', icon: 'spark', on: (h, a) => { a.close(true); A.VBD.quetHD({ hopDongId: h.id }, () => A.open('hopdong', h.id)); } }, { label: 'Ghi nghiệm thu', icon: 'check', on: (h, a, reopen) => payDialog(h, reopen, 'nt') }, { label: 'Ghi thanh toán', icon: 'coins', on: (h, a, reopen) => payDialog(h, reopen, 'tt') }]
  });
  /* B1, B2. Tiến độ thanh toán theo đợt, danh mục hồ sơ thanh toán từng đợt */
  A.hdTTHtml = h => {
    const x = L.hd(h), t = L.hdTT(h, x), fs = U.fmtShort, LD = k => A.optLabel('loaiDotTT', k);
    if (!t.dots.length) return '<div class="note">Chưa nhập kế hoạch thanh toán. Bấm <b>Sửa</b> → mục "Kế hoạch thanh toán theo đợt" để nhập các đợt theo điều khoản thanh toán của hợp đồng (tạm ứng, thanh toán khối lượng, thanh toán lần cuối), ngày dự kiến và tỷ lệ hoặc số tiền. Phần mềm sẽ so với số đã tạm ứng, đã thanh toán và nhắc khi đến hạn mà còn thiếu hồ sơ.</div>';
    const xong = t.dots.filter(o => o.xong).length, can = t.dots.filter(o => !o.xong && (o.cham || o.sap !== undefined));
    return '<div class="kpis mb"><div class="kpi acc static"><span class="k-l">Kế hoạch thanh toán</span><span class="k-v"><small>' + fs(t.tongKH) + '</small></span><span class="k-s">' + t.dots.length + ' đợt · giá trị HĐ ' + fs(x.giaTriHL) + '</span></div>' +
      '<div class="kpi ok static"><span class="k-l">Đợt đã thanh toán</span><span class="k-v">' + xong + '/' + t.dots.length + '</span><span class="k-s">Đã tạm ứng ' + fs(U.num(h.tamUng)) + ' · thanh toán ' + fs(x.thanhToan) + '</span></div>' +
      '<div class="kpi ' + (can.some(o => o.cham) ? 'bad' : can.length ? 'warn' : '') + ' static"><span class="k-l">Đến hạn, chậm</span><span class="k-v">' + can.length + '</span><span class="k-s">' + (can.length ? can.map(o => e(o.d.dot)).join(', ') : 'Không có') + '</span></div></div>' +
      (t.canhBao.length ? '<div class="mb">' + t.canhBao.map(c => '<div class="issue s' + c.sev + '" style="cursor:default"><span class="lv"></span><span><span class="t">' + e(c.t) + '</span></span></div>').join('') + '</div>' : '') +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Đợt</th><th>Loại</th><th>Ngày dự kiến</th><th class="num">Số tiền</th><th class="num">Lũy kế kế hoạch</th><th>Điều kiện</th><th>Tình trạng</th><th>Hồ sơ thanh toán</th></tr></thead><tbody>' +
      t.dots.map((o, i) => '<tr><td class="strong">' + e(o.d.dot) + '</td><td>' + e(LD(o.loai)) + '</td><td class="nowrap">' + U.fmtDate(o.d.ngayDK) + '</td><td class="num">' + fs(o.tien) + (U.num(o.d.soTien) > 0 ? '' : ' <span class="muted">' + U.fmtNum(U.num(o.d.tyLe), 0) + '%</span>') + '</td><td class="num">' + fs(o.lk) + '</td><td class="small">' + e(o.d.dieuKien || '') + '</td><td>' + UI.chip(o.st, o.label) + '</td><td><button class="btn sm' + (o.hsDu < o.hsCan && !o.xong ? '' : ' ghost') + '" data-hstt="' + i + '">' + ic('check', 14) + o.hsDu + '/' + o.hsCan + '</button></td></tr>').join('') + '</tbody></table></div>' +
      '<p class="small muted mt">So khớp theo lũy kế: đợt tạm ứng so với "Đã tạm ứng"; các đợt khác so với tổng "Các lần thanh toán". Danh mục hồ sơ là danh mục tham khảo thường dùng khi gửi Kho bạc kiểm soát chi; đánh dấu "Không áp dụng" cho hồ sơ hợp đồng không yêu cầu.</p>';
  };
  A.hdTTBind = (body, h0) => {
    UI.on(body, 'click', '[data-hstt]', b => {
      const h = S.get('hopdong', h0.id), t = L.hdTT(h), o = t.dots[+b.dataset.hstt]; if (!o) return;
      const key = L.hdDotKey(o.d), cur = Object.assign({}, (h.hsTT || {})[key] || {}), ds = L.HS_TT[o.loai] || [];
      const m = UI.modal({
        title: 'Hồ sơ thanh toán — ' + o.d.dot, sub: 'Hợp đồng ' + (h.so || '') + ' · ' + U.fmtShort(o.tien) + (o.d.ngayDK ? ' · dự kiến ' + U.fmtDate(o.d.ngayDK) : ''), size: 'sm',
        body: '<table class="tbl"><thead><tr><th>Hồ sơ</th><th>Đã có</th><th>Không áp dụng</th></tr></thead><tbody>' + ds.map(c => '<tr><td>' + e(c[1]) + '</td><td><input type="checkbox" data-co="' + c[0] + '" aria-label="Đã có: ' + e(c[1]) + '"' + (cur[c[0]] === 'co' ? ' checked' : '') + '></td><td><input type="checkbox" data-ko="' + c[0] + '" aria-label="Không áp dụng: ' + e(c[1]) + '"' + (cur[c[0]] === 'ko' ? ' checked' : '') + '></td></tr>').join('') + '</tbody></table>',
        buttons: ['sp', { label: 'Hủy', on: a => a.close() }, { label: 'Lưu hồ sơ', cls: 'primary', icon: 'check', on: async a => {
          const v = {}; ds.forEach(c => { const co = a.body.querySelector('[data-co="' + c[0] + '"]').checked, ko = a.body.querySelector('[data-ko="' + c[0] + '"]').checked; if (co) v[c[0]] = 'co'; else if (ko) v[c[0]] = 'ko'; });
          await S.save('hopdong', { id: h.id, hsTT: Object.assign({}, h.hsTT || {}, { [key]: v }) }, { note: 'Hồ sơ thanh toán ' + o.d.dot });
          a.close(true); const box = body.querySelector(':scope > div:last-child'); if (box) box.innerHTML = A.hdTTHtml(S.get('hopdong', h.id));
        } }]
      });
      m.body.querySelectorAll('[data-co],[data-ko]').forEach(cb => cb.onchange = () => { if (!cb.checked) return; const k = cb.dataset.co || cb.dataset.ko, other = m.body.querySelector(cb.dataset.co ? '[data-ko="' + k + '"]' : '[data-co="' + k + '"]'); if (other) other.checked = false; });
    });
  };
  /* Xuất danh sách gói thầu đang lọc: chọn cột, nhóm theo KHLCNT, dòng cộng */
  const hdCuaGT = g => S.all('hopdong').find(h => h.goiThauId === g.id) || null;
  const soNgay = (so, ngay) => [so, U.fmtDate(ngay)].filter(Boolean).join(' ngày ');
  const GT_COT = [
    ['ten', 'Tên gói thầu, nội dung mua sắm', 1, 48, g => g.ten || ''],
    ['duAn', 'Thuộc chương trình, dự án', 1, 36, g => Sc.refName('duan', g.duAnId) || ''],
    ['donVi', 'Đơn vị đề xuất, thực hiện', 0, 24, g => Sc.refName('donvi', g.donViId) || ''],
    ['loai', 'Loại gói thầu', 0, 16, g => g.loai || ''],
    ['nguonVon', 'Nguồn vốn', 0, 20, g => g.nguonVon || ''],
    ['duToan', 'Dự toán mua sắm (đồng)', 0, 18, g => U.num(g.duToan) || '', 1],
    ['giaGoiThau', 'Giá gói thầu (đồng)', 1, 18, g => U.num(g.giaGoiThau) || '', 1],
    ['hinhThuc', 'Hình thức LCNT', 1, 20, g => g.hinhThuc || ''],
    ['phuongThuc', 'Phương thức LCNT', 0, 18, g => g.phuongThuc || ''],
    ['loaiHD', 'Loại hợp đồng', 0, 16, g => g.loaiHD || ''],
    ['tgBatDauLCNT', 'Thời gian bắt đầu LCNT', 0, 16, g => g.tgBatDauLCNT || ''],
    ['tgThucHienHD', 'Thời gian thực hiện HĐ', 0, 16, g => g.tgThucHienHD || ''],
    ['qdKH', 'QĐ phê duyệt KHLCNT (số, ngày)', 1, 24, g => soNgay(g.qdKHSo, g.qdKHNgay)],
    ['hanLCNT', 'Hạn hoàn thành LCNT', 1, 13, g => U.fmtDate(g.hanLCNT)],
    ['soTBMT', 'Số E-TBMT', 0, 16, g => g.soTBMT || ''],
    ['buoc', 'Bước tiến trình gần nhất', 0, 30, g => { const b = (g.tienTrinh || []).slice(-1)[0]; return b ? [b.buoc, U.fmtDate(b.ngay), b.soVB].filter(Boolean).join(' · ') : ''; }],
    ['trangThai', 'Tình trạng', 1, 22, g => L.gt(g).label || ''],
    ['canhBao', 'Ghi chú tình trạng (quá hạn…)', 1, 26, g => L.gt(g).note || ''],
    ['nhaThau', 'Nhà thầu trúng thầu', 1, 34, g => g.nhaThau || ''],
    ['qdKQ', 'QĐ phê duyệt kết quả LCNT (số, ngày)', 1, 24, g => soNgay(g.qdKQSo, g.qdKQNgay)],
    ['giaTrung', 'Giá trúng thầu (đồng)', 1, 18, g => U.num(g.giaTrung) || '', 1],
    ['tietKiem', 'Chênh lệch giá gói thầu − giá trúng (đồng)', 0, 18, g => U.num(g.giaTrung) && U.num(g.giaGoiThau) ? U.num(g.giaGoiThau) - U.num(g.giaTrung) : '', 1],
    ['hopDong', 'Hợp đồng (số, ngày ký)', 1, 24, g => { const h = hdCuaGT(g); return h ? soNgay(h.so, h.ngayKy) : ''; }],
    ['canBo', 'Cán bộ theo dõi', 1, 18, g => Sc.refName('canbo', g.canBoId) || ''],
    ['ghiChu', 'Ghi chú', 0, 30, g => g.ghiChu || '']];
  A.xuatGoiThau = (rows, moTa) => {
    const ST = A.vs.xuatGT || (A.vs.xuatGT = { cot: GT_COT.filter(c => c[2]).map(c => c[0]), nhom: true });
    const m = UI.modal({
      title: 'Xuất danh sách gói thầu ra Excel, Word', size: 'lg',
      body: '<p>Xuất <b>' + rows.length + '</b> gói thầu đang hiển thị' + (moTa ? ' — điều kiện lọc: <i>' + e(moTa) + '</i>' : ' (không lọc)') + '. Muốn xuất theo khoảng thời gian, tình trạng… thì đóng hộp này, đặt bộ lọc phía trên danh sách rồi bấm lại "Xuất Excel".</p>' +
        '<div class="gap mt"><b>Cột cần xuất</b><span class="sp"></span><button type="button" class="btn sm ghost" data-c="all">Chọn hết</button><button type="button" class="btn sm ghost" data-c="def">Mặc định</button><button type="button" class="btn sm ghost" data-c="none">Bỏ hết</button></div>' +
        '<div class="gap mt" data-cots>' + GT_COT.map(c => '<label class="check"><input type="checkbox" value="' + c[0] + '"' + (ST.cot.includes(c[0]) ? ' checked' : '') + '>' + e(c[1]) + '</label>').join('') + '</div>' +
        '<div class="gap mt"><label class="check"><input type="checkbox" data-nhom' + (ST.nhom ? ' checked' : '') + '>Nhóm theo quyết định phê duyệt KHLCNT, có dòng cộng từng nhóm</label></div>',
      buttons: [{ label: 'Bảng đầy đủ mọi trường (để nhập lại)', cls: 'ghost', on: a => { a.close(true); UI.exportColl('goithau', rows); } }, 'sp', { label: 'Đóng', on: a => a.close() },
        { label: 'Báo cáo kết quả LCNT', icon: 'report', on: a => { a.close(true); A.baoCaoLCNT(rows, moTa); } },
        { label: 'Xuất Word (phụ lục)', icon: 'doc', on: a => xuat(a, 'doc') },
        { label: 'Xuất Excel', cls: 'primary', icon: 'download', on: a => xuat(a, 'xls') }]
    });
    const xuat = (a, kieu) => {
      const chon = $$('[data-cots] input:checked', m.body).map(i => i.value);
      if (!chon.length) return UI.toast('Chọn ít nhất một cột.', 'warn');
      ST.cot = chon; ST.nhom = $('[data-nhom]', m.body).checked;
      const cs = GT_COT.filter(c => chon.includes(c[0])), n = cs.length + 1, head = ['STT'].concat(cs.map(c => c[1]));
      const cong = (nhan, gs) => [nhan + ' (' + gs.length + ' gói)'].concat(cs.map(c => c[5] ? U.sum(gs, g => U.num(c[4](g))) : ''));
      const data = [];   // mảng dòng; dòng nhóm/tổng là {nhom|tong, cells}
      let stt = 0;
      const dong = g => [++stt].concat(cs.map(c => c[4](g)));
      if (ST.nhom) {
        const mp = new Map(); rows.forEach(g => { const k = A.L0.soKH(g.qdKHSo); (mp.get(k) || mp.set(k, []).get(k)).push(g); });
        Array.from(mp.keys()).sort((a, b) => (a === '') - (b === '') || U.cmp(a, b)).forEach(k => {
          const gs = mp.get(k), g0 = gs.find(g => g.qdKHSo) || {};
          data.push({ nhom: true, cells: cong(k ? 'KHLCNT ' + soNgay(g0.qdKHSo, g0.qdKHNgay) : 'Chưa ghi QĐ phê duyệt KHLCNT', gs) });
          stt = 0; gs.forEach(g => data.push(dong(g)));
        });
      } else rows.forEach(g => data.push(dong(g)));
      data.push({ tong: true, cells: cong('TỔNG CỘNG', rows) });
      if (kieu === 'doc') { UI.xuatWord({ ten: 'goi-thau', tieuDe: 'DANH SÁCH GÓI THẦU, MUA SẮM', moTa: moTa ? 'Điều kiện lọc: ' + moTa : '', head, rows: data, tien: cs.map((c, j) => c[5] ? j + 1 : -1).filter(j => j > 0) }); return a.close(true); }
      const aoa = [['DANH SÁCH GÓI THẦU, MUA SẮM'], [moTa ? 'Điều kiện lọc: ' + moTa : 'Toàn bộ gói thầu trong phần mềm'], ['Xuất ngày ' + U.fmtDate(U.today()) + ' · ' + rows.length + ' gói'], [], head].concat(data.map(r => Array.isArray(r) ? r : r.cells));
      UI.xlsx('goi-thau-' + UI.stamp() + '.xlsx', [{ name: 'Goi thau', aoa, merges: [0, 1, 2].map(r => ({ s: { r, c: 0 }, e: { r, c: n - 1 } })), fmt: '#,##0', widths: [6].concat(cs.map(c => c[3])) }]);
      UI.toast('Đã xuất ' + rows.length + ' gói thầu ra Excel.', 'ok'); a.close(true);
    };
    UI.on(m.body, 'click', '[data-c]', b => { const v = b.dataset.c; $$('[data-cots] input', m.body).forEach(i => { i.checked = v === 'all' || (v === 'def' && GT_COT.find(c => c[0] === i.value)[2] === 1); }); });
  };
  /* Báo cáo tổng hợp kết quả lựa chọn nhà thầu của các gói đang lọc: theo hình thức LCNT, theo loại gói thầu, kèm chi tiết.
     Cấu trúc số liệu thông dụng của báo cáo công tác đấu thầu (số gói, giá gói thầu, giá trúng thầu, chênh lệch, tỷ lệ);
     khi gửi báo cáo chính thức cần chép số liệu vào đúng mẫu biểu do Bộ Tài chính hướng dẫn tại thời điểm báo cáo. */
  A.baoCaoLCNT = (rows, moTa) => {
    const coKQ = rows.filter(g => ['cokq', 'dakyhd'].includes(g.trangThai) && U.num(g.giaTrung)), chua = rows.filter(g => !coKQ.includes(g) && g.trangThai !== 'huy'), huy = rows.filter(g => g.trangThai === 'huy');
    const tk = gs => U.sum(gs, g => U.num(g.giaGoiThau)) - U.sum(gs, g => U.num(g.giaTrung));
    const dongTH = (ten, gs) => { const gg = U.sum(gs, g => U.num(g.giaGoiThau)); return [ten, gs.length, gg, U.sum(gs, g => U.num(g.giaTrung)), tk(gs), gg ? (tk(gs) / gg * 100).toFixed(2).replace('.', ',') : '']; };
    const theo = (key, nhan) => { const mp = new Map(); coKQ.forEach(g => { const k = key(g) || '(chưa ghi ' + nhan + ')'; (mp.get(k) || mp.set(k, []).get(k)).push(g); }); return Array.from(mp.keys()).sort(U.cmp).map(k => dongTH(k, mp.get(k))); };
    const H = ['Nội dung', 'Số gói thầu', 'Tổng giá gói thầu (đồng)', 'Tổng giá trúng thầu (đồng)', 'Chênh lệch (đồng)', 'Tỷ lệ tiết kiệm (%)'];
    const tong = dongTH('TỔNG CỘNG', coKQ);
    const aoa = [['TỔNG HỢP KẾT QUẢ LỰA CHỌN NHÀ THẦU'], [moTa ? 'Phạm vi: ' + moTa : 'Phạm vi: toàn bộ gói thầu trong phần mềm'], ['Xuất ngày ' + U.fmtDate(U.today()) + ' · ' + coKQ.length + ' gói đã có kết quả; ' + chua.length + ' gói chưa có kết quả; ' + huy.length + ' gói hủy'], [],
      ['I. THEO HÌNH THỨC LỰA CHỌN NHÀ THẦU'], H].concat(theo(g => g.hinhThuc, 'hình thức')).concat([tong, [], ['II. THEO LOẠI GÓI THẦU (LĨNH VỰC)'], H]).concat(theo(g => g.loai, 'loại gói thầu')).concat([tong, [],
      ['Ghi chú: chỉ tính các gói ở tình trạng "Đã có kết quả LCNT", "Đã ký hợp đồng" và đã ghi giá trúng thầu. Khi lập báo cáo chính thức, chép số liệu vào đúng mẫu biểu theo hướng dẫn hiện hành của Bộ Tài chính.']]);
    const ct = [['STT', 'Tên gói thầu', 'Loại', 'Hình thức LCNT', 'QĐ KHLCNT', 'QĐ kết quả LCNT', 'Nhà thầu trúng thầu', 'Giá gói thầu (đồng)', 'Giá trúng thầu (đồng)', 'Chênh lệch (đồng)']]
      .concat(coKQ.map((g, i) => [i + 1, g.ten || '', g.loai || '', g.hinhThuc || '', soNgay(g.qdKHSo, g.qdKHNgay), soNgay(g.qdKQSo, g.qdKQNgay), g.nhaThau || '', U.num(g.giaGoiThau), U.num(g.giaTrung), U.num(g.giaGoiThau) - U.num(g.giaTrung)]));
    const cg = [['STT', 'Tên gói thầu', 'Hình thức LCNT', 'Giá gói thầu (đồng)', 'Hạn hoàn thành LCNT', 'Tình trạng', 'Ghi chú']].concat(chua.map((g, i) => { const x = L.gt(g); return [i + 1, g.ten || '', g.hinhThuc || '', U.num(g.giaGoiThau), U.fmtDate(g.hanLCNT), x.label || '', x.note || '']; }));
    UI.xlsx('bao-cao-ket-qua-LCNT-' + UI.stamp() + '.xlsx', [
      { name: 'Tong hop', aoa, fmt: '#,##0', merges: [0, 1, 2].map(r => ({ s: { r, c: 0 }, e: { r, c: 5 } })), widths: [44, 12, 20, 20, 18, 14] },
      { name: 'Chi tiet goi co KQ', aoa: ct, fmt: '#,##0', widths: [6, 48, 14, 20, 24, 24, 34, 18, 18, 18] },
      { name: 'Goi chua co KQ', aoa: cg, fmt: '#,##0', widths: [6, 48, 20, 18, 14, 22, 30] }]);
    UI.toast('Đã xuất báo cáo kết quả LCNT (' + coKQ.length + ' gói có kết quả).', 'ok');
  };

  const NT_BTN = '<button class="btn" data-ntch title="Gộp các cách viết khác nhau của cùng một nhà thầu">' + ic('spark', 16) + 'Chuẩn hóa nhà thầu</button>';
  A.views.dauthau = {
    title: 'Mua sắm, đấu thầu và hợp đồng', sub: 'Nhu cầu mua sắm, kế hoạch lựa chọn nhà thầu, gói thầu, hợp đồng, tạm ứng, thanh toán, nghiệm thu, thanh lý',
    render(root, p) {
      const T = A.vs.dtTab || (A.vs.dtTab = { t: 'gt' }); if (p && p.tab) T.t = p.tab;
      const gts = S.all('goithau'), hds = S.all('hopdong'), hx = hds.map(h => ({ h, x: L.hd(h) })), gx = gts.map(g => L.gt(g));
      root.innerHTML = '<div class="kpis mb"><div class="kpi acc" data-kpi="gt:" role="button" tabindex="0" title="Xem tất cả gói thầu"><span class="k-l">Gói thầu, nhu cầu mua sắm</span><span class="k-v">' + gts.length + '</span><span class="k-s">Tổng giá gói thầu ' + U.fmtShort(U.sum(gts, g => g.giaGoiThau)) + '</span></div><div class="kpi info" data-kpi="gt:danglcnt" role="button" tabindex="0" title="Xem các gói đang lựa chọn nhà thầu"><span class="k-l">Đang lựa chọn nhà thầu</span><span class="k-v">' + gts.filter(g => g.trangThai === 'danglcnt').length + '</span><span class="k-s">' + gts.filter(g => ['nhucau', 'dutoan', 'khlcnt'].includes(g.trangThai || 'nhucau')).length + ' gói chưa tổ chức <a href="#" data-kpi="gt:chuatc">· xem</a></span></div><div class="kpi ' + (gx.some(x => x.over) ? 'bad' : 'ok') + '" data-kpi="gt:quahan" role="button" tabindex="0" title="Xem các gói quá hạn lựa chọn nhà thầu"><span class="k-l">Quá hạn lựa chọn nhà thầu</span><span class="k-v">' + gx.filter(x => x.over).length + '</span><span class="k-s">Theo hạn trong KHLCNT đã nhập</span></div><div class="kpi teal" data-kpi="hd:dang" role="button" tabindex="0" title="Xem các hợp đồng đang thực hiện"><span class="k-l">Hợp đồng đang thực hiện</span><span class="k-v">' + hds.filter(h => (h.trangThai || 'dang') === 'dang').length + '</span><span class="k-s">Tổng giá trị ' + U.fmtShort(U.sum(hds, h => h.giaTri)) + '</span></div><div class="kpi ' + (hx.some(q => q.x.over) ? 'bad' : 'warn') + '" data-kpi="hd:' + (hx.some(q => q.x.over) || !hx.some(q => q.x.near) ? 'quahan' : 'saphet') + '" role="button" tabindex="0" title="Xem các hợp đồng quá hạn (bấm số sắp hết hạn để xem riêng)"><span class="k-l">Hợp đồng quá hạn · sắp hết hạn</span><span class="k-v">' + hx.filter(q => q.x.over).length + ' · <a href="#" data-kpi="hd:saphet" style="color:inherit">' + hx.filter(q => q.x.near).length + '</a></span><span class="k-s">Ngưỡng ' + A.nguong('hdSapHet') + ' ngày</span></div><div class="kpi" data-kpi="hd:chuatl" role="button" tabindex="0" title="Xem các hợp đồng đã nghiệm thu, chưa thanh lý"><span class="k-l">Đã thanh toán</span><span class="k-v">' + (hds.length ? U.fmtPct(U.pct(U.sum(hx, q => q.x.thanhToan), U.sum(hds, h => h.giaTri))) : '—') + '</span><span class="k-s">' + hx.filter(q => q.x.chuaThanhLy).length + ' HĐ nghiệm thu chưa thanh lý</span></div></div>' +
        '<div class="tabs" role="tablist"><button role="tab" data-t="gt" class="' + (T.t === 'gt' ? 'on' : '') + '">Gói thầu, mua sắm (' + gts.length + ')</button><button role="tab" data-t="hd" class="' + (T.t === 'hd' ? 'on' : '') + '">Hợp đồng (' + hds.length + ')</button></div><div data-pane></div>';
      $$('[data-t]', root).forEach(b => b.onclick = () => { T.t = b.dataset.t; A.render(); });
      // Bấm thẻ số liệu: mở danh sách tương ứng, đã lọc sẵn
      const moThe = el => { const [tab, tt] = el.dataset.kpi.split(':'), key = tab === 'gt' ? 'goithau' : 'hopdong', vs = A.vs[key] || (A.vs[key] = { q: '', f: {}, tbl: {} }); T.t = tab; vs.f = tt ? { tt } : {}; vs.q = ''; vs.tbl = Object.assign(vs.tbl || {}, { page: 0 }); A.render(); const tb = $('.tabs', document); if (tb) tb.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      UI.on(root, 'click', '[data-kpi]', (el, x) => { x.preventDefault(); x.stopPropagation(); moThe(el); });
      UI.on(root, 'keydown', '.kpi[data-kpi]', (el, x) => { if (x.key === 'Enter' || x.key === ' ') { x.preventDefault(); moThe(el); } });
      const pane = $('[data-pane]', root);
      if (T.t === 'gt') UI.listView(pane, {
        key: 'goithau', coll: 'goithau', extra: [NT_BTN], rows: () => S.all('goithau'), addLabel: 'Thêm gói thầu', groups: A.dtNhom && A.dtNhom.goithau, groupDefault: 'kh',
        empty: { t: 'Chưa có gói thầu, nhu cầu mua sắm nào', p: 'Theo dõi từ khi phát sinh nhu cầu, duyệt dự toán, duyệt kế hoạch lựa chọn nhà thầu đến khi ký hợp đồng.' },
        filters: [
          { k: 'tt', label: 'Tình trạng', opts: () => [['quahan', 'Quá hạn lựa chọn nhà thầu'], ['chuatc', 'Chưa tổ chức lựa chọn nhà thầu']].concat(A.OPT.ttGT), test: (r, v) => v === 'quahan' ? !!L.gt(r).over : v === 'chuatc' ? ['nhucau', 'dutoan', 'khlcnt'].includes(r.trangThai || 'nhucau') : (r.trangThai || 'nhucau') === v },
          { k: 'ht', label: 'Hình thức', opts: () => A.list('hinhThucLCNT').map(x => [x, x]), test: (r, v) => r.hinhThuc === v },
          { k: 'loai', label: 'Loại', opts: () => A.list('loaiGoiThau').map(x => [x, x]), test: (r, v) => r.loai === v },
          { k: 'cb', label: 'Cán bộ', opts: cbOpts, test: (r, v) => v === '__none' ? !r.canBoId : r.canBoId === v },
          { k: 'da', label: 'Dự án', opts: () => S.all('duan').filter(d => S.all('goithau').some(g => g.duAnId === d.id)).map(d => [d.id, U.trunc(d.ten || d.tenTat || '', 70)]), test: (r, v) => r.duAnId === v }],
        dateRange: [
          { k: 'hanLCNT', label: 'Hạn hoàn thành LCNT', val: g => g.hanLCNT },
          { k: 'qdKHNgay', label: 'Ngày duyệt KHLCNT', val: g => g.qdKHNgay },
          { k: 'qdKQNgay', label: 'Ngày duyệt kết quả LCNT', val: g => g.qdKQNgay || g.qdDHNgay },
          { k: 'ngayKy', label: 'Ngày ký hợp đồng', val: g => (hdCuaGT(g) || {}).ngayKy }],
        exportDlg: A.xuatGoiThau,
        cols: [
          { k: 'ten', label: 'Gói thầu', cls: 'wrap', html: g => '<div class="t1">' + e(g.ten) + '</div><div class="t2">' + e([Sc.refName('duan', g.duAnId), g.loai].filter(Boolean).join(' · ')) + '</div>' },
          { k: 'giaGoiThau', label: 'Giá gói thầu', cls: 'num', val: g => U.num(g.giaGoiThau), html: g => U.fmtMoney(g.giaGoiThau) },
          { k: 'hinhThuc', label: 'Hình thức LCNT', html: g => e(g.hinhThuc || '') + (g.qdKHSo ? '<div class="t2">KHLCNT: ' + e(g.qdKHSo) + '</div>' : '') },
          { k: 'hanLCNT', label: 'Hạn LCNT', cls: 'nowrap', html: g => U.fmtDate(g.hanLCNT) || '<span class="muted">—</span>' },
          { k: 'nhaThau', label: 'Nhà thầu trúng thầu', html: g => g.nhaThau ? e(g.nhaThau) + (U.num(g.giaTrung) ? '<div class="t2">' + U.fmtMoney(g.giaTrung) + ' đồng</div>' : '') : '<span class="muted">—</span>' },
          { k: 'canBoId', label: 'Cán bộ', val: g => Sc.refName('canbo', g.canBoId), html: g => UI.who(g.canBoId) },
          { k: 'trangThai', label: 'Tình trạng', val: g => A.OPT.ttGT.findIndex(o => o[0] === (g.trangThai || 'nhucau')), html: g => { const x = L.gt(g); return UI.chip(x.st, x.label) + (x.note ? '<div class="t2 ' + (x.over ? 'lech' : '') + '">' + e(x.note) + '</div>' : ''); } }],
        onRow: g => A.open('goithau', g.id),
        foot: rs => '<tr><td>Cộng ' + rs.length + ' gói</td><td class="num">' + U.fmtMoney(U.sum(rs, g => g.giaGoiThau)) + '</td><td colspan="5"></td></tr>'
      });
      else UI.listView(pane, {
        key: 'hopdong', coll: 'hopdong', extra: [NT_BTN], rows: () => S.all('hopdong'), addLabel: 'Thêm hợp đồng', groups: A.dtNhom && A.dtNhom.hopdong, groupDefault: 'kh',
        empty: { t: 'Chưa có hợp đồng nào', p: 'Thêm hợp đồng trực tiếp hoặc tạo từ gói thầu đã có kết quả lựa chọn nhà thầu.' },
        filters: [
          { k: 'tt', label: 'Tình trạng', opts: () => [['quahan', 'Quá hạn hợp đồng'], ['saphet', 'Sắp hết hạn'], ['chuatl', 'Nghiệm thu, chưa thanh lý'], ['baolanh', 'Bảo lãnh sắp, đã hết hiệu lực'], ['tamung', 'Còn tạm ứng chưa thu hồi']].concat(A.OPT.ttHD), test: (r, v) => { const x = L.hd(r); return v === 'quahan' ? !!x.over : v === 'saphet' ? !!x.near : v === 'chuatl' ? !!x.chuaThanhLy : v === 'baolanh' ? x.canhBao.some(c => /Bảo/.test(c.t)) : v === 'tamung' ? x.tamUngCon > 0.5 : (r.trangThai || 'dang') === v; } },
          { k: 'cb', label: 'Cán bộ', opts: cbOpts, test: (r, v) => v === '__none' ? !r.canBoId : r.canBoId === v }],
        sort: { k: 'ngayKT', dir: 1 },
        dateRange: [
          { k: 'ngayKy', label: 'Ngày ký hợp đồng', val: h => h.ngayKy },
          { k: 'han', label: 'Thời hạn hoàn thành (kể cả gia hạn)', val: h => L.hdHan(h) },
          { k: 'ngayBD', label: 'Ngày bắt đầu thực hiện', val: h => h.ngayBD },
          { k: 'baoLanh', label: 'Hạn bảo lãnh (tạm ứng hoặc thực hiện HĐ)', val: h => [h.baoLanhTUHan, h.baoLanhTHHan].filter(U.isISO).sort()[0] },
          { k: 'thanhLyNgay', label: 'Ngày thanh lý', val: h => h.thanhLyNgay }],
        cols: [
          { k: 'so', label: 'Số hợp đồng', cls: 'nowrap', html: h => '<b>' + e(h.so) + '</b><div class="t2">' + U.fmtDate(h.ngayKy) + '</div>' },
          { k: 'ten', label: 'Nội dung', cls: 'wrap', html: h => '<div>' + e(h.ten || '') + '</div><div class="t2">' + e(h.nhaThau || '') + '</div>' },
          { k: 'giaTri', label: 'Giá trị', cls: 'num', val: h => L.hdGiaTri(h), html: h => U.fmtMoney(L.hdGiaTri(h)) + ((h.phuLuc || []).length ? '<div class="t2">' + h.phuLuc.length + ' phụ lục</div>' : '') },
          { k: '_tt', label: 'Đã thanh toán', val: h => L.hd(h).tyLeTT || 0, html: h => { const x = L.hd(h); return '<div style="min-width:120px">' + UI.pbar(x.tyLeTT || 0) + '</div><div class="t2">' + U.fmtMoney(x.thanhToan) + '</div>'; } },
          { k: 'ngayKT', label: 'Hạn hoàn thành', cls: 'nowrap', val: h => L.hdHan(h), html: h => { const x = L.hd(h); return (U.fmtDate(x.han) || '<span class="muted">—</span>') + (x.giaHan ? '<div class="t2">đã gia hạn</div>' : '') + (x.canhBao.length ? '<div class="t2 lech">' + x.canhBao.length + ' cảnh báo</div>' : ''); } },
          { k: 'canBoId', label: 'Cán bộ', val: h => Sc.refName('canbo', h.canBoId), html: h => UI.who(h.canBoId) },
          { k: 'trangThai', label: 'Tình trạng', val: h => L.hd(h).st, html: h => { const x = L.hd(h); return UI.chip(x.st, x.label) + (x.note ? '<div class="t2 ' + (x.over ? 'lech' : '') + '">' + e(x.note) + '</div>' : ''); } }],
        onRow: h => A.open('hopdong', h.id),
        foot: rs => '<tr><td colspan="2">Cộng ' + rs.length + ' hợp đồng</td><td class="num">' + U.fmtMoney(U.sum(rs, h => L.hdGiaTri(h))) + '</td><td class="num">' + U.fmtMoney(U.sum(rs, h => L.hd(h).thanhToan)) + '</td><td colspan="3"></td></tr>'
      });
      UI.on(pane, 'click', '[data-ntch]', () => A.chuanHoaNhaThau());
    }
  };
})(App);
