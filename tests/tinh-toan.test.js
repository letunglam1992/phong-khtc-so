// Kiểm thử các phép tính tiền, tỷ lệ của phần mềm (không cần trình duyệt, không cần Excel): node --test tests/tinh-toan.test.js
// Số kỳ vọng tính tay, ghi rõ ở từng trường hợp.
const test = require('node:test'), assert = require('node:assert/strict');
const A = require('./harness-full')();
const S = A.Store, L = A.L, ty = 1e6;
const gan = (a, b, sai) => assert.ok(Math.abs(a - b) <= (sai || 1e-6), a + ' ≠ ' + b);
const lam = () => { S.reset(); A._today = '2026-11-14'; };
const ns = (id, o) => S.put('ngansach', Object.assign({ id, nam: 2026, donViId: 'dv1' }, o));

test('nsTong: chuyển nguồn + dự toán + bổ sung + tăng − giảm − thu hồi − tiết kiệm', () => {
  gan(L.nsTong({ chuyenNguon: 100, duToan: 600, boSung: 50, dcTang: 20, dcGiam: 10, thuHoi: 5, tietKiem: 15 }), 740);
  gan(L.nsTong({ duToan: '1.000' }), 1000);
});

test('nsTree: dòng cha bằng tổng dòng con; phát hiện số tổng trên biểu lệch', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  ns('P', { stt: 'I', noiDung: 'Nhóm', goc: { tong: 1100 * ty, duToan: 900 * ty, boSung: 0 } });
  ns('a', { parentId: 'P', stt: '1', noiDung: 'A', chuyenNguon: 100 * ty, duToan: 600 * ty, tietKiem: 50 * ty, giaiNgan: 130 * ty });
  ns('b', { parentId: 'P', stt: '2', noiDung: 'B', duToan: 350 * ty });
  const t = L.nsTree(2026, null), p = t.flat.find(n => n.r.id === 'P');
  gan(p.sum.tong, 1000 * ty); gan(p.sum.giaiNgan, 130 * ty); gan(t.total.tyLe, 13);
  assert.deepEqual(p.lech.map(l => l.f).sort(), ['duToan', 'tong']);   // biểu: dự toán 900 ≠ 600 + 350; tổng 1.100 ≠ 1.000; ô bổ sung = 0 trên dòng tổng không coi là lệch
});

test('giaiNgan: tỷ lệ, tỷ lệ thời gian, dự báo theo tốc độ từ đầu năm', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  ns('a', { noiDung: 'A', chuyenNguon: 100 * ty, duToan: 600 * ty, tietKiem: 50 * ty, giaiNgan: 130 * ty, gnHist: [{ ngay: '2026-06-30', giaiNgan: 130 * ty }] });
  ns('b', { noiDung: 'B', duToan: 350 * ty, giaiNgan: 0 });
  const g = L.giaiNgan(2026, {});
  gan(g.tong, 1000 * ty); gan(g.gn, 130 * ty); gan(g.tyLe, 13);
  assert.equal(g.asOf, '2026-06-30');
  gan(g.tyLeTG, 181 / 365 * 100, 1e-9);               // 01/01 → 30/06 = 181 ngày
  gan(g.duBao, 130 * ty / 181 * 365, 1);               // một kỳ số liệu: dự báo theo tốc độ bình quân từ đầu năm
  gan(g.conLai, 870 * ty);
  // Nội dung chậm: ngưỡng mặc định 20 điểm so với tỷ lệ thời gian 49,6%
  const d = L.gnDong(2026, {});
  assert.deepEqual(d.filter(x => x.cham).map(x => x.r.id).sort(), ['a', 'b']);   // A: 20% (lệch −29,6), B: 0%
  // Đã có QĐ thu hồi (kể cả gõ thiếu "thu hồ") → không chậm; mới "đề nghị thu hồi" → vẫn chậm
  S.get('ngansach', 'b').tienDo = 'Đã có QĐ thu hồ tại số 580/QĐ-SNNMT ngày 27/8/2026';
  assert.deepEqual(L.gnDong(2026, {}).filter(x => x.cham).map(x => x.r.id), ['a']);
  S.get('ngansach', 'b').tienDo = 'Đề nghị thu hồi số tiền 85.000.000đ'; S.get('ngansach', 'b').ghiChu = 'Quyết định số 12/QĐ-SNNMT thu hồi kinh phí';
  assert.deepEqual(L.gnDong(2026, {}).filter(x => x.cham).map(x => x.r.id), ['a']);
  S.get('ngansach', 'b').ghiChu = '';
  assert.deepEqual(L.gnDong(2026, {}).filter(x => x.cham).map(x => x.r.id).sort(), ['a', 'b']);
  // Ô riêng "Quyết định thu hồi" được ưu tiên; tách số, ngày QĐ từ ghi chú
  S.get('ngansach', 'b').qdThuHoi = '580/QĐ-SNNMT';
  assert.deepEqual(L.gnDong(2026, {}).filter(x => x.cham).map(x => x.r.id), ['a']);
  assert.equal(L.gnDong(2026, {}).find(x => x.r.id === 'b').qdTH, true);
  assert.deepEqual(NhacViec.tachQDThuHoi({ tienDo: 'Đã có QĐ thu hồ tại số 580/QĐ-SNNMT ngày 27/8/2026 - Lý do' }), { so: '580/QĐ-SNNMT', ngay: '2026-08-27' });
  assert.equal(NhacViec.tachQDThuHoi({ tienDo: 'Đề nghị thu hồi số tiền 85.000.000đ' }), null);
  // Đặt mục tiêu tháng 6 = 15% → A (20%) không chậm; B (0%, lệch −15) chưa tới ngưỡng 20 điểm
  S.cfg.gnMucTieu = { 2026: [2, 4, 6, 8, 10, 15, 30, 40, 50, 60, 80, 100] };
  const g2 = L.giaiNgan(2026, {}); assert.equal(g2.mt.tuDat, true); gan(g2.mtNay, 15); gan(g2.lech, -2);
  assert.deepEqual(L.gnDong(2026, {}).filter(x => x.cham).map(x => x.r.id), []);
});

