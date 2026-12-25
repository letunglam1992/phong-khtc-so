// Kiểm thử máy chủ Apps Script (gas/Code.gs) trên bộ giả lập tối thiểu. node --test tests/gas.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');

const { env } = require('./gas-env.js');
const QD = 'SỞ NÔNG NGHIỆP VÀ MÔI TRƯỜNG\nSố: 900/QĐ-SNNMT\nSơn La, ngày 06 tháng 11 năm 2026\nQUYẾT ĐỊNH\nPhê duyệt kết quả lựa chọn nhà thầu gói thầu tư vấn thử nghiệm\n- Tên gói thầu: Tư vấn lập hồ sơ mời thầu\n- Tên nhà thầu trúng thầu: Công ty Thử Nghiệm\n- Giá trúng thầu: 456.000.000 đồng';

test('xác thực: sai mã, sai ứng dụng', () => {
  const e = env();
  assert.match(e.post({ key: 'SAI', action: 'info' }).error, /Sai mã bí mật/);
  assert.match(JSON.parse(e.g.doPost({ postData: { contents: JSON.stringify({ app: 'khac', key: 'KHOA' }) } }).s).error, /Sai ứng dụng/);
  assert.equal(e.post({ action: 'info' }).version, 3);
});
test('mã bí mật: dán đè Code.gs (dòng MA_BI_MAT chưa sửa) vẫn dùng mã đã lưu trong Thuộc tính tập lệnh; chưa có mã thì báo', () => {
  const e = env({ giuMa: true, props: { MA_BI_MAT: 'KHOA' } });
  assert.equal(e.post({ action: 'info' }).version, 3);
  assert.match(e.post({ key: 'SAI', action: 'info' }).error, /Sai mã bí mật/);
  const e2 = env({ giuMa: true });
  assert.match(e2.post({ action: 'info' }).error, /Chưa đặt mã bí mật/);
  const e3 = env();   // dòng MA_BI_MAT đã sửa → lưu vào Thuộc tính tập lệnh
  e3.post({ action: 'info' }); assert.equal(e3.g.PropertiesService.getScriptProperties().getProperty('MA_BI_MAT'), 'KHOA');
});

