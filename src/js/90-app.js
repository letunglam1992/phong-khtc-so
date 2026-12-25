/* ============================================================
   90-app.js — Khung ứng dụng: menu, điều hướng, tìm kiếm toàn cục, khởi động
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, L = A.L, UI = A.UI, Sc = A.Schema, e = U.esc, ic = A.icon, $ = UI.$, $$ = UI.$$;
  const NAV = [
    ['Điều hành', [['tongquan', 'Bảng điều hành', 'home'], ['canquyet', 'Việc cần quyết tuần này', 'flag'], ['lanhdao', 'Tóm tắt cho lãnh đạo', 'report'], ['canhan', 'Việc của tôi', 'task'], ['troly', 'Trợ lý điều hành', 'spark'], ['vanbanden', 'Văn bản đến', 'inbox']]],
    ['Tài chính, đầu tư', [['ngansach', 'Tài chính, giải ngân', 'wallet'], ['dauthau', 'Đấu thầu, hợp đồng', 'gavel'], ['von', 'Kế hoạch vốn đầu tư', 'coins'], ['taisan', 'Tài sản công', 'building']]],
    ['Nhiệm vụ, dự án', [['nhiemvu', 'Nhiệm vụ, công việc', 'task'], ['duan', 'Chương trình, dự án', 'project'], ['vanban', 'Văn bản', 'doc'], ['chucnang', 'Chức năng, nhiệm vụ', 'book'], ['canbo', 'Cán bộ, phân công', 'users']]],
    ['Tổng hợp', [['baocao', 'Báo cáo, thống kê', 'report'], ['ketnoi', 'Kết nối phần mềm', 'link'], ['suckhoe', 'Sức khỏe dữ liệu', 'check'], ['lichsu', 'Nhật ký cập nhật', 'history'], ['thietlap', 'Thiết lập, sao lưu', 'gear']]]
  ];
  A.route = 'tongquan'; A.params = null;

  A.open = (coll, id) => { const f = A.openers[coll]; if (f) f(id); };
  // Lịch sử điều hướng cho nút "Quay lại" (đồng bộ với nút Back của trình duyệt, điện thoại)
  A.hist = [];
  A.go = (route, params, quayLai) => {
    if (!A.views[route]) route = 'tongquan';
    const moi = route !== A.route && !quayLai;
    if (moi) { A.hist.push(A.route); if (A.hist.length > 50) A.hist.shift(); }
    A.route = route; A.params = params || null;
    UI.closeAll();
    try { if (moi) history.pushState({ r: route }, '', '#' + route); else history.replaceState({ r: route }, '', '#' + route); } catch (x) { }
    $('.app').classList.remove('drawer');
    A.render(); window.scrollTo(0, 0);
    const main = $('#content'); if (main) main.focus({ preventScroll: true });
  };
  let badgeCache = 0;
  A.render = () => {
    const v = A.views[A.route], old = $('#content'), root = old.cloneNode(false);
    old.replaceWith(root);   // nút mới hoàn toàn: gỡ sạch trình xử lý sự kiện của lần vẽ trước
    $('#t-title').textContent = v.title; $('#t-sub').textContent = v.sub || '';
    $('#t-eye').textContent = A.cfg('tenDonVi') + ' · ' + A.cfg('coQuan');
    document.title = v.title + ' — ' + A.cfg('tenDonVi');
    $$('.nav-item').forEach(b => { const on = b.dataset.r === A.route; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const bk = $('#back'); if (bk) bk.disabled = !A.hist.length;
    const p = A.params; A.params = null;
    try { v.render(root, p); } catch (er) { console.error(er); root.innerHTML = '<div class="card"><div class="card-b"><h3>Trang này gặp lỗi khi hiển thị</h3><p class="soft">' + e(er.message) + '</p><p class="small muted">Dữ liệu không bị ảnh hưởng. Hãy sao lưu ở Thiết lập và báo lại nội dung lỗi này.</p></div></div>'; }
    try { badgeCache = (A.dashAlerts ? A.dashAlerts(A.year()) : L.alerts(A.year())).filter(a => a.sev === 3).length; } catch (x) { badgeCache = 0; }
    const bd = $('#nav-badge'); if (bd) { bd.textContent = badgeCache; bd.classList.toggle('hide', !badgeCache); }
    if (A.VBD) A.VBD.badge();
    $('#who').title = 'Giới thiệu, bản quyền · Người dùng: ' + (S.cfg.nguoiDung || 'chưa đặt tên');
    yearSelect(); vuaTabs(root);
  };
  // Thanh thẻ dài hơn bề ngang: thu nhỏ chữ, khoảng cách (hai mức); vẫn tràn thì xuống hàng — luôn thấy hết các thẻ
  function vuaTabs(scope) {
    $$('.tabs', scope || document).forEach(t => {
      t.classList.remove('t1', 't2', 't3'); if (!t.clientWidth || t.scrollWidth <= t.clientWidth + 1) return;
      t.classList.add('t1'); if (t.scrollWidth <= t.clientWidth + 1) return;
      t.classList.replace('t1', 't2'); if (t.scrollWidth <= t.clientWidth + 1) return;
      t.classList.replace('t2', 't3');   // vẫn không vừa một hàng: xuống hàng để thấy hết các thẻ, không phải kéo
    });
  }
  A.vuaTabs = vuaTabs;
  let hgTabs = 0; window.addEventListener('resize', () => { clearTimeout(hgTabs); hgTabs = setTimeout(() => vuaTabs($('#content')), 150); });
  function yearSelect() {
    const sel = $('#year'), cy = +U.today().slice(0, 4), ys = new Set([cy - 1, cy, cy + 1]);
    S.all('nhiemvu').forEach(t => t.nam && ys.add(+t.nam)); S.all('von').forEach(t => t.nam && ys.add(+t.nam)); S.all('ngansach').forEach(t => t.nam && ys.add(+t.nam));
    const cur = A.year();
    sel.innerHTML = '<option value="">Tất cả các năm</option>' + Array.from(ys).filter(y => y >= 2000 && y <= 2100).sort((a, b) => b - a).map(y => '<option value="' + y + '"' + (y === cur ? ' selected' : '') + '>Năm ' + y + '</option>').join('');
  }

  /* ---------- Tìm kiếm toàn cục ---------- */
  function openSearch(q0) {
    const m = UI.modal({ title: 'Tìm trong toàn bộ dữ liệu', footer: false, size: 'cmd', body: '<input class="inp" type="search" placeholder="Gõ từ khóa: tên nhiệm vụ, số văn bản, dự án, nhà thầu, cán bộ, cụm từ trong văn bản đã đọc…" aria-label="Từ khóa"><div class="cmd-res" role="listbox"></div>' });
    $('.modal-b', m.el).style.padding = '0';
    const inp = $('input', m.body), res = $('.cmd-res', m.body); let items = [], idx = 0;
    const pages = NAV.flatMap(g => g[1]);
    const draw = () => {
      const q = inp.value.trim(), nq = U.norm(q);
      const pg = pages.filter(p => !nq || U.norm(p[1]).includes(nq)).slice(0, nq ? 4 : 14).map(p => ({ kind: 'page', r: p[0], title: p[1], label: 'Trang', icon: p[2] }));
      const rs = L.search(q, 40).map(x => ({ kind: 'rec', c: x.c, id: x.r.id, title: x.title, label: x.label, icon: 'doc' }));
      const vb = A.timVB && q.length >= 2 ? A.timVB(q, 12).map(x => ({ kind: 'vb', it: x.it, title: x.ten, label: 'Nội dung văn bản', icon: 'inbox', doan: x.doan[0] || '', sub: x.sub, n: x.n })) : [];
      items = rs.concat(vb, pg); idx = 0;
      res.innerHTML = items.length ? items.map((it, i) => '<button class="cmd-i' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" role="option">' + ic(it.icon, 16) + '<span class="ct">' + e(it.title) + (it.kind === 'vb' ? '<span class="cmd-doan">' + (it.sub ? e(it.sub) + ' · ' : '') + it.n + ' chỗ khớp<br>' + it.doan + '</span>' : '') + '</span><span class="tag">' + e(it.label) + '</span></button>').join('') : '<div class="empty"><p>Không tìm thấy "' + e(q) + '" trong nhiệm vụ, văn bản, dự án, vốn, dự toán, tài sản, gói thầu, hợp đồng, cán bộ.</p></div>';
    };
    const pick = i => { const it = items[i]; if (!it) return; m.close(true); if (it.kind === 'page') A.go(it.r); else if (it.kind === 'vb') A.vbXemNoiDung(it.it, inp.value.trim()); else A.open(it.c, it.id); };
    inp.addEventListener('input', U.debounce(draw, 120));
    inp.addEventListener('keydown', x => { if (x.key === 'ArrowDown' || x.key === 'ArrowUp') { x.preventDefault(); idx = Math.max(0, Math.min(items.length - 1, idx + (x.key === 'ArrowDown' ? 1 : -1))); $$('.cmd-i', res).forEach((b, i) => { b.classList.toggle('on', i === idx); if (i === idx) b.scrollIntoView({ block: 'nearest' }); }); } if (x.key === 'Enter') { x.preventDefault(); pick(idx); } });
    UI.on(res, 'click', '.cmd-i', b => pick(+b.dataset.i));
    if (q0) inp.value = q0;
    draw();
  }
  A.openSearch = openSearch;

  /* ---------- Giới thiệu, bản quyền ---------- */
  A.about = () => {
    const bd = typeof __BUILD_DATE__ === 'string' ? __BUILD_DATE__ : '', nam = bd ? bd.slice(-4) : U.today().slice(0, 4);
    UI.modal({
      title: 'Giới thiệu, bản quyền', size: '',
      body: '<div class="about-h"><div class="about-ic" aria-hidden="true">' + ic('wallet', 26) + '</div><div><h4>Phòng Kế hoạch - Tài chính số</h4><p class="small soft">Sở Nông nghiệp và Môi trường tỉnh Sơn La · Điều hành nhiệm vụ, theo dõi dự toán, giải ngân, đấu thầu, hợp đồng và tài sản công.</p></div></div>' +
        '<table class="about-t"><tr><th>Phiên bản</th><td>' + e(A.VERSION) + (bd ? ' · Bản cập nhật ngày ' + e(bd) : '') + '</td></tr><tr><th>Tác giả, bản quyền</th><td><b>Lê Tùng Lâm</b> – Sở Nông nghiệp và Môi trường tỉnh Sơn La</td></tr><tr><th>Liên hệ</th><td>Điện thoại: <a href="tel:0987559092">0987559092</a></td></tr><tr><th>Mục đích sử dụng</th><td>Điều hành nhiệm vụ, theo dõi dự toán, giải ngân, đấu thầu, hợp đồng và tài sản công của Phòng Kế hoạch - Tài chính, Sở Nông nghiệp và Môi trường tỉnh Sơn La.</td></tr></table>' +
        '<p class="small soft about-c"><b>Cài như ứng dụng, dùng khi mất mạng:</b> trên Chrome, Edge, Android bấm "Cài ứng dụng" ở thanh trên (hoặc menu trình duyệt → Cài đặt ứng dụng); trên iPhone, iPad mở bằng Safari → nút Chia sẻ → "Thêm vào MH chính". Sau lần mở đầu có mạng, phần mềm mở được khi mất mạng; dữ liệu nằm trong máy và tự đồng bộ khi có mạng lại.</p>' +
        '<p class="small soft about-c">© ' + nam + ' Lê Tùng Lâm. All rights reserved.<br>Phần mềm được bảo hộ quyền tác giả. Nghiêm cấm sao chép, sửa đổi, phân phối, dịch ngược hoặc khai thác thương mại khi chưa được chủ sở hữu cho phép.</p>' +
        '<p class="small muted about-c">Nội dung và số liệu trong phần mềm cần được kiểm tra với hồ sơ, văn bản gốc trước khi sử dụng chính thức. Dữ liệu lưu trên thiết bị và máy chủ Google Apps Script, Google Drive theo cấu hình. Khi dùng Trợ lý AI và đọc Văn bản đến, nội dung được gửi tới dịch vụ AI Cloudflare; nhận dạng chữ bản scan dùng Google Drive.</p>',
      buttons: [{ label: 'Đóng', cls: 'primary', on: m => m.close() }]
    });
  };

  /* ---------- Khởi động ---------- */
  A.start = async () => {
    const app = $('#app');
    try { await S.init(); }
    catch (er) { app.innerHTML = '<div style="padding:40px;max-width:640px;margin:auto"><h2>Không mở được kho dữ liệu của trình duyệt</h2><p>' + e(er.message || er) + '</p><p>Hãy thử mở bằng Chrome, Edge hoặc Firefox ở cửa sổ thường (không phải cửa sổ ẩn danh).</p></div>'; return; }
    const first = await A.Seed.firstRun();
    try { await A.Seed.boSungCanBo(); await A.Seed.goiYTB444(); } catch (x) { console.warn(x); }
    try { if (A.TB) A.TB.khoiDong(); } catch (x) { console.warn(x); }
    // Kiểm tra định kỳ (mỗi 7 ngày trên máy này): còn lỗi ảnh hưởng số liệu ở Sức khỏe dữ liệu thì nhắc
    setTimeout(() => { try {
      const nay = A.U.today(), lan = A.Store.cfg.skKiemTra; if (lan && A.U.diffDays(nay, lan) < 7) return;
      const ds = A.L.sucKhoe(+nay.slice(0, 4), 30).filter(x => x.sev === 3 && x.rows.length), n = ds.reduce((s, x) => s + x.rows.length, 0);
      A.Store.setCfg({ skKiemTra: nay });
      if (n) A.UI.toast('Kiểm tra định kỳ: ' + n + ' bản ghi ảnh hưởng số liệu (' + ds.map(x => x.ten.split(' (')[0]).slice(0, 2).join('; ') + ').', 'warn', { label: 'Xem', fn: () => A.go('suckhoe') });
    } catch (x) { console.warn(x); } }, 5000);
    let gop = 0; try { gop = await L.gopTrung(); } catch (x) { console.warn(x); }
    document.documentElement.setAttribute('data-theme', S.cfg.theme === 'dark' ? 'dark' : 'light');
    if (S.cfg.nam === undefined) S.cfg.nam = +U.today().slice(0, 4);
    app.innerHTML = '<aside class="side" aria-label="Menu chính"><button class="btn icon collapse-btn" id="collapse" aria-label="Thu gọn hoặc mở rộng menu" title="Thu gọn menu">' + ic('chevL', 16) + '</button><div class="brand" id="brand" role="button" tabindex="0" title="Về Bảng điều hành" aria-label="Về màn hình chính"><div class="brand-mark" aria-hidden="true">KH<br>TC</div><div class="brand-txt">Phòng KH-TC số<small>Sở Nông nghiệp và Môi trường Sơn La</small></div></div><nav class="nav">' +
      NAV.map(g => '<div class="nav-sec">' + g[0] + '</div>' + g[1].map(i => '<button class="nav-item" data-r="' + i[0] + '" title="' + e(i[1]) + '">' + ic(i[2], 19) + '<span class="lbl">' + i[1] + '</span>' + (i[0] === 'vanbanden' ? '<span class="badge hide" id="nav-vbd" aria-label="Văn bản chờ duyệt"></span>' : '') + (i[0] === 'troly' ? '<span class="badge hide" id="nav-badge" aria-label="Số việc cần xử lý ngay"></span>' : '') + '</button>').join('')).join('') +
      '</nav><div class="side-foot"><button class="who-btn" id="who" title="Giới thiệu, bản quyền">' + ic('info', 15) + '<span class="who">© ' + (typeof __BUILD_DATE__ === 'string' && __BUILD_DATE__ ? __BUILD_DATE__.slice(-4) : U.today().slice(0, 4)) + ' Lê Tùng Lâm · <u>Giới thiệu</u></span></button><button class="tbtn icon" id="theme2" aria-label="Đổi giao diện sáng, tối" title="Giao diện sáng / tối">' + ic('moon', 17) + '</button></div></aside>' +
      '<div class="main"><header class="top"><button class="tbtn icon menu-btn" id="menu" aria-label="Mở menu">' + ic('menu', 19) + '</button><div class="top-nav"><button class="tbtn" id="back" title="Quay lại màn hình trước" disabled>' + ic('chevL', 16) + '<span>Quay lại</span></button><button class="tbtn icon" id="home" aria-label="Về màn hình chính" title="Về Bảng điều hành">' + ic('home', 17) + '</button></div><div class="top-title"><div class="top-eyebrow" id="t-eye"></div><h1 id="t-title"></h1><div class="top-sub" id="t-sub"></div></div><div class="top-tools"><label class="tbtn" title="Năm dữ liệu đang xem">' + ic('calendar', 16) + '<span class="sr">Năm dữ liệu</span><select id="year" aria-label="Năm dữ liệu"></select></label><button class="tbtn search" id="search">' + ic('search', 16) + '<span>Tìm toàn bộ dữ liệu…</span><kbd>Ctrl K</kbd></button><button class="tbtn" id="quickadd" aria-label="Thêm nhanh" title="Thêm nhanh">' + ic('plus', 16) + '<span>Thêm nhanh</span></button><button class="tbtn icon" id="backup" aria-label="Sao lưu dữ liệu" title="Sao lưu dữ liệu ra tệp JSON">' + ic('download', 17) + '</button><button class="tbtn hide" id="install" title="Cài phần mềm như ứng dụng trên máy tính, điện thoại">' + ic('download', 16) + '<span>Cài ứng dụng</span></button><span class="tbtn hide" id="offline" title="Đang dùng dữ liệu trên máy; thay đổi sẽ đồng bộ khi có mạng">' + ic('alert', 16) + '<span>Mất mạng</span></span><button class="tbtn icon" id="about" aria-label="Giới thiệu, bản quyền" title="Giới thiệu, bản quyền">' + ic('info', 17) + '</button><button class="tbtn icon" id="theme" aria-label="Đổi giao diện sáng, tối" title="Giao diện sáng / tối">' + ic('moon', 17) + '</button></div></header><main class="content" id="content" tabindex="-1"></main></div><button class="nav-fab" id="menu2" aria-label="Mở menu" title="Mở menu">' + ic('menu', 22) + '</button>';
    if (S.cfg.collapsed) app.classList.add('collapsed');
    UI.on(app, 'click', '.nav-item', b => A.go(b.dataset.r));
    $('#collapse').onclick = () => { app.classList.toggle('collapsed'); S.setCfg({ collapsed: app.classList.contains('collapsed') }); };
    $('#menu').onclick = () => app.classList.toggle('drawer');
    // Điện thoại: kéo xuống quá thanh đầu trang thì hiện nút menu nổi góc dưới bên trái
    $('#menu2').onclick = () => app.classList.toggle('drawer');
    const fabMenu = () => app.classList.toggle('cuon', window.scrollY > 120);
    window.addEventListener('scroll', fabMenu, { passive: true }); fabMenu();
    app.addEventListener('click', x => { if (x.target === app && app.classList.contains('drawer')) app.classList.remove('drawer'); });
    $('#year').onchange = x => { S.cfg.nam = x.target.value ? +x.target.value : null; S.setCfg({ nam: S.cfg.nam }); };
    $('#search').onclick = openSearch;
    const veNha = () => A.go('tongquan');
    $('#brand').onclick = veNha; $('#brand').onkeydown = x => { if (x.key === 'Enter' || x.key === ' ') { x.preventDefault(); veNha(); } };
    $('#home').onclick = veNha;
    $('#back').onclick = () => { if (A.hist.length) history.back(); };
    window.addEventListener('popstate', () => { const r = location.hash.replace('#', ''); if (A.hist.length && A.hist[A.hist.length - 1] === r) A.hist.pop(); else if (r !== A.route) A.hist.push(A.route); A.go(r, null, true); });
    $('#about').onclick = A.about; $('#who').onclick = A.about;
    // Mất mạng: vẫn làm việc trên dữ liệu trong máy; có mạng lại thì tự đồng bộ phần đã thay đổi
    const mang = () => { const on = navigator.onLine !== false; $('#offline').classList.toggle('hide', on); document.documentElement.classList.toggle('offline', !on); };
    window.addEventListener('offline', () => { mang(); UI.toast('Mất kết nối mạng — vẫn làm việc bình thường trên dữ liệu trong máy; thay đổi sẽ đồng bộ khi có mạng.', 'bad'); });
    window.addEventListener('online', () => { mang(); if (A.MC && A.MC.coCauHinh() && A.MC.choGui()) { UI.toast('Đã có mạng — đang đồng bộ ' + A.MC.choGui() + ' thay đổi…'); A.MC.dongBo().catch(er => console.warn(er)); } else UI.toast('Đã có mạng trở lại.', 'ok'); });
    mang();
    // Cài như ứng dụng (Chrome, Edge, Android); iPhone/iPad dùng Safari → Chia sẻ → Thêm vào MH chính (ghi trong hộp Giới thiệu)
    let cai = null;
    window.addEventListener('beforeinstallprompt', x => { x.preventDefault(); cai = x; $('#install').classList.remove('hide'); });
    window.addEventListener('appinstalled', () => { cai = null; $('#install').classList.add('hide'); UI.toast('Đã cài phần mềm như ứng dụng.', 'ok'); });
    $('#install').onclick = async () => { if (!cai) return; cai.prompt(); try { await cai.userChoice; } catch (x) { } cai = null; $('#install').classList.add('hide'); };
    $('#backup').onclick = () => A.backupNow(true);
    $('#theme2').onclick = () => $('#theme').onclick();
    $('#theme').onclick = () => { const d = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', d); S.setCfg({ theme: d }); };
    $('#quickadd').onclick = () => {
      const opts = [['nhiemvu', 'Nhiệm vụ, công việc', 'task'], ['vanban', 'Văn bản giao việc', 'doc'], ['duan', 'Chương trình, dự án', 'project'], ['von', 'Kế hoạch vốn', 'coins'], ['goithau', 'Gói thầu, mua sắm', 'gavel'], ['hopdong', 'Hợp đồng', 'gavel'], ['taisan', 'Tài sản công', 'building']];
      const m = UI.modal({ title: 'Thêm nhanh', size: 'sm', footer: false, body: opts.map(o => '<button class="cmd-i" data-c="' + o[0] + '">' + ic(o[2], 17) + '<span class="ct">' + o[1] + '</span></button>').join('') });
      UI.on(m.body, 'click', '[data-c]', b => { m.close(true); UI.form({ coll: b.dataset.c }); });
    };
    document.addEventListener('keydown', x => { if ((x.ctrlKey || x.metaKey) && x.key.toLowerCase() === 'k') { x.preventDefault(); openSearch(); } });
    const rerender = U.debounce(() => { const y = window.scrollY; A.render(); window.scrollTo(0, y); }, 60);
    S.on(() => rerender());
    const h = location.hash.replace('#', '');
    // Tài khoản chỉ xem (lãnh đạo): mở thẳng trang tóm tắt
    A.route = A.views[h] ? h : (A.MC && A.MC.vaiTro && A.MC.vaiTro() === 'xem' && A.views.lanhdao ? 'lanhdao' : 'tongquan');
    try { history.replaceState({ r: A.route }, '', '#' + A.route); } catch (x) { }
    A.render();
    S.trimHistory().catch(() => { });
    if (A.autoSync) setTimeout(() => A.autoSync().catch(er => console.warn(er)), 800);
    if (A.VBD) setTimeout(() => A.VBD.autoCheck(), 1500);
    if (A.MC) A.MC.khoiDongMot();
    if (A.chat) A.chat.mount();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    // Nhắc sao lưu: có dữ liệu nghiệp vụ và quá 7 ngày chưa sao lưu
    const biz = S.count('nhiemvu') + S.count('duan') + S.count('ngansach') + S.count('vanban') + S.count('taisan');
    const last = S.cfg.lastBackup ? U.diffDays(U.today(), S.cfg.lastBackup.slice(0, 10)) : null;
    if (!first && biz > 0 && (last === null || last >= 7)) setTimeout(() => UI.toast(last === null ? 'Chưa từng sao lưu dữ liệu trên máy này.' : 'Đã ' + last + ' ngày chưa sao lưu dữ liệu.', '', { label: 'Sao lưu ngay', fn: () => A.backupNow(true) }), 1200);
    if (gop) setTimeout(() => UI.toast('Đã gộp ' + gop + ' bản ghi trùng tên (cán bộ, đơn vị, chức năng) do đồng bộ từ máy khác; mọi liên kết chuyển sang bản giữ lại.', 'ok'), 900);
    if (S.adapter.noFiles) UI.toast('Trình duyệt chặn IndexedDB nên phần mềm chạy ở chế độ lưu dự phòng: không đính kèm được tệp, dung lượng giới hạn khoảng 5 MB.', 'bad');
  };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', A.start); else A.start(); }
})(App);