test('hd: giá trị sau phụ lục, thời hạn gia hạn, còn phải thanh toán, tạm ứng chưa thu hồi', () => {
  lam();
  const x = L.hd({ giaTri: 1000 * ty, ngayKT: '2026-11-30', phuLuc: [{ so: 'PL1', giaTriDC: 100 * ty, giaHanDen: '2026-12-31' }, { so: 'PL2', giaTriDC: -20 * ty }], thanhToan: [{ ngay: '2026-08-01', soTien: 300 * ty }], nghiemThu: [{ ngay: '2026-07-01', giaTri: 500 * ty }], tamUng: 200 * ty, tamUngThuHoi: 50 * ty });
  gan(x.giaTriHL, 1080 * ty); assert.equal(x.han, '2026-12-31'); gan(x.conLai, 780 * ty); gan(x.tamUngCon, 150 * ty); gan(x.ntChuaTT, 200 * ty);
  const q = L.hd({ giaTri: 100, ngayKT: '2026-11-01' }); assert.equal(q.over, true); assert.match(q.note, /13 ngày/);
});

test('bangChu: đọc số tiền bằng chữ', () => {
  const c = [[0, 'Không đồng'], [5, 'Năm đồng'], [15, 'Mười lăm đồng'], [21, 'Hai mươi mốt đồng'], [24, 'Hai mươi tư đồng'], [105, 'Một trăm linh năm đồng'], [110, 'Một trăm mười đồng'],
    [1000005, 'Một triệu không trăm linh năm đồng'], [1250000, 'Một triệu hai trăm năm mươi nghìn đồng'], [2130000000, 'Hai tỷ một trăm ba mươi triệu đồng'],
    [17498748000, 'Mười bảy tỷ bốn trăm chín mươi tám triệu bảy trăm bốn mươi tám nghìn đồng'], [1545000000, 'Một tỷ năm trăm bốn mươi lăm triệu đồng']];
  c.forEach(([v, s]) => assert.equal(A.bangChu(v), s));
});

test('kịch bản giải ngân: thu hồi phần chưa giải ngân, hợp đồng thanh toán không vượt phần còn lại', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  ns('nsA', { noiDung: 'A', duToan: 2000 * ty, giaiNgan: 0 });
  ns('nsB', { noiDung: 'B', duToan: 5000 * ty, giaiNgan: 2500 * ty });
  ns('nsC', { noiDung: 'C', duToan: 3000 * ty, giaiNgan: 600 * ty });
  S.put('hopdong', { id: 'h1', so: 'HĐ1', nsId: 'nsB', giaTri: 2000 * ty });
  // Thu hồi A (2.000), HĐ trên B thanh toán 1.500 → (3.100 + 1.500) / (10.000 − 2.000) = 57,5%
  const r = L.kbTinh(2026, { thu: ['nsA'], them: [{ k: 'hd', id: 'h1', tien: 1500 * ty }] }, {});
  gan(r.tong, 8000 * ty); gan(r.gn, 4600 * ty); gan(r.tyLe, 57.5); gan(r.thu, 2000 * ty); gan(r.them, 1500 * ty);
  // Giải ngân thêm vượt phần còn lại của dòng (B còn 2.500) bị chặn; thu hồi cùng dòng chỉ thu phần còn lại sau giải ngân thêm
  const r2 = L.kbTinh(2026, { thu: ['nsB'], them: [{ k: 'ns', id: 'nsB', tien: 9000 * ty }] }, {});
  gan(r2.them, 2500 * ty); gan(r2.thu, 0); gan(r2.gn, 5600 * ty); gan(r2.tong, 10000 * ty);
});

test('so sánh kỳ: lũy kế tại từng kỳ số liệu', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  const H = a => a.map(([ngay, g]) => ({ ngay, giaiNgan: g * ty }));
  ns('a', { noiDung: 'A', duToan: 5000 * ty, giaiNgan: 2500 * ty, gnHist: H([['2026-08-31', 1000], ['2026-09-30', 1800], ['2026-10-31', 2500]]) });
  ns('b', { noiDung: 'B', duToan: 3000 * ty, giaiNgan: 600 * ty, gnHist: H([['2026-09-30', 600]]) });
  const K = L.gnKy(2026, {});
  assert.deepEqual(K.ky, ['2026-08-31', '2026-09-30', '2026-10-31']);
  gan(K.gnTai('2026-08-31'), 1000 * ty); gan(K.gnTai('2026-09-30'), 2400 * ty); gan(K.gnTai('2026-10-31'), 3100 * ty); gan(K.gnTai('2026-09-15'), 1000 * ty);
});

test('đối chiếu: giải ngân so với thanh toán, tạm ứng hợp đồng gắn nguồn đến ngày số liệu', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  ns('k', { noiDung: 'Khớp', duToan: 1000 * ty, giaiNgan: 300 * ty, ngayGN: '2026-10-31' });
  ns('t', { noiDung: 'Thiếu', duToan: 2000 * ty, giaiNgan: 100 * ty, ngayGN: '2026-10-31' });
  ns('d', { noiDung: 'Dư', duToan: 1000 * ty, giaiNgan: 500 * ty, ngayGN: '2026-10-31' });
  ns('n', { noiDung: 'Không HĐ', duToan: 1000 * ty, giaiNgan: 200 * ty, ngayGN: '2026-10-31' });
  S.put('hopdong', { id: 'h1', nsId: 'k', tamUng: 100 * ty, thanhToan: [{ ngay: '2026-09-01', soTien: 200 * ty }] });
  S.put('hopdong', { id: 'h2', nsId: 't', thanhToan: [{ ngay: '2026-09-01', soTien: 400 * ty }, { ngay: '2026-11-05', soTien: 50 * ty }, { ngay: '2025-12-01', soTien: 999 * ty }] });
  S.put('hopdong', { id: 'h3', nsId: 'd', thanhToan: [{ ngay: '2026-08-01', soTien: 380 * ty }] });
  S.put('hopdong', { id: 'h4', thanhToan: [{ ngay: '2026-08-01', soTien: 50 * ty }] });
  const m = o => Object.fromEntries(L.doiChieu(2026, o).rows.map(x => [x.r.id, [x.st, Math.round(x.chenh / ty)]]));
  assert.deepEqual(m({ tamUng: true }), { k: ['khop', 0], t: ['thieu', -300], d: ['du', 120], n: ['khonghd', 200] });   // t: 50 trả sau ngày số liệu, 999 năm trước không tính
  assert.deepEqual(m({ tamUng: false }).k, ['du', 100]);
  assert.equal(L.doiChieu(2026, {}).hdKhongNguon.length, 1);
  // Giải trình chỉ còn hiệu lực khi số chênh không đổi
  S.get('ngansach', 'd').dcGiaiTrinh = { noiDung: 'Chi ngoài HĐ', chenh: 120 * ty };
  assert.ok(L.doiChieu(2026, {}).rows.find(x => x.r.id === 'd').giaiTrinh);
  S.get('ngansach', 'd').giaiNgan = 520 * ty;
  const d = L.doiChieu(2026, {}).rows.find(x => x.r.id === 'd'); assert.equal(d.giaiTrinh, null); assert.ok(d.giaiTrinhCu);
});