test('đồng bộ: đẩy, tải, chống ghi đè', () => {
  const e = env(), pl = { app: 'khtc-so-son-la', data: { nhiemvu: [] }, exportedBy: 'A' };
  assert.equal(e.post({ action: 'push', baseRev: 0, payload: pl }).rev, 1);
  assert.deepEqual(e.post({ action: 'pull' }).payload.data, { nhiemvu: [] });
  assert.equal(e.post({ action: 'push', baseRev: 0, payload: pl }).conflict, true);
  assert.equal(e.post({ action: 'push', baseRev: 0, force: true, payload: pl }).rev, 2);
});
test('văn bản đến: tự tạo thư mục, tải lên tệp chữ, AI đọc, chờ duyệt, đánh dấu đã xử lý', () => {
  const e = env({ ai: b => ({ code: 200, json: { text: '```json\n{"loai":"kqlcnt_qd","so_van_ban":"900/QĐ-SNNMT","ket_qua":{"ten_goi_thau":"Tư vấn lập hồ sơ mời thầu","nha_thau":"Công ty Thử Nghiệm","gia_trung_thau":"456.000.000 đồng"}}\n```' } }) });
  const st = e.post({ action: 'inboxGet' });
  assert.equal(st.folder_name, 'KHTC_So_VAN_BAN_DEN');
  const up = e.post({ action: 'inboxUpload', name: 'qd900.txt', mime: 'text/plain', data: Buffer.from(QD).toString('base64') });
  assert.equal(up.state.summary.cho_doc, 1);
  const r = e.post({ action: 'inboxProcess' });
  assert.equal(r.processed, 1); assert.equal(r.summary.cho_duyet, 1);
  const it = r.items[0];
  assert.equal(it.result.loai, 'kqlcnt_qd'); assert.equal(it.result.ket_qua.gia_trung_thau, 456000000); assert.equal(it.result.nguon_trich, 'ai');
  assert.equal(it.result.ngay_van_ban, '2026-11-06', 'ngày AI bỏ sót được bổ sung từ quy tắc');
  assert.match(e.fetches[0].body.messages[0].content, /Trả về DUY NHẤT một đối tượng JSON/);
  assert.equal(e.files.find(f => f.name === 'qd900.txt').folder.name, 'Đã đọc', 'tệp đã đọc chuyển vào thư mục Đã đọc');
  const d = e.post({ action: 'inboxResolve', id: it.id, status: 'da_xu_ly', by: 'Lâm', applied: 'Cập nhật gói thầu' });
  assert.equal(d.summary.cho_duyet, 0);
  assert.equal(e.post({ action: 'inboxProcess' }).processed, 0, 'không đọc lại tệp đã đọc');
});
test('PDF scan: Drive OCR; AI lỗi → vẫn có kết quả theo quy tắc', () => {
  const e = env({ ocrText: QD, ai: () => ({ code: 500, json: { error: 'boom' } }) });
  e.post({ action: 'inboxGet' }); const fd = e.folders.find(f => f.name === 'KHTC_So_VAN_BAN_DEN'); e.mk('scan.pdf', '%PDF', 'application/pdf', fd);
  const r = e.post({ action: 'inboxProcess' }), x = r.items[0];
  assert.equal(x.status, 'cho_duyet'); assert.equal(x.result.cach_doc, 'Drive OCR'); assert.equal(x.result.nguon_trich, 'quy_tac');
  assert.match(x.result.ai_loi, /HTTP 500/); assert.equal(x.result.ket_qua.gia_trung_thau, 456000000);
});
test('AI hết hạn mức (429): giữ ở hàng chờ, hẹn thử lại, không đánh lỗi', () => {
  const e = env({ ai: () => ({ code: 429, json: {} }) });
  e.post({ action: 'inboxUpload', name: 'a.txt', mime: 'text/plain', data: Buffer.from(QD).toString('base64') });
  const r = e.post({ action: 'inboxProcess' });
  assert.equal(r.summary.cho_doc, 1); assert.equal(r.deferred, true); assert.ok(r.items[0].retry_at);
});
test('chưa bật Drive API: PDF báo lỗi rõ ràng; thử lại được', () => {
  const e = env({ noDrive: true });
  e.post({ action: 'inboxGet' }); e.mk('scan.pdf', '%PDF', 'application/pdf', e.folders.find(f => f.name === 'KHTC_So_VAN_BAN_DEN'));
  const r = e.post({ action: 'inboxProcess' });
  assert.equal(r.items[0].status, 'loi'); assert.match(r.items[0].error, /Drive API/);
  assert.equal(e.post({ action: 'inboxRetry', id: r.items[0].id }).items[0].status, 'loi');
});
test('chọn thư mục: liên kết sai, liên kết đúng; bật, tắt tự động', () => {
  const e = env(), fd = e.g.DriveApp.createFolder('Thu muc rieng');
  assert.match(e.post({ action: 'inboxSetFolder', folder: 'C:\\van ban' }).error, /liên kết thư mục/);
  assert.equal(e.post({ action: 'inboxSetFolder', folder: fd.getUrl() }).folder_name, 'Thu muc rieng');
  assert.match(e.post({ action: 'inboxSetAuto', on: true }).msg, /15 phút/); assert.equal(e.triggers.length, 1);
  e.post({ action: 'inboxSetAuto', on: true }); assert.equal(e.triggers.length, 1, 'không tạo trùng trigger');
  e.post({ action: 'inboxSetAuto', on: false }); assert.equal(e.triggers.length, 0);
});
test('gọi thẳng Cloudflare khi có CF_ACCOUNT_ID + CF_API_TOKEN', () => {
  const e = env({ ai: (b, url) => ({ code: 200, json: { choices: [{ message: { content: '{"loai":"khac","trich_yeu":"x"}' } }] } }) });
  e.props.CF_ACCOUNT_ID = 'acc'; e.props.CF_API_TOKEN = 'tok';
  const r = e.post({ action: 'aiTest' }); assert.equal(r.ok, true);
  assert.match(e.fetches[0].url, /api\.cloudflare\.com\/client\/v4\/accounts\/acc\/ai\/v1\/chat\/completions/);
  assert.equal(e.fetches[0].body.chat_template_kwargs.enable_thinking, false);
});
test('aiChat: hộp chat gọi AI qua máy chủ (khi trình duyệt bị Worker chặn tên miền)', () => {
  const e = env({ ai: b => ({ code: 200, json: { text: 'Trả lời ' + b.messages.length + ' tin' } }) });
  const r = e.post({ action: 'aiChat', messages: [{ role: 'system', content: 'a' }, { role: 'user', content: 'b' }, { role: 'tool', content: 'x' }], max_tokens: 500 });
  assert.equal(r.ok, true); assert.equal(r.text, 'Trả lời 1 tin', 'gộp system vào user, bỏ vai lạ'); assert.equal(e.fetches[0].body.max_tokens, 500);
  assert.match(e.post({ action: 'aiChat', messages: [] }).error, /Thiếu/);
  assert.match(e.post({ key: 'SAI', action: 'aiChat', messages: [{ role: 'user', content: 'b' }] }).error, /Sai mã/);
});
test('Worker: mô hình mặc định lỗi 3030 → tự thử mô hình kế tiếp', () => {
  const e = env({ ai: b => b.model ? { code: 200, json: { text: 'OK từ ' + b.model, model: b.model } } : { code: 502, json: { error: '3030: Internal Server Error' } } });
  const r = e.post({ action: 'aiChat', messages: [{ role: 'user', content: 'x' }] });
  assert.equal(r.ok, true); assert.equal(r.model, '@cf/google/gemma-4-26b-a4b-it'); assert.equal(e.fetches.length, 2);
  assert.equal(e.fetches[0].body.messages.length, 1, 'gộp system vào user');
  const e2 = env({ ai: () => ({ code: 502, json: { error: '3030: Internal Server Error' } }) });
  assert.match(e2.post({ action: 'aiChat', messages: [{ role: 'user', content: 'x' }] }).error, /mặc định: 3030.*gemma-4-26b-a4b-it: 3030.*glm-4\.7-flash: 3030/);
});
test('đọc văn bản không chạy chồng; kết quả đọc không ghi đè thao tác duyệt xảy ra trong lúc đọc', () => {
  const e = env();
  e.props.DANG_DOC_DEN = String(Date.now());
  assert.equal(e.post({ action: 'inboxProcess' }).busy, true);
  delete e.props.DANG_DOC_DEN;
  e.post({ action: 'inboxUpload', name: 'a.txt', mime: 'text/plain', data: Buffer.from(QD).toString('base64') });
  e.post({ action: 'inboxUpload', name: 'b.txt', mime: 'text/plain', data: Buffer.from(QD).toString('base64') });
  const r1 = e.post({ action: 'inboxProcess', max: 1 }), a = r1.items.find(x => x.status === 'cho_duyet');
  // Trong lúc đọc tệp b, cán bộ bỏ qua tệp a: mô phỏng bằng cách đánh dấu trước khi đọc tiếp
  e.post({ action: 'inboxResolve', id: a.id, status: 'bo_qua', by: 'x' });
  const r2 = e.post({ action: 'inboxProcess' });
  assert.equal(r2.items.find(x => x.id === a.id).status, 'bo_qua'); assert.equal(r2.summary.cho_duyet, 1);
  assert.equal(e.props.DANG_DOC_DEN, undefined, 'xóa cờ đang đọc sau khi xong');
});
test('Worker trả khối JSON chỉ có suy luận (content null) → thử mô hình kế tiếp', () => {
  const raw = JSON.stringify({ id: 'chatcmpl-x', choices: [{ message: { role: 'assistant', content: null, reasoning: '1. Analyze' } }] });
  const e = env({ ai: b => b.model === '@cf/zai-org/glm-4.7-flash' ? { code: 200, json: { text: 'Có 2 gói thầu [1].', model: b.model } } : { code: 200, json: { text: raw, model: b.model || 'x' } } });
  const r = e.post({ action: 'aiChat', messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'x' }] });
  assert.equal(r.text, 'Có 2 gói thầu [1].'); assert.equal(e.fetches.length, 3); assert.equal(e.fetches[2].body.max_tokens, 3500);
});

