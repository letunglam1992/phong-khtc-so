/* ============================================================
   56b-view-giaingan.js — Tổng quan, cập nhật, lịch sử giải ngân dự toán (thẻ trong trang Tài chính, ngân sách)
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, L = A.L, UI = A.UI, Sc = A.Schema, e = U.esc, ic = A.icon, $ = UI.$, $$ = UI.$$, P = UI.PAL;
  const fs = U.fmtShort, ty = v => U.fmtNum(v / 1e9, Math.abs(v) >= 1e10 ? 0 : 1);
  const kpi = (cls, l, v, s, ct) => '<div class="kpi ' + cls + (ct ? '" role="button" tabindex="0" data-ct="' + ct + '" title="Bấm để xem các nội dung chi tiết' : ' static') + '"><span class="k-l">' + e(l) + '</span><span class="k-v">' + v + '</span><span class="k-s">' + (s || '&nbsp;') + '</span></div>';

  /* ---------- Hộp chi tiết khi bấm vào thẻ số liệu ----------
     o.nodes: các dòng chi tiết ({ r, sum }); o.cols: [[nhãn, (node) => giá trị, 'money'|'pct'|'date'|'text', cộng?]].
     Dòng cộng ở cuối bằng đúng số trên thẻ (cùng tập dòng). Bấm dòng mở nội dung; bấm tiêu đề cột để sắp xếp. */
  A.nsChiTiet = o => {
    const cols = o.cols, st = { q: '', k: o.sortCol === undefined ? -1 : o.sortCol, d: -1 };
    const fmt = (v, t) => v === null || v === undefined || v === '' ? '' : t === 'money' ? U.fmtMoney(v) : t === 'pct' ? U.fmtPct(v) : t === 'date' ? U.fmtDate(v) : String(v);
    const dvTen = n => Sc.refName('donvi', n.r.donViId), cbTen = n => Sc.refName('canbo', n.r.canBoId), chaTen = n => { const c = n.r.parentId && S.get('ngansach', n.r.parentId); return c ? 'thuộc ' + U.trunc((c.stt ? c.stt + ' ' : '') + c.noiDung, 50) : ''; };
    const m = UI.modal({ title: o.title, sub: o.sub || '', size: 'lg', body: '<div class="toolbar"><div class="search grow" style="max-width:320px">' + ic('search', 16) + '<input class="inp" type="search" data-ctq placeholder="Tìm nội dung, đơn vị…" aria-label="Tìm trong danh sách"></div><span class="sp"></span><span class="small soft" data-ctn></span></div><div data-ctb></div>',
      buttons: [{ label: 'Xuất Excel', icon: 'download', on: () => xuat() }, 'sp', { label: 'Đóng', on: a => a.close() }] });
    const loc = () => { const q = U.norm(st.q); let l = o.nodes.filter(n => !q || U.norm([n.r.stt, n.r.noiDung, dvTen(n), cbTen(n)].join(' ')).includes(q)); if (st.k >= 0) { const f = cols[st.k][1]; l = l.slice().sort((a, b) => { const x = f(a), y = f(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x || '').localeCompare(String(y || ''), 'vi')) * st.d; }); } return l; };
    const ve = () => {
      const l = loc();
      $('[data-ctn]', m.body).textContent = l.length + ' / ' + o.nodes.length + ' nội dung';
      $('[data-ctb]', m.body).innerHTML = l.length ? '<div class="tbl-wrap" style="max-height:62vh;overflow:auto"><table class="tbl"><thead><tr><th>Nội dung</th>' + cols.map((c, i) => '<th class="' + (c[2] === 'text' || c[2] === 'date' ? '' : 'num ') + 'click" data-sk="' + i + '" title="Sắp xếp">' + e(c[0]) + (st.k === i ? (st.d > 0 ? ' ▲' : ' ▼') : '') + '</th>').join('') + '</tr></thead><tbody>' +
        l.map(n => '<tr class="click" data-cid="' + e(n.r.id) + '"><td class="wrap" style="min-width:260px">' + e((n.r.stt ? n.r.stt + ' ' : '') + n.r.noiDung) + '<div class="t2">' + e([dvTen(n), chaTen(n), cbTen(n)].filter(Boolean).join(' · ')) + '</div></td>' + cols.map(c => { const v = c[1](n); return c[2] === 'pct' ? '<td style="min-width:110px">' + UI.pbar(v || 0) + '</td>' : '<td class="' + (c[2] === 'text' || c[2] === 'date' ? 'small' : 'num') + '">' + e(fmt(v, c[2])) + '</td>'; }).join('') + '</tr>').join('') +
        '</tbody><tfoot><tr><td><b>Cộng ' + l.length + ' nội dung</b></td>' + cols.map(c => '<td class="num"><b>' + (c[3] ? U.fmtMoney(U.sum(l, c[1])) : c[2] === 'pct' && o.tyLe ? U.fmtPct(o.tyLe(l)) : '') + '</b></td>').join('') + '</tr></tfoot></table></div>' : UI.empty('Không có nội dung', st.q ? 'Không có dòng khớp từ khóa đang tìm.' : 'Phạm vi đang lọc không có dòng nào thuộc thẻ này.');
      $$('[data-sk]', m.body).forEach(th => th.onclick = () => { const i = +th.dataset.sk; st.d = st.k === i ? -st.d : -1; st.k = i; ve(); });
      $$('[data-cid]', m.body).forEach(tr => tr.onclick = () => A.open('ngansach', tr.dataset.cid));
    };
    const xuat = () => { const l = loc(); UI.xlsx('chi-tiet-' + U.norm(o.title).replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '-' + UI.stamp() + '.xlsx', [{ name: 'Chi tiet', widths: [6, 60, 26, 18].concat(cols.map(() => 17)), aoa: [[o.title], [o.sub || ''], [], ['TT', 'Nội dung', 'Đơn vị', 'Cán bộ'].concat(cols.map(c => c[0]))].concat(l.map((n, i) => [i + 1, (n.r.stt ? n.r.stt + ' ' : '') + n.r.noiDung, dvTen(n), cbTen(n)].concat(cols.map(c => { const v = c[1](n); return c[2] === 'date' ? U.fmtDate(v) : c[2] === 'pct' ? (v === null || v === undefined ? '' : Math.round(v * 100) / 100) : v; })))).concat([['', 'Cộng', '', ''].concat(cols.map(c => c[3] ? U.sum(l, c[1]) : ''))]) }]); };
    $('[data-ctq]', m.body).addEventListener('input', U.debounce(x => { st.q = x.target.value; ve(); }, 150));
    ve();
  };
  // Gắn thẻ có data-ct trong khung: map ct → hàm mở hộp chi tiết
  A.nsGanThe = (root, map) => $$('[data-ct]', root).forEach(k => { const f = map[k.dataset.ct]; if (!f) return; k.onclick = f; k.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }; });
  const cbOpts = () => [['', 'Tất cả cán bộ'], ['__none', 'Chưa giao cán bộ']].concat(S.all('canbo').filter(c => c.trangThai !== 'nghi').map(c => [c.id, c.hoTen]));
  const opt = (list, v) => list.map(o => '<option value="' + e(o[0]) + '"' + (String(v || '') === String(o[0]) ? ' selected' : '') + '>' + e(o[1]) + '</option>').join('');
  const filt = (Sel, withCb) => '<div class="toolbar"><select class="sel" data-gdv aria-label="Đơn vị dự toán">' + opt([['', 'Tất cả đơn vị']].concat(L.dvDuToan().map(d => [d.id, d.tenTat || d.ten])), Sel.dv) + '</select>' + (withCb ? '<select class="sel" data-gcb aria-label="Cán bộ theo dõi">' + opt(cbOpts(), Sel.cb) + '</select>' : '');

  /* ---------- Đặt mục tiêu giải ngân lũy kế ---------- */
  function mucTieuDialog(nam) {
    const cur = L.gnMucTieu(nam);
    const m = UI.modal({
      title: 'Mục tiêu giải ngân lũy kế năm ' + nam, size: 'lg',
      body: '<p class="soft">Nhập tỷ lệ giải ngân lũy kế (% tổng kinh phí được sử dụng) phải đạt đến cuối mỗi tháng theo chỉ đạo của UBND tỉnh, của Sở hoặc kế hoạch của Phòng. Bỏ trống tất cả để dùng tỷ lệ thời gian trôi qua của năm làm mốc so sánh.</p><div class="mt-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px">' +
        cur.vals.map((v, i) => '<div class="fld"><label for="mt' + i + '">Hết tháng ' + (i + 1) + '</label><input class="inp" id="mt' + i + '" type="number" min="0" max="100" step="0.1" value="' + (cur.tuDat ? v : '') + '" placeholder="' + U.fmtNum(Math.round((i + 1) / 12 * 1000) / 10, 1) + '"></div>').join('') + '</div>',
      buttons: [{ label: 'Hủy', on: x => x.close() }, { label: 'Dùng tỷ lệ thời gian', on: async x => { const o = Object.assign({}, S.cfg.gnMucTieu || {}); delete o[nam]; await S.setCfg({ gnMucTieu: o }); x.close(); A.render(); } }, {
        label: 'Lưu mục tiêu', cls: 'primary', icon: 'check', on: async x => {
          const vals = cur.vals.map((_, i) => $('#mt' + i, m.body).value.trim()), nums = vals.map(v => v === '' ? null : +v);
          if (nums.every(v => v === null)) { UI.toast('Chưa nhập mục tiêu tháng nào.', 'bad'); return; }
          if (nums.some(v => v !== null && (isNaN(v) || v < 0 || v > 100))) { UI.toast('Tỷ lệ phải từ 0 đến 100%.', 'bad'); return; }
          // Tháng bỏ trống: lấy mục tiêu tháng trước gần nhất (lũy kế không giảm)
          let last = 0; const full = nums.map(v => { if (v !== null) last = Math.max(last, v); return last; });
          await S.setCfg({ gnMucTieu: Object.assign({}, S.cfg.gnMucTieu || {}, { [nam]: full }) }); x.close(); UI.toast('Đã lưu mục tiêu giải ngân năm ' + nam + '.', 'ok'); A.render();
        }
      }]
    });
  }

  // Bấm một cán bộ / đơn vị ở bảng tiến độ → mở ngay danh sách nội dung giải ngân của nhóm đó (không phải cuộn trang)
  function dsNhom(by, k, y, Sel) {
    const rows = L.gnDong(y, {}).filter(x => by === 'cb' ? (x.r.canBoId || '__none') === k : x.r.donViId === k).sort((a, b) => b.cham - a.cham || b.con - a.con);
    const ten = by === 'cb' ? (k === '__none' ? 'Chưa giao cán bộ theo dõi' : Sc.refName('canbo', k)) : (S.get('donvi', k) || {}).ten || '(không rõ đơn vị)';
    const lkM = L.nsLKMap ? L.nsLKMap() : null, T = { tong: U.sum(rows, x => x.tong), gn: U.sum(rows, x => x.gn) };
    const body = '<div class="small soft mb">' + rows.length + ' nội dung · được sử dụng ' + fs(T.tong) + ' · đã giải ngân ' + fs(T.gn) + ' (' + U.fmtPct(U.pct(T.gn, T.tong)) + ') · ' + rows.filter(x => x.cham).length + ' nội dung chậm. Bấm dòng để xem chi tiết.</div>' +
      (rows.length ? '<div class="tbl-wrap" style="max-height:62vh;overflow:auto"><table class="tbl"><thead><tr><th>Nội dung</th><th>' + (by === 'cb' ? 'Đơn vị' : 'Cán bộ') + '</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Còn lại</th><th style="min-width:120px">Tỷ lệ</th></tr></thead><tbody>' +
        rows.map(x => '<tr class="click" data-id="' + x.r.id + '" tabindex="0"><td class="wrap" style="min-width:260px">' + e(x.r.stt ? x.r.stt + ' ' : '') + e(U.trunc(x.r.noiDung, 140)) + (x.cham ? ' <span class="chip plain quahan">Chậm</span>' : x.qdTH ? ' <span class="chip plain tamdung">Đã có QĐ thu hồi</span>' : '') + (x.r.tienDo ? '<div class="t2">' + e(U.trunc(x.r.tienDo, 110)) + '</div>' : '') + (A.nsLKTag && lkM ? A.nsLKTag(x.r.id, lkM) : '') + '</td><td class="small">' + (by === 'cb' ? e(Sc.refName('donvi', x.r.donViId)) : UI.who(x.r.canBoId)) + '</td><td class="num">' + fs(x.tong) + '</td><td class="num">' + fs(x.gn) + '</td><td class="num">' + fs(x.con) + '</td><td>' + UI.pbar(x.ty, x.cham ? 'bad' : '') + '</td></tr>').join('') +
        '</tbody><tfoot><tr><td>Cộng</td><td></td><td class="num">' + fs(T.tong) + '</td><td class="num">' + fs(T.gn) + '</td><td class="num">' + fs(T.tong - T.gn) + '</td><td>' + U.fmtPct(U.pct(T.gn, T.tong)) + '</td></tr></tfoot></table></div>' : UI.empty('Không có nội dung nào', ''));
    const m = UI.modal({
      title: 'Nội dung giải ngân — ' + ten, sub: 'Năm ' + y, size: 'lg', body,
      buttons: [{ label: 'Lọc trang theo ' + (by === 'cb' ? 'cán bộ' : 'đơn vị') + ' này', on: a => { a.close(); Sel[by] = k; A.render(); } }, 'sp', { label: 'Đóng', cls: 'primary', on: a => a.close() }]
    });
    $$('tr[data-id]', m.body).forEach(tr => { tr.onclick = () => A.open('ngansach', tr.dataset.id); tr.onkeydown = x => { if (x.key === 'Enter') A.open('ngansach', tr.dataset.id); }; });
  }

  /* ---------- Thẻ Tổng quan giải ngân ---------- */
  function tongQuan(box, y, Sel, ctx) {
    const f = { dv: Sel.dv, cb: Sel.cb }, g = L.giaiNgan(y, f);
    if (!g.tong) { box.innerHTML = filt(Sel, true) + '</div><div class="card">' + UI.empty('Chưa có số liệu dự toán năm ' + y + (Sel.dv || Sel.cb ? ' trong phạm vi đang lọc' : ''), 'Nhập biểu giải ngân từ Excel (mỗi lần nhập lại phần mềm tự ghi một mốc giải ngân) hoặc cập nhật số giải ngân ở thẻ "Cập nhật giải ngân".', '<button class="btn primary" data-imp>' + ic('upload', 16) + 'Nhập biểu giải ngân</button>') + '</div>'; bind(); return; }
    const mucTieu = g.mt.tuDat ? g.mtNay : g.tyLeTG, M = L.GN_MUC[g.muc], cm = L.nsTyLeCM(g.leaves);
    const thangCats = Array.from({ length: 12 }, (_, i) => 'T' + (i + 1));
    const duBaoVals = thangCats.map((_, i) => i + 1 > g.lastM && g.lastM < 12 ? g.gn + (g.duBao - g.gn) * (i + 1 - g.lastM) / (12 - g.lastM) : null);
    const dx = L.gnDeXuat(y, f), rows = L.gnDong(y, f), cham = rows.filter(x => x.cham).sort((a, b) => b.con - a.con);
    const dvG = Sel.dv ? [] : L.gnNhom(y, 'dv'), cbG = L.gnNhom(y, 'cb'), lkM = L.nsLKMap();
    let h = filt(Sel, true) + '<span class="sp"></span><button class="btn" data-gb>' + ic('board', 16) + 'Trang giao ban</button><button class="btn" data-mt>' + ic('flag', 16) + 'Mục tiêu giải ngân</button><button class="btn" data-rep>' + ic('report', 16) + 'Lập báo cáo tiến độ</button><button class="btn" data-imp>' + ic('upload', 16) + 'Nhập biểu Excel</button><button class="btn primary" data-goupd>' + ic('edit', 16) + 'Cập nhật số giải ngân</button></div>';
    h += '<div class="card mb gn-banner"><div class="card-b" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center"><div style="min-width:0;flex:1 1 360px"><div class="eyebrow" style="margin:0">Tiến độ giải ngân năm ' + y + ' — số liệu đến ngày ' + U.fmtDate(g.asOf) + '</div><div style="font-size:18px;font-weight:700;margin-top:4px">Đã giải ngân ' + U.fmtPct(g.tyLe) + ' · ' + (g.mt.tuDat ? 'mục tiêu hết tháng ' + g.lastM + ': ' : 'thời gian đã qua: ') + U.fmtPct(mucTieu) + ' ' + UI.chip(M[0], M[1]) + '</div><div class="soft small">' + (g.lech >= 0 ? 'Vượt ' : 'Thấp hơn ') + U.fmtNum(Math.abs(g.lech), 1) + ' điểm % so với ' + (g.mt.tuDat ? 'mục tiêu Phòng đã đặt' : 'tỷ lệ thời gian (chưa đặt mục tiêu riêng)') + '. Dự báo đến 31/12: khoảng <b>' + U.fmtPct(U.pct(g.duBao, g.tong)) + '</b>.</div></div><div style="flex:0 1 280px;min-width:220px">' + UI.pbar(g.tyLe || 0, g.muc === 'cham' ? 'bad' : '') + '</div></div></div>';
    h += '<div class="kpis mb">' +
      kpi('acc', 'Tổng kinh phí được sử dụng', '<small>' + fs(g.tong) + '</small>', g.leaves.length + ' nội dung chi tiết', 'tong') +
      kpi('ok', 'Đã giải ngân lũy kế', '<small>' + fs(g.gn) + '</small>', U.fmtPct(g.tyLe) + ' kế hoạch' + (cm.boQua ? ' · nhiệm vụ chuyên môn ' + U.fmtPct(cm.ty) : ''), 'gn') +
      kpi('warn', 'Còn phải giải ngân', '<small>' + fs(g.conLai) + '</small>', U.fmtNum(g.conNgay, 0) + ' ngày còn lại trong năm', 'con') +
      kpi(g.nguyCo ? 'bad' : 'teal', 'Dự báo giải ngân đến 31/12', '<small>' + fs(g.duBao) + '</small>', U.fmtPct(U.pct(g.duBao, g.tong)) + (g.nguyCo ? ' · nguy cơ còn ' + fs(g.tong - g.duBao) : ''), 'dubao') +
      kpi('violet', 'Cần giải ngân bình quân', g.canMoiThang !== null && g.conLai > 0.5 ? '<small>' + fs(g.canMoiThang) + '</small>' : '—', g.canMoiThang !== null && g.conLai > 0.5 ? 'mỗi tháng để hết kế hoạch' : '', 'binhquan') +
      kpi(cham.length ? 'bad' : 'ok', 'Nội dung giải ngân chậm', cham.length, cham.length ? 'Còn ' + fs(U.sum(cham, x => x.con)) : 'Không có', 'cham') + '</div>';
    h += '<div class="grid-21"><div class="card"><div class="card-h"><h3>Diễn biến giải ngân lũy kế theo tháng</h3><div class="sub">Tỷ đồng. Cột xanh: thực hiện; cột nhạt: dự báo theo tốc độ hiện tại; đường: mục tiêu ' + (g.mt.tuDat ? 'đã đặt' : 'theo tỷ lệ thời gian') + '</div></div><div class="card-b">' +
      UI.bars({ cats: thangCats, fmt: ty, labels: false, series: [{ name: 'Đã giải ngân lũy kế', color: P.acc, vals: g.thang }, { name: 'Dự báo', color: 'var(--idle)', vals: duBaoVals }], line: { name: 'Mục tiêu', color: 'var(--violet)', vals: g.mtTien }, label: 'Giải ngân lũy kế theo tháng' }) +
      '<div class="small muted">' + (g.coLS ? 'Dự báo lấy bình quân của hai cách: tốc độ từ đầu năm (' + fs(g.duBao1) + ') và tốc độ khoảng 60 ngày gần nhất (' + fs(g.duBao2) + '); không vượt tổng kế hoạch.' : 'Mới có số liệu một kỳ: dự báo tạm tính theo tốc độ bình quân từ đầu năm. Cập nhật số giải ngân định kỳ để dự báo sát thực tế hơn.') + '</div></div></div>' +
      '<div class="card"><div class="card-h"><h3>Phương án, đề xuất chỉ đạo</h3><div class="sub">Tính từ số liệu đã nhập</div></div><div class="card-b">' + (dx.length ? dx.map(x => '<div class="issue s' + x.sev + '" style="cursor:default"><span class="lv"></span><span><span class="t">' + e(x.t) + '</span><span class="d">' + e(x.d) + '</span></span></div>').join('') : '<div class="note ok">Tiến độ giải ngân đang đạt mục tiêu; chưa có nội dung cần đề xuất.</div>') + '</div></div></div>';
    const grp = (title, list, by) => '<div class="card"><div class="card-h"><h3>' + title + '</h3></div><div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + (by === 'cb' ? 'Cán bộ theo dõi' : 'Đơn vị') + '</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Còn lại</th><th class="num">Chậm</th><th style="min-width:120px">Tỷ lệ</th></tr></thead><tbody>' + list.map(o => '<tr class="click" data-g' + by + '="' + e(o.k) + '"><td>' + e(o.ten) + '<div class="t2">' + o.n + ' nội dung' + (o.chuaGN ? ' · ' + o.chuaGN + ' chưa giải ngân' : '') + '</div></td><td class="num">' + fs(o.tong) + '</td><td class="num">' + fs(o.gn) + '</td><td class="num">' + fs(o.con) + '</td><td class="num">' + (o.cham ? '<b style="color:var(--bad-fg)">' + o.cham + '</b>' : '0') + '</td><td>' + UI.pbar(o.ty || 0, (o.ty || 0) < mucTieu - A.nguong('gnLech') ? 'bad' : '') + '</td></tr>').join('') + '</tbody></table></div></div></div>';
    const cards = (dvG.length > 1 ? [grp('Tiến độ theo đơn vị dự toán', dvG, 'dv')] : []).concat([grp('Tiến độ theo cán bộ theo dõi', cbG, 'cb')]);
    h += '<div class="' + (cards.length > 1 ? 'grid2 ' : '') + 'mt">' + cards.join('') + '</div>';
    h += '<div class="card mt"><div class="card-h"><h3>Nội dung giải ngân chậm (' + cham.length + ')</h3>' + (cham.length ? '<button class="btn sm" data-cvdd>' + ic('doc', 15) + 'Soạn công văn đôn đốc</button>' : '') + '<div class="sub">Tỷ lệ giải ngân thấp hơn ' + (g.mt.tuDat ? 'mục tiêu' : 'tỷ lệ thời gian') + ' từ ' + A.nguong('gnLech') + ' điểm % trở lên; sắp theo số còn phải giải ngân</div></div><div class="card-b">' +
      (cham.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nội dung</th><th>Đơn vị</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Còn lại</th><th style="min-width:120px">Tỷ lệ</th><th>Cán bộ</th></tr></thead><tbody>' + cham.slice(0, 30).map(x => '<tr class="click" data-id="' + x.r.id + '"><td class="wrap" style="min-width:260px">' + e(x.r.stt ? x.r.stt + ' ' : '') + e(U.trunc(x.r.noiDung, 120)) + (x.r.tienDo ? '<div class="t2">' + e(U.trunc(x.r.tienDo, 100)) + '</div>' : '') + A.nsLKTag(x.r.id, lkM) + '</td><td class="small">' + e(Sc.refName('donvi', x.r.donViId)) + '</td><td class="num">' + fs(x.tong) + '</td><td class="num">' + fs(x.gn) + '</td><td class="num">' + fs(x.con) + '</td><td>' + UI.pbar(x.ty, 'bad') + '</td><td>' + UI.who(x.r.canBoId) + '</td></tr>').join('') + '</tbody></table></div>' + (cham.length > 30 ? '<div class="small muted mt">… và ' + (cham.length - 30) + ' nội dung khác (xem đủ trong báo cáo).</div>' : '') : '<div class="note ok">Không có nội dung nào chậm so với mốc so sánh.</div>') + '</div></div>'
    // Nội dung đã có quyết định thu hồi: không tính chậm; dữ liệu cũ chỉ ghi trong ghi chú thì cho điền vào ô riêng
    const qdR = rows.filter(x => x.qdTH && x.con > 0.5), canDien = qdR.filter(x => !x.r.qdThuHoi && !x.r.qdThuHoiNgay);
    if (qdR.length) h += '<div class="note mt small" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="grow">' + qdR.length + ' nội dung đã có quyết định thu hồi (còn ' + fs(U.sum(qdR, x => x.con)) + ' chưa giải ngân) không tính là chậm.' + (canDien.length ? ' Trong đó ' + canDien.length + ' nội dung mới ghi trong tiến độ, ghi chú, chưa nhập ô "Quyết định thu hồi".' : '') + '</span>' + (canDien.length ? '<button class="btn sm" data-qdth>' + ic('edit', 15) + 'Điền ô QĐ thu hồi từ ghi chú</button>' : '') + '</div>';
    box.innerHTML = h; bind();
    function bind() {
      const q = s => $(s, box);
      if (q('[data-gdv]')) q('[data-gdv]').onchange = x => { Sel.dv = x.target.value; A.render(); };
      if (q('[data-gcb]')) q('[data-gcb]').onchange = x => { Sel.cb = x.target.value; A.render(); };
      if (q('[data-imp]')) q('[data-imp]').onclick = ctx.importBudget;
      if (q('[data-mt]')) q('[data-mt]').onclick = () => mucTieuDialog(y);
      if (q('[data-goupd]')) q('[data-goupd]').onclick = () => { Sel.tab = 'cn'; A.render(); };
      // Thẻ số liệu: bấm để xem các nội dung chi tiết tạo nên con số trên thẻ (chỉ khi có số liệu: nhánh "chưa có dự toán" gọi bind() trước khi có rows, cham)
      if (g.tong) {
      const pv = [Sel.dv ? Sc.refName('donvi', Sel.dv) : 'Tất cả đơn vị', Sel.cb ? (Sel.cb === '__none' ? 'Chưa giao cán bộ' : Sc.refName('canbo', Sel.cb)) : ''].filter(Boolean).join(' · ') + ' · năm ' + y + ' · số liệu đến ' + U.fmtDate(g.asOf);
      const cT = ['Được sử dụng', x => x.tong, 'money', 1], cG = ['Đã giải ngân', x => x.gn, 'money', 1], cC = ['Còn lại', x => x.con, 'money', 1], cY = ['Tỷ lệ', x => x.ty, 'pct'], cN = ['Ngày số liệu', x => x.r.ngayGN, 'date'];
      const tyL = l => U.pct(U.sum(l, x => x.gn), U.sum(l, x => x.tong)), thangCon = g.canMoiThang && g.conLai > 0.5 ? g.conLai / g.canMoiThang : null;
      const ct = (title, list, cols, sortCol) => () => A.nsChiTiet({ title, sub: pv, nodes: list, cols, sortCol, tyLe: tyL });
      A.nsGanThe(box, {
        tong: ct('Tổng kinh phí được sử dụng: ' + rows.length + ' nội dung chi tiết', rows, [['Chuyển nguồn', x => x.n.sum.chuyenNguon, 'money', 1], ['Dự toán đầu năm', x => x.n.sum.duToan, 'money', 1], ['Bổ sung, điều chỉnh, thu hồi', x => x.n.sum.boSung + x.n.sum.dcTang - x.n.sum.dcGiam - x.n.sum.thuHoi, 'money', 1], ['Tiết kiệm', x => x.n.sum.tietKiem, 'money', 1], cT]),
        gn: ct('Đã giải ngân lũy kế', rows.filter(x => x.gn > 0.5), [cT, cG, cY, cN], 1),
        con: ct('Còn phải giải ngân', rows.filter(x => x.con > 0.5), [cT, cG, cC, cY], 2),
        dubao: ct('Tiến độ từng nội dung so với mục tiêu', rows, [cT, cG, cC, cY, ['Lệch mục tiêu (điểm %)', x => Math.round(x.lech * 10) / 10, 'num']], 4),
        binhquan: ct('Cần giải ngân bình quân mỗi tháng', rows.filter(x => x.con > 0.5), [cT, cC, ['Cần mỗi tháng', x => thangCon ? x.con / thangCon : null, 'money', 1], cY], 2),
        cham: ct('Nội dung giải ngân chậm', cham, [cT, cG, cC, cY, ['Tiến độ, vướng mắc', x => x.r.tienDo || '', 'text']], 2)
      }); }
      if (q('[data-rep]')) q('[data-rep]').onclick = () => { const t = U.today(); A.vs.bc = Object.assign(A.vs.bc || { kind: 'nam', n: 1, from: t.slice(0, 8) + '01', to: t, nhom: '', duan: '', cb: '', secs: [] }, { type: 'gnns', kind: 'nam', y, dv: Sel.dv || '', cb: Sel.cb && Sel.cb !== '__none' ? Sel.cb : '' }); A.go('baocao'); };
      $$('[data-gdv]', box).forEach(() => { });
      $$('tr[data-gdv]', box).forEach(tr => tr.onclick = () => dsNhom('dv', tr.dataset.gdv, y, Sel));
      $$('tr[data-gcb]', box).forEach(tr => tr.onclick = () => dsNhom('cb', tr.dataset.gcb, y, Sel));
      if (q('[data-cvdd]')) q('[data-cvdd]').onclick = () => A.vbDonDoc(y, f);
      if (q('[data-qdth]')) q('[data-qdth]').onclick = async () => {
        const ds = L.gnDong(y, f).filter(x => x.qdTH && !x.r.qdThuHoi && !x.r.qdThuHoiNgay).map(x => ({ r: x.r, t: NhacViec.tachQDThuHoi(x.r) })).filter(x => x.t && (x.t.so || x.t.ngay));
        if (!ds.length) { UI.toast('Không tách được số, ngày quyết định từ ghi chú; nhập tay ở từng dòng.', 'warn'); return; }
        if (!await UI.confirm({ title: 'Điền ô QĐ thu hồi cho ' + ds.length + ' nội dung', msg: ds.slice(0, 12).map(x => '• ' + U.trunc(x.r.noiDung, 60) + ': ' + (x.t.so || '(không rõ số)') + (x.t.ngay ? ' ngày ' + U.fmtDate(x.t.ngay) : '')).join('\n') + (ds.length > 12 ? '\n…' : '') + '\n\nSố tiền thu hồi chưa điền, anh/chị nhập ở từng dòng nếu cần.', ok: 'Điền' })) return;
        await S.saveMany(ds.map(x => ({ c: 'ngansach', rec: { id: x.r.id, qdThuHoi: x.t.so, qdThuHoiNgay: x.t.ngay } })), { note: 'Điền ô quyết định thu hồi từ ghi chú cho ' + ds.length + ' dòng dự toán năm ' + y });
        UI.toast('Đã điền ' + ds.length + ' dòng.', 'ok'); A.render();
      };
      if (q('[data-gb]')) q('[data-gb]').onclick = () => A.giaoBan(y);
      $$('tr[data-id]', box).forEach(tr => tr.onclick = () => A.open('ngansach', tr.dataset.id));
    }
  }

  /* ---------- Thẻ Cập nhật giải ngân: nhập nhanh lũy kế cho nhiều dòng ---------- */
  function capNhat(box, y, Sel, ctx) {
    const leaves = L.gnLeaves(y, { dv: Sel.dv, cb: Sel.cb }).filter(n => n.sum.tong > 0 || n.sum.giaiNgan > 0);
    const U2 = A.vs.gnUpd || (A.vs.gnUpd = { ngay: U.today(), q: '', chiChua: false });
    let h = filt(Sel, true) + '<div class="fld" style="margin:0"><label for="gn_d" class="small">Số lũy kế tính đến ngày</label><input class="inp" type="date" id="gn_d" value="' + e(U2.ngay) + '"></div><div class="search" style="max-width:240px">' + ic('search', 16) + '<input class="inp" type="search" data-gq placeholder="Tìm nội dung…" aria-label="Tìm nội dung" value="' + e(U2.q) + '"></div><label class="check"><input type="checkbox" data-gch' + (U2.chiChua ? ' checked' : '') + '> Chỉ dòng chưa giải ngân hết</label><span class="sp"></span><button class="btn" data-imp>' + ic('upload', 16) + 'Nhập lại từ biểu Excel</button></div>';
    if (!leaves.length) { box.innerHTML = h + '<div class="card">' + UI.empty('Chưa có dòng dự toán chi tiết năm ' + y, 'Nhập biểu dự toán, giải ngân từ Excel trước, sau đó cập nhật số giải ngân định kỳ tại đây.') + '</div>'; bindCommon(); return; }
    h += '<div class="note mb">Nhập <b>số lũy kế đã giải ngân từ đầu năm</b> đến ngày đã chọn (không phải số phát sinh). Chỉ những dòng có thay đổi mới được lưu; mỗi lần lưu ghi thêm một mốc vào lịch sử giải ngân của dòng đó.</div><div data-grid></div><div class="gap mt"><span class="small muted" data-cnt>Chưa có thay đổi</span><span class="sp"></span><button class="btn primary" data-save disabled>' + ic('check', 16) + 'Lưu số giải ngân</button></div>';
    box.innerHTML = h; bindCommon();
    const changed = new Map();
    const draw = () => {
      const nq = U.norm(U2.q); let list = leaves;
      if (nq) list = list.filter(n => U.norm((n.r.stt || '') + ' ' + n.r.noiDung).includes(nq));
      if (U2.chiChua) list = list.filter(n => n.sum.giaiNgan < n.sum.tong - 0.5);
      $('[data-grid]', box).innerHTML = '<div class="tbl-wrap" style="max-height:66vh;overflow:auto"><table class="tbl"><thead><tr><th>Nội dung</th><th>Đơn vị · cán bộ</th><th class="num">Được sử dụng</th><th class="num">Lũy kế hiện tại</th><th class="num" style="min-width:170px">Lũy kế mới (đồng)</th><th style="min-width:110px">Tỷ lệ</th></tr></thead><tbody>' +
        list.map(n => { const v = changed.has(n.r.id) ? changed.get(n.r.id) : ''; return '<tr data-r="' + n.r.id + '"><td class="wrap" style="min-width:260px">' + e(n.r.stt ? n.r.stt + ' ' : '') + e(U.trunc(n.r.noiDung, 110)) + '</td><td class="small">' + e(Sc.refName('donvi', n.r.donViId)) + '<div class="t2">' + e(Sc.refName('canbo', n.r.canBoId) || 'chưa giao') + '</div></td><td class="num" style="white-space:nowrap">' + U.fmtMoney(n.sum.tong) + '<button class="btn icon" data-sua title="Sửa số tiền dự toán của dòng này" aria-label="Sửa số tiền dự toán" style="width:26px;height:26px;margin-left:2px;vertical-align:middle">' + ic('edit', 14) + '</button></td><td class="num">' + U.fmtMoney(n.sum.giaiNgan) + (n.r.ngayGN ? '<div class="t2">' + U.fmtDate(n.r.ngayGN) + '</div>' : '') + '</td><td><input class="inp num" inputmode="numeric" data-v aria-label="Lũy kế mới" value="' + (v === '' ? '' : U.fmtMoney(v)) + '" placeholder="' + U.fmtMoney(n.sum.giaiNgan) + '"></td><td data-p>' + UI.pbar(U.pct(v === '' ? n.sum.giaiNgan : v, n.sum.tong) || 0) + '</td></tr>'; }).join('') + '</tbody></table></div><div class="pager"><span>' + list.length + ' / ' + leaves.length + ' dòng</span></div>';
      $$('tr[data-r]', box).forEach(tr => {
        const n = leaves.find(x => x.r.id === tr.dataset.r), inp = $('[data-v]', tr);
        inp.addEventListener('input', () => {
          const raw = inp.value.trim();
          if (raw === '') changed.delete(n.r.id);
          else { const v = U.num(raw.replace(/[.\s]/g, '').replace(',', '.')); if (Math.abs(v - n.sum.giaiNgan) > 0.5) changed.set(n.r.id, v); else changed.delete(n.r.id); }
          const v = changed.get(n.r.id); $('[data-p]', tr).innerHTML = UI.pbar(U.pct(v === undefined ? n.sum.giaiNgan : v, n.sum.tong) || 0, v !== undefined && v > n.sum.tong + 0.5 ? 'bad' : '');
          inp.classList.toggle('err', v !== undefined && (v < 0 || v > n.sum.tong + 0.5));
          count();
        });
        inp.addEventListener('blur', () => { const v = changed.get(n.r.id); if (v !== undefined) inp.value = U.fmtMoney(v); });
        $('[data-sua]', tr).onclick = () => suaTien(n);
      });
    };
    /* Sửa các khoản cấu thành kinh phí được sử dụng; tổng vẫn tính bằng L.nsTong, không đổi công thức */
    const TIEN = [['chuyenNguon', 'KP chuyển nguồn năm trước sang'], ['duToan', 'Dự toán giao đầu năm'], ['boSung', 'KP bổ sung trong năm'], ['dcTang', 'Điều chỉnh tăng'], ['dcGiam', 'Điều chỉnh giảm', 1], ['thuHoi', 'KP thu hồi trong năm', 1], ['tietKiem', 'Chỉ tiêu tiết kiệm', 1], ['giaiNgan', 'Đã giải ngân (lũy kế)'], ['tamUng', 'Trong đó tạm ứng chưa thanh toán'], ['quyetToan', 'Số quyết toán']];
    const docSo = raw => { raw = String(raw || '').trim(); return raw === '' ? '' : U.num(raw.replace(/[.\s]/g, '').replace(',', '.')); };
    const suaTien = async n => {
      if (changed.size && !await UI.confirm({ title: 'Còn số lũy kế chưa lưu', msg: changed.size + ' dòng có số lũy kế mới chưa lưu sẽ bị bỏ khi lưu số tiền dự toán. Tiếp tục?', ok: 'Tiếp tục' })) return;
      const r = S.get('ngansach', n.r.id), val = k => docSo($('[data-f="' + k + '"]', m.body).value);
      const m = UI.modal({
        title: 'Sửa số tiền dự toán', sub: (r.stt ? r.stt + ' ' : '') + U.trunc(r.noiDung, 90),
        body: '<div class="grid2">' + TIEN.map(([k, t, tru]) => '<div class="fld"><label class="small" for="st_' + k + '">' + e(t) + ' (đồng)' + (tru ? ' <span class="muted">· trừ</span>' : '') + '</label><input class="inp num" id="st_' + k + '" inputmode="numeric" data-f="' + k + '" value="' + U.fmtMoney(r[k]) + '"></div>').join('') + '</div><div class="fld mt"><label class="small" for="st_qd">Căn cứ quyết định (ghi phần chênh của các cột dự toán vào sổ quyết định)</label><select class="sel" id="st_qd"><option value="">— Không ghi vào sổ quyết định —</option>' + S.all('qddt').filter(q => +q.nam === y).map(q => '<option value="' + q.id + '">' + e(Sc.C.qddt.title(q)) + '</option>').join('') + '</select></div><div class="note mt" data-tg></div>',
        buttons: [{ label: 'Hủy', on: a => a.close() }, 'sp', { label: 'Lưu số tiền', cls: 'primary', icon: 'check', on: async a => {
          const rec = { id: r.id }, doi = [];
          TIEN.forEach(([k, t]) => { const v = val(k), cu = r[k] === undefined || r[k] === null ? '' : r[k]; if (U.num(v) !== U.num(cu) || (v === '') !== (cu === '')) { rec[k] = v; doi.push(t + ': ' + U.fmtMoney(U.num(cu)) + ' → ' + U.fmtMoney(U.num(v))); } });
          if (!doi.length) { a.close(); return; }
          if (TIEN.some(([k]) => U.num(val(k)) < 0)) { UI.toast('Số tiền không được âm.', 'bad'); return; }
          if (rec.giaiNgan !== undefined) { const ngay = U.isISO(U2.ngay) && +U2.ngay.slice(0, 4) === y ? U2.ngay : U.today(); rec.ngayGN = ngay; rec.gnHist = L.gnPush(r.gnHist && r.gnHist.length ? r.gnHist : L.gnHistOf(r), ngay, U.num(rec.giaiNgan), 'tay'); }
          try { const qd = $('#st_qd', m.body).value, nq = qd ? await A.nsGhiQD(qd, r, rec) : 0; await S.saveMany([{ c: 'ngansach', rec }], { note: 'Sửa số tiền dòng dự toán "' + U.trunc(r.noiDung, 60) + '": ' + doi.join('; ') }); a.close(); UI.toast('Đã lưu số tiền' + (nq ? ', ghi ' + nq + ' khoản vào sổ quyết định' : '') + '.', 'ok'); }
          catch (er) { UI.fail(er); }
        } }]
      });
      const tinh = () => { const o = {}; TIEN.forEach(([k]) => { o[k] = U.num(val(k)); }); const t = L.nsTong(o); $('[data-tg]', m.body).innerHTML = 'Kinh phí được sử dụng: <b>' + U.fmtMoney(t) + '</b> đồng (trước khi sửa ' + U.fmtMoney(n.sum.tong) + '); đã giải ngân ' + U.fmtPct(U.pct(o.giaiNgan, t) || 0) + '.' + (o.giaiNgan > t + 0.5 ? ' <b>Số giải ngân lớn hơn kinh phí được sử dụng.</b>' : ''); };
      $$('[data-f]', m.body).forEach(i => { i.addEventListener('input', tinh); i.addEventListener('blur', () => { const v = docSo(i.value); if (v !== '') i.value = U.fmtMoney(v); }); });
      tinh();
    };
    const count = () => { const b = $('[data-save]', box); b.disabled = !changed.size; $('[data-cnt]', box).textContent = changed.size ? changed.size + ' dòng có số mới, tăng thêm ' + U.fmtMoney(U.sum(Array.from(changed), ([id, v]) => v - U.num(S.get('ngansach', id).giaiNgan))) + ' đồng' : 'Chưa có thay đổi'; };
    draw();
    $('[data-gq]', box).addEventListener('input', U.debounce(x => { U2.q = x.target.value; draw(); }, 160));
    $('[data-gch]', box).onchange = x => { U2.chiChua = x.target.checked; draw(); };
    $('#gn_d', box).onchange = x => { U2.ngay = x.target.value; };
    $('[data-save]', box).onclick = async () => {
      const ngay = $('#gn_d', box).value;
      if (!U.isISO(ngay)) { UI.toast('Chọn ngày tính số lũy kế.', 'bad'); return; }
      if (+ngay.slice(0, 4) !== y) { UI.toast('Ngày số liệu phải thuộc năm ngân sách ' + y + '.', 'bad'); return; }
      const vuot = Array.from(changed).filter(([id, v]) => { const n = leaves.find(x => x.r.id === id); return v < 0 || v > n.sum.tong + 0.5; });
      if (vuot.length && !await UI.confirm({ title: 'Có số vượt kế hoạch hoặc âm', msg: vuot.length + ' dòng có số lũy kế âm hoặc lớn hơn kinh phí được sử dụng. Vẫn lưu?', ok: 'Vẫn lưu' })) return;
      const items = Array.from(changed).map(([id, v]) => { const r = S.get('ngansach', id); return { c: 'ngansach', rec: { id, giaiNgan: v, ngayGN: ngay, gnHist: L.gnPush(r.gnHist && r.gnHist.length ? r.gnHist : L.gnHistOf(r), ngay, v, 'tay') } }; });
      try { await S.saveMany(items, { note: 'Cập nhật số giải ngân ' + items.length + ' dòng dự toán, tính đến ' + U.fmtDate(ngay) }); changed.clear(); UI.toast('Đã lưu số giải ngân ' + items.length + ' dòng.', 'ok'); }
      catch (er) { UI.fail(er); }
    };
    function bindCommon() {
      if ($('[data-gdv]', box)) $('[data-gdv]', box).onchange = x => { Sel.dv = x.target.value; A.render(); };
      if ($('[data-gcb]', box)) $('[data-gcb]', box).onchange = x => { Sel.cb = x.target.value; A.render(); };
      if ($('[data-imp]', box)) $('[data-imp]', box).onclick = ctx.importBudget;
    }
  }

  /* ---------- Thẻ Lịch sử giải ngân: các mốc cập nhật ---------- */
  function lichSu(box, y, Sel) {
    const leaves = L.gnLeaves(y, { dv: Sel.dv }), hs = leaves.map(n => ({ n, h: L.gnHistOf(n.r) }));
    const dates = Array.from(new Set(hs.flatMap(x => x.h.map(z => z.ngay)))).filter(d => +d.slice(0, 4) === y).sort();
    let h = filt(Sel, false) + '</div>';
    if (!dates.length) { box.innerHTML = h + '<div class="card">' + UI.empty('Chưa có mốc giải ngân nào năm ' + y, 'Mỗi lần nhập biểu Excel hoặc cập nhật số giải ngân, phần mềm ghi một mốc để theo dõi diễn biến.') + '</div>'; $('[data-gdv]', box).onchange = x => { Sel.dv = x.target.value; A.render(); }; return; }
    const tong = U.sum(leaves, n => n.sum.tong);
    const valAt = (h, d) => { let v = 0; for (const x of h) { if (x.ngay <= d) v = x.giaiNgan; else break; } return v; };
    const pts = dates.map(d => ({ d, v: U.sum(hs, x => valAt(x.h, d)), n: hs.filter(x => x.h.some(z => z.ngay === d)).length, nguon: Array.from(new Set(hs.flatMap(x => x.h.filter(z => z.ngay === d).map(z => z.nguon === 'excel' ? 'Nhập Excel' : z.nguon === 'goc' ? 'Số ban đầu' : 'Cập nhật trên phần mềm')))).join(', ') }));
    h += '<div class="card"><div class="card-h"><h3>Các mốc cập nhật giải ngân năm ' + y + '</h3><div class="sub">Lũy kế cộng các dòng chi tiết tại từng mốc; dòng không cập nhật ở mốc đó lấy số mốc gần nhất trước đó</div></div><div class="card-b">' +
      UI.bars({ cats: pts.map(p => U.fmtDate(p.d).slice(0, 5)), fmt: ty, labels: pts.length <= 14, series: [{ name: 'Lũy kế giải ngân', color: P.acc, vals: pts.map(p => p.v) }], label: 'Lũy kế giải ngân theo mốc' }) +
      '<div class="tbl-wrap mt"><table class="tbl"><thead><tr><th>Ngày số liệu</th><th class="num">Lũy kế giải ngân</th><th class="num">Tăng so với mốc trước</th><th>Tỷ lệ</th><th class="num">Số dòng cập nhật</th><th>Nguồn</th></tr></thead><tbody>' +
      pts.slice().reverse().map((p, i, arr) => { const prev = arr[i + 1]; return '<tr><td>' + U.fmtDate(p.d) + '</td><td class="num">' + U.fmtMoney(p.v) + '</td><td class="num">' + (prev ? U.fmtMoney(p.v - prev.v) : '—') + '</td><td style="min-width:120px">' + UI.pbar(U.pct(p.v, tong) || 0) + '</td><td class="num">' + p.n + '</td><td class="small">' + e(p.nguon) + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>';
    // Dòng có lũy kế giải ngân giảm giữa hai mốc liền nhau: cần đơn vị giải trình
    const giam = L.gnGiam(y, { dv: Sel.dv });
    if (giam.length) h += '<div class="card mt"><div class="card-h"><h3>Lũy kế giải ngân giảm so với mốc trước (' + giam.length + ' lượt, giảm ' + U.fmtMoney(U.sum(giam, g => g.giam)) + ' đồng)</h3><div class="sub">Số kỳ sau thấp hơn kỳ trước: đề nghị đơn vị giải trình (điều chỉnh số liệu, hoàn trả, chuyển nội dung chi hoặc ghi nhầm)</div></div><div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nội dung</th><th>Đơn vị</th><th>Từ mốc</th><th>Đến mốc</th><th class="num">Lũy kế trước</th><th class="num">Lũy kế sau</th><th class="num">Giảm</th></tr></thead><tbody>' +
      giam.map(g => '<tr><td class="wrap" style="min-width:240px"><a href="#" data-open="ngansach:' + e(g.r.id) + '">' + e((g.r.stt ? g.r.stt + ' ' : '') + (g.r.noiDung || '')) + '</a></td><td>' + e(Sc.refName('donvi', g.r.donViId) || '') + '</td><td>' + U.fmtDate(g.tu) + '</td><td>' + U.fmtDate(g.den) + '</td><td class="num">' + U.fmtMoney(g.truoc) + '</td><td class="num">' + U.fmtMoney(g.sau) + '</td><td class="num lech">−' + U.fmtMoney(g.giam) + '</td></tr>').join('') +
      '</tbody></table></div><div class="gap mt"><button class="btn sm" data-giam-xls>' + ic('download', 15) + 'Xuất Excel để gửi đơn vị giải trình</button></div></div></div>';
    box.innerHTML = h;
    $('[data-gdv]', box).onchange = x => { Sel.dv = x.target.value; A.render(); };
    $$('[data-open]', box).forEach(a => a.onclick = x => { x.preventDefault(); const [c, id] = a.dataset.open.split(':'); A.open(c, id); });
    const gx = $('[data-giam-xls]', box);
    if (gx) gx.onclick = () => UI.xlsx('giai-ngan-giam-' + UI.stamp() + '.xlsx', [{ name: 'Giai ngan giam', fmt: '#,##0', widths: [6, 60, 26, 12, 12, 18, 18, 18, 30],
      aoa: [['NỘI DUNG CÓ LŨY KẾ GIẢI NGÂN GIẢM SO VỚI KỲ TRƯỚC NĂM ' + y], [], ['STT', 'Nội dung', 'Đơn vị', 'Từ mốc', 'Đến mốc', 'Lũy kế trước (đồng)', 'Lũy kế sau (đồng)', 'Giảm (đồng)', 'Giải trình của đơn vị']]
        .concat(giam.map((g, i) => [i + 1, (g.r.stt ? g.r.stt + ' ' : '') + (g.r.noiDung || ''), Sc.refName('donvi', g.r.donViId) || '', U.fmtDate(g.tu), U.fmtDate(g.den), g.truoc, g.sau, g.giam, ''])) }]);
  }

  // C1. Dự báo giải ngân đến 31/12 và 31/01 năm sau, theo từng nội dung
  const duBao = (box, y, Sel) => {
    const f = { dv: Sel.dv, cb: Sel.cb }, d = L.gnDuBao(y, f), g = d.g, fs = U.fmtShort, RR = L.GN_RUI_RO;
    const bind = () => { if ($('[data-gdv]', box)) $('[data-gdv]', box).onchange = x => { Sel.dv = x.target.value; A.render(); }; if ($('[data-gcb]', box)) $('[data-gcb]', box).onchange = x => { Sel.cb = x.target.value; A.render(); }; };
    if (!g.tong) { box.innerHTML = filt(Sel, true) + '</div><div class="card">' + UI.empty('Chưa có số liệu dự toán năm ' + y + (Sel.dv || Sel.cb ? ' trong phạm vi đang lọc' : ''), 'Nhập biểu giải ngân để phần mềm dự báo.') + '</div>'; bind(); return; }
    const loc = Sel.dbMuc || '', rows = d.rows.filter(x => !loc || x.muc === loc), dem = k => d.rows.filter(x => x.muc === k).length;
    let h = filt(Sel, true) + '<span class="sp"></span><button class="btn" data-dbcv>' + ic('doc', 16) + 'Soạn công văn đôn đốc</button><button class="btn" data-dbx>' + ic('download', 16) + 'Xuất Excel</button></div>';
    h += '<div class="kpis mb">' +
      kpi(d.ty12 < 95 ? 'bad' : 'teal', 'Dự báo đến 31/12/' + y, '<small>' + fs(d.duBao12) + '</small>', U.fmtPct(d.ty12) + ' kế hoạch') +
      kpi(d.ty01 < 95 ? 'warn' : 'ok', 'Dự báo đến 31/01/' + (y + 1), '<small>' + fs(d.duBao01) + '</small>', U.fmtPct(d.ty01) + ' · hết thời gian chỉnh lý quyết toán') +
      kpi(d.thieu01 > 0.5 ? 'bad' : 'ok', 'Có thể không sử dụng hết', d.thieu01 > 0.5 ? '<small>' + fs(d.thieu01) + '</small>' : '0', d.thieu01 > 0.5 ? 'nếu giữ tốc độ hiện tại' : 'Dự báo giải ngân hết') +
      kpi(d.ntChuaTT > 0.5 ? 'violet' : '', 'Đã nghiệm thu, chưa thanh toán', d.ntChuaTT > 0.5 ? '<small>' + fs(d.ntChuaTT) + '</small>' : '0', 'Hợp đồng gắn dòng dự toán, có cơ sở thanh toán ngay') + '</div>';
    h += '<div class="note mb">Cách tính: tốc độ giải ngân khoảng 60 ngày gần nhất của từng nội dung (nội dung mới có một kỳ số liệu: bình quân từ đầu năm), giữ nguyên đến 31/12 và thêm ' + d.ngayThem01 + ' ngày đến 31/01/' + (y + 1) + '; không vượt kế hoạch. Tháng 01 chỉ thanh toán khối lượng đã thực hiện đến 31/12, nên số đến 31/01 là mức trần tham khảo. Đây là dự báo để đôn đốc sớm, không phải số liệu báo cáo.</div>';
    // Mục tiêu theo tuần đến 31/01 năm sau
    const T = d.tuan, dm = x => U.fmtDate(x).slice(0, 5);
    h += '<div class="card mb"><div class="card-h"><h3>Mục tiêu giải ngân theo tuần đến 31/01/' + (y + 1) + '</h3><span class="grow"></span><button class="btn sm" data-mtt>' + ic('flag', 15) + (d.mtt ? 'Sửa mục tiêu' : 'Đặt mục tiêu theo tuần') + '</button>' +
      (T ? '<div class="sub">Từ ' + U.fmtDate(T.tu) + ' (đã giải ngân ' + fs(T.gn0) + '): đến 31/12 đạt ' + U.fmtPct(U.pct(T.T12, T.tong), 0) + ', đến 31/01 đạt ' + U.fmtPct(U.pct(T.T01, T.tong), 0) + ' kế hoạch' + (Sel.dv || Sel.cb ? ' · tính trên phạm vi đang lọc' : '') + '</div>' : '') + '</div><div class="card-b">';
    if (!T) h += '<div class="note">Chưa đặt mục tiêu. Bấm <b>Đặt mục tiêu theo tuần</b>: chọn ngày bắt đầu và tỷ lệ cần đạt đến 31/12, 31/01; phần mềm chia đều mục tiêu lũy kế cho từng tuần (hết Chủ nhật), so với số thực tế đã cập nhật và dự báo theo tốc độ hiện tại. Email nhắc việc sáng thứ Hai có thêm dòng mục tiêu tuần và danh sách nội dung nguy cơ cao.</div>';
    else {
      const cats = T.tuan.map(x => dm(x.den)), mt = T.tuan.map(x => x.mt), tt = T.tuan.map(x => x.tt), db = T.tuan.map(x => x.tt === null && T.asOf ? d.duBao01Tai(x.den) : null);
      h += '<div class="gap mb"><span class="chip plain ' + (T.lech >= -0.5 ? 'hoanthanh' : 'quahan') + '">Đến ' + U.fmtDate(T.asOf || T.tu) + ': thực tế ' + fs(T.gnNay) + ' / mục tiêu ' + fs(T.mtNay) + (T.lech >= -0.5 ? ' — đạt' : ' — thiếu ' + fs(-T.lech)) + '</span>' + (T.tuanNay ? '<span class="chip plain">Tuần này (đến ' + U.fmtDate(T.tuanNay.den) + '): cần lũy kế ' + fs(T.tuanNay.mt) + '</span>' : '') + '</div>' +
        UI.bars({ cats, fmt: ty, labels: false, series: [{ name: 'Thực tế lũy kế', color: P.acc, vals: tt }, { name: 'Dự báo theo tốc độ hiện tại', color: 'var(--idle)', vals: db }], line: { name: 'Mục tiêu lũy kế', color: 'var(--violet)', vals: mt }, label: 'Mục tiêu giải ngân theo tuần' }) +
        '<div class="tbl-wrap mt" style="max-height:320px;overflow:auto"><table class="tbl"><thead><tr><th>Tuần</th><th class="num">Cần giải ngân trong tuần</th><th class="num">Mục tiêu lũy kế</th><th class="num">Thực tế lũy kế</th><th class="num">Chênh lệch</th><th class="num">Dự báo</th></tr></thead><tbody>' +
        T.tuan.map((x, i) => { const truoc = i ? T.tuan[i - 1].mt : T.gn0, ch = x.tt === null ? null : x.tt - x.mt; return '<tr' + (x.nay ? ' style="background:var(--hover);font-weight:600"' : '') + '><td class="nowrap">' + dm(U.addDays(x.tu, 1)) + ' – ' + U.fmtDate(x.den) + (x.nay ? ' (tuần này)' : '') + '</td><td class="num">' + fs(x.mt - truoc) + '</td><td class="num">' + fs(x.mt) + ' <span class="muted">' + U.fmtPct(U.pct(x.mt, T.tong), 0) + '</span></td><td class="num">' + (x.tt === null ? '—' : fs(x.tt)) + '</td><td class="num"' + (ch !== null && ch < -0.5 ? ' style="color:var(--bad)"' : '') + '>' + (ch === null ? '—' : (ch >= 0 ? '+' : '−') + fs(Math.abs(ch))) + '</td><td class="num">' + (db[i] === null ? '—' : fs(db[i])) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="small muted mt">Thực tế lấy theo lịch sử cập nhật giải ngân (kể cả số liệu tháng 01/' + (y + 1) + '); tuần chưa có số liệu để trống. Mục tiêu dùng chung cho cả Phòng, lưu trên máy này và gửi lên máy chủ khi bấm Lưu ở thẻ Nhắc việc qua email.</p>';
    }
    h += '</div></div>';
    h += '<div class="seg mb" role="tablist">' + [['', 'Tất cả', d.rows.length]].concat(['cao', 'tb', 'thap', 'dat'].map(k => [k, RR[k][1], dem(k)])).map(t => '<button role="tab" data-dbm="' + t[0] + '" class="' + (loc === t[0] ? 'on' : '') + '">' + e(t[1]) + '<span class="c">' + t[2] + '</span></button>').join('') + '</div>';
    h += '<div class="card"><div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nội dung</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Tốc độ/tháng</th><th class="num">Dự báo 31/12</th><th class="num">Dự báo 31/01</th><th class="num">Có thể còn lại</th><th class="num">NT chưa TT</th><th>Đánh giá</th></tr></thead><tbody>' +
      (rows.length ? rows.map(x => '<tr class="click" data-open="' + e(x.r.id) + '"><td style="min-width:240px"><div class="strong">' + e(U.trunc(x.r.noiDung, 110)) + '</div><div class="small muted">' + e(Sc.refName('donvi', x.r.donViId) || '') + (x.r.canBoId ? ' · ' + e(Sc.refName('canbo', x.r.canBoId)) : '') + (x.ls ? '' : ' · một kỳ số liệu') + '</div></td><td class="num">' + fs(x.tong) + '</td><td class="num">' + fs(x.gn) + ' <span class="muted">' + U.fmtPct(U.pct(x.gn, x.tong), 0) + '</span></td><td class="num">' + fs(x.tocDo * 30) + '</td><td class="num">' + fs(x.db12) + '</td><td class="num">' + fs(x.db01) + ' <span class="muted">' + U.fmtPct(x.ty01, 0) + '</span></td><td class="num">' + (x.thieu > 0.5 ? '<b>' + fs(x.thieu) + '</b>' : '—') + '</td><td class="num">' + (x.nt > 0.5 ? fs(x.nt) : '—') + '</td><td><span class="chip ' + RR[x.muc][0] + '">' + e(RR[x.muc][1]) + '</span></td></tr>').join('') : '<tr><td colspan="9" class="muted">Không có nội dung.</td></tr>') + '</tbody></table></div></div></div>';
    box.innerHTML = h; bind();
    $$('[data-dbm]', box).forEach(b => b.onclick = () => { Sel.dbMuc = b.dataset.dbm; A.render(); });
    $('[data-dbcv]', box).onclick = () => A.vbDonDocDuBao(y, f);
    $('[data-mtt]', box).onclick = () => {
      const cu = (S.cfg.gnMucTieuTuan || {})[y] || {};
      UI.modal({ title: 'Mục tiêu giải ngân theo tuần năm ' + y, size: 'sm',
        body: '<div class="fld"><label for="mt_tu">Tính từ ngày</label><input class="inp" type="date" id="mt_tu" value="' + e(cu.tuNgay || U.today()) + '"><div class="help">Mục tiêu tăng đều từ số đã giải ngân tại ngày này.</div></div>' +
          '<div class="fld"><label for="mt_12">Tỷ lệ cần đạt đến 31/12/' + y + ' (%)</label><input class="inp" type="number" min="0" max="100" step="0.1" id="mt_12" value="' + e(cu.ty12 == null ? 100 : cu.ty12) + '"></div>' +
          '<div class="fld"><label for="mt_01">Tỷ lệ cần đạt đến 31/01/' + (y + 1) + ' (%)</label><input class="inp" type="number" min="0" max="100" step="0.1" id="mt_01" value="' + e(cu.ty01 == null ? 100 : cu.ty01) + '"></div>',
        buttons: [cu.tuNgay ? { label: 'Bỏ mục tiêu', cls: 'ghost', on: async a => { const o = Object.assign({}, S.cfg.gnMucTieuTuan || {}); delete o[y]; await S.setCfg({ gnMucTieuTuan: o }); a.close(true); A.render(); } } : null, 'sp', { label: 'Hủy', on: a => a.close() }, { label: 'Lưu mục tiêu', cls: 'primary', icon: 'check', on: async a => {
          const v = k => a.body.querySelector('#' + k).value, t12 = +v('mt_12'), t01 = +v('mt_01');
          if (!U.isISO(v('mt_tu')) || !(t12 >= 0 && t12 <= 100) || !(t01 >= 0 && t01 <= 100)) { UI.toast('Nhập ngày và tỷ lệ từ 0 đến 100.', 'bad'); return; }
          await S.setCfg({ gnMucTieuTuan: Object.assign({}, S.cfg.gnMucTieuTuan || {}, { [y]: { tuNgay: v('mt_tu'), ty12: t12, ty01: Math.max(t12, t01) } }) });
          a.close(true); A.render();
        } }].filter(Boolean) });
    };
    UI.on(box, 'click', '[data-open]', t => A.open('ngansach', t.dataset.open));
    $('[data-dbx]', box).onclick = () => UI.xlsx('du-bao-giai-ngan-' + y + '-' + UI.stamp() + '.xlsx', [{ name: 'Du bao', fmt: '#,##0', widths: [6, 60, 26, 20, 18, 18, 10, 16, 18, 18, 18, 22],
      aoa: [['DỰ BÁO GIẢI NGÂN DỰ TOÁN NĂM ' + y + ' ĐẾN 31/12/' + y + ' VÀ 31/01/' + (y + 1)], ['Số liệu đến ngày ' + U.fmtDate(g.asOf) + '. Tốc độ khoảng 60 ngày gần nhất (hoặc bình quân từ đầu năm), không vượt kế hoạch. Đơn vị: đồng.'], [],
        ['TT', 'Nội dung', 'Đơn vị', 'Cán bộ theo dõi', 'Được sử dụng', 'Đã giải ngân', 'Tỷ lệ (%)', 'Tốc độ/tháng', 'Dự báo 31/12', 'Dự báo 31/01', 'Có thể còn lại', 'Đánh giá']]
        .concat(rows.map((x, i) => [i + 1, x.r.noiDung, Sc.refName('donvi', x.r.donViId) || '', x.r.canBoId ? Sc.refName('canbo', x.r.canBoId) : '', Math.round(x.tong), Math.round(x.gn), U.fmtNum(U.pct(x.gn, x.tong) || 0, 1), Math.round(x.tocDo * 30), Math.round(x.db12), Math.round(x.db01), Math.round(x.thieu), RR[x.muc][1]]))
        .concat([['', 'Tổng cộng', '', '', Math.round(g.tong), Math.round(g.gn), U.fmtNum(g.tyLe || 0, 1), '', Math.round(d.duBao12), Math.round(d.duBao01), Math.round(d.thieu01), '']]) }]);
  };
  A.gnPane = (tab, box, y, Sel, ctx) => { if (tab === 'tq') tongQuan(box, y, Sel, ctx); else if (tab === 'db') duBao(box, y, Sel); else if (tab === 'cn') capNhat(box, y, Sel, ctx); else if (tab === 'kb') A.gnKichBan(box, y, Sel); else if (tab === 'ss') A.gnSoSanh(box, y, Sel); else if (tab === 'dc') A.gnDoiChieu(box, y, Sel); else lichSu(box, y, Sel); };
  // Lịch sử giải ngân trong hộp chi tiết của dòng dự toán
  A.gnHistHtml = r => { const h = L.gnHistOf(r); if (!h.length) return ''; return '<div class="card mb"><div class="card-h"><h3>Lịch sử giải ngân (' + h.length + ' mốc)</h3></div><div class="card-b"><table class="tbl"><thead><tr><th>Ngày số liệu</th><th class="num">Lũy kế</th><th class="num">Tăng thêm</th><th>Nguồn</th><th>Người cập nhật</th></tr></thead><tbody>' + h.slice().reverse().map((x, i, a) => '<tr><td>' + U.fmtDate(x.ngay) + '</td><td class="num">' + U.fmtMoney(x.giaiNgan) + '</td><td class="num">' + (a[i + 1] ? U.fmtMoney(x.giaiNgan - a[i + 1].giaiNgan) : '—') + '</td><td class="small">' + (x.nguon === 'excel' ? 'Nhập Excel' : x.nguon === 'goc' ? 'Số ban đầu' : 'Cập nhật') + '</td><td class="small">' + e(x.by || '') + '</td></tr>').join('') + '</tbody></table></div></div>'; };
})(App);