test('quy trình LCNT: bước bị bỏ qua, hạn bước tiếp theo chỉ tính khi đã đối chiếu', () => {
  lam();
  S.cfg.qtLCNT = { 'Chỉ định thầu': { buoc: [{ ten: 'Trình thẩm định kế hoạch lựa chọn nhà thầu' }, { ten: 'Phê duyệt kế hoạch lựa chọn nhà thầu' }, { ten: 'Phê duyệt hồ sơ yêu cầu', han: 10, xn: true, canCu: 'x' }, { ten: 'Phê duyệt kết quả', han: 15 }] } };
  const g = { hinhThuc: 'Chỉ định thầu', trangThai: 'khlcnt', tienTrinh: [{ buoc: 'Phê duyệt kế hoạch lựa chọn nhà thầu', ngay: '2026-10-01' }] };
  const q = L.gtQT(g);
  assert.deepEqual(q.thieu.map(b => b.ten), ['Trình thẩm định kế hoạch lựa chọn nhà thầu']);
  assert.equal(q.tiep.ten, 'Phê duyệt hồ sơ yêu cầu'); assert.equal(q.han, '2026-10-11'); assert.equal(q.qua, true);
  g.tienTrinh.push({ buoc: 'Phê duyệt hồ sơ yêu cầu', ngay: '2026-10-05' });
  const q2 = L.gtQT(g); assert.equal(q2.tiep.ten, 'Phê duyệt kết quả'); assert.equal(q2.han, ''); assert.equal(q2.chuaXN, true);   // 15 ngày chưa đối chiếu → không tính hạn
  assert.equal(L.gtQT({ hinhThuc: 'Đấu thầu rộng rãi' }), null);
});

test('nhắc việc: giải ngân chậm theo mục tiêu tháng đã đặt', () => {
  const t = NhacViec.tomTat({ hopdong: [], canbo: [], donvi: [], ngansach: [{ id: 'a', nam: 2026, noiDung: 'A', duToan: 100, giaiNgan: 30, ngayGN: '2026-10-31' }, { id: 'b', nam: 2026, noiDung: 'B', duToan: 100, giaiNgan: 10, ngayGN: '2026-10-31' }] },
    { today: '2026-11-14', gnLech: 20, mucTieu: { 2026: [0, 0, 0, 0, 0, 0, 0, 0, 0, 40, 0, 0] } });
  assert.equal(t.tuDat, true); gan(t.chuan, 40); assert.deepEqual(t.gn.map(x => x.ten), ['B']);   // A: 30% (−10), B: 10% (−30)
});

test('đọc biểu: lấy cột lũy kế, ngày "đến ngày", STT có dấu chấm cuối', () => {
  const H = ['TT', 'Nội dung', 'KP chuyển nguồn', 'Dự toán giao đầu năm 2026', 'KP Bổ sung trong năm', 'Tổng KP được sử dụng', 'Kinh phí đã giải ngân (từ ngày 16/10/2026 đến ngày 15/11/2026)', 'Lũy kế giải ngân', 'Kinh phí còn lại'];
  const rows = [['BÁO CÁO GIẢI NGÂN'], H,
    ['I', 'Đơn vị A', 0, 300, 0, 300, 15, 150, 150],
    [1, 'Mục 1', 0, 100, 0, 100, 5, 60, 40],
    ['1.1.', 'Việc 1.1', 0, 100, 0, 100, 5, 60, 40],
    ['1.2.', 'Việc 1.2', 0, 0, 0, 0, 0, 0, 0],
    [2, 'Mục 2', 0, 200, 0, 200, 10, 90, 110]];
  const p = L.parseBudget(rows, rows);
  assert.equal(p.cols.giaiNgan, 7); assert.equal(p.ngaySoLieu, '2026-11-15');
  const it = p.items; assert.equal(it[2].level, 2); assert.equal(it[3].level, 2); assert.equal(it[4].level, 1);   // 1.2. là anh em của 1.1., không phải con
  gan(it[2].giaiNgan, 60); assert.equal(p.warnings.length, 0);
});

test('sổ nhận biểu: mỗi ngày nhập biểu là một kỳ, lũy kế cộng dòng chi tiết, tăng so với kỳ trước', () => {
  lam();
  S.put('ngansach', { id: 'g', nam: 2026, donViId: 'dv1', noiDung: 'Nhóm' });
  ns('a', { parentId: 'g', duToan: 100 * ty, gnHist: [{ ngay: '2026-10-15', giaiNgan: 20 * ty, nguon: 'excel', tep: 'pl10.xls' }, { ngay: '2026-11-15', giaiNgan: 50 * ty, nguon: 'excel', tep: 'pl11.xls', vb: 'CV 12' }] });
  ns('b', { parentId: 'g', duToan: 100 * ty, gnHist: [{ ngay: '2026-10-15', giaiNgan: 10 * ty, nguon: 'excel' }, { ngay: '2026-11-02', giaiNgan: 15 * ty, nguon: 'tay' }] });
  const k = L.nsKyBieu(2026);
  assert.deepEqual(k.map(x => x.ngay), ['2026-11-15', '2026-10-15']);   // mốc nhập tay không là một kỳ
  gan(k[1].gn, 30 * ty); gan(k[0].gn, 65 * ty); gan(k[0].tang, 35 * ty); assert.equal(k[1].tang, null);   // 50 + 15 (b lấy mốc gần nhất ≤ 15/11)
  gan(k[0].ty, 32.5); assert.equal(k[0].vb, 'CV 12'); assert.equal(k[1].tep, 'pl10.xls');
  assert.equal(L.nsKyBieu(2026, 'dv2').length, 0);
});