// ---------- Đồng bộ theo bản ghi, tài khoản, sao lưu ----------
const rec = (id, ten, at, extra) => Object.assign({ id, ten, updatedAt: at, updatedBy: 'x' }, extra || {});
test('đồng bộ theo bản ghi: hai máy, gộp thay đổi, xung đột giữ bản sửa sau cùng, xóa', () => {
  const e = env();
  let a = e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'Việc 1', '2026-11-10T01:00:00Z') }, { c: 'nhiemvu', v: rec('n2', 'Việc 2', '2026-11-10T01:00:00Z') }, { c: 'lichsu', v: rec('l1', 'x', 'z') }] });
  assert.equal(a.rev, 1); assert.equal(a.changes.length, 0, 'không trả lại bản ghi vừa gửi');
  const b = e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'goithau', v: rec('g1', 'Gói 1', '2026-11-10T02:00:00Z') }] });
  assert.equal(b.changes.length, 2, 'máy B nhận 2 việc của máy A'); assert.ok(!b.changes.some(x => x.c === 'lichsu'), 'không đồng bộ nhật ký');
  // A và B cùng sửa n1 sau lần đồng bộ: B sửa sau → giữ bản B
  e.post({ action: 'syncDelta', since: b.rev, changes: [{ c: 'nhiemvu', v: rec('n1', 'Việc 1 (B sửa)', '2026-11-10T05:00:00Z') }] });
  a = e.post({ action: 'syncDelta', since: 1, changes: [{ c: 'nhiemvu', v: rec('n1', 'Việc 1 (A sửa)', '2026-11-10T04:00:00Z') }], deletes: [{ c: 'nhiemvu', id: 'n2', at: '2026-11-10T04:00:00Z' }] });
  assert.equal(a.conflicts.length, 1); assert.equal(a.conflicts[0].giu, 'maychu');
  assert.equal(a.changes.find(x => x.v.id === 'n1').v.ten, 'Việc 1 (B sửa)', 'máy A nhận bản B (mới hơn)');
  assert.ok(a.changes.some(x => x.c === 'goithau'));
  const c = e.post({ action: 'syncDelta', since: 0 });
  assert.ok(c.deletes.some(x => x.id === 'n2') && !c.changes.some(x => x.v.id === 'n2'), 'máy mới nhận lệnh xóa n2');
  assert.equal(e.post({ action: 'pull' }).payload.data.nhiemvu.length, 1, 'tải toàn bộ (định dạng sao lưu) vẫn dùng được');
});
test('dọn dấu xóa quá 90 ngày; máy lâu chưa đồng bộ nhận danh sách id; trả dung lượng và thời gian', () => {
  const e = env();
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'A', '2026-01-01T00:00:00Z') }, { c: 'nhiemvu', v: rec('n2', 'B', '2026-01-01T00:00:00Z') }] });
  e.post({ action: 'syncDelta', since: 1, deletes: [{ c: 'nhiemvu', id: 'n2', at: '2026-02-01T00:00:00Z' }] });
  const f = e.files.find(x => x.name === 'khtc-so-son-la-du-lieu.json' && !x.trashed); const kho = JSON.parse(f.content);
  kho.del.nhiemvu.n2.t = '2020-01-01T00:00:00.000Z'; f.content = JSON.stringify(kho);
  const r = e.post({ action: 'syncDelta', since: 1 });
  assert.ok(!JSON.parse(f.content).del.nhiemvu.n2, 'đã dọn dấu xóa cũ');
  assert.deepEqual(r.ids.nhiemvu, ['n1'], 'máy cũ nhận danh sách id để tự bỏ n2');
  assert.ok(r.kb >= 0 && typeof r.ms === 'number');
  assert.equal(e.post({ action: 'syncDelta', since: r.rev }).ids, null, 'máy đã cập nhật: không gửi danh sách id');
  assert.ok('kb' in e.post({ action: 'info' }));
});
test('tài khoản: tạo, đăng nhập, phân quyền cán bộ / chỉ xem, phiên giả bị từ chối', () => {
  const e = env();
  assert.match(e.post({ action: 'userSet', tenDN: 'kien', ten: 'Trịnh Trung Kiên', vaiTro: 'canbo', canBoId: 'cb_kien', matKhau: 'ngan' }).error, /ít nhất 8/);
  assert.equal(e.post({ action: 'userSet', tenDN: 'kien', ten: 'Trịnh Trung Kiên', vaiTro: 'canbo', canBoId: 'cb_kien', matKhau: 'matkhau-kien-1' }).ok, true);
  e.post({ action: 'userSet', tenDN: 'lanhdao', ten: 'Lãnh đạo Sở', vaiTro: 'xem', matKhau: 'matkhau-xem-1' });
  const post = b => JSON.parse(e.g.doPost({ postData: { contents: JSON.stringify(Object.assign({ app: 'khtc-so-son-la' }, b)) } }).s);
  assert.match(post({ action: 'login', tenDN: 'kien', matKhau: 'sai-mat-khau' }).error, /Sai tên đăng nhập/);
  const lg = post({ action: 'login', tenDN: 'Kien', matKhau: 'matkhau-kien-1' });
  assert.equal(lg.ok, true); assert.equal(lg.user.vaiTro, 'canbo');
  // quản trị tạo dữ liệu: 1 việc của Kiên, 1 việc của người khác, 1 cán bộ
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'Việc Kiên', 't1', { chuTriId: 'cb_kien' }) }, { c: 'nhiemvu', v: rec('n2', 'Việc người khác', 't1', { chuTriId: 'cb_nga' }) }, { c: 'canbo', v: rec('cb_kien', 'Kiên', 't1') }] });
  const r = post({ token: lg.token, action: 'syncDelta', since: 1, changes: [{ c: 'nhiemvu', v: rec('n1', 'Kiên sửa', 't2', { chuTriId: 'cb_kien' }) }, { c: 'nhiemvu', v: rec('n2', 'Kiên sửa việc người khác', 't2', { chuTriId: 'cb_nga' }) }, { c: 'canbo', v: rec('cb_kien', 'Kiên đổi tên', 't2') }, { c: 'nhiemvu', v: rec('n3', 'Việc mới của Kiên', 't2', { chuTriId: 'cb_kien' }) }] });
  assert.deepEqual(r.rejected.map(x => x.id).sort(), ['cb_kien', 'n2'], 'cán bộ không sửa được việc người khác, danh mục cán bộ');
  assert.equal(r.user.ten, 'Trịnh Trung Kiên');
  const xem = post({ action: 'login', tenDN: 'lanhdao', matKhau: 'matkhau-xem-1' });
  const r2 = post({ token: xem.token, action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'Lãnh đạo sửa', 't3', { chuTriId: 'cb_kien' }) }] });
  assert.equal(r2.rejected.length, 1); assert.ok(r2.changes.length >= 3, 'chỉ xem vẫn tải được dữ liệu');
  assert.match(post({ token: xem.token, action: 'inboxUpload', name: 'a.txt', data: 'eA==' }).error, /không được/);
  assert.match(post({ token: lg.token, action: 'userList' }).error || '', /^$/); assert.match(post({ token: lg.token, action: 'userSet', tenDN: 'abc', vaiTro: 'quanly', matKhau: '12345678' }).error, /Chỉ quản lý/);
  assert.equal(post({ token: lg.token.slice(0, -3) + 'abc', action: 'info' }).auth, true, 'phiên bị sửa → từ chối');
  e.post({ action: 'userSet', tenDN: 'kien', ten: 'Trịnh Trung Kiên', vaiTro: 'canbo', canBoId: 'cb_kien', khoa: true });
  assert.equal(post({ token: lg.token, action: 'info' }).auth, true, 'tài khoản bị khóa → phiên mất hiệu lực');
});
test('sao lưu hằng ngày: tạo tệp theo ngày, ghi đè trong ngày, giữ 30 bản, lấy lại', () => {
  const e = env({ ngay: '2026-11-14' });
  assert.match(e.post({ action: 'backupNow' }).error, /chưa có dữ liệu/);
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'Việc', 't') }] });
  assert.equal(e.post({ action: 'backupNow' }).ten, 'khtc-so-sao-luu-2026-11-14.json'); e.post({ action: 'backupNow' });
  const fd = e.folders.find(f => f.name === 'KHTC_So_SAO_LUU');
  assert.equal(e.files.filter(f => f.folder === fd && !f.trashed).length, 1, 'cùng ngày ghi đè');
  for (let i = 1; i <= 32; i++) e.mk('khtc-so-sao-luu-2026-09-' + String(i).padStart(2, '0').replace(/^3/, '0') + (i > 30 ? 'x' : '') + '.json', '{}', 'application/json', fd);
  e.post({ action: 'backupNow' });
  assert.equal(e.files.filter(f => f.folder === fd && !f.trashed && /^khtc-so-sao-luu-\d{4}-\d{2}-\d{2}\.json$/.test(f.name)).length, 30, 'giữ 30 bản');
  const ds = e.post({ action: 'backupList' }); assert.equal(ds.items[0].ten, 'khtc-so-sao-luu-2026-11-14.json');
  assert.equal(e.post({ action: 'backupGet', id: ds.items[0].id }).payload.data.nhiemvu[0].ten, 'Việc');
  assert.match(e.post({ action: 'backupAuto', on: true }).msg, /23 giờ/); assert.ok(e.triggers.some(t => t.getHandlerFunction() === 'saoLuuHangNgay'));
});

