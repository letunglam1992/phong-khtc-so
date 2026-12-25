// Kiểm thử giao diện bằng trình duyệt thật (Playwright, Chromium).
// Chạy: node build.js && node --test tests/ui.test.js
// Gồm: mọi trang/thẻ hiển thị không lỗi (máy tính, điện thoại 390px không tràn ngang),
// tìm kiếm theo cụm từ, xử lý hợp đồng quá hạn, chat AI → báo cáo.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium, devices } = require('playwright');

const URL = 'file://' + path.resolve(__dirname, '../dist/PhongKHTC-so.html');
let b;
before(async () => { b = await chromium.launch(); });
after(async () => { if (b) await b.close(); });

async function moTrang(opt) {
  const c = await b.newContext(opt || { viewport: { width: 1360, height: 860 } }), p = await c.newPage();
  p.loi = []; p.on('pageerror', e => p.loi.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND/.test(m.text())) p.loi.push('CONSOLE ' + m.text().slice(0, 200)); });
  await p.goto(URL); await p.waitForSelector('.nav-item'); await p.waitForTimeout(400);
  p.dong = () => c.close();
  return p;
}

// Dữ liệu mẫu vừa đủ để các trang có nội dung
async function napMau(p) {
  await p.evaluate(async () => {
    const S = App.Store, dvs = S.all('donvi'), cbs = S.all('canbo'), it = [], cb = i => (cbs[i % (cbs.length || 1)] || {}).id;
    for (let i = 0; i < 6; i++) { it.push({ c: 'ngansach', rec: { id: 'g' + i, nam: 2026, donViId: (dvs[i % dvs.length] || {}).id, stt: String(i + 1), noiDung: 'Nhóm ' + i } });
      for (let j = 0; j < 3; j++) it.push({ c: 'ngansach', rec: { id: 'g' + i + '_' + j, parentId: 'g' + i, nam: 2026, donViId: (dvs[i % dvs.length] || {}).id, stt: (i + 1) + '.' + (j + 1), noiDung: 'Nội dung ' + i + '.' + j, duToan: 1e9, giaiNgan: 3e8 + j * 1e8, canBoId: cb(j), gnHist: [{ ngay: '2026-10-31', giaiNgan: 2e8, nguon: 'excel' }, { ngay: '2026-11-29', giaiNgan: 3e8 + j * 1e8, nguon: 'excel' }] } }); }
    for (let i = 0; i < 12; i++) it.push({ c: 'goithau', rec: { id: 'gt' + i, ten: 'Gói thầu thử ' + i, giaGoiThau: 1e8 * (i + 1), hinhThuc: 'Chỉ định thầu', loai: 'Tư vấn', trangThai: ['khlcnt', 'danglcnt', 'cokq', 'dakyhd'][i % 4], canBoId: cb(i) } });
    for (let i = 0; i < 8; i++) it.push({ c: 'hopdong', rec: { id: 'hd' + i, so: i + '/HĐ', ten: 'Hợp đồng thử ' + i, goiThauId: 'gt' + i, nhaThau: 'Công ty ' + i, giaTri: 5e8, ngayKy: '2026-03-01', ngayKT: '2026-0' + (i + 1) + '-15', trangThai: 'dang', canBoId: cb(i) } });
    for (let i = 0; i < 10; i++) it.push({ c: 'nhiemvu', rec: { id: 'nv' + i, ten: 'Nhiệm vụ thử ' + i, han: '2026-12-' + String(10 + i).padStart(2, '0'), chuTriId: cb(i), trangThai: 'dang' } });
    await S.saveMany(it, { silent: true }); await S.setCfg({ nam: 2026 });
  });
}

async function duyetTrang(p, dienThoai) {
  const routes = await p.$$eval('.nav-item', e => e.map(x => x.dataset.r)), loi = [];
  for (const r of routes) {
    await p.evaluate(r => App.go(r), r); await p.waitForTimeout(60);
    const kiem = async ten => {
      if (/gặp lỗi khi hiển thị/.test(await p.textContent('#content'))) loi.push('VIEW ' + ten);
      if (dienThoai) { const ow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ow > 2) loi.push('TRÀN NGANG ' + ten + ' +' + ow + 'px'); }
    };
    await kiem(r);
    const soThe = await p.evaluate(() => document.querySelectorAll('#content .tabs [role=tab], #content .tabs button').length);
    for (let i = 0; i < soThe; i++) {
      const ten = await p.evaluate(i => { const x = document.querySelectorAll('#content .tabs [role=tab], #content .tabs button')[i]; if (!x) return null; x.click(); return x.innerText.trim(); }, i);
      if (!ten) continue; await p.waitForTimeout(40); await kiem(r + '/' + ten);
    }
  }
  return { routes, loi };
}