test('mã ngân sách: tách Chương-Loại-Khoản, lấy theo dòng cha, xác định nguồn', () => {
  lam();
  assert.deepEqual(L.nsMaTach('Kinh phí được giao tự chủ Chương 412, Loại 340, khoản 341'), { chuong: '412', loai: '340', khoan: '341' });
  assert.deepEqual(L.nsMaTach('C412; K341'), { chuong: '412', loai: '', khoan: '341' });
  assert.equal(L.nsMaTach('(Chương 412, Loại 100 - Khoản 123)').khoan, '123');
  ns('g', { noiDung: 'Kinh phí không tự chủ Chương 412, Loại 280, khoản 282' });
  ns('a', { parentId: 'g', noiDung: 'Điều tra rừng', duToan: 100 * ty, giaiNgan: 40 * ty });
  ns('c', { noiDung: 'Tiết kiệm 10% thực hiện CCTL', duToan: 50 * ty });
  ns('t', { noiDung: 'Kinh phí khen thưởng theo NĐ 73', duToan: 50 * ty });
  const m = L.nsMa(S.get('ngansach', 'a'));
  assert.equal(m.khoan, '282'); assert.equal(m.nguon, 'khongtuchu'); assert.equal(m.src.khoan, 'cha');
  assert.equal(L.nsMa(S.get('ngansach', 'c')).nguon, 'cctl'); assert.equal(L.nsMa(S.get('ngansach', 't')).nguon, 'thuong');
  S.get('ngansach', 'a').maNguon = 'nstw'; assert.equal(L.nsMa(S.get('ngansach', 'a')).nguon, 'nstw');   // trường đã nhập được ưu tiên
  // tỷ lệ nhiệm vụ chuyên môn: bỏ CCTL, tiền thưởng khỏi mẫu số
  const leaves = ['a', 'c', 't'].map(id => { const r = S.get('ngansach', id); return { r, sum: { tong: L.nsTong(r), giaiNgan: U_num(r.giaiNgan) } }; });
  const cm = L.nsTyLeCM(leaves); gan(cm.ty, 40); assert.equal(cm.boQua, 2);   // chung: 40/200 = 20%
});
function U_num(v) { return +v || 0; }

test('đơn vị dự toán và phòng: phòng không hiện trừ khi đang có dòng dự toán', () => {
  lam();
  S.put('donvi', { id: 'vp', ten: 'Văn phòng Sở' }); S.put('donvi', { id: 'kh', ten: 'Phòng Kế hoạch - Tài chính' }); S.put('donvi', { id: 'ql', ten: 'QLMT', loai: 'phong' }); S.put('donvi', { id: 'x', ten: 'Phòng X', loai: 'dutoan' });
  assert.equal(L.laPhong(S.get('donvi', 'vp')), false); assert.equal(L.laPhong(S.get('donvi', 'kh')), true); assert.equal(L.laPhong(S.get('donvi', 'ql')), true); assert.equal(L.laPhong(S.get('donvi', 'x')), false);
  assert.deepEqual(L.dvDuToan().map(d => d.id).sort(), ['vp', 'x']);
  S.put('ngansach', { id: 'n', nam: 2026, donViId: 'kh', noiDung: 'Nhập nhầm', boSung: 1 });
  assert.deepEqual(L.dvDuToan().map(d => d.id).sort(), ['kh', 'vp', 'x']);
});

test('sổ quyết định: khớp, chưa có căn cứ, giảm trùng làm dòng âm', () => {
  lam();
  ns('d', { noiDung: 'Đề án trung tâm chế biến', duToan: 1450 * ty, dcGiam: 1995.4865 * ty });   // giảm hai lần 1.450 + 545,4865
  ns('e', { noiDung: 'Phần mềm', duToan: 29 * ty, tietKiem: 2 * ty });
  S.put('qddt', { id: 'q1', nam: 2026, so: '1155/QĐ-SNNMT', loai: 'giao', dong: [{ nsId: 'd', cot: 'duToan', soTien: 1450 * ty }, { nsId: 'e', cot: 'duToan', soTien: 29 * ty }] });
  S.put('qddt', { id: 'q2', nam: 2026, so: '580/QĐ-SNNMT', loai: 'dieuchinh', dong: [{ nsId: 'd', cot: 'dcGiam', soTien: 1450 * ty }, { nsId: 'xoa', cot: 'dcTang', soTien: 5 }] });
  const dc = L.qdDoiChieu(2026);
  const o = (id, c) => dc.dong.find(x => x.r.id === id && x.cot === c);
  assert.equal(o('d', 'duToan').st, 'khop'); assert.equal(o('e', 'tietKiem').st, 'chuaqd');
  assert.equal(o('d', 'dcGiam').st, 'lech'); gan(o('d', 'dcGiam').chenh, 545.4865 * ty);
  assert.equal(dc.am.length, 1); assert.equal(dc.am[0].r.id, 'd');   // 1.450 − 1.995,4865 < 0
  assert.equal(dc.mat.length, 1);
});

test('nhắc việc: gói có kết quả chưa có HĐ, chưa ghi đăng tải kết quả, sắp hạn LCNT, HĐ nghiệm thu chưa thanh lý', () => {
  const t = NhacViec.tomTat({ hopdong: [{ id: 'h', so: 'HD1', trangThai: 'nghiemthu', giaTri: 100, nghiemThu: [{ ngay: '2026-10-01', giaTri: 100 }], thanhToan: [] }],
    goithau: [{ id: 'g1', ten: 'A', trangThai: 'cokq', qdKQSo: '9/QĐ', qdKQNgay: '2026-09-01' }, { id: 'g2', ten: 'B', trangThai: 'danglcnt', hanLCNT: '2026-11-25' }, { id: 'g3', ten: 'C', hinhThuc: 'Đặt hàng', trangThai: 'dakyhd', qdKQSo: '1/QĐ' }],
    ngansach: [], canbo: [], donvi: [] }, { today: '2026-11-19' });
  assert.deepEqual(t.dt.map(x => x.ten + ':' + x.viec.slice(0, 20)), ['A:Đã có kết quả từ 01/', 'HD1:Đã nghiệm thu ngày 0', 'A:Chưa ghi bước "Đăng ', 'B:Sắp đến hạn lựa chọn']);
  assert.match(NhacViec.thu(t, { today: '2026-11-19' }).html, /4\. Gói thầu, hợp đồng cần xử lý tiếp \(4\)/);
});

test('đọc biểu: STT "3.1" bị Excel đổi thành ngày (46025) được trả lại; ghép dòng đánh số lại, viết khác giữa biểu đơn vị và biểu tổng hợp', () => {
  const rows = [['BÁO CÁO'], ['TT', 'Nội dung', 'KP chuyển nguồn', 'Dự toán giao đầu năm', 'KP bổ sung', 'Tăng', 'Giảm', 'Thu hồi', 'Tổng KP được sử dụng', 'Kinh phí đã giải ngân đến 26/11/2026', 'Còn lại'],
    ['I', 'ĐƠN VỊ THỬ', 0, 100, 0, 0, 0, 0, 100, 10, 90], [3, 'Kinh phí không tự chủ', 0, 100, 0, 0, 0, 0, 100, 10, 90], [46025, 'Chương 412, khoản 332', 0, 100, 0, 0, 0, 0, 100, 10, 90],
    ['-', 'Kinh phí tiếp nhận dân di cư tự do năm 2026', 0, 90, 0, 0, 0, 0, 90, 10, 80], ['-', 'Lệ phí cấp giấy', 0, 10, 0, 0, 0, 0, 10, 0, 10]];
  const p = L.parseBudget(rows, null), c = p.items.find(x => /Chương 412/.test(x.noiDung));
  assert.equal(c.stt, '3.1'); assert.ok(c.isGroup);
  const old = [{ id: 'a', stt: '(3)', noiDung: 'Kinh phí tiếp nhận dân di cư tự do', duToan: 90, parentId: 'g' }, { id: 'g', stt: '3', noiDung: 'Kinh phí không tự chủ' }];
  const m = L.nsGhepDong(p.items, old), i = p.items.findIndex(x => /dân di cư/.test(x.noiDung));
  assert.equal(m[i] && m[i].id, 'a');
});