test('nhắc việc thứ Hai: bật trigger, gửi bản tổng hợp và thư riêng cán bộ có việc', () => {
  const e = env({ ngay: '2026-11-16' });
  const hd = { id: 'h1', so: '12/HĐ', ten: 'Đo đạc', nhaThau: 'Công ty X', ngayKT: '2026-11-30', trangThai: 'dang', canBoId: 'c1', tamUng: 100, tamUngThuHoi: 0, baoLanhTUHan: '2026-11-20', updatedAt: '2026-11-10T00:00:00Z' };
  const ns = { id: 'n1', nam: 2026, donViId: 'd1', stt: '(1)', noiDung: 'Thuê phần mềm', duToan: 1000000000, giaiNgan: 0, ngayGN: '2026-10-31', canBoId: 'c2', updatedAt: '2026-11-10T00:00:00Z' };
  const cbs = [{ id: 'c1', hoTen: 'Lâm', email: 'lam@x.vn', updatedAt: '1' }, { id: 'c2', hoTen: 'Thực', email: 'thuc@x.vn', updatedAt: '1' }, { id: 'c3', hoTen: 'Nga', email: 'nga@x.vn', updatedAt: '1' }];
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'hopdong', v: hd }, { c: 'ngansach', v: ns }, { c: 'donvi', v: { id: 'd1', ten: 'VP Sở', updatedAt: '1' } }].concat(cbs.map(v => ({ c: 'canbo', v }))) });
  const s = e.post({ action: 'remindSet', on: true, emails: 'tp@x.vn, sai-dia-chi', guiCanBo: true, sapHet: 30, gnLech: 20 });
  assert.equal(s.ok, true); assert.ok(e.triggers.some(t => t.getHandlerFunction() === 'nhacViecThuHai'));
  e.g.nhacViecThuHai();
  const to = e.mails.map(m => m.to).sort();
  assert.deepEqual(to, ['lam@x.vn', 'thuc@x.vn', 'tp@x.vn']);   // Nga không có việc → không gửi
  const chung = e.mails.find(m => m.to === 'tp@x.vn');
  assert.match(chung.subject, /1 hợp đồng, 1 bảo lãnh, 1 nội dung giải ngân chậm/);
  assert.match(chung.htmlBody, /Còn 14 ngày/); assert.match(chung.htmlBody, /Thuê phần mềm/);
  const lam = e.mails.find(m => m.to === 'lam@x.vn'); assert.doesNotMatch(lam.htmlBody, /Thuê phần mềm/);
  e.mails.length = 0; const t = e.post({ action: 'remindTest' }); assert.deepEqual(e.mails.map(m => m.to), ['tp@x.vn']); assert.equal(t.ok, true);
  assert.equal(e.mails[0].attachments, undefined);   // chưa bật báo cáo tuần: không đính kèm
  // Bật báo cáo tuần: thư tổng hợp kèm tệp Word thể thức NĐ 30; thư cán bộ không kèm
  e.post({ action: 'remindSet', on: true, baoCaoTuan: true, vb: { tenSo: 'SỞ NÔNG NGHIỆP VÀ MÔI TRƯỜNG', tenPhong: 'Phòng Kế hoạch - Tài chính', khPhong: 'KHTC', diaDanh: 'Sơn La', cv: 'TRƯỞNG PHÒNG' }, bcNoiNhan: ['Lãnh đạo Sở (để báo cáo)', 'Lưu: KHTC'] });
  assert.equal(e.post({ action: 'remindGet' }).state.baoCaoTuan, true);
  e.mails.length = 0; e.g.nhacViecThuHai();
  const bc = e.mails.find(m => m.to === 'tp@x.vn'), att = bc.attachments && bc.attachments[0];
  assert.ok(att); assert.match(bc.htmlBody, /Kèm theo:/);
  const w = String(att.getDataAsString ? att.getDataAsString() : att.data);
  assert.match(w, /\/BC-KHTC/); assert.match(w, /tuần từ ngày 09\/11\/2026 đến ngày 15\/11\/2026/); assert.match(w, /Thuê phần mềm/); assert.match(w, /12\/HĐ/); assert.match(w, /Lãnh đạo Sở \(để báo cáo\)/);
  assert.equal(e.mails.find(m => m.to === 'lam@x.vn').attachments, undefined);
  e.post({ action: 'remindSet', on: false }); assert.ok(!e.triggers.some(t => t.getHandlerFunction() === 'nhacViecThuHai'));
});
test('sao lưu: ngoài 30 bản gần nhất giữ bản cuối mỗi tháng, tối đa 24 tháng', () => {
  const e = env({ ngay: '2026-11-14' });
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'Việc', 't') }] });
  e.post({ action: 'backupNow' });
  const fd = e.folders.find(f => f.name === 'KHTC_So_SAO_LUU'), p2 = n => String(n).padStart(2, '0');
  for (let i = 1; i <= 31; i++) e.mk('khtc-so-sao-luu-2026-10-' + p2(i) + '.json', '{}', 'application/json', fd);      // 31 bản tháng 10
  for (let m = 0; m < 30; m++) { const y = 2026 - Math.floor((m + 3) / 12), mo = 12 - ((m + 3) % 12); [5, 20].forEach(d => e.mk('khtc-so-sao-luu-' + y + '-' + p2(mo) + '-' + p2(d) + '.json', '{}', 'application/json', fd)); }   // 30 tháng trước đó, mỗi tháng 2 bản
  e.post({ action: 'backupNow' });
  const con = e.files.filter(f => f.folder === fd && !f.trashed).map(f => f.name.slice(16, 26)).sort().reverse();
  assert.equal(con.length, 30 + 24, '30 bản gần nhất + 24 bản cuối tháng');
  assert.ok(con.includes('2026-09-20') && !con.includes('2026-09-05'), 'giữ bản cuối tháng 9');
  assert.ok(con.includes('2024-10-20') && !con.includes('2024-09-20'), 'không quá 24 tháng');
});

