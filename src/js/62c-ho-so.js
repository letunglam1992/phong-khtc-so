/* ============================================================
   62c-ho-so.js — Hồ sơ số theo gói thầu, hợp đồng
   1. Tệp đính kèm được đẩy lên thư mục KHTC_So_HO_SO trên Google Drive qua máy chủ Apps Script (thao tác hoSoLen),
      máy khác mở tệp qua máy chủ (hoSoVe). Tệp đính kèm khi chưa kết nối được tự đẩy lên sau lần đồng bộ kế tiếp.
   2. Danh mục hồ sơ theo bước (sửa ở Thiết lập): mỗi tệp gán một loại hồ sơ; phần mềm báo hồ sơ còn thiếu
      khi bản ghi đã tới bước đó (ký hợp đồng, thanh toán, thanh lý; phê duyệt KHLCNT, kết quả LCNT).
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, UI = A.UI, Sc = A.Schema, e = U.esc, ic = A.icon, $ = UI.$, $$ = UI.$$, MC = A.MC;

  // Bước hồ sơ: [mã, tên, điều kiện bản ghi đã tới bước]
  const BUOC = {
    hopdong: [['ky', 'Khi ký hợp đồng', r => !!(r.ngayKy || r.so)], ['thanhtoan', 'Trước khi thanh toán', r => (r.thanhToan || []).length > 0], ['thanhly', 'Trước khi thanh lý', r => !!r.thanhLyNgay || r.trangThai === 'thanhly']],
    goithau: [['khlcnt', 'Khi phê duyệt KHLCNT', r => !!(r.qdKHSo || r.qdKHNgay)], ['kq', 'Khi phê duyệt kết quả LCNT', r => !!(r.qdKQSo || r.qdKQNgay)]]
  };
  const TEN_BL = { hopdong: 'hopdong', goithau: 'goithau' };
  // Danh mục tham khảo ban đầu: chưa căn cứ văn bản cụ thể, người dùng sửa ở Thiết lập theo quy định đang áp dụng
  const MAC_DINH = [
    'hopdong | ky | Hợp đồng đã ký',
    'hopdong | thanhtoan | Biên bản nghiệm thu khối lượng hoàn thành',
    'hopdong | thanhtoan | Đề nghị thanh toán',
    'hopdong | thanhtoan | Hóa đơn',
    'hopdong | thanhly | Biên bản nghiệm thu hoàn thành',
    'hopdong | thanhly | Biên bản thanh lý hợp đồng',
    'goithau | khlcnt | Quyết định phê duyệt kế hoạch lựa chọn nhà thầu',
    'goithau | kq | Quyết định phê duyệt kết quả lựa chọn nhà thầu'
  ].join('\n');
  const maCua = t => U.norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const docDM = txt => String(txt || '').split(/\r?\n/).map(l => l.split('|').map(s => s.trim())).filter(p => p.length >= 3 && TEN_BL[p[0]] && BUOC[p[0]].some(b => b[0] === p[1]) && p[2])
    .map(p => ({ c: p[0], buoc: p[1], ten: p.slice(2).join(' | '), ma: maCua(p.slice(2).join(' ')) }));
  const dmText = () => typeof S.cfg.hoSoDM === 'string' ? S.cfg.hoSoDM : MAC_DINH;
  const truongTep = c => ((Sc.C[c] || {}).fields || []).filter(f => f.type === 'files').map(f => f.k);
  const cacTep = (c, r) => truongTep(c).flatMap(k => r[k] || []);

  // Hồ sơ còn thiếu của bản ghi ở các bước đã tới: [{ buoc, tenBuoc, thieu: [tên] }]
  const thieu = (c, r, list) => {
    const dm = docDM(dmText()).filter(x => x.c === c); if (!dm.length || !BUOC[c]) return [];
    const co = new Set((list || cacTep(c, r)).map(a => a.loai).filter(Boolean));
    return BUOC[c].filter(b => b[2](r)).map(b => ({ buoc: b[0], tenBuoc: b[1], thieu: dm.filter(x => x.buoc === b[0] && !co.has(x.ma)).map(x => x.ten) })).filter(x => x.thieu.length);
  };
  // Đoán loại hồ sơ từ tên tệp: mục có nhiều từ đặc trưng trùng nhất (ít nhất 2 từ, không hòa)
  const BO_TU = new Set(['quyet', 'dinh', 'phe', 'duyet', 'bien', 'ban', 'hop', 'dong', 'cua', 'va', 'cac', 'ke', 'hoach', 'lua', 'chon', 'nha', 'thau', 'pdf', 'doc', 'docx', 'xlsx', 'jpg', 'png']);
  const tu = s => U.norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 1);
  const doanLoai = (c, ten) => {
    const t = new Set(tu(ten)), dm = docDM(dmText()).filter(x => x.c === c);
    const d = dm.map(x => ({ x, n: tu(x.ten).filter(w => !BO_TU.has(w) && t.has(w)).length })).sort((a, b) => b.n - a.n);
    return d.length && d[0].n >= 2 && !(d[1] && d[1].n === d[0].n) ? d[0].x.ma : undefined;
  };

  const coMayChu = () => !!(MC && MC.coCauHinh() && !(S.cfg.mcUser && S.cfg.mcUser.vaiTro === 'xem'));
  let cu = false;   // Code.gs chưa có thao tác hồ sơ
  const day = async (blob, ten, mime, c, id) => {
    const j = await MC.goi({ action: 'hoSoLen', name: ten, mime: mime || 'application/octet-stream', data: await S.blobToB64(blob), coll: c || '', recId: id || '' });
    return j.driveId || '';
  };
  const loiCu = er => { if (/Không rõ thao tác/.test(er && er.message || '')) { cu = true; return true; } return false; };
  // Đẩy ngay một tệp vừa đính kèm; lỗi thì để lần đồng bộ sau
  const dayTep = async (file, c, id) => {
    if (!coMayChu() || cu) return '';
    try { return await day(file, file.name, file.type, c, id); }
    catch (er) { if (!loiCu(er)) console.warn('Chưa đẩy được tệp lên Drive', er); return ''; }
  };
  // Tải tệp do máy khác đính kèm, lưu lại trên máy để lần sau mở nhanh
  S.layTepXa = async att => {
    if (!MC || !MC.coCauHinh()) throw new Error('Tệp lưu trên Google Drive: cần kết nối máy chủ (Thiết lập → Máy chủ) để mở.');
    const j = await MC.goi({ action: 'hoSoVe', driveId: att.driveId });
    const f = { id: att.fileId || ('d_' + att.driveId), name: j.name || att.ten, type: j.mime || 'application/octet-stream', size: att.size || 0, blob: S.b64ToBlob(j.data, j.mime) };
    if (!S.adapter.noFiles) { try { await S.adapter.putFile(f); } catch (x) { } }
    return f;
  };
  // Tệp đã đính kèm trên máy này nhưng chưa lên Drive
  const choDay = () => {
    const out = [];
    Object.keys(Sc.C).forEach(c => { const ks = truongTep(c); if (!ks.length) return; S.all(c).forEach(r => ks.forEach(k => (r[k] || []).forEach((a, i) => { if (a.fileId && !a.driveId && !a.url) out.push({ c, r, k, i, a }); }))); });
    return out;
  };
  let dang = false;
  const dayCho = async (toiDa) => {
    if (dang || !coMayChu() || cu) return { day: 0, loi: 0 };
    dang = true; let n = 0, loi = 0;
    try {
      for (const x of choDay().slice(0, toiDa || 5)) {
        const f = await S.adapter.getFile(x.a.fileId).catch(() => null); if (!f) continue;   // tệp không có trên máy này
        try {
          const id = await day(f.blob, x.a.ten || f.name, f.type, x.c, x.r.id);
          const r = S.get(x.c, x.r.id); if (!id || !r) continue;
          const list = (r[x.k] || []).map(a => a.fileId === x.a.fileId ? Object.assign({}, a, { driveId: id }) : a);
          await S.save(x.c, { id: r.id, [x.k]: list }); n++;
        } catch (er) { if (loiCu(er)) break; loi++; console.warn('Chưa đẩy được tệp lên Drive', er); }
      }
    } finally { dang = false; }
    return { day: n, loi };
  };
  if (MC) { const db0 = MC.dongBo; MC.dongBo = async o => { const r = await db0(o); if (r) dayCho().catch(() => { }); return r; }; }

  // Bảng kiểm hồ sơ hiện dưới ô đính kèm của biểu mẫu
  const bangKiem = (c, list) => {
    const dm = docDM(dmText()).filter(x => x.c === c); if (!dm.length || !BUOC[c]) return '';
    const co = new Set((list || []).map(a => a.loai).filter(Boolean));
    return '<div class="small mt" data-hoso-kiem>' + BUOC[c].map(b => { const ds = dm.filter(x => x.buoc === b[0]); return ds.length ? '<div><b>' + e(b[1]) + ':</b> ' + ds.map(x => '<span style="color:var(--' + (co.has(x.ma) ? 'ok' : 'bad') + '-fg)">' + (co.has(x.ma) ? '✓ ' : '✗ ') + e(x.ten) + '</span>').join(' · ') + '</div>' : ''; }).join('') + '<div class="help">Chọn loại hồ sơ cho từng tệp. Danh mục sửa ở Thiết lập → Danh mục, mẫu văn bản → Danh mục hồ sơ.</div></div>';
  };

  // Cảnh báo (không chặn lưu) khi bản ghi đã tới bước mà thiếu hồ sơ
  ['hopdong', 'goithau'].forEach(c => {
    const sc = Sc.C[c]; if (!sc) return; const v0 = sc.validate;
    sc.validate = r => (v0 ? v0.call(sc, r) : []).concat(thieu(c, r).map(x => 'Thiếu hồ sơ ' + x.tenBuoc.toLowerCase() + ': ' + x.thieu.join(', ') + '.'));
  });

  A.hoSo = { danhMuc: c => docDM(dmText()).filter(x => x.c === c), thieu, doanLoai, bangKiem, dayTep, dayCho, choDay, coMayChu, MAC_DINH, docDM };

  /* ---------- Thẻ Thiết lập: danh mục hồ sơ, hồ sơ còn thiếu, tệp chưa lên Drive ---------- */
  const dsThieu = () => Object.keys(BUOC).flatMap(c => S.all(c).filter(r => r.trangThai !== 'huy').map(r => ({ c, r, t: thieu(c, r) })).filter(x => x.t.length));
  const theHoSo = () => {
    const ds = dsThieu(), cho = choDay();
    return '<div class="card" data-hoso-the><div class="card-h"><h3>Danh mục hồ sơ theo bước</h3></div>' +
      '<p class="small soft">Mỗi dòng: <code>bản ghi | bước | tên hồ sơ</code>. Bản ghi: <code>hopdong</code> (bước <code>ky</code>, <code>thanhtoan</code>, <code>thanhly</code>), <code>goithau</code> (bước <code>khlcnt</code>, <code>kq</code>). Danh mục ban đầu chỉ để tham khảo: sửa theo quy định, hướng dẫn đang áp dụng.</p>' +
      '<textarea class="inp" rows="9" data-hoso-dm style="font-family:var(--mono,monospace);font-size:13px">' + e(dmText()) + '</textarea>' +
      '<div class="gap mt"><button type="button" class="btn sm primary" data-hoso="luu">Lưu danh mục</button><button type="button" class="btn sm" data-hoso="macdinh">Dùng danh mục ban đầu</button></div>' +
      '<h4 class="mt">Hồ sơ còn thiếu (' + ds.length + ')</h4>' + (ds.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bản ghi</th><th>Còn thiếu</th></tr></thead><tbody>' + ds.slice(0, 60).map(x => '<tr><td><a href="#" data-hoso-mo="' + x.c + ':' + e(x.r.id) + '">' + e(U.trunc(Sc.C[x.c].title(x.r), 80)) + '</a><div class="small muted">' + e(Sc.C[x.c].label) + '</div></td><td class="small">' + x.t.map(t => '<div><b>' + e(t.tenBuoc) + ':</b> ' + e(t.thieu.join(', ')) + '</div>').join('') + '</td></tr>').join('') + '</tbody></table></div>' + (ds.length > 60 ? '<p class="small muted">Hiện 60 bản ghi đầu.</p>' : '') : '<p class="small muted">Không có bản ghi thiếu hồ sơ ở các bước đã tới.</p>') +
      '<h4 class="mt">Tệp trên Google Drive</h4><p class="small">' + (cu ? '<span style="color:var(--bad-fg)">Code.gs trên máy chủ là bản cũ, chưa lưu được tệp lên Drive: dán lại Code.gs (Sửa → Phiên bản mới).</span> ' : '') + (MC && MC.coCauHinh() ? cho.length + ' tệp đính kèm chưa lên Drive (tệp có trên máy khác thì máy đó tự đẩy lên khi đồng bộ).' : 'Chưa kết nối máy chủ: tệp chỉ lưu trên máy này.') + '</p>' +
      (MC && MC.coCauHinh() && cho.length ? '<button type="button" class="btn sm" data-hoso="day">' + ic('upload', 15) + 'Đẩy lên ngay</button>' : '') + '</div>';
  };
  if (A.theThietLap) A.theThietLap.dangKy({ ma: 'hoso', html: theHoSo, gan: bo => {
    const ve = () => A.go && A.go('thietlap');
    UI.on(bo, 'click', '[data-hoso-mo]', (t, x) => { x.preventDefault(); const [c, id] = t.dataset.hosoMo.split(':'); A.open(c, id); });
    UI.on(bo, 'click', '[data-hoso]', async t => {
      const k = t.dataset.hoso, ta = bo.querySelector('[data-hoso-dm]');
      try {
        if (k === 'luu') { const n = docDM(ta.value).length, dong = ta.value.split(/\r?\n/).filter(l => l.trim()).length; await S.setCfg({ hoSoDM: ta.value }); UI.toast('Đã lưu danh mục: ' + n + ' mục' + (dong > n ? ' (' + (dong - n) + ' dòng sai cú pháp, bỏ qua)' : '') + '.', dong > n ? '' : 'ok'); ve(); }
        else if (k === 'macdinh') { ta.value = MAC_DINH; }
        else if (k === 'day') { t.disabled = true; const r = await dayCho(50); UI.toast(cu ? 'Code.gs trên máy chủ là bản cũ: dán lại Code.gs rồi thử lại.' : 'Đã đẩy ' + r.day + ' tệp lên Google Drive' + (r.loi ? ', ' + r.loi + ' tệp lỗi' : '') + '.', cu || r.loi ? 'bad' : 'ok'); ve(); }
      } catch (er) { UI.fail(er); }
    });
  } });
})(App);