test('đọc biểu: cột "KP thu hồi, giữ lại tiết kiệm chi trong năm" chỉ trừ một lần (100 - 10 = 90)', () => {
  const rows = [['BÁO CÁO'], ['TT', 'Nội dung', 'KP chuyển nguồn', 'Dự toán giao đầu năm', 'KP bổ sung', 'Tăng', 'Giảm', 'KP thu hồi, giữ lại tiết kiệm chi trong năm', 'Tổng KP được sử dụng', 'Kinh phí đã giải ngân đến 29/11/2026', 'Còn lại'],
    ['I', 'ĐƠN VỊ THỬ', 0, 100, 0, 0, 0, 10, 90, 50, 40], ['1', 'Kinh phí tự chủ', 0, 100, 0, 0, 0, 10, 90, 50, 40]];
  const p = L.parseBudget(rows, null), x = p.items.find(i => i.stt === '1');
  assert.equal(p.cols.tietKiem, undefined); assert.equal(L.nsTong(x), 90);
});

test('nhắc mốc: bảo lãnh, hợp đồng còn đúng 30, 15, 7 ngày hoặc hết hạn hôm nay', () => {
  const t = NhacViec.tomTat({ hopdong: [
    { id: 'a', so: '01', trangThai: 'dang', baoLanhTHHan: '2027-01-03', ngayKT: '2026-12-19' },
    { id: 'b', so: '02', trangThai: 'dang', baoLanhTUHan: '2026-12-11', tamUng: 100, tamUngThuHoi: 0 },
    { id: 'c', so: '03', trangThai: 'dang', baoLanhTHHan: '2026-12-20', ngayKT: '2026-12-04' }], ngansach: [], canbo: [], donvi: [], goithau: [] }, { today: '2026-12-04' });
  const m = NhacViec.mocHomNay(t);
  assert.deepEqual(m.bl.map(x => [x.ten, x.con]), [['02', 7], ['01', 30]]);
  assert.deepEqual(m.hd.map(x => [x.ten, x.con]), [['03', 0], ['01', 15]]);
  assert.equal(NhacViec.thuMoc(m, { today: '2026-12-04' }).soViec, 4);
});

test('dự báo cuối năm (C1): từng dòng theo tốc độ 60 ngày gần nhất, đến 31/12 và 31/01, không vượt kế hoạch', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  // A: 01/09 = 100, 31/10 = 160 → 60 tr/60 ngày = 1 tr/ngày; còn 61 ngày đến 31/12 → 221; thêm 31 ngày → 252
  ns('a', { noiDung: 'A', duToan: 400 * ty, giaiNgan: 160 * ty, gnHist: [{ ngay: '2026-09-01', giaiNgan: 100 * ty }, { ngay: '2026-10-31', giaiNgan: 160 * ty }] });
  // B: tốc độ cao, chạm trần kế hoạch
  ns('b', { noiDung: 'B', duToan: 100 * ty, giaiNgan: 90 * ty, gnHist: [{ ngay: '2026-09-01', giaiNgan: 30 * ty }, { ngay: '2026-10-31', giaiNgan: 90 * ty }] });
  const d = L.gnDuBao(2026, {}), a = d.rows.find(x => x.r.id === 'a'), b = d.rows.find(x => x.r.id === 'b');
  gan(a.tocDo, 1 * ty, 1); gan(a.db12, 221 * ty, 1); gan(a.db01, 252 * ty, 1); assert.equal(a.muc, 'cao');   // 63% < 80%
  gan(b.db12, 100 * ty, 1); gan(b.db01, 100 * ty, 1); assert.equal(b.muc, 'dat');
  assert.equal(d.ngayThem01, 31); assert.ok(d.duBao01 >= d.duBao12 && d.duBao01 <= 500 * ty);
  assert.equal(d.rows[0].r.id, 'a');   // xếp theo phần có thể còn lại lớn nhất
});

test('tiến độ thanh toán (B1, B2): số tiền theo tỷ lệ, so khớp lũy kế, chậm, thiếu hồ sơ, tổng lệch giá trị HĐ', () => {
  lam();
  const h = { id: 'h1', so: '01/HĐ', giaTri: 1000 * ty, trangThai: 'dang', tamUng: 300 * ty, thanhToan: [{ ngay: '2026-10-01', soTien: 200 * ty }],
    keHoachTT: [{ dot: 'Tạm ứng', loai: 'tamung', ngayDK: '2026-03-01', tyLe: 30 },
      { dot: 'Đợt 1', loai: 'khoiluong', ngayDK: '2026-10-01', tyLe: 40 },          // 400 tr; mới trả 200 → chậm 44 ngày (01/10 → 14/11)
      { dot: 'Đợt 2', loai: 'cuoi', ngayDK: '2026-11-20', soTien: 200 * ty }],       // còn 6 ngày, chưa có hồ sơ → nhắc
    hsTT: { 'dot 1': { bbnt: 'co', bxd: 'co', dntt: 'co', hdon: 'ko', rut: 'co' } } };
  S.put('hopdong', h);
  const t = L.hdTT(h), [tu, d1, d2] = t.dots;
  assert.equal(tu.xong, true); gan(tu.tien, 300 * ty);
  gan(d1.tien, 400 * ty); gan(d1.daTra, 200 * ty); assert.equal(d1.cham, 44); assert.equal(d1.hsDu, 5);
  assert.equal(d2.sap, 6); assert.equal(d2.hsDu, 0); gan(d2.lk, 600 * ty);
  gan(t.tongKH, 900 * ty);
  assert.equal(t.canhBao.length, 3);   // đợt 1 chậm, đợt 2 thiếu hồ sơ, tổng 900 ≠ 1.000
  assert.ok(L.hd(h).canhBao.some(c => /chậm 44 ngày/.test(c.t)));
});