test('báo cáo tháng, quý: kỳ báo cáo, thứ Hai đầu tháng/đầu quý, tên tệp', () => {
  const NV = require('../src/shared/nhac-viec.js');
  assert.deepEqual(NV.kyBaoCao('2027-01-04', 'thang'), { loai: 'thang', tu: '2026-12-01', den: '2026-12-31', nhan: 'tháng 12 năm 2026', ma: 'thang-12-2026' });
  assert.deepEqual(NV.kyBaoCao('2027-01-04', 'quy'), { loai: 'quy', tu: '2026-10-01', den: '2026-12-31', nhan: 'quý IV năm 2026', ma: 'quy-4-2026' });
  assert.equal(NV.kyBaoCao('2026-07-06', 'quy').nhan, 'quý II năm 2026'); assert.equal(NV.kyBaoCao('2026-07-06', 'quy').den, '2026-06-30');
  assert.equal(NV.kyBaoCao('2026-03-02', 'thang').den, '2026-02-28');
  const c = { baoCaoTuan: true, baoCaoThang: true, baoCaoQuy: true };
  assert.deepEqual(NV.kyCanGui('2026-12-07', c), ['tuan', 'thang'], 'thứ Hai đầu tháng 12: tuần + tháng 11');
  assert.deepEqual(NV.kyCanGui('2026-12-14', c), ['tuan']);
  assert.deepEqual(NV.kyCanGui('2027-01-04', c), ['tuan', 'thang', 'quy']);
  assert.deepEqual(NV.kyCanGui('2027-01-04', { baoCaoQuy: true }), ['quy']);
  const t = NV.tomTat({ ngansach: [], hopdong: [], goithau: [] }, { today: '2027-01-04' });
  const bc = NV.baoCaoTuan(t, { today: '2027-01-04', ky: 'quy', vb: { khPhong: 'KHTC' } });
  assert.equal(bc.ten, 'Báo cáo quý IV năm 2026'); assert.equal(bc.tenTep, 'bao-cao-quy-4-2026.doc');
  assert.match(bc.html, /hợp đồng quý IV năm 2026/); assert.match(bc.html, /phát sinh trong quý/);
  assert.equal(NV.baoCaoTuan(t, { today: '2026-12-14' }).tenTep, 'bao-cao-tuan-2026-12-07-den-2026-12-13.doc');
});

