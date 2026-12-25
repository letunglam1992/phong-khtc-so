/* ============================================================
   56k-can-quyet.js — Trang "Việc cần quyết tuần này" (tối đa 5 việc, ghi kết luận, theo dõi hạn);
   thẻ "Dự báo đúng đến đâu" ở Tài chính → Dự báo; tự lưu dự báo mỗi khi có số liệu giải ngân mới.
   Phần tính: 32b-can-quyet.js
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, L = A.L, UI = A.UI, Sc = A.Schema, e = U.esc, ic = A.icon, $ = UI.$, $$ = UI.$$, fs = U.fmtShort;
  const duocGhi = c => !(A.MC && A.MC.duocSua) || A.MC.duocSua(c, null, {});
  A.openers.canquyet = () => A.go('canquyet');

  const moDong = x => {
    const m = UI.modal({ title: x.ten, size: 'lg', body: '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nội dung</th><th>Cán bộ</th><th class="num">Được sử dụng</th><th class="num">Đã giải ngân</th><th class="num">Có thể còn lại</th></tr></thead><tbody>' +
      x.dong.map(d => '<tr class="click" data-ns="' + e(d.r.id) + '"><td>' + e(U.trunc(d.r.noiDung, 120)) + '</td><td>' + e(d.r.canBoId ? Sc.refName('canbo', d.r.canBoId) : 'Chưa giao') + '</td><td class="num">' + fs(d.tong) + '</td><td class="num">' + fs(d.gn) + '</td><td class="num">' + fs(d.thieu) + '</td></tr>').join('') + '</tbody></table></div>', buttons: [{ label: 'Đóng', on: a => a.close() }] });
    UI.on(m.body, 'click', '[data-ns]', t => { m.close(true); A.open('ngansach', t.dataset.ns); });
  };
  const ketLuan = x => {
    const cu = x.truoc || {}, cbs = S.all('canbo').filter(c => c.trangThai !== 'nghi'), nguoi = cu.nguoiId || x.nguoiId;
    const m = UI.modal({ title: 'Ghi kết luận', sub: x.ten, size: 'sm',
      body: '<div class="fld"><label for="cq_kl">Kết luận</label><div class="gap" style="margin-bottom:6px">' + x.pa.map(p => '<button type="button" class="btn sm" data-pa="' + e(p) + '">' + e(p) + '</button>').join('') + '</div><textarea class="inp" id="cq_kl" rows="3"></textarea></div>' +
        '<div class="fld mt"><label for="cq_ng">Người thực hiện</label><select class="sel" id="cq_ng"><option value="">— Chưa giao —</option>' + cbs.map(c => '<option value="' + e(c.id) + '"' + (c.id === nguoi ? ' selected' : '') + '>' + e(c.hoTen) + '</option>').join('') + '</select></div>' +
        '<div class="fld mt"><label for="cq_han">Hạn thực hiện</label><input class="inp" type="date" id="cq_han" value="' + U.addDays(U.today(), 7) + '"><div class="help">' + (x.yKien ? 'Việc này không hiện lại, trừ khi nội dung xin ý kiến thay đổi.' : 'Quá hạn này mà vấn đề vẫn còn thì việc tự hiện lại.') + '</div></div>' +
        '<label class="check mt"><input type="checkbox" id="cq_nv"> Tạo nhiệm vụ giao người thực hiện</label>',
      buttons: [{ label: 'Hủy', on: a => a.close() }, { label: 'Lưu kết luận', cls: 'primary', icon: 'check', on: async a => {
        const kl = $('#cq_kl', a.body).value.trim(), han = $('#cq_han', a.body).value, nguoiId = $('#cq_ng', a.body).value;
        if (!kl) { UI.toast('Nhập nội dung kết luận.', 'bad'); return; }
        if (!U.isISO(han) || han < U.today()) { UI.toast('Chọn hạn từ hôm nay trở đi.', 'bad'); return; }
        try {
          let nvId = '';
          if ($('#cq_nv', a.body).checked) nvId = (await S.save('nhiemvu', { ten: kl + ' — ' + x.ten, noiDung: x.ly, canCu: 'Kết luận việc cần quyết ngày ' + U.fmtDate(U.today()), chuTriId: nguoiId, ngayGiao: U.today(), han, nam: +han.slice(0, 4), loaiTG: 'phatsinh', vaiTro: 'chutri', uuTien: 'cao', trangThai: 'chua' })).id;
          await S.save('canquyet', { id: 'cq_' + x.khoa, khoa: x.khoa, ten: x.ten, tien: x.tien || '', boiCanh: x.ly, ketLuan: kl, nguoiId, han, ngay: U.today(), nvId });
          a.close(true); UI.toast('Đã ghi kết luận' + (nvId ? ' và tạo nhiệm vụ' : '') + '.', 'ok');
        } catch (er) { UI.fail(er); }
      } }] });
    UI.on(m.body, 'click', '[data-pa]', t => { const o = $('#cq_kl', m.body); o.value = t.dataset.pa; o.focus(); });
  };

  A.views.canquyet = {
    title: 'Việc cần quyết tuần này', sub: 'Tối đa ' + L.CQ_TOI_DA + ' việc, lấy từ số liệu đang có trong phần mềm',
    render(root) {
      const y = A.year(), q = L.canQuyet(y), ghi = duocGhi('canquyet'), theo = new Map(q.chon.concat(q.conLai).map(x => [x.khoa, x]));
      const nam = y || +U.today().slice(0, 4), co = S.all('ngansach').some(r => +r.nam === nam);
      const dong = (x, i) => '<div class="card mb" data-cq="' + e(x.khoa) + '"><div class="card-b"><div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1 1 300px;min-width:0"><div class="small muted">' + (i + 1) + '. ' + e(x.nhom) + '</div><div class="strong" style="font-size:16px;margin:2px 0 4px">' + e(x.ten) + '</div><div class="soft">' + e(x.ly) + '</div>' +
        (x.truoc ? '<div class="small" style="color:var(--bad-fg);margin-top:6px">' + (x.yKien ? 'Đã cho ý kiến ' : 'Đã kết luận ') + U.fmtDate(x.truoc.ngay) + ': ' + e(x.truoc.ketLuan) + (x.yKien ? '. Nội dung xin ý kiến đã thay đổi.' : ' (hạn ' + U.fmtDate(x.truoc.han) + '), vấn đề vẫn còn.') + '</div>' : '') +
        '<div class="small" style="margin-top:8px"><b>Phương án:</b> ' + x.pa.map(e).join(' · ') + '</div></div>' +
        '<div style="flex:0 1 auto"><div style="font-size:20px;font-weight:700">' + (x.tien ? fs(x.tien) : '—') + '</div><div class="small">' + e(x.nguoi) + '</div><div class="small muted">' + (x.han ? 'Hạn ' + U.fmtDate(x.han) : 'Chưa có hạn') + '</div></div></div>' +
        '<div class="gap mt">' + (ghi ? '<button class="btn sm primary" data-kl="' + e(x.khoa) + '">Ghi kết luận</button>' : '') + '<button class="btn sm" data-xem="' + e(x.khoa) + '">' + (x.dong ? 'Xem ' + x.dong.length + ' nội dung' : 'Xem chi tiết') + '</button></div></div></div>';
      let h = '<div class="small soft mb">' + (co ? 'Số liệu giải ngân đến <b>' + U.fmtDate(L.giaiNgan(nam, {}).asOf) + '</b>. ' : '') + 'Xếp việc xin ý kiến lãnh đạo trước (tối đa ' + L.CQ_Y_KIEN + '), sau đó theo số tiền liên quan.</div>';
      h += q.chon.length ? q.chon.map(dong).join('') : '<div class="card mb">' + UI.empty('Không có việc nào đang chờ quyết', 'Danh sách tự cập nhật khi số liệu dự toán, hợp đồng, gói thầu, nhiệm vụ thay đổi.') + '</div>';
      if (q.conLai.length) h += '<details class="card mb"><summary class="card-h"><h3>Còn ' + q.conLai.length + ' việc xếp sau</h3></summary><div class="card-b"><div class="ld-list">' + q.conLai.slice(0, 40).map(x => '<button class="ld-row" data-xem="' + e(x.khoa) + '"><span class="ld-t">' + e(U.trunc(x.ten, 110)) + '<span class="ld-s">' + e(x.nhom + ' · ' + x.nguoi) + ' · ' + e(U.trunc(x.ly, 110)) + '</span></span><span class="ld-n">' + (x.tien ? fs(x.tien) : '') + '</span></button>').join('') + '</div>' + (q.conLai.length > 40 ? '<p class="small muted">Hiện 40 việc đầu.</p>' : '') + '</div></details>';
      const kl = (r, st) => '<tr><td>' + e(U.trunc(r.ten, 110)) + '</td><td>' + e(r.ketLuan) + '</td><td>' + e(r.nguoiId ? Sc.refName('canbo', r.nguoiId) : 'Chưa giao') + '</td><td class="nowrap">' + U.fmtDate(r.han) + '</td><td>' + st + '</td></tr>';
      const ds = q.theoDoi.map(t => kl(t.r, UI.chip('dang', 'Đang thực hiện'))).concat(q.daHet.map(r => kl(r, UI.chip('hoanthanh', 'Không còn trong danh sách'))));
      if (ds.length) h += '<div class="card"><div class="card-h"><h3>Đã kết luận</h3><div class="sub">Đang thực hiện, và việc không còn vướng trong 30 ngày qua</div></div><div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Việc</th><th>Kết luận</th><th>Người thực hiện</th><th>Hạn</th><th>Tình trạng</th></tr></thead><tbody>' + ds.join('') + '</tbody></table></div></div></div>';
      root.innerHTML = h;
      UI.on(root, 'click', '[data-kl]', b => ketLuan(theo.get(b.dataset.kl)));
      UI.on(root, 'click', '[data-xem]', b => { const x = theo.get(b.dataset.xem); if (x.dong) moDong(x); else A.open(x.c, x.id); });
    }
  };

  /* ---------- Thẻ "Dự báo đúng đến đâu" dưới thẻ Dự báo ---------- */
  const gnPane0 = A.gnPane;
  const theCham = y => {
    const c = L.duBaoCham(y); if (!c) return '';
    const k = L.keHoachTTCon(y), so = v => (v > 0 ? '+' : v < 0 ? '−' : '') + U.fmtNum(Math.abs(v), 1), g = L.giaiNgan(y, {});
    let h = '<div class="card mt" data-db-cham><div class="card-h"><h3>Dự báo đúng đến đâu</h3><div class="sub">' + (c.xong ? 'So với số giải ngân thực tế đến 31/12/' + y : 'Chưa hết năm: so mức mỗi dự báo ngụ ý với thực tế đến ' + U.fmtDate(c.moc)) + ' · toàn Sở</div></div><div class="card-b">';
    h += '<p>' + (c.soCham ? 'Trung bình ' + c.soCham + ' lần dự báo lệch <b>' + U.fmtNum(c.tb, 1) + ' điểm %</b> kinh phí được sử dụng (khoảng ' + fs(c.tb / 100 * c.tong) + ')' + (Math.abs(c.huong) >= 1 ? ', thiên về dự báo <b>' + (c.huong > 0 ? 'cao' : 'thấp') + ' hơn</b> thực tế.' : ', không thiên về phía nào.') : 'Chưa đủ kỳ số liệu để chấm: cần ít nhất hai kỳ cách nhau 14 ngày.') + '</p>';
    if (k.soHD && !c.xong) h += '<p>Theo kế hoạch thanh toán của ' + k.soHD + ' hợp đồng gắn dòng dự toán, còn <b>' + fs(k.tien) + '</b> dự kiến trả đến 31/12, nâng số đã giải ngân lên khoảng ' + fs(g.gn + k.tien) + '. Dự báo theo tốc độ là ' + fs(g.duBao) + '.</p>';
    h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Số liệu đến</th><th class="num">Đã giải ngân</th><th class="num">Dự báo đến 31/12</th><th class="num">Mức ngụ ý tại ' + U.fmtDate(c.moc) + '</th><th class="num">Thực tế</th><th class="num">Lệch (điểm %)</th></tr></thead><tbody>' +
      c.ds.slice().reverse().map(r => '<tr><td class="nowrap">' + U.fmtDate(r.asOf) + (r.dungLai ? ' <span class="small muted">dựng lại</span>' : '') + '</td><td class="num">' + fs(r.gn) + '</td><td class="num">' + fs(r.db12) + '</td><td class="num">' + (r.ngu === null ? '—' : fs(r.ngu)) + '</td><td class="num">' + (r.ngu === null ? '—' : fs(c.tt)) + '</td><td class="num">' + (r.lech === null ? 'chưa chấm' : so(r.lech)) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="small muted mt">Phần mềm tự lưu dự báo mỗi khi có số liệu của ngày mới. Kỳ "dựng lại" tính từ lịch sử giải ngân trước khi có chức năng này, dùng kinh phí được sử dụng hiện tại nên chỉ để tham khảo.</p></div></div>';
    return h;
  };
  A.gnPane = (tab, box, y, Sel, ctx) => { gnPane0(tab, box, y, Sel, ctx); if (tab === 'db' && !Sel.dv && !Sel.cb) box.insertAdjacentHTML('beforeend', theCham(y)); };

  /* ---------- Tự lưu dự báo khi có số liệu mới (chỉ máy có quyền ghi) ---------- */
  A.luuDuBao = async () => {
    if (!duocGhi('dubao')) return 0;
    const nam = +U.today().slice(0, 4), ds = [nam - 1, nam].map(n => L.duBaoCanLuu(n)).filter(Boolean);
    for (const r of ds) await S.save('dubao', r, { silent: true, noHistory: true });
    return ds.length;
  };
  const hen = U.debounce(() => A.luuDuBao().catch(er => console.warn(er)), 4000);
  S.on(i => { if (i.bulk || i.c === 'ngansach') hen(); });
  if (typeof window !== 'undefined') setTimeout(() => { if (S.adapter) hen(); }, 6000);
})(App);