test('mục tiêu tuần (mục 1): tăng đều đến 31/12 rồi 31/01; thực tế theo lịch sử, gồm tháng 01 năm sau', () => {
  const NV = require('../src/shared/nhac-viec.js');
  const la = [{ id: 'a', nam: 2026, duToan: 1000 * ty, giaiNgan: 500 * ty, gnHist: [{ ngay: '2026-11-30', giaiNgan: 400 * ty }, { ngay: '2026-12-06', giaiNgan: 500 * ty }] }];
  // Từ 30/11 (đã 400): đến 31/12 cần 90% = 900; đến 31/01 cần 100%
  const T = NV.tuanGN(la, 2026, { tuNgay: '2026-11-30', ty12: 90, ty01: 100 }, '2026-12-07');
  gan(T.gn0, 400 * ty); gan(T.T12, 900 * ty); gan(T.T01, 1000 * ty);
  assert.equal(T.tuan[0].den, '2026-12-06');                       // Chủ nhật đầu tiên
  gan(T.tuan[0].mt, (400 + 500 * 6 / 31) * ty, 1);                  // 6/31 quãng 30/11 → 31/12
  gan(T.tuan[0].tt, 500 * ty);
  assert.ok(T.tuan.some(x => x.den === '2026-12-31')); assert.equal(T.tuan[T.tuan.length - 1].den, '2027-01-31');
  gan(T.tuan[T.tuan.length - 1].mt, 1000 * ty);
  assert.equal(T.tuanNay.den, '2026-12-13');
  gan(T.lech, (500 - 400 - 500 * 6 / 31) * ty, 1);                  // đã vượt mục tiêu tại 06/12
});

test('email thứ Hai (mục 1): tháng 12 có mục nguy cơ cao; tháng 01 xét dự toán năm trước; có dòng mục tiêu tuần', () => {
  const NV = require('../src/shared/nhac-viec.js');
  const data = { ngansach: [{ id: 'a', nam: 2026, stt: '1', noiDung: 'Chậm', duToan: 1000 * ty, giaiNgan: 100 * ty, canBoId: 'c1', gnHist: [{ ngay: '2026-10-01', giaiNgan: 50 * ty }, { ngay: '2026-12-01', giaiNgan: 100 * ty }] },
    { id: 'b', nam: 2026, stt: '2', noiDung: 'Nhanh', duToan: 100 * ty, giaiNgan: 99 * ty, gnHist: [{ ngay: '2026-12-01', giaiNgan: 99 * ty }] }], canbo: [{ id: 'c1', hoTen: 'Cán bộ A' }], donvi: [] };
  const t = NV.tomTat(data, { today: '2026-12-07', mucTieuTuan: { 2026: { tuNgay: '2026-12-01', ty12: 100, ty01: 100 } } });
  assert.deepEqual(t.nc.map(x => x.ten), ['1 Chậm']); assert.equal(t.namNC, 2026); assert.ok(t.tuan);
  const th = NV.thu(t, { today: '2026-12-07' });
  assert.match(th.html, /Mục tiêu theo tuần/); assert.match(th.tieuDe, /1 nội dung nguy cơ/);
  assert.equal(NV.tomTat(data, { today: '2027-01-05' }).namNC, 2026);
  assert.equal(NV.tomTat(data, { today: '2026-06-01' }).nc, undefined);   // giữa năm: không đưa mục này
  assert.equal(NV.tomTat(data, { today: '2026-12-07', canBoId: 'c1' }).nc.length, 1);
});

test('nhập dự toán năm sau (mục 4): dòng chuyển nguồn đã lập chỉ ghép với dòng biểu có số chuyển nguồn; báo dòng chưa khớp khi biểu đã có chuyển nguồn', () => {
  const old = [{ id: 'cn1', stt: '1', noiDung: 'Đo đạc bản đồ', chuyenNguon: 30, tuNamTruocId: 'x1' }, { id: 'cn2', stt: '2', noiDung: 'Kiểm kê đất đai', chuyenNguon: 20, tuNamTruocId: 'x2' }];
  // Biểu 2027: "Đo đạc bản đồ" là dự toán giao mới (không có chuyển nguồn) → không ghi đè dòng chuyển nguồn cn1
  const it = [{ stt: '1', noiDung: 'Đo đạc bản đồ', duToan: 100, chuyenNguon: 0, parent: -1 }, { stt: '2', noiDung: 'Kiểm kê đất đai', chuyenNguon: 20, parent: -1 }];
  const m = L.nsGhepDong(it, old);
  assert.equal(m[0], null); assert.equal(m[1].id, 'cn2');
  const d = L.nsDoiChieuCN(it, old, m);
  assert.equal(d.ghep.length, 1); assert.equal(d.chua[0].id, 'cn1'); assert.equal(d.tongCN, 50); assert.equal(d.tongBieu, 20); assert.equal(d.tongChua, 30); assert.equal(d.trung, true);
  assert.equal(L.nsDoiChieuCN(it, [{ id: 'a', noiDung: 'X' }], []), null);
});

test('tổng hợp theo cán bộ (mục 9): giải ngân phụ trách, nguy cơ cao, hợp đồng quá hạn, gói thầu quá hạn LCNT', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' }); S.put('canbo', { id: 'c1', hoTen: 'Nguyễn A' }); S.put('canbo', { id: 'c2', hoTen: 'Trần B' });
  ns('a', { noiDung: 'A', canBoId: 'c1', duToan: 400 * ty, giaiNgan: 160 * ty, gnHist: [{ ngay: '2026-09-01', giaiNgan: 100 * ty }, { ngay: '2026-10-31', giaiNgan: 160 * ty }] });
  ns('b', { noiDung: 'B', duToan: 100 * ty, giaiNgan: 90 * ty });
  S.put('hopdong', { id: 'h1', so: '01/HĐ', nsId: 'a', giaTri: 50 * ty, ngayKT: '2026-10-01', trangThai: 'dang' });   // cán bộ lấy theo dòng dự toán a
  S.put('goithau', { id: 'g1', ten: 'Gói 1', canBoId: 'c2', trangThai: 'danglcnt', hanLCNT: '2026-11-01' });
  const th = L.cbTongHop(2026), a = th.find(o => o.id === 'c1'), b = th.find(o => o.id === 'c2'), k = th.find(o => !o.id);
  gan(a.tong, 400 * ty, 1); gan(a.tyLe, 40, 1e-6); assert.equal(a.nc, 1); gan(a.ncTien, 148 * ty, 1);
  assert.equal(a.hd, 1); assert.equal(a.hdQH, 1); assert.equal(b.gt, 1); assert.equal(b.gtQH, 1); assert.equal(b.quaHan, 1);
  gan(k.tong, 100 * ty, 1); assert.equal(th[th.length - 1].id, '');   // "Chưa phân công" đứng cuối
});