test('doGet: trả ngày cập nhật Code.gs trùng ngày phần mềm cần', () => {
  const fs = require('fs'), path = require('path');
  const gs = fs.readFileSync(path.join(__dirname, '../gas/Code.gs'), 'utf8'), js = fs.readFileSync(path.join(__dirname, '../src/js/62-dong-bo.js'), 'utf8');
  const may = (gs.match(/var CAP_NHAT_MAY_CHU = '([\d-]+)'/) || [])[1], can = (js.match(/CAP_NHAT_CAN: '([\d-]+)'/) || [])[1];
  assert.ok(may && can, 'có cả hai hằng ngày cập nhật');
  assert.ok(may >= can, 'Code.gs (' + may + ') phải mới hơn hoặc bằng ngày phần mềm cần (' + can + ')');
  assert.match(gs, /function doGet\(\)[^\n]*capNhat: CAP_NHAT_MAY_CHU/);
});

test('đồng bộ: đồng hồ máy chạy sai không quyết định bản thắng (quy về giờ máy chủ)', () => {
  const e = env(), gio = ms => new Date(Date.now() + ms).toISOString(), H = 3600e3;
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: rec('n1', 'Gốc', gio(-10 * H)) }] });
  // Máy A đồng hồ nhanh 5 giờ: sửa lúc (thật) 2 giờ trước, ghi giờ +3h; gửi ngay
  e.post({ action: 'syncDelta', since: 1, now: gio(5 * H), changes: [{ c: 'nhiemvu', v: rec('n1', 'A sửa', gio(3 * H)) }] });
  // Máy B đồng hồ đúng: sửa 1 phút trước (thật sự sau A), gửi sau
  const b = e.post({ action: 'syncDelta', since: 1, now: gio(0), changes: [{ c: 'nhiemvu', v: rec('n1', 'B sửa', gio(-60e3)) }] });
  assert.equal(b.conflicts.length, 1); assert.equal(b.conflicts[0].giu, 'may', 'B sửa sau theo giờ thật → giữ bản B');
  assert.equal(e.post({ action: 'pull' }).payload.data.nhiemvu[0].ten, 'B sửa');
  // Máy gửi không kèm now (bản cũ): giờ trong tương lai bị chặn ở giờ máy chủ
  const c = e.post({ action: 'syncDelta', since: 1, changes: [{ c: 'nhiemvu', v: rec('n1', 'C giờ tương lai', gio(48 * H)) }] });
  assert.equal(c.conflicts[0].giu, 'may');
});