test('máy tính: mọi trang và thẻ hiển thị không lỗi', async () => {
  const p = await moTrang(); await napMau(p);
  const { routes, loi } = await duyetTrang(p, false);
  assert.ok(routes.length > 10, 'có đủ trang trên thanh bên');
  assert.deepEqual(loi.concat(p.loi), []);
  await p.dong();
});

test('điện thoại 390px: không tràn ngang, đầu trang một hàng', async () => {
  const p = await moTrang({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await napMau(p);
  const { loi } = await duyetTrang(p, true);
  assert.deepEqual(loi.concat(p.loi), []);
  const h = await p.evaluate(() => document.querySelector('header, .topbar, .hdr').getBoundingClientRect().height);
  assert.ok(h < 110, 'đầu trang cao ' + h + 'px');
  await p.dong();
});

test('điện thoại 360px: đầu trang không xuống hàng, nút sáng/tối ở menu bên', async () => {
  const p = await moTrang({ viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true });
  const h = await p.evaluate(() => document.querySelector('header.top').getBoundingClientRect().height);
  assert.ok(h < 110, 'đầu trang cao ' + h + 'px');
  await p.click('#menu'); await p.waitForTimeout(300); await p.click('#theme2');
  assert.equal(await p.evaluate(() => document.documentElement.getAttribute('data-theme')), 'dark');
  assert.deepEqual(p.loi, []); await p.dong();
});

test('tìm kiếm danh sách theo cụm từ: "xã chiềng sơn" chỉ ra đúng gói', async () => {
  const p = await moTrang();
  await p.evaluate(async () => { const t = ['Đo đạc các xã Chiềng An, Muổi Nọi, Thuận Châu, tỉnh Sơn La', 'Đo đạc các xã Chiềng Mai, Phiêng Cằm, tỉnh Sơn La', 'Đo đạc địa chính xã Chiềng Sơn, huyện Mộc Châu', 'Ảnh viễn thám tỉnh Sơn La'];
    await App.Store.saveMany(t.map((x, i) => ({ c: 'goithau', rec: { id: 'g' + i, ten: x, giaGoiThau: 1e8 } })), { silent: true }); App.go('dauthau'); });
  await p.waitForTimeout(200);
  await p.evaluate(() => [...document.querySelectorAll('#content .tabs button')].find(x => /Gói thầu/.test(x.innerText)).click()); await p.waitForTimeout(200);
  const dem = async q => { await p.fill('#content .search input', q); await p.waitForTimeout(350); return p.evaluate(() => [...document.querySelectorAll('#content tbody tr')].map(r => r.innerText).filter(x => /Đo đạc|Ảnh/.test(x))); };
  let r = await dem('xã chiềng sơn'); assert.equal(r.length, 1); assert.match(r[0], /Chiềng Sơn/);
  r = await dem('sơn la'); assert.equal(r.length, 3);
  r = await dem('chiềng mường'); assert.match(await p.textContent('[data-timgy]'), /.+/, 'không khớp cụm → có dòng gợi ý');
  // Tab Hợp đồng dùng cùng cách tìm
  await p.evaluate(async () => { const t = ['Tư vấn đo đạc 03 xã Tú Nang, Mường Lựm, Chiềng Hặc thuộc huyện Yên Châu, tỉnh Sơn La', 'Đo đạc địa chính xã Chiềng Sơn, tỉnh Sơn La'];
    await App.Store.saveMany(t.map((x, i) => ({ c: 'hopdong', rec: { id: 'h' + i, so: i + '/HĐ', ten: x, giaTri: 1e8, trangThai: 'dang' } })), { silent: true }); App.render(); });
  await p.waitForTimeout(200);
  await p.evaluate(() => [...document.querySelectorAll('#content .tabs button')].find(x => /Hợp đồng/.test(x.innerText)).click()); await p.waitForTimeout(200);
  r = await dem('chiềng sơn'); assert.equal(r.length, 1, 'hợp đồng: chỉ ra đúng xã Chiềng Sơn'); assert.match(r[0], /xã Chiềng Sơn/);
  assert.deepEqual(p.loi, []); await p.dong();
});

test('hợp đồng quá hạn: gia hạn, công văn đôn đốc, chuyển chờ thanh lý', async () => {
  const p = await moTrang();
  await p.evaluate(async () => {
    await App.Store.saveMany([{ c: 'hopdong', rec: { id: 'h2', so: '269/2025/HĐTV-SNNMT', ten: 'Tư vấn xác định ranh giới', nhaThau: 'Công ty TNHH Đo đạc Tây Bắc', giaTri: 5e8, ngayKy: '2026-04-01', ngayKT: '2026-11-20', trangThai: 'dang' } }], { silent: true });
    await App.Store.setCfg({ nam: 2026 }); App.go('tongquan');
  });
  await p.waitForTimeout(300);
  assert.ok(await p.locator('#dash-issues [data-hdxl]').count() >= 1, 'có nút Xử lý trên dòng cảnh báo');
  await p.locator('#dash-issues [data-hdxl]').first().click(); await p.waitForTimeout(200);
  await p.click('[data-xl="gh"]'); await p.waitForTimeout(200);
  await p.fill('#gh_den', '2026-12-31'); await p.click('.ov button.primary'); await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate(() => { const h = App.Store.get('hopdong', 'h2'); return [App.L.hd(h).han, (h.phuLuc || []).length]; }), ['2026-12-31', 1]);
  await p.evaluate(() => App.hdXuLy('h2')); await p.waitForTimeout(200);
  await p.click('[data-xl="dd"]'); await p.waitForTimeout(300);
  assert.match(await p.textContent('.vb-xem'), /269\/2025\/HĐTV-SNNMT/);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(() => App.hdXuLy('h2')); await p.waitForTimeout(200);
  await p.click('[data-xl="nt"]'); await p.waitForTimeout(200); await p.click('.ov:last-child button.primary'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => App.Store.get('hopdong', 'h2').trangThai), 'nghiemthu');
  assert.deepEqual(p.loi, []); await p.dong();
});