test('hồ sơ nhà thầu (mục 11): gộp cách viết, đúng hạn / hoàn thành chậm / đang quá hạn / gia hạn', () => {
  lam();
  S.put('hopdong', { id: 'h1', so: '01', nhaThau: 'Công ty TNHH Đo đạc Tây Bắc', giaTri: 100 * ty, ngayKy: '2026-03-01', ngayKT: '2026-06-30', trangThai: 'thanhly', nghiemThu: [{ ngay: '2026-06-20', giaTri: 100 * ty }], thanhToan: [{ soTien: 100 * ty }] });
  S.put('hopdong', { id: 'h2', so: '02', nhaThau: 'Cty Đo đạc Tây Bắc', giaTri: 50 * ty, ngayKy: '2026-04-01', ngayKT: '2026-07-31', trangThai: 'nghiemthu', nghiemThu: [{ ngay: '2026-08-15', giaTri: 50 * ty }] });
  // h3: gia hạn bằng phụ lục đến 30/09, nghiệm thu 25/09 → đúng hạn
  S.put('hopdong', { id: 'h3', so: '03', nhaThau: 'CÔNG TY TNHH ĐO ĐẠC TÂY BẮC', giaTri: 30 * ty, ngayKT: '2026-08-31', phuLuc: [{ so: 'PL1', giaHanDen: '2026-09-30' }], trangThai: 'thanhly', nghiemThu: [{ ngay: '2026-09-25' }] });
  S.put('hopdong', { id: 'h4', so: '04', nhaThau: 'Công ty CP Tư vấn X', giaTri: 20 * ty, ngayKT: '2026-10-01', trangThai: 'dang' });
  S.put('goithau', { id: 'g1', ten: 'Gói 1', nhaThau: 'Công ty TNHH Đo đạc Tây Bắc', trangThai: 'dakyhd', giaTrung: 100 * ty });
  const ds = L.ntHoSo(), a = ds[0], b = ds.find(o => /Tư vấn X/.test(o.ten));
  assert.equal(a.soHD, 3); assert.equal(a.cachViet.length, 3); gan(a.giaTri, 180 * ty, 1); gan(a.thanhToan, 100 * ty, 1);
  assert.equal(a.dung, 2); assert.equal(a.tre, 1); assert.equal(a.giaHan, 1); gan(a.tyLeDung, 200 / 3, 1e-6); assert.equal(a.gts.length, 1);
  assert.equal(b.quahan, 1);
});

test('việc cần quyết: tối đa 5, xin ý kiến trước, còn lại theo số tiền; đã kết luận thì chuyển sang theo dõi, quá hạn mà còn vấn đề thì hiện lại', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' }); S.put('canbo', { id: 'cb1', hoTen: 'Cán bộ A' });
  // a: 160/400, 1 tr/ngày → 31/01 còn thiếu 148 tr (nguy cơ cao); b: đã đề xuất chuyển nguồn; c: để dành CCTL → không đưa vào
  const h = [{ ngay: '2026-09-01', giaiNgan: 100 * ty }, { ngay: '2026-10-31', giaiNgan: 160 * ty }];
  ns('a', { noiDung: 'A', canBoId: 'cb1', duToan: 400 * ty, giaiNgan: 160 * ty, gnHist: h });
  ns('b', { noiDung: 'B', duToan: 900 * ty, cuoiNamXL: 'chuyennguon' });
  ns('c', { noiDung: 'Kinh phí tiết kiệm 10% CCTL', duToan: 900 * ty });
  S.put('hopdong', { id: 'h1', so: '01', giaTri: 500 * ty, trangThai: 'dang', ngayKT: '2026-11-01', thanhToan: [{ ngay: '2026-10-01', soTien: 200 * ty }] });
  S.put('hopdong', { id: 'h2', so: '02', giaTri: 90 * ty, trangThai: 'dang', ngayKT: '2027-05-01', nghiemThu: [{ ngay: '2026-10-01', giaTri: 50 * ty }] });
  S.put('hopdong', { id: 'h3', so: '03', giaTri: 90 * ty, trangThai: 'dang', ngayKT: '2027-05-01' });
  for (let i = 1; i <= 3; i++) S.put('goithau', { id: 'g' + i, ten: 'Gói ' + i, giaGoiThau: i * 10 * ty, trangThai: 'danglcnt', hanLCNT: '2026-11-01' });
  for (let i = 1; i <= 3; i++) S.put('nhiemvu', { id: 'n' + i, ten: 'Việc ' + i, nam: 2026, trangThai: 'dang', xinYKien: true, ndXinYKien: 'Xin ý kiến ' + i, han: '2026-12-0' + i });
  let q = L.canQuyet(2026);
  assert.deepEqual(q.chon.map(x => x.khoa), ['yk_n1', 'yk_n2', 'hd_h1', 'dt_2026_dv1', 'tt_h2']);
  gan(q.chon[2].tien, 300 * ty); gan(q.chon[3].tien, 148 * ty, 1); gan(q.chon[4].tien, 50 * ty); assert.equal(q.chon[3].nguoi, 'Cán bộ A'); assert.equal(q.chon[3].han, '2026-12-31');
  assert.deepEqual(q.conLai.map(x => x.khoa), ['gt_g3', 'gt_g2', 'gt_g1', 'yk_n3']);
  // Kết luận: hợp đồng h1 hạn 20/11, việc xin ý kiến n1
  S.put('canquyet', { id: 'cq_hd_h1', khoa: 'hd_h1', ngay: '2026-11-14', han: '2026-11-20', ketLuan: 'Gia hạn' });
  S.put('canquyet', { id: 'cq_yk_n1', khoa: 'yk_n1', ngay: '2026-11-14', han: '2026-11-15', boiCanh: 'Xin ý kiến 1' });
  q = L.canQuyet(2026); assert.ok(!q.chon.some(x => ['hd_h1', 'yk_n1'].includes(x.khoa))); assert.deepEqual(q.theoDoi.map(t => t.x.khoa), ['hd_h1']);
  A._today = '2026-11-21'; q = L.canQuyet(2026);
  assert.equal(q.chon.find(x => x.khoa === 'hd_h1').truoc.ketLuan, 'Gia hạn'); assert.ok(!q.chon.concat(q.conLai).some(x => x.khoa === 'yk_n1'), 'đã cho ý kiến thì không hỏi lại');
  S.get('nhiemvu', 'n1').ndXinYKien = 'Nội dung mới'; assert.ok(L.canQuyet(2026).chon.some(x => x.khoa === 'yk_n1'));
  S.get('hopdong', 'h1').trangThai = 'thanhly'; assert.ok(L.canQuyet(2026).daHet.some(r => r.khoa === 'hd_h1'));
});