test('đồng bộ: gộp theo từng trường — hai máy sửa hai trường khác nhau đều được giữ', () => {
  const e = env(), gio = ms => new Date(Date.now() + ms).toISOString();
  const goc = rec('n1', 'Việc', gio(-3600e3), { han: '2026-12-20', ghiChu: 'cũ' });
  e.post({ action: 'syncDelta', since: 0, changes: [{ c: 'nhiemvu', v: goc }] });
  // A sửa hạn
  e.post({ action: 'syncDelta', since: 1, now: gio(0), changes: [{ c: 'nhiemvu', v: Object.assign({}, goc, { han: '2026-12-31', updatedAt: gio(-120e3), updatedBy: 'A' }), f: ['han'], g: { han: '2026-12-20' } }] });
  // B (chưa nhận bản A) sửa ghi chú, đồng thời sửa tên trùng giá trị gốc
  const b = e.post({ action: 'syncDelta', since: 1, now: gio(0), changes: [{ c: 'nhiemvu', v: Object.assign({}, goc, { ghiChu: 'B ghi', updatedAt: gio(-60e3), updatedBy: 'B' }), f: ['ghiChu'], g: { ghiChu: 'cũ' } }] });
  assert.equal(b.conflicts.length, 0, 'không có trường nào hai máy cùng sửa');
  const v = b.changes.find(x => x.v.id === 'n1').v;
  assert.equal(v.han, '2026-12-31', 'giữ hạn do A sửa'); assert.equal(v.ghiChu, 'B ghi', 'giữ ghi chú do B sửa');
  // C cùng sửa hạn khác A, sửa trước A (theo giờ thật) → giữ hạn của A, báo trường xung đột
  const c = e.post({ action: 'syncDelta', since: 1, now: gio(0), changes: [{ c: 'nhiemvu', v: Object.assign({}, goc, { han: '2027-01-15', ten: 'Việc (C)', updatedAt: gio(-1800e3), updatedBy: 'C' }), f: ['han', 'ten'], g: { han: '2026-12-20', ten: 'Việc' } }] });
  assert.equal(c.conflicts.length, 1); assert.deepEqual(c.conflicts[0].truong, ['han']); assert.equal(c.conflicts[0].giu, 'maychu');
  const v2 = e.post({ action: 'pull' }).payload.data.nhiemvu[0];
  assert.equal(v2.han, '2026-12-31'); assert.equal(v2.ten, 'Việc (C)', 'trường C sửa mà không ai đụng vẫn được nhận'); assert.equal(v2.ghiChu, 'B ghi');
});