test('nhập kết quả LCNT dán từ Hệ thống mạng đấu thầu: khớp tên, ghi nhà thầu, giá trúng, tình trạng', async () => {
  const p = await moTrang();
  await p.evaluate(async () => { await App.Store.saveMany([{ c: 'goithau', rec: { id: 'g1', ten: 'Đo đạc địa chính xã Chiềng Sơn, huyện Mộc Châu', giaGoiThau: 25e8, trangThai: 'danglcnt' } }, { c: 'goithau', rec: { id: 'g2', ten: 'Ảnh viễn thám tỉnh Sơn La', giaGoiThau: 1e9, trangThai: 'khlcnt' } }], { silent: true }); App.go('dauthau'); });
  await p.waitForTimeout(200); await p.click('[data-kqlcnt]'); await p.waitForTimeout(200);
  await p.fill('#kq_tx', 'Mã TBMT: IB2600123456-00\nTên gói thầu: Đo đạc địa chính xã Chiềng Sơn huyện Mộc Châu\nTên nhà thầu: Công ty TNHH Đo đạc Tây Bắc\nGiá trúng thầu: 2.350.000.000 VND\nSố quyết định phê duyệt: 812/QĐ-SNNMT\nNgày phê duyệt: 15/11/2026');
  await p.click('.ov button.primary'); await p.waitForTimeout(300);
  assert.equal(await p.inputValue('[data-kq-g="0"]'), 'g1');
  await p.click('.ov button.primary'); await p.waitForTimeout(300);
  const g = await p.evaluate(() => App.Store.get('goithau', 'g1'));
  assert.deepEqual([g.nhaThau, g.giaTrung, g.trangThai, g.soTBMT, g.qdKQSo, g.qdKQNgay, (g.tienTrinh || []).length], ['Công ty TNHH Đo đạc Tây Bắc', 2350000000, 'cokq', 'IB2600123456-00', '812/QĐ-SNNMT', '2026-11-15', 1]);
  assert.equal(await p.evaluate(() => App.Store.get('goithau', 'g2').nhaThau || ''), '');
  // Chi tiết gói thầu: dòng "Hợp đồng đã ký" mở được hợp đồng
  await p.evaluate(async () => { await App.Store.saveMany([{ c: 'hopdong', rec: { id: 'hd1', so: '15/2026/HĐTV', goiThauId: 'g1', ten: 'Tư vấn đo đạc', giaTri: 235e7, ngayKy: '2026-11-20', trangThai: 'dang' } }], { silent: true }); App.open('goithau', 'g1'); });
  await p.waitForTimeout(300); await p.click('dt:has-text("Hợp đồng đã ký") + dd a'); await p.waitForTimeout(300);
  assert.match(await p.evaluate(() => [...document.querySelectorAll('.ov .modal-h h3')].pop().innerText), /15\/2026\/HĐTV/);
  assert.deepEqual(p.loi, []); await p.dong();
});

