/* ============================================================
   32b-can-quyet.js — Phần tính của: Việc cần quyết tuần này; nhật ký dự báo giải ngân và chấm độ đúng
   Chỉ dùng lại các phép tính đã có (L.gnDuBao, L.hd, L.gt, L.vonOfYear), không đổi công thức.
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, L = A.L, Sc = A.Schema;
  const F = (k, label, type, o) => Object.assign({ k, label, type: type || 'text' }, o || {});
  const namDL = y => y || +U.today().slice(0, 4);

  // Kết luận của lãnh đạo cho một việc cần quyết: id = 'cq_' + khóa (mỗi việc một bản ghi, kết luận mới thay kết luận cũ; bản cũ còn ở Nhật ký)
  Sc.C.canquyet = { label: 'Kết luận việc cần quyết', title: r => r.ten || r.khoa,
    fields: [F('khoa', 'Khóa'), F('ten', 'Việc', 'textarea'), F('tien', 'Số tiền liên quan (đồng)', 'money'), F('boiCanh', 'Nội dung lúc kết luận', 'textarea'), F('ketLuan', 'Kết luận', 'textarea'),
      F('nguoiId', 'Người thực hiện', 'ref', { ref: 'canbo' }), F('han', 'Hạn', 'date'), F('ngay', 'Ngày kết luận', 'date'), F('nvId', 'Nhiệm vụ theo dõi', 'ref', { ref: 'nhiemvu' })] };
  if (!Sc.TRACKED.includes('canquyet')) Sc.TRACKED.push('canquyet');
  // Dự báo đã lập: id = 'db_' + năm + '_' + ngày số liệu (nhiều máy cùng lập thì trùng một bản ghi)
  Sc.C.dubao = { label: 'Dự báo giải ngân đã lập', title: r => 'Dự báo năm ' + r.nam + ', số liệu đến ' + U.fmtDate(r.asOf),
    fields: [F('nam', 'Năm', 'year'), F('asOf', 'Số liệu đến ngày', 'date'), F('tong', 'Kinh phí được sử dụng', 'money'), F('gn', 'Đã giải ngân', 'money'), F('db12', 'Dự báo đến 31/12', 'money'), F('db01', 'Dự báo đến 31/01', 'money')] };

  /* ---------- Việc cần quyết ---------- */
  L.CQ_TOI_DA = 5; L.CQ_Y_KIEN = 2;
  // Mọi việc đang chờ quyết: { khoa, nhom, ten, ly, tien (null = không gắn số tiền), nguoiId, nguoi, han, pa: [phương án], c, id, dong }
  L.cqUngVien = y => {
    const nam = namDL(y), today = U.today(), out = [], ten = id => id ? Sc.refName('canbo', id) : '';
    const add = o => out.push(Object.assign({ tien: null, nguoiId: '', han: '', pa: [], ly: '' }, o, { nguoi: ten(o.nguoiId) || 'Chưa giao' }));
    // 1. Dự toán: gộp theo đơn vị các nội dung nguy cơ cao, chưa có đề xuất xử lý cuối năm, chưa có QĐ thu hồi; bỏ khoản để dành (CCTL, tiền thưởng)
    const c12 = nam + '-12-31', c01 = (nam + 1) + '-01-31';
    if (today <= c01 && S.all('ngansach').some(r => +r.nam === nam)) {
      const dv = new Map();
      L.gnDuBao(nam, {}).rows.filter(x => x.muc === 'cao' && !['chuyennguon', 'huy', 'thuhoi'].includes(x.r.cuoiNamXL) && !NhacViec.daQDThuHoi(x.r) && !L.nsDeDanh(x.r))
        .forEach(x => { const k = x.r.donViId || ''; (dv.get(k) || dv.set(k, []).get(k)).push(x); });
      dv.forEach((ds, k) => {
        const cb = new Map(); ds.forEach(x => { if (x.r.canBoId) cb.set(x.r.canBoId, (cb.get(x.r.canBoId) || 0) + x.thieu); });
        const lon = Array.from(cb.entries()).sort((a, b) => b[1] - a[1])[0];
        add({ khoa: 'dt_' + nam + '_' + k, nhom: 'Dự toán', ten: (Sc.refName('donvi', k) || 'Chưa ghi đơn vị') + ': ' + ds.length + ' nội dung có thể không giải ngân hết', tien: U.sum(ds, x => x.thieu), nguoiId: lon ? lon[0] : '', han: today <= c12 ? c12 : c01,
          ly: 'Lớn nhất: ' + ds.slice(0, 2).map(x => U.trunc(x.r.noiDung, 70) + ' (có thể còn ' + U.fmtShort(x.thieu) + ')').join('; '),
          pa: ['Đẩy nhanh nghiệm thu, thanh toán', 'Đề nghị điều chỉnh dự toán', 'Đề nghị chuyển nguồn sang năm sau', 'Đề nghị thu hồi, hủy dự toán'], c: 'dubaoDV', id: k, dong: ds });
      });
    }
    // 2. Hợp đồng quá hạn, bảo đảm/bảo lãnh hết hiệu lực; đã nghiệm thu chưa thanh toán
    S.all('hopdong').forEach(h => {
      const x = L.hd(h), bl = x.canhBao.filter(c => c.sev === 3), t = 'Hợp đồng ' + (h.so || '') + (h.ten ? ': ' + U.trunc(h.ten, 90) : '');
      if (x.over || bl.length) add({ khoa: 'hd_' + h.id, nhom: 'Hợp đồng', ten: t, tien: x.conLai > 0.5 ? x.conLai : x.giaTriHL, nguoiId: h.canBoId, han: x.over ? x.han : '', ly: (x.over ? [x.note] : []).concat(bl.map(c => c.t)).join('; '),
        pa: (x.over ? ['Gia hạn bằng phụ lục hợp đồng', 'Yêu cầu nhà thầu hoàn thành theo mốc mới', 'Chấm dứt, thanh lý hợp đồng'] : []).concat(bl.length ? ['Yêu cầu nhà thầu gia hạn bảo đảm, bảo lãnh'] : []), c: 'hopdong', id: h.id });
      else if (x.ntChuaTT > 0.5 && !['thanhly', 'chamdut'].includes(h.trangThai)) add({ khoa: 'tt_' + h.id, nhom: 'Thanh toán', ten: t, tien: x.ntChuaTT, nguoiId: h.canBoId, ly: 'Đã nghiệm thu, chưa thanh toán ' + U.fmtShort(x.ntChuaTT), pa: ['Hoàn thiện hồ sơ, thanh toán ngay', 'Làm rõ vướng mắc với nhà thầu'], c: 'hopdong', id: h.id });
    });
    // 3. Gói thầu quá hạn lựa chọn nhà thầu
    S.all('goithau').forEach(g => { const x = L.gt(g); if (x.over) add({ khoa: 'gt_' + g.id, nhom: 'Đấu thầu', ten: g.ten, tien: U.num(g.giaGoiThau) || null, nguoiId: g.canBoId, han: g.hanLCNT, ly: x.note, pa: ['Đẩy nhanh, chốt mốc hoàn thành', 'Điều chỉnh kế hoạch lựa chọn nhà thầu', 'Dừng, hủy gói thầu'], c: 'goithau', id: g.id }); });
    // 4. Vốn đầu tư giải ngân thấp
    L.vonOfYear(nam).filter(o => o.thap).forEach(o => { const d = S.get('duan', o.v.duAnId); add({ khoa: 'von_' + o.v.id, nhom: 'Vốn đầu tư', ten: (d ? d.ten : 'Chưa gắn dự án') + ' — ' + (o.v.nguonVon || '') + ' ' + o.v.nam, tien: Math.max(0, o.kh - o.gn), nguoiId: o.v.canBoId || (d && d.canBoId), ly: 'Giải ngân ' + U.fmtPct(o.tyLe || 0) + ' kế hoạch', pa: ['Cam kết tiến độ giải ngân theo mốc', 'Đề nghị điều chuyển, giảm kế hoạch vốn'], c: 'von', id: o.v.id }); });
    // 5. Đang xin ý kiến lãnh đạo
    L.nvOfYear(y).filter(t => !t.ext && t.xinYKien && L.open(t) && t.trangThai !== 'tamdung').forEach(t => add({ khoa: 'yk_' + t.id, nhom: 'Xin ý kiến', yKien: true, ten: t.ten, nguoiId: t.chuTriId, han: t.han || '', ly: t.ndXinYKien || '(chưa ghi nội dung xin ý kiến)', pa: ['Đồng ý với đề xuất', 'Yêu cầu làm rõ thêm'], c: 'nhiemvu', id: t.id }));
    L.daOfYear(y).filter(d => !d.ext && (d.kienNghi || '').trim() && !L.da(d).xong).forEach(d => add({ khoa: 'kn_' + d.id, nhom: 'Xin ý kiến', yKien: true, ten: d.ten, nguoiId: d.canBoId, ly: d.kienNghi.trim(), pa: ['Đồng ý với kiến nghị', 'Yêu cầu làm rõ thêm'], c: 'duan', id: d.id }));
    return out;
  };
  // Xếp: việc xin ý kiến trước (tối đa CQ_Y_KIEN), rồi theo số tiền; hết việc có tiền thì lấp bằng việc xin ý kiến còn lại
  L.canQuyet = y => {
    const today = U.today(), uv = L.cqUngVien(y), kl = new Map(S.all('canquyet').map(r => [r.khoa, r]));
    const cho = [], theoDoi = [];
    uv.forEach(x => {
      const r = kl.get(x.khoa); if (!r) { cho.push(x); return; }
      // Việc xin ý kiến: đã kết luận là xong, chỉ hiện lại khi nội dung xin ý kiến thay đổi. Việc khác: hiện lại khi quá hạn kết luận mà vấn đề vẫn còn
      const con = x.yKien ? r.boiCanh !== x.ly : !(U.isISO(r.han) && today <= r.han);
      if (con) cho.push(Object.assign(x, { truoc: r })); else if (!x.yKien) theoDoi.push({ x, r });
    });
    const theoHan = (a, b) => (a.han || '9') < (b.han || '9') ? -1 : (a.han || '9') > (b.han || '9') ? 1 : 0;
    const yk = cho.filter(x => x.yKien).sort(theoHan), tien = cho.filter(x => !x.yKien).sort((a, b) => (U.num(b.tien) - U.num(a.tien)) || theoHan(a, b));
    const dau = yk.slice(0, L.CQ_Y_KIEN), chon = dau.concat(tien.slice(0, L.CQ_TOI_DA - dau.length)); yk.slice(L.CQ_Y_KIEN).forEach(x => { if (chon.length < L.CQ_TOI_DA) chon.push(x); });
    const con = new Set(uv.map(x => x.khoa));
    return { chon, conLai: tien.concat(yk).filter(x => !chon.includes(x)), theoDoi: theoDoi.sort((a, b) => theoHan(a.r, b.r)), daHet: S.all('canquyet').filter(r => !con.has(r.khoa) && U.isISO(r.ngay) && U.diffDays(today, r.ngay) <= 30) };
  };

  /* ---------- Nhật ký dự báo, chấm độ đúng ---------- */
  const taiNgay = (h, d) => { let v = 0; for (const x of h) { if (x.ngay <= d) v = U.num(x.giaiNgan); else break; } return v; };
  const nen = nam => {
    const hs = L.gnLeaves(nam, {}).map(n => ({ n, h: L.gnHistOf(n.r) }));
    const ky = Array.from(new Set(hs.flatMap(x => x.h.map(h => h.ngay)).filter(d => +d.slice(0, 4) === nam))).sort(), cuoi = ky[ky.length - 1] || '';
    return { hs, ky, cuoi, tong: U.sum(hs, x => x.n.sum.tong), at: d => U.sum(hs, x => x.h.length ? taiNgay(x.h, d) : (cuoi && d >= cuoi ? x.n.sum.giaiNgan : 0)) };
  };
  // Dự báo 31/12 nếu đứng tại ngày d (chỉ dùng số liệu đến d): cùng cách tính với L.giaiNgan — kiểm thử so hai kết quả tại ngày số liệu mới nhất
  L.duBaoTai = (nam, d, b) => {
    b = b || nen(nam); const d0 = nam + '-01-01', soNgay = U.diffDays(nam + '-12-31', d0) + 1, qua = U.diffDays(d, d0) + 1, conNgay = Math.max(0, soNgay - qua), gn = b.at(d);
    const ky = b.ky.filter(x => x < d), ref = ky.filter(x => x <= U.addDays(d, -60)).pop() || ky[0], db1 = gn / qua * soNgay;
    const db = ref ? (db1 + gn + (gn - b.at(ref)) / Math.max(1, U.diffDays(d, ref)) * conNgay) / 2 : db1;
    return { nam, asOf: d, tong: b.tong, gn, db12: Math.min(b.tong, db) };
  };
  // Bản ghi dự báo cần lưu cho số liệu hiện tại (null nếu chưa có số liệu theo ngày, đã qua 31/12, hoặc đã lưu và không đổi)
  L.duBaoCanLuu = nam => {
    const b = nen(nam); if (!b.cuoi || !(b.tong > 0) || b.cuoi >= nam + '-12-31') return null;
    const d = L.gnDuBao(nam, {}), r = { id: 'db_' + nam + '_' + b.cuoi, nam, asOf: b.cuoi, tong: Math.round(d.g.tong), gn: Math.round(d.g.gn), db12: Math.round(d.duBao12), db01: Math.round(d.duBao01) }, cu = S.get('dubao', r.id);
    return cu && ['tong', 'gn', 'db12', 'db01'].every(k => cu[k] === r[k]) ? null : r;
  };
  // So từng dự báo với thực tế. Chưa hết năm: so số mà dự báo đó ngụ ý tại ngày số liệu mới nhất (tăng đều từ lúc lập đến 31/12).
  // Kỳ không có bản lưu thì dựng lại từ lịch sử giải ngân (kinh phí được sử dụng lấy số hiện tại). Chỉ chấm dự báo lập trước mốc so ít nhất 14 ngày.
  L.duBaoCham = nam => {
    const b = nen(nam); if (!b.cuoi || !(b.tong > 0)) return null;
    const c12 = nam + '-12-31', xong = U.today() > c12 && b.cuoi >= c12, moc = b.cuoi > c12 ? c12 : b.cuoi, tt = b.at(moc);
    const luu = S.all('dubao').filter(r => +r.nam === nam && U.isISO(r.asOf)), co = new Set(luu.map(r => r.asOf.slice(0, 7))), thang = new Map();
    b.ky.forEach(d => { if (!co.has(d.slice(0, 7))) thang.set(d.slice(0, 7), d); });   // mỗi tháng một kỳ dựng lại (kỳ cuối của tháng)
    const ds = luu.map(r => Object.assign({}, r)).concat(Array.from(thang.values()).map(d => Object.assign(L.duBaoTai(nam, d, b), { dungLai: true }))).sort((a, c) => a.asOf < c.asOf ? -1 : 1).map(r => {
      const con = U.diffDays(c12, r.asOf), den = U.diffDays(moc, r.asOf); if (den < 14 || con <= 0) return Object.assign(r, { ngu: null, lech: null });
      const ngu = r.gn + (r.db12 - r.gn) * den / con; return Object.assign(r, { ngu, lech: (ngu - tt) / b.tong * 100 });
    });
    const c = ds.filter(r => r.lech !== null), tb = c.length ? U.sum(c, r => Math.abs(r.lech)) / c.length : null, huong = c.length ? U.sum(c, r => r.lech) / c.length : null;
    return { nam, moc, xong, tt, tong: b.tong, ds, soCham: c.length, tb, huong };
  };
  // Theo kế hoạch thanh toán hợp đồng gắn dòng dự toán: phần chưa trả có ngày dự kiến đến 31/12, không vượt phần còn lại của từng dòng
  L.keHoachTTCon = nam => {
    const la = new Map(L.gnLeaves(nam, {}).map(n => [n.r.id, Math.max(0, n.sum.tong - n.sum.giaiNgan)])), m = new Map(); let soHD = 0;
    S.all('hopdong').forEach(h => {
      const id = L.hdNsId(h); if (!la.has(id) || ['thanhly', 'chamdut'].includes(h.trangThai)) return;
      const t = U.sum(L.hdTT(h).dots.filter(o => !o.xong && U.isISO(o.d.ngayDK) && o.d.ngayDK <= nam + '-12-31'), o => o.tien - o.daTra);
      if (t > 0.5) { soHD++; m.set(id, (m.get(id) || 0) + t); }
    });
    return { soHD, tien: U.sum(Array.from(m.entries()), ([id, t]) => Math.min(t, la.get(id))) };
  };
})(App);