test('hồ sơ đính kèm: đẩy lên thư mục KHTC_So_HO_SO, tải về qua máy chủ; chặn tệp ngoài thư mục, tài khoản chỉ xem', () => {
  const e = env();
  const up = e.post({ action: 'hoSoLen', name: 'BB/nghiem thu.pdf', mime: 'application/pdf', data: Buffer.from('noi dung bien ban').toString('base64'), coll: 'hopdong', recId: 'hd1' });
  assert.equal(up.ok, true); assert.ok(up.driveId);
  const f = e.files.find(x => x.id === up.driveId);
  assert.equal(f.folder.name, 'KHTC_So_HO_SO'); assert.equal(f.name, 'BB_nghiem thu.pdf'); assert.match(f.desc, /"c":"hopdong","id":"hd1"/);
  const up2 = e.post({ action: 'hoSoLen', name: 'b.pdf', data: Buffer.from('x').toString('base64') });
  assert.equal(e.folders.filter(x => x.name === 'KHTC_So_HO_SO').length, 1, 'dùng lại thư mục đã tạo'); assert.ok(up2.ok);
  const ve = e.post({ action: 'hoSoVe', driveId: up.driveId });
  assert.equal(ve.ok, true); assert.equal(Buffer.from(ve.data, 'base64').toString(), 'noi dung bien ban'); assert.equal(ve.name, 'BB_nghiem thu.pdf');
  const ngoai = e.mk('du-lieu-rieng.json', '{}');
  assert.match(e.post({ action: 'hoSoVe', driveId: ngoai.id }).error, /không thuộc thư mục hồ sơ/);
  assert.match(e.post({ action: 'hoSoVe', driveId: 'khong-co' }).error, /Không tìm thấy tệp/);
  assert.match(e.post({ action: 'hoSoLen', name: 'x' }).error, /Thiếu nội dung/);
  e.post({ action: 'userSet', tenDN: 'xem1', ten: 'Người xem', vaiTro: 'xem', matKhau: 'matkhau123' });
  const tk = e.post({ action: 'login', tenDN: 'xem1', matKhau: 'matkhau123' }).token;
  const g = b => JSON.parse(e.g.doPost({ postData: { contents: JSON.stringify(Object.assign({ app: 'khtc-so-son-la', token: tk }, b)) } }).s);
  assert.match(g({ action: 'hoSoLen', name: 'y', data: 'eA==' }).error, /không được thực hiện/);
  assert.equal(g({ action: 'hoSoVe', driveId: up.driveId }).ok, true, 'tài khoản chỉ xem vẫn mở được hồ sơ');
});

test('mức sử dụng: cộng dồn theo tuần, không lưu tài khoản, bỏ dữ liệu sai, giữ 10 tuần', () => {
  const e = env(), t = i => new Date(Date.now() - i * 7 * 864e5).toISOString().slice(0, 10);
  e.post({ action: 'suDung', dem: { [t(0)]: { ngansach: 3, dauthau: 1 } } });
  const r = e.post({ action: 'suDung', dem: { [t(0)]: { ngansach: 2, 'x<script>': 9, von: -4 }, '2999-01-01': { von: 1 }, sai: { von: 1 } } });
  assert.deepEqual(r.suDung, { [t(0)]: { ngansach: 5, dauthau: 1 } });
  assert.doesNotMatch(e.props.suDung, /quản trị|tenDN|KHOA/i);
  const nhieu = {}; for (let i = 1; i < 15; i++) nhieu[t(i)] = { von: 1 };
  assert.equal(Object.keys(e.post({ action: 'suDung', dem: nhieu }).suDung).length, 10);
  assert.equal(e.post({ action: 'suDung' }).ok, true);
});