test('chat AI → soạn thành báo cáo (điện thoại)', async () => {
  const p = await moTrang({ ...devices['iPhone 13'] });
  await p.evaluate(async () => {
    await App.Store.saveMany([{ c: 'ngansach', rec: { id: 'n1', nam: 2026, stt: '1', noiDung: 'Đo đạc địa chính', duToan: 2e9, giaiNgan: 5e8 } }], { silent: true });
    await App.Store.setCfg({ nam: 2026 });
    App.AI.coSan = () => true;
    App.AI.goi = async () => ({ text: '## I. Tình hình\n- Giải ngân đạt **25,0%** [1].\n## II. Đề xuất\n- Đôn đốc đơn vị hoàn thiện hồ sơ thanh toán.', tenMoHinh: 'Thử' });
  });
  await p.tap('.cb-fab'); await p.waitForTimeout(200);
  await p.fill('.cb-f textarea', 'Đề xuất phương án chỉ đạo để đẩy nhanh giải ngân?'); await p.tap('.cb-f button[type=submit]'); await p.waitForTimeout(500);
  await p.tap('[data-bcai]'); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => App.vs.bc && App.vs.bc.type), 'ai');
  assert.match(await p.textContent('.bc-giay'), /Đôn đốc đơn vị/);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 2, 'không tràn ngang');
  assert.deepEqual(p.loi, []); await p.dong();
});

test('Thiết lập máy chủ: nút Đăng nhập gửi yêu cầu, báo lỗi 404 và cảnh báo địa chỉ /dev', async () => {
  const p = await moTrang();
  await p.route('https://script.google.com/**', r => {
    const j = JSON.parse(r.request().postData() || '{}');
    if (/ABC404/.test(r.request().url())) return r.fulfill({ status: 404, contentType: 'text/html', body: 'Page Not Found', headers: { 'access-control-allow-origin': '*' } });
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(j.action === 'login' ? { ok: true, token: 'T', user: { ten: 'Cán bộ A', vaiTro: 'canbo' } } : { ok: true, rev: 1, recs: [], del: [] }) });
  });
  await p.evaluate(() => App.go('thietlap')); await p.click('[data-tln="maychu"] summary');
  await p.fill('#mc_url', 'https://script.google.com/macros/s/ABC/dev');
  assert.match(await p.textContent('[data-mc-cb]'), /đuôi \/dev/);
  await p.fill('#mc_url', 'https://script.google.com/macros/s/ABC404/exec'); await p.fill('#mc_tdn', 'a'); await p.fill('#mc_mk', 'b');
  await p.click('[data-mc="login"]'); await p.waitForFunction(() => /lỗi 404/.test((document.querySelector('[data-mc-cb]') || {}).textContent || '')); await p.waitForTimeout(400);
  await p.fill('#mc_url', 'https://script.google.com/macros/s/ABC/exec'); await p.fill('#mc_tdn', 'a'); await p.fill('#mc_mk', 'b');
  await p.click('[data-mc="login"]'); await p.waitForFunction(() => App.Store.cfg.mcToken === 'T');
  assert.deepEqual(p.loi.filter(x => !/status of 404/.test(x)), []);
  await p.dong();
});