test('nhật ký dự báo: cùng kết quả với L.giaiNgan; chấm lệch theo điểm %; không lưu trùng', () => {
  lam(); S.put('donvi', { id: 'dv1', ten: 'VP Sở' });
  ns('a', { noiDung: 'A', duToan: 1000 * ty, giaiNgan: 500 * ty, gnHist: [{ ngay: '2026-04-10', giaiNgan: 100 * ty }, { ngay: '2026-07-19', giaiNgan: 200 * ty }, { ngay: '2026-10-27', giaiNgan: 500 * ty }] });
  gan(L.duBaoTai(2026, '2026-10-27').db12, L.giaiNgan(2026, {}).duBao, 1);
  // Kỳ 10/4 (ngày thứ 100): bình quân 1 tr/ngày → 31/12 = 365; tại 27/10 (ngày 300) ngụ ý 300, thực tế 500 → thấp hơn 20 điểm %
  // Kỳ 19/7 (ngày 200): hai cách đều 1 tr/ngày → tại ngày 300 ngụ ý 300 → −20 điểm %
  let c = L.duBaoCham(2026); assert.equal(c.moc, '2026-10-27'); assert.equal(c.xong, false); assert.equal(c.soCham, 2);
  gan(c.ds[0].db12, 365 * ty, 1); gan(c.ds[0].lech, -20, 1e-6); gan(c.ds[1].lech, -20, 1e-6); gan(c.tb, 20, 1e-6); gan(c.huong, -20, 1e-6); assert.equal(c.ds[2].lech, null); assert.ok(c.ds[0].dungLai);
  const r = L.duBaoCanLuu(2026); assert.equal(r.id, 'db_2026_2026-10-27'); S.put('dubao', r); assert.equal(L.duBaoCanLuu(2026), null);
  c = L.duBaoCham(2026); assert.equal(c.ds.length, 3); assert.ok(!c.ds[2].dungLai);
  // Dòng không có số liệu theo ngày: không lập dự báo
  lam(); ns('a', { noiDung: 'A', duToan: 10 * ty }); assert.equal(L.duBaoCanLuu(2026), null); assert.equal(L.duBaoCham(2026), null);
});

test('kế hoạch thanh toán hợp đồng đến 31/12: chỉ phần chưa trả, đúng hạn trong năm, không vượt phần còn lại của dòng dự toán', () => {
  lam(); ns('a', { noiDung: 'A', duToan: 100 * ty, giaiNgan: 40 * ty }); ns('b', { noiDung: 'B', duToan: 500 * ty });
  S.put('hopdong', { id: 'h1', so: '1', nsId: 'a', giaTri: 200 * ty, trangThai: 'dang', thanhToan: [{ ngay: '2026-10-01', soTien: 40 * ty }], keHoachTT: [{ dot: 'Đợt 1', soTien: 40 * ty, ngayDK: '2026-10-01' }, { dot: 'Đợt 2', soTien: 160 * ty, ngayDK: '2026-12-15' }] });
  S.put('hopdong', { id: 'h2', so: '2', nsId: 'b', giaTri: 100 * ty, trangThai: 'dang', keHoachTT: [{ dot: 'Đợt 1', soTien: 30 * ty, ngayDK: '2026-12-01' }, { dot: 'Đợt 2', soTien: 70 * ty, ngayDK: '2027-02-01' }] });
  const k = L.keHoachTTCon(2026); assert.equal(k.soHD, 2); gan(k.tien, 90 * ty);   // a: min(160, còn 60) + b: 30
});

test('ghép biểu mới với dòng cũ: dòng tổng đổi tên vẫn ghép theo dòng con (không để lại dòng tổng cũ cộng trùng); nhóm có dòng con khác thì không ghép', () => {
  lam(); ns('n3', { stt: '3', noiDung: 'Kinh phí không tự chủ' });
  ns('g', { stt: '3.4', parentId: 'n3', noiDung: 'Chương 412, Khoản 332 (nguồn thu sử dụng đất 10%)' });
  ns('c1', { stt: '(1)', parentId: 'g', noiDung: 'Đo đạc bản đồ địa chính', duToan: 100 }); ns('c2', { stt: '(2)', parentId: 'g', noiDung: 'Xây dựng cơ sở dữ liệu đất đai', duToan: 200 });
  const it = (stt, noiDung, parent, isGroup, duToan) => ({ stt, noiDung, parent, isGroup, duToan: duToan || 0 }), old = S.all('ngansach');
  const bieu = (a, b) => [it('3', 'Kinh phí không tự chủ', -1, true), it('3.4', 'Chương 412, Khoản 332', 0, true), it('(1)', a, 1, false, 100), it('(2)', b, 1, false, 200)];
  assert.deepEqual(L.nsGhepDong(bieu('Đo đạc bản đồ địa chính', 'Xây dựng cơ sở dữ liệu đất đai'), old).map(r => r && r.id), ['n3', 'g', 'c1', 'c2']);
  assert.equal(L.nsGhepDong([it('3', 'Kinh phí không tự chủ', -1, true), it('3.4', 'Chương 412, Khoản 332', 0, true), it('(1)', 'Trồng rừng thay thế', 1, false, 7), it('(2)', 'Mua sắm ô tô', 1, false, 8)], old)[1], null);
});

test('cần giải ngân bình quân: theo tháng khi còn từ 30 ngày, theo ngày khi còn dưới 30 ngày, hết năm hoặc hết kinh phí thì không tính', () => {
  const g = (ngay, gn) => { lam(); ns('a', { noiDung: 'A', duToan: 400 * ty, giaiNgan: gn * ty, gnHist: [{ ngay, giaiNgan: gn * ty }] }); return L.giaiNgan(2026, {}); };
  let b = L.gnCanBQ(g('2026-10-31', 100)); assert.equal(b.dv, 'tháng'); gan(b.v, 150 * ty, 1); gan(b.ky, 2, 1e-9);
  b = L.gnCanBQ(g('2026-12-28', 100)); assert.equal(b.dv, 'ngày'); gan(b.v, 100 * ty, 1); assert.equal(b.ky, 3);
  assert.match(L.gnDeXuat(2026, {}).map(x => x.t).join(' '), /bình quân [^/]+\/ngày/);
  assert.equal(L.gnCanBQ(g('2026-12-31', 100)), null); assert.equal(L.gnCanBQ(g('2026-10-31', 400)), null);
});