test('Thiết lập máy chủ: quản lý thấy danh sách tài khoản, nút Thêm tài khoản mở biểu mẫu', async () => {
  const p = await moTrang();
  await p.route('https://script.google.com/**', r => {
    const j = JSON.parse(r.request().postData() || '{}');
    const kq = { userList: { ok: true, users: [{ tenDN: 'nhung', ten: 'Cán bộ B', vaiTro: 'canbo' }] }, remindGet: { ok: true, state: {} }, backupList: { ok: true, items: [] } }[j.action] || { ok: true, rev: 1, recs: [], del: [] };
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(kq) });
  });
  await p.evaluate(() => App.go('thietlap')); await p.click('[data-tln="maychu"] summary');
  await p.click('[data-cach="ma"]'); await p.fill('#mc_url', 'https://script.google.com/macros/s/ABC/exec'); await p.fill('#mc_key', 'k'); await p.click('[data-mc="key"]');
  await p.waitForFunction(() => /Cán bộ B/.test((document.querySelector('[data-tk-ds]') || {}).textContent || ''));
  if (!await p.isVisible('[data-tk-add]')) await p.click('[data-tln="maychu"] summary');
  await p.click('[data-tk-add]'); await p.waitForSelector('#tk_dn');
  assert.deepEqual(p.loi, []);
  await p.dong();
});

test('Thiết lập máy chủ: nút Kiểm tra kết nối báo 404, Code.gs cũ, kết nối tốt', async () => {
  const p = await moTrang(); let traVe = null;
  await p.route('https://script.google.com/**', r => traVe(r));
  const tra = (status, body) => r => r.fulfill({ status, contentType: status === 200 ? 'application/json' : 'text/html', headers: { 'access-control-allow-origin': '*' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  await p.evaluate(() => App.go('thietlap')); await p.click('[data-tln="maychu"] summary');
  const thu = async (fn, mau) => {
    traVe = fn; await p.fill('#mc_url', 'https://script.google.com/macros/s/ABC/exec'); await p.click('[data-mc="kiemtra"]');
    await p.waitForSelector('[data-mc-kt]'); const t = await p.textContent('[data-mc-kt]'); assert.match(t, mau); return p.getAttribute('[data-mc-kt]', 'class');
  };
  assert.match(await thu(tra(404, 'Page Not Found'), /lỗi 404/), /bad/);
  assert.match(await thu(tra(200, { ok: true, service: 'khtc-so-son-la', version: 3 }), /Code\.gs trên Apps Script là bản cũ/), /warn/);
  assert.match(await thu(tra(200, { ok: true, service: 'khac' }), /Web App khác/), /bad/);
  assert.match(await thu(tra(200, { ok: true, service: 'khtc-so-son-la', version: 3, capNhat: '2099-01-01', daDatMa: true }), /Kết nối tốt/), /ok/);
  assert.deepEqual(p.loi.filter(x => !/status of 404/.test(x)), []);
  await p.dong();
});

// Nút "mồ côi": sự kiện gắn vào khung chứa rồi các thẻ bị chuyển ra khỏi khung (như nhomThietLap) → bấm không có tác dụng
test('mọi trang, thẻ: không có sự kiện gắn vào khung đã bị chuyển hết nội dung ra ngoài', async () => {
  const c = await b.newContext({ viewport: { width: 1360, height: 860 } });
  await c.addInitScript(() => {
    window.__ng = []; const goc = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (t, f, o) { if (this instanceof Element && /click|change|input/.test(t)) window.__ng.push({ el: this, con: this.querySelectorAll('*').length }); return goc.call(this, t, f, o); };
  });
  const p = await c.newPage(); p.loi = []; p.on('pageerror', e => p.loi.push('PAGEERR ' + e.message));
  await p.route('https://script.google.com/**', r => {
    const j = JSON.parse(r.request().postData() || '{}');
    const kq = { userList: { ok: true, users: [{ tenDN: 'a', ten: 'A', vaiTro: 'canbo' }] }, remindGet: { ok: true, state: {} }, backupList: { ok: true, items: [] } }[j.action] || { ok: true, rev: 1, recs: [], del: [] };
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(kq) });
  });
  await p.goto(URL); await p.waitForSelector('.nav-item'); await napMau(p);
  await p.evaluate(() => App.Store.setCfg({ syncUrl: 'https://script.google.com/macros/s/ABC/exec', syncKey: 'k', dbTuDong: false }));
  const moCoi = [], kiem = async ten => {
    await p.evaluate(() => document.querySelectorAll('#content details').forEach(d => { d.open = true; })); await p.waitForTimeout(250);
    const ds = await p.evaluate(() => { const r = window.__ng.filter(x => !x.el.isConnected && x.con > 0 && x.el.querySelectorAll('*').length < x.con).map(x => x.el.tagName + '.' + x.el.className); window.__ng = []; return r; });
    if (ds.length) moCoi.push(ten + ': ' + ds.join(', '));
  };
  const routes = await p.$$eval('.nav-item', e => e.map(x => x.dataset.r));
  for (const r of routes) {
    await p.evaluate(r => { window.__ng = []; App.go(r); }, r); await kiem(r);
    const n = await p.evaluate(() => document.querySelectorAll('#content .tabs [role=tab], #content .tabs button').length);
    for (let i = 0; i < n; i++) {
      const t = await p.evaluate(i => { window.__ng = []; const x = document.querySelectorAll('#content .tabs [role=tab], #content .tabs button')[i]; if (!x) return null; x.click(); return x.innerText.trim(); }, i);
      if (t) await kiem(r + '/' + t);
    }
  }
  assert.deepEqual(moCoi.concat(p.loi), []);
  await c.close();
});

// Hai máy đồng bộ qua máy chủ Code.gs chạy giả lập (tests/gas-env.js): sửa hai trường khác nhau của cùng một nhiệm vụ → cả hai được giữ
test('đồng bộ hai máy qua Code.gs: gộp theo từng trường, đồng hồ máy B chạy nhanh', async () => {
  const { env } = require('./gas-env.js'), may = env();
  const mo = async lechMs => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 } });
    if (lechMs) await c.addInitScript(l => { const N = Date.now; Date.now = () => N() + l; const D = Date; globalThis.Date = class extends D { constructor(...a) { if (!a.length) super(D.now()); else super(...a); } static now() { return D.now(); } }; }, lechMs);
    const p = await c.newPage(); p.loi = []; p.on('pageerror', e => p.loi.push(e.message));
    await p.route('https://script.google.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(may.post(JSON.parse(r.request().postData() || '{}'))) }));
    await p.goto(URL); await p.waitForSelector('.nav-item');
    await p.evaluate(() => App.Store.setCfg({ syncUrl: 'https://script.google.com/macros/s/ABC/exec', syncKey: 'KHOA', dbTuDong: false }));
    p.dong = () => c.close(); return p;
  };
  const A = await mo(0), B = await mo(5 * 3600e3);
  await A.evaluate(async () => { await App.Store.save('nhiemvu', { id: 'nvX', ten: 'Việc chung', han: '2026-12-20', ghiChu: 'gốc' }); await App.MC.dongBo(); });
  await B.evaluate(() => App.MC.dongBo());
  assert.equal(await B.evaluate(() => App.Store.get('nhiemvu', 'nvX').ghiChu), 'gốc');
  // A sửa hạn, B sửa ghi chú (chưa nhận bản A); B đồng hồ nhanh 5 giờ
  await A.evaluate(async () => { await App.Store.save('nhiemvu', { id: 'nvX', han: '2026-12-31' }); await App.MC.dongBo(); });
  await B.evaluate(async () => { await App.Store.save('nhiemvu', { id: 'nvX', ghiChu: 'B ghi' }); await App.MC.dongBo(); });
  await A.evaluate(() => App.MC.dongBo());
  for (const p of [A, B]) {
    const v = await p.evaluate(() => App.Store.get('nhiemvu', 'nvX'));
    assert.equal(v.han, '2026-12-31'); assert.equal(v.ghiChu, 'B ghi');
    assert.equal(await p.evaluate(() => App.MC.choGui()), 0, 'hàng chờ đã gửi hết');
  }
  assert.equal((await B.evaluate(() => (App.Store.cfg.dbXungDot || []).filter(x => x.id === 'nvX'))).length, 0, 'không báo xung đột khi sửa hai trường khác nhau');
  assert.deepEqual(A.loi.concat(B.loi), []);
  await A.dong(); await B.dong();
});

// Hồ sơ số: máy A đính kèm tệp ở biểu mẫu hợp đồng → tệp lên Drive qua Code.gs giả lập; máy B mở được. Tệp đính kèm lúc chưa có máy chủ tự đẩy lên khi đồng bộ.
test('hồ sơ hợp đồng: đính kèm lên Google Drive, máy khác mở được, báo hồ sơ còn thiếu', async () => {
  const { env } = require('./gas-env.js'), may = env();
  const mo = async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 } }), p = await c.newPage(); p.loi = []; p.on('pageerror', e => p.loi.push(e.message));
    await p.route('https://script.google.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(may.post(JSON.parse(r.request().postData() || '{}'))) }));
    await p.goto(URL); await p.waitForSelector('.nav-item');
    await p.evaluate(() => App.Store.setCfg({ syncUrl: 'https://script.google.com/macros/s/ABC/exec', syncKey: 'KHOA', dbTuDong: false }));
    p.dong = () => c.close(); return p;
  };
  const A = await mo(), B = await mo();
  await A.evaluate(async () => { await App.Store.save('hopdong', { id: 'hdX', so: '15/2026/HĐ', ten: 'Tư vấn thử', ngayKy: '2026-10-01', giaTri: 100e6, thanhToan: [{ ngay: '2026-12-01', soTien: 30e6 }] }); App.UI.form({ coll: 'hopdong', rec: App.Store.get('hopdong', 'hdX') }); });
  await A.setInputFiles('[data-files="dinhKem"] input[type=file]', { name: 'Bien ban nghiem thu khoi luong dot 1.pdf', mimeType: 'application/pdf', buffer: Buffer.from('BIEN BAN NT') });
  await A.waitForFunction(() => /Drive/.test((document.querySelector('[data-files="dinhKem"] .file') || {}).textContent || '') && !/chưa lên Drive/.test(document.querySelector('[data-files="dinhKem"] .file').textContent));
  assert.equal(await A.$eval('[data-floai="0"]', s => s.value), 'bien-ban-nghiem-thu-khoi-luong-hoan-thanh', 'tự đoán loại hồ sơ từ tên tệp');
  assert.match(await A.textContent('[data-hoso-kiem]'), /✓ Biên bản nghiệm thu khối lượng hoàn thành[\s\S]*✗ Hóa đơn/);
  await A.click('.modal .btn.primary');
  await A.waitForSelector('text=Vẫn lưu'); const canhBao = await A.locator('.modal', { hasText: 'Vẫn lưu?' }).last().textContent();
  assert.match(canhBao, /Thiếu hồ sơ trước khi thanh toán: Đề nghị thanh toán, Hóa đơn/); assert.match(canhBao, /Thiếu hồ sơ khi ký hợp đồng: Hợp đồng đã ký/);
  await A.click('.modal button:has-text("Vẫn lưu")');
  await A.waitForFunction(() => ((App.Store.get('hopdong', 'hdX').dinhKem || [])[0] || {}).driveId);
  // tệp đính kèm khi chưa có máy chủ (chỉ trên máy A): tự đẩy lên sau lần đồng bộ
  await A.evaluate(async () => { const S = App.Store, a = await S.addFile(new File(['HOA DON'], 'hoa-don.pdf', { type: 'application/pdf' })); a.loai = 'hoa-don'; await S.save('hopdong', { id: 'hdX', dinhKem: S.get('hopdong', 'hdX').dinhKem.concat([a]) }); await App.MC.dongBo(); });
  await A.waitForFunction(() => App.Store.get('hopdong', 'hdX').dinhKem.every(a => a.driveId));
  await A.evaluate(() => App.MC.dongBo());
  await B.evaluate(() => App.MC.dongBo());
  const doc = await B.evaluate(async () => Promise.all(App.Store.get('hopdong', 'hdX').dinhKem.map(async a => (await App.Store.openFile(a)).blob.text())));
  assert.deepEqual(doc, ['BIEN BAN NT', 'HOA DON'], 'máy B mở được cả hai tệp từ Drive');
  assert.deepEqual(await B.evaluate(() => App.hoSo.thieu('hopdong', App.Store.get('hopdong', 'hdX')).map(x => x.thieu)), [['Hợp đồng đã ký'], ['Đề nghị thanh toán']]);
  await B.evaluate(() => App.go('thietlap'));
  await B.click('details[data-tln="danhmuc"] summary');
  assert.match(await B.textContent('[data-hoso-the]'), /Hồ sơ còn thiếu \(1\)[\s\S]*15\/2026\/HĐ/);
  assert.deepEqual(A.loi.concat(B.loi), []);
  await A.dong(); await B.dong();
});

test('việc cần quyết: ghi kết luận, tạo nhiệm vụ, chuyển sang theo dõi; dự báo tự lưu và được chấm', async () => {
  const p = await moTrang();
  await p.evaluate(async () => {
    const S = App.Store, U = App.U, n = +U.today().slice(0, 4), cb = (S.all('canbo')[0] || {}).id; await S.setCfg({ nam: n });
    await S.save('hopdong', { id: 'hq1', so: '77/HĐ', ten: 'Tư vấn quá hạn', giaTri: 5e8, ngayKT: U.addDays(U.today(), -20), trangThai: 'dang', canBoId: cb });
    await S.save('ngansach', { id: 'nq1', nam: n, donViId: S.all('donvi')[0].id, noiDung: 'Nội dung chậm', duToan: 1e9, giaiNgan: 1e8, gnHist: [{ ngay: n + '-01-02', giaiNgan: 2e7 }, { ngay: n + '-01-20', giaiNgan: 1e8 }] });
    App.go('canquyet');
  });
  await p.waitForSelector('[data-cq="hd_hq1"]'); assert.match(await p.textContent('[data-cq="hd_hq1"]'), /500,0 triệu/);
  await p.click('[data-kl="hd_hq1"]'); await p.click('[data-pa="Gia hạn bằng phụ lục hợp đồng"]'); await p.check('#cq_nv'); await p.click('.modal button:has-text("Lưu kết luận")');
  await p.waitForFunction(() => !document.querySelector('[data-cq="hd_hq1"]') && /Gia hạn bằng phụ lục hợp đồng/.test(document.querySelector('#content').textContent));
  assert.equal(await p.evaluate(() => { const r = App.Store.get('canquyet', 'cq_hd_hq1'), v = App.Store.get('nhiemvu', r.nvId); return v.han === r.han && /Gia hạn bằng phụ lục/.test(v.ten); }), true);
  await p.waitForFunction(() => App.Store.count('dubao') === 1, null, { timeout: 15000 });
  assert.equal(await p.evaluate(() => App.luuDuBao()), 0, 'không lưu trùng');
  await p.evaluate(() => { App.vs.nsSel = Object.assign(App.vs.nsSel || {}, { tab: 'db', dv: '', cb: '' }); App.go('ngansach'); });
  await p.waitForSelector('[data-db-cham]'); assert.match(await p.textContent('[data-db-cham]'), /Dự báo đúng đến đâu/);
  assert.deepEqual(p.loi, []); await p.dong();
});

test('mức sử dụng: đếm lần mở trang, gộp số của hai máy, ẩn trang khỏi menu', async () => {
  const { env } = require('./gas-env.js'), may = env(), mo = async () => {
    const p = await moTrang();
    await p.route('https://script.google.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(may.post(JSON.parse(r.request().postData() || '{}'))) }));
    await p.evaluate(() => App.Store.setCfg({ syncUrl: 'https://script.google.com/macros/s/ABC/exec', syncKey: 'KHOA', dbTuDong: false })); return p;
  };
  const A = await mo(), B = await mo(), xem = async p => { await p.evaluate(() => { App.go('dauthau'); App.go('taisan'); App.go('dauthau'); }); await p.waitForTimeout(200); await p.evaluate(() => App.suDung.gui(true)); };
  await xem(A); await xem(B);
  await B.evaluate(() => App.go('thietlap')); await B.click('details[data-tln="chung"] > summary');
  await B.waitForFunction(() => /Mọi máy/.test((document.querySelector('[data-sd-bang]') || {}).textContent || ''));
  const o = await B.$eval('[data-sd-hien="dauthau"]', x => Array.from(x.closest('tr').querySelectorAll('.num')).map(t => +t.textContent)); assert.deepEqual(o, [4, 2]);
  await B.uncheck('[data-sd-hien="taisan"]');
  await B.waitForFunction(() => document.querySelector('.nav-item[data-r="taisan"]').classList.contains('hide'));
  await B.reload(); await B.waitForSelector('.nav-item'); await B.waitForTimeout(400);
  assert.equal(await B.isVisible('.nav-item[data-r="taisan"]'), false); assert.equal(await B.isVisible('.nav-item[data-r="dauthau"]'), true);
  assert.deepEqual(A.loi.concat(B.loi), []); await A.dong(); await B.dong();
});
