/* ============================================================
   40-ui.js — Thành phần giao diện dùng chung
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, Sc = A.Schema, e = U.esc, ic = A.icon;
  const UI = A.UI = {};
  const $ = UI.$ = (sel, root) => (root || document).querySelector(sel);
  const $$ = UI.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  UI.on = (root, ev, sel, fn) => root.addEventListener(ev, x => { const t = x.target.closest(sel); if (t && root.contains(t)) fn(t, x); });
  UI.el = html => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };

  /* ---------- Thông báo ---------- */
  UI.toast = (msg, type, act) => {
    let box = $('.toasts'); if (!box) { box = UI.el('<div class="toasts" role="status" aria-live="polite"></div>'); document.body.appendChild(box); }
    const t = UI.el('<div class="toast ' + (type || '') + '"><span>' + e(msg) + '</span>' + (act ? '<button>' + e(act.label) + '</button>' : '') + '</div>');
    if (act) $('button', t).onclick = () => { act.fn(); t.remove(); };
    box.appendChild(t); setTimeout(() => t.remove(), act ? 9000 : (type === 'bad' ? 7000 : 3800));
  };
  UI.fail = err => { console.error(err); UI.toast('Không thực hiện được: ' + (err && err.message ? err.message : err), 'bad'); };

  /* ---------- Cửa sổ ---------- */
  const stack = [];
  UI.modal = o => {
    const ov = UI.el('<div class="ov" role="dialog" aria-modal="true"><div class="modal ' + (o.size || '') + '"><div class="modal-h"><h3>' + e(o.title || '') + (o.sub ? '<div class="sub">' + e(o.sub) + '</div>' : '') + '</h3><button class="btn icon" data-close aria-label="Đóng">' + ic('x') + '</button></div><div class="modal-b"></div>' + (o.footer === false ? '' : '<div class="modal-f"></div>') + '</div></div>');
    const body = $('.modal-b', ov), foot = $('.modal-f', ov), prevFocus = document.activeElement;
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    const api = {
      el: ov, body, foot,
      close(force) { if (!force && o.beforeClose && !o.beforeClose()) return; ov.remove(); const i = stack.indexOf(api); if (i >= 0) stack.splice(i, 1); if (!stack.length) document.body.style.overflow = ''; if (o.onClose) o.onClose(); if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (x) { } },
      setFooter(btns) { if (!foot) return; foot.innerHTML = ''; btns.forEach(b => { if (b === 'sp') { foot.appendChild(UI.el('<span class="sp"></span>')); return; } const el = UI.el('<button class="btn ' + (b.cls || '') + '">' + (b.icon ? ic(b.icon, 16) : '') + e(b.label) + '</button>'); el.onclick = () => b.on(api, el); foot.appendChild(el); }); }
    };
    if (o.buttons) api.setFooter(o.buttons);
    $('[data-close]', ov).onclick = () => api.close();
    ov.addEventListener('mousedown', x => { if (x.target === ov) api.close(); });
    document.body.appendChild(ov); document.body.style.overflow = 'hidden'; stack.push(api);
    setTimeout(() => { const f = $('input:not([type=hidden]),select,textarea,button.primary', body) || $('[data-close]', ov); if (f && !o.noFocus) f.focus(); }, 30);
    return api;
  };
  document.addEventListener('keydown', x => { if (x.key === 'Escape' && stack.length) { x.preventDefault(); stack[stack.length - 1].close(); } });
  UI.closeAll = () => { while (stack.length) stack[stack.length - 1].close(true); };
  UI.confirm = o => new Promise(res => {
    let done = false;
    const m = UI.modal({
      title: o.title, size: 'sm', body: '<div style="white-space:pre-wrap">' + e(o.msg || '') + '</div>' + (o.html || ''), onClose: () => { if (!done) res(false); },
      buttons: [{ label: o.cancel || 'Hủy', on: a => a.close() }, { label: o.ok || 'Đồng ý', cls: o.danger ? 'danger' : 'primary', on: a => { done = true; a.close(); res(true); } }]
    });
    return m;
  });

  /* ---------- Hiển thị nhỏ ---------- */
  UI.chip = (st, label) => '<span class="chip ' + e(st || '') + '">' + e(label) + '</span>';
  UI.pbar = (p, cls) => { const v = Math.max(0, Math.min(100, U.num(p))); return '<div class="pbar"><div class="bar ' + (cls || '') + '"><i style="width:' + v + '%"></i></div><b>' + U.fmtNum(v, v % 1 ? 1 : 0) + '%</b></div>'; };
  UI.empty = (title, text, btn) => '<div class="empty"><h4>' + e(title) + '</h4><p>' + e(text || '') + '</p>' + (btn || '') + '</div>';
  UI.who = id => { const n = Sc.refName('canbo', id); return n ? e(n) : '<span class="chip plain saphan">Chưa phân công</span>'; };
  UI.download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  UI.stamp = () => U.today().replace(/-/g, '');

  /* ============================================================
     FORM sinh từ khai báo trường
     ============================================================ */
  const FULL = ['textarea', 'rows', 'files', 'refs', 'multi'];
  function moneyStr(v) { return (v === '' || v === null || v === undefined) ? '' : U.fmtNum(v, Number.isInteger(+v) ? 0 : 2); }
  function refOptions(f, cur) {
    let list = S.all(f.ref);
    if (f.ref === 'canbo') list = list.filter(c => c.trangThai !== 'nghi' || c.id === cur || (Array.isArray(cur) && cur.includes(c.id)));
    // phần tử thứ 3: tên đầy đủ, chỉ dùng trong danh sách thả xuống của ô chọn (không cắt ngắn)
    const duoi = r => f.ref === 'ngansach' ? ' — ' + (Sc.refName('donvi', r.donViId) || '') + ' ' + (r.nam || '') : '';
    return list.map(r => { if (f.ref === 'canbo') return [r.id, r.hoTen]; if (f.ref === 'donvi') return [r.id, r.ten]; const t = Sc.C[f.ref].title(r); return [r.id, U.trunc(t, f.ref === 'ngansach' ? 100 : 110) + duoi(r), t + duoi(r), refSub(f.ref, r)]; }).sort((a, b) => f.ref === 'danhmuc' || f.ref === 'ngansach' ? 0 : U.cmp(a[1], b[1]));
  }
  UI.refOptions = refOptions;
  UI.refSub = (c, id) => { const r = id && S.get(c, id); return r ? refSub(c, r) : ''; };
  // Dòng phụ trong danh sách chọn: phân biệt các gói thầu, hợp đồng trùng tên (giá, KHLCNT, nhà thầu, dự án, tình trạng)
  function refSub(c, r) {
    const tien = v => U.num(v) ? U.fmtMoney(v) + ' đ' : '';
    if (c === 'goithau') return [tien(r.giaGoiThau) ? 'Giá gói thầu ' + tien(r.giaGoiThau) : '', r.qdKHSo ? 'KHLCNT ' + r.qdKHSo + (r.qdKHNgay ? ' ngày ' + U.fmtDate(r.qdKHNgay) : '') : '', r.nhaThau ? 'Nhà thầu ' + U.trunc(r.nhaThau, 45) : '', r.duAnId ? U.trunc(Sc.refName('duan', r.duAnId) || '', 60) : '', A.optLabel ? A.optLabel('ttGT', r.trangThai || 'nhucau') : ''].filter(Boolean).join(' · ');
    if (c === 'hopdong') { const g = r.goiThauId && S.get('goithau', r.goiThauId); return [r.nhaThau ? U.trunc(r.nhaThau, 45) : '', tien(r.giaTri), r.ngayKy ? 'ký ' + U.fmtDate(r.ngayKy) : '', g ? 'Gói: ' + U.trunc(g.ten, 60) : '', A.optLabel ? A.optLabel('ttHD', r.trangThai || 'dang') : ''].filter(Boolean).join(' · '); }
    if (c === 'khlcnt') return [r.so ? 'Số ' + r.so : '', r.ngay ? U.fmtDate(r.ngay) : ''].filter(Boolean).join(' · ');
    return '';
  }
  /* Ô chọn bản ghi liên kết có tìm kiếm, thêm mới, sửa (thay cho <select> dài).
     Giá trị nằm ở <input type=hidden data-k>; đổi giá trị phát sự kiện change để form nhận. */
  const REF_ADD = ['donvi', 'canbo', 'duan', 'goithau', 'ngansach', 'vanban', 'hopdong'];
  const refEmpty = f => f.empty || '— ' + (f.ref === 'canbo' ? 'Chưa phân công' : 'Không chọn') + ' —';
  UI.refPickHtml = (f, v, id) => {
    const o = v ? (refOptions(f, v).find(o => o[0] === v) || [v, '(đã xóa)']) : [v, refEmpty(f)], lab = o[1];
    return '<div class="refpick" data-ref="' + e(f.ref) + '"' + (f.empty ? ' data-empty="' + e(f.empty) + '"' : '') + '><input type="hidden" data-k="' + f.k + '" value="' + e(v || '') + '"><button type="button" class="sel refpick-btn" id="' + id + '"' + (o[2] ? ' title="' + e(o[2]) + '"' : '') + ' aria-haspopup="listbox" aria-expanded="false"><span class="rp-l">' + e(lab) + '</span></button>' +
      (REF_ADD.includes(f.ref) ? '<button type="button" class="btn icon sm rp-edit" title="Sửa bản ghi đang chọn" aria-label="Sửa ' + e(Sc.C[f.ref].label) + ' đang chọn"' + (v ? '' : ' hidden') + '>' + ic('edit', 15) + '</button>' : '') + '</div>';
  };
  UI.bindRefPick = root => {
    UI.on(root, 'click', '.refpick-btn', btn => openPick(btn.closest('.refpick')));
    UI.on(root, 'click', '.rp-edit', b => { const w = b.closest('.refpick'), hid = $('input[type=hidden]', w), c = w.dataset.ref, r = S.get(c, hid.value); if (r) UI.form({ coll: c, rec: r, onSaved: x => setVal(w, x.id) }); });
  };
  UI.refSet = (w, id) => setVal(w, id);
  function setVal(w, id) {
    const hid = $('input[type=hidden]', w), c = w.dataset.ref, f = { ref: c, empty: w.dataset.empty };
    hid.value = id || '';
    const o = id ? (refOptions(f, id).find(o => o[0] === id) || [id, Sc.refName(c, id)]) : [id, refEmpty(f)];
    $('.rp-l', w).textContent = o[1]; $('.refpick-btn', w).title = o[2] || '';
    const ed = $('.rp-edit', w); if (ed) ed.hidden = !id;
    hid.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function openPick(w) {
    const prev = $('.rp-pop', document.body); if (prev) prev.parentNode.removeChild(prev);
    const hid = $('input[type=hidden]', w), c = w.dataset.ref, f = { ref: c, empty: w.dataset.empty }, cur = hid.value, btn = $('.refpick-btn', w);
    const all = refOptions(f, cur), sc = Sc.C[c];
    const pop = UI.el('<div class="rp-pop" role="dialog" aria-label="Chọn ' + e(sc.label) + '"><input class="inp" type="search" placeholder="Gõ để tìm ' + e(sc.label.toLowerCase()) + '…" aria-label="Tìm"><div class="rp-list" role="listbox"></div>' + (REF_ADD.includes(c) ? '<button type="button" class="rp-add">' + ic('plus', 15) + '<span>Thêm ' + e(sc.label.toLowerCase()) + ' mới</span></button>' : '') + '</div>');
    document.body.appendChild(pop);
    const r0 = btn.getBoundingClientRect(), wd = Math.max(r0.width, c === 'goithau' || c === 'hopdong' ? 680 : c === 'ngansach' || c === 'khlcnt' ? 520 : 320), below = window.innerHeight - r0.bottom;
    pop.style.width = Math.min(wd, window.innerWidth - 16) + 'px'; pop.style.left = Math.max(8, Math.min(r0.left, window.innerWidth - wd - 8)) + 'px';
    if (below < 300 && r0.top > below) pop.style.bottom = (window.innerHeight - r0.top + 4) + 'px'; else pop.style.top = (r0.bottom + 4) + 'px';
    const inp = $('input', pop), list = $('.rp-list', pop); let shown = [], idx = 0;
    const draw = () => {
      const ws = U.norm(inp.value).split(' ').filter(Boolean);
      shown = [['', refEmpty(f)]].concat(all.filter(o => ws.every(x => U.norm((o[2] || o[1]) + ' ' + (o[3] || '')).includes(x)))).slice(0, 300);
      idx = Math.max(0, shown.findIndex(o => o[0] === cur)); if (ws.length) idx = shown.length > 1 ? 1 : 0;
      list.innerHTML = shown.map((o, i) => '<button type="button" role="option" class="rp-i' + (i === idx ? ' on' : '') + (o[0] === cur ? ' cur' : '') + '" data-i="' + i + '">' + e(o[2] || o[1]) + (o[3] ? '<span class="rp-s">' + e(o[3]) + '</span>' : '') + '</button>').join('') + (shown.length === 1 && ws.length ? '<div class="small muted" style="padding:8px 10px">Không tìm thấy "' + e(inp.value) + '".</div>' : '');
      const on = $('.rp-i.on', list); if (on) on.scrollIntoView({ block: 'nearest' });
    };
    const close = () => { if (pop.parentNode) pop.parentNode.removeChild(pop); document.removeEventListener('mousedown', outside, true); window.removeEventListener('resize', close); btn.setAttribute('aria-expanded', 'false'); };
    const outside = x => { if (!pop.contains(x.target) && !w.contains(x.target)) close(); };
    const pick = i => { const o = shown[i]; if (!o) return; close(); setVal(w, o[0]); btn.focus(); };
    inp.addEventListener('input', draw);
    inp.addEventListener('keydown', x => {
      if (x.key === 'ArrowDown' || x.key === 'ArrowUp') { x.preventDefault(); idx = Math.max(0, Math.min(shown.length - 1, idx + (x.key === 'ArrowDown' ? 1 : -1))); $$('.rp-i', list).forEach((b, i) => { b.classList.toggle('on', i === idx); if (i === idx) b.scrollIntoView({ block: 'nearest' }); }); }
      else if (x.key === 'Enter') { x.preventDefault(); pick(idx); }
      else if (x.key === 'Escape') { x.preventDefault(); x.stopPropagation(); close(); btn.focus(); }
    });
    UI.on(list, 'click', '.rp-i', b => pick(+b.dataset.i));
    const add = $('.rp-add', pop);
    if (add) add.onclick = () => { const q = inp.value.trim(), key = c === 'canbo' ? 'hoTen' : c === 'ngansach' ? 'noiDung' : c === 'hopdong' ? 'so' : c === 'vanban' ? 'soKyHieu' : 'ten'; close(); UI.form({ coll: c, rec: q ? { [key]: q } : {}, onSaved: r => setVal(w, r.id) }); };
    document.addEventListener('mousedown', outside, true); window.addEventListener('resize', close);
    btn.setAttribute('aria-expanded', 'true');
    draw(); inp.focus();
  }
  function inputHtml(f, v, id, small) {
    const a = ' id="' + id + '" data-k="' + f.k + '"';
    switch (f.type) {
      case 'textarea': return '<textarea class="inp"' + a + ' rows="' + (small ? 1 : 3) + '">' + e(v || '') + '</textarea>';
      case 'date': return '<input class="inp" type="date"' + a + ' value="' + e(U.isISO(v) ? v : '') + '" min="1990-01-01" max="2100-12-31">';
      case 'money': return '<input class="inp num" inputmode="numeric" data-money' + (f.signed ? ' data-signed' : '') + a + ' value="' + e(moneyStr(v)) + '" autocomplete="off">';
      case 'number': return '<input class="inp" type="number" step="any"' + a + ' value="' + e(v === undefined || v === null ? '' : v) + '">';
      case 'percent': return '<input class="inp" type="number" min="0" max="100" step="1"' + a + ' value="' + e(v === undefined || v === null ? '' : v) + '">';
      case 'year': return '<input class="inp" type="number" min="1990" max="2100" step="1"' + a + ' value="' + e(v || '') + '">';
      case 'bool': return '<label class="check"><input type="checkbox"' + a + (v ? ' checked' : '') + '> Có</label>';
      case 'select': { const opts = Sc.options(f).slice(); if (v && !opts.some(o => o[0] === v)) opts.push([v, v + ' (giá trị cũ)']); return '<select class="sel"' + a + '>' + (f.required && f.def ? '' : '<option value="">— Chọn —</option>') + opts.filter(o => o[0] !== '').map(o => '<option value="' + e(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + e(o[1]) + '</option>').join('') + '</select>'; }
      case 'ref': return UI.refPickHtml(f, v, id);
      case 'multi': return '<div class="checks"' + a + '>' + Sc.options(f).map(o => '<label class="check"><input type="checkbox" value="' + e(o[0]) + '"' + ((v || []).includes(o[0]) ? ' checked' : '') + '> ' + e(o[1]) + '</label>').join('') + '</div>';
      default: return '<input class="inp" type="text"' + a + ' value="' + e(v || '') + '" autocomplete="off">';
    }
  }
  function readInput(f, el) {
    switch (f.type) {
      case 'money': { const n = U.parseNum(el.value); return n === null ? NaN : n; }
      case 'number': case 'percent': case 'year': return el.value === '' ? '' : +el.value;
      case 'bool': return el.checked;
      case 'multi': return $$('input:checked', el).map(x => x.value);
      case 'date': return el.value || '';
      default: return el.value.trim();
    }
  }
  function bindMoney(root) {
    UI.on(root, 'input', '[data-money]', el => {
      const neg = el.hasAttribute('data-signed') && el.value.trim().startsWith('-');
      const digits = el.value.replace(/[^\d]/g, ''); el.value = (neg ? '-' : '') + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    });
  }

  /* o: {coll, rec, title, sections:[{t, keys}], onSaved, hide:[k], lock:{k:v}} */
  UI.form = o => {
    const sc = Sc.C[o.coll], isNew = !o.rec || !o.rec.id;
    const w = U.clone(o.rec || {});
    sc.fields.forEach(f => { if (w[f.k] === undefined) { if (f.def !== undefined) w[f.k] = f.def; else if (['rows', 'files', 'refs', 'multi'].includes(f.type)) w[f.k] = []; } });
    if (isNew && w.nam === undefined && Sc.field(o.coll, 'nam')) w.nam = A.year() || +U.today().slice(0, 4);
    const hide = new Set(o.hide || []);
    const secs = o.sections || sc.sections || [{ t: '', keys: sc.fields.map(f => f.k) }];
    let dirty = false;
    const root = document.createElement('div');

    const fieldBox = f => {
      const id = 'f_' + f.k, full = FULL.includes(f.type) || f.full;
      let inner;
      if (f.type === 'rows') inner = '<div data-rows="' + f.k + '"></div>';
      else if (f.type === 'files') inner = '<div data-files="' + f.k + '"></div>';
      else if (f.type === 'refs') inner = '<div data-refs="' + f.k + '"></div>';
      else inner = inputHtml(f, w[f.k], id);
      return '<div class="fld' + (full ? ' full' : '') + '" data-fld="' + f.k + '"><label ' + (['rows', 'files', 'refs', 'multi', 'bool'].includes(f.type) ? '' : 'for="' + id + '"') + '>' + e(f.label) + (f.required ? ' <span class="req">*</span>' : '') + '</label>' + inner + (f.help ? '<div class="help">' + e(f.help) + '</div>' : '') + '</div>';
    };
    root.innerHTML = '<form class="form" novalidate><div class="errbox hide" role="alert"></div>' + secs.map(s => (s.t ? '<div class="fsec"' + (s.key ? ' data-sec-key="' + s.key + '"' : '') + '>' + e(s.t) + '</div>' : '') + s.keys.filter(k => !hide.has(k)).map(k => fieldBox(Sc.field(o.coll, k))).join('')).join('') + '</form>';
    const form = $('form', root);
    bindMoney(form);
    UI.bindRefPick(form);
    form.addEventListener('input', () => { dirty = true; });
    form.addEventListener('change', () => { dirty = true; });
    form.addEventListener('submit', x => { x.preventDefault(); save(); });

    /* --- bảng con --- */
    const renderRows = f => {
      const box = $('[data-rows="' + f.k + '"]', form), rows = w[f.k] || (w[f.k] = []);
      box.innerHTML = '<div class="rows"><table><thead><tr>' + f.cols.map(c => '<th>' + e(c.label) + (c.required ? ' *' : '') + '</th>').join('') + '<th></th></tr></thead><tbody>' +
        (rows.length ? rows.map((r, i) => '<tr>' + f.cols.map(c => '<td>' + inputHtml(c, r[c.k] === undefined && c.def !== undefined ? (r[c.k] = c.def) : r[c.k], 'r_' + f.k + '_' + i + '_' + c.k, true).replace('data-k="' + c.k + '"', 'data-rk="' + c.k + '" data-ri="' + i + '" aria-label="' + e(c.label) + ' dòng ' + (i + 1) + '"') + '</td>').join('') + '<td class="x"><button type="button" class="btn icon" data-rdel="' + i + '" aria-label="Xóa dòng ' + (i + 1) + '">' + ic('trash', 16) + '</button></td></tr>').join('')
          : '<tr><td colspan="' + (f.cols.length + 1) + '" class="muted small" style="padding:10px">Chưa có dòng nào.</td></tr>') +
        '</tbody></table></div><button type="button" class="btn sm" data-radd style="margin-top:6px">' + ic('plus', 15) + 'Thêm dòng</button>';
      $('[data-radd]', box).onclick = () => { rows.push({}); dirty = true; renderRows(f); const ins = $$('tbody tr:last-child input,tbody tr:last-child select', box); if (ins[0]) ins[0].focus(); };
      $$('[data-rdel]', box).forEach(b => b.onclick = () => { rows.splice(+b.dataset.rdel, 1); dirty = true; renderRows(f); });
      $$('[data-rk]', box).forEach(el => {
        const cf = f.cols.find(c => c.k === el.dataset.rk);
        const h = () => { const v = readInput(cf, el); rows[+el.dataset.ri][cf.k] = (typeof v === 'number' && isNaN(v)) ? el.value : v; };
        el.addEventListener('input', h); el.addEventListener('change', h);
      });
    };
    /* --- chọn nhiều bản ghi --- */
    const renderRefs = f => {
      const box = $('[data-refs="' + f.k + '"]', form), ids = w[f.k] || (w[f.k] = []);
      const opts = refOptions(f, ids).filter(op => !ids.includes(op[0]));
      box.innerHTML = '<div class="checks">' + ids.map(id => '<span class="check" style="cursor:default">' + e(Sc.refName(f.ref, id) || '(đã xóa)') + ' <button type="button" class="btn icon" style="width:20px;height:20px" data-unref="' + e(id) + '" aria-label="Bỏ chọn">' + ic('x', 13) + '</button></span>').join('') +
        '<select class="sel" style="width:auto;max-width:100%;height:30px" aria-label="Thêm ' + e(f.label) + '"><option value="">+ Thêm…</option>' + opts.map(op => '<option value="' + e(op[0]) + '">' + e(op[1]) + '</option>').join('') + '</select></div>';
      $('select', box).onchange = x => { if (x.target.value) { ids.push(x.target.value); dirty = true; renderRefs(f); } };
      $$('[data-unref]', box).forEach(b => b.onclick = () => { ids.splice(ids.indexOf(b.dataset.unref), 1); dirty = true; renderRefs(f); });
    };
    /* --- tệp đính kèm --- */
    const renderFiles = f => {
      const box = $('[data-files="' + f.k + '"]', form), list = w[f.k] || (w[f.k] = []), HS = A.hoSo, dm = HS ? HS.danhMuc(o.coll) : [];
      const chonLoai = (a, i) => dm.length ? '<select class="inp sm" data-floai="' + i + '" aria-label="Loại hồ sơ" style="max-width:220px"><option value="">— loại hồ sơ —</option>' + dm.map(x => '<option value="' + e(x.ma) + '"' + (a.loai === x.ma ? ' selected' : '') + '>' + e(x.ten) + '</option>').join('') + '</select>' : '';
      box.innerHTML = '<div class="files">' + list.map((a, i) => '<div class="file">' + ic(a.url ? 'link' : 'clip', 16) + '<span class="nm">' + e(a.ten) + '</span>' + (a.size ? '<span class="muted small">' + U.fileSize(a.size) + '</span>' : '') + (!a.url && HS ? '<span class="small ' + (a.driveId ? 'muted' : 'soft') + '" title="' + (a.driveId ? 'Đã lưu trên Google Drive: máy khác mở được' : 'Chỉ có trên máy này; tự đẩy lên Google Drive khi kết nối máy chủ') + '">' + (a.driveId ? 'Drive' : 'chưa lên Drive') + '</span>' : '') + chonLoai(a, i) + '<button type="button" class="btn icon" data-fdel="' + i + '" aria-label="Gỡ tệp">' + ic('x', 15) + '</button></div>').join('') + '</div>' +
        '<div class="gap" style="margin-top:6px"><label class="btn sm">' + ic('clip', 15) + 'Đính kèm tệp<input type="file" multiple class="sr"></label><button type="button" class="btn sm" data-flink>' + ic('link', 15) + 'Thêm liên kết</button><span class="help">' + (HS && HS.coMayChu() ? 'Tệp lưu trên máy này và Google Drive (máy khác mở được), tối đa 15 MB mỗi tệp.' : 'Tệp lưu trong trình duyệt này, tối đa 15 MB mỗi tệp.') + '</span></div>' + (HS ? HS.bangKiem(o.coll, list) : '');
      $('input[type=file]', box).onchange = async x => {
        for (const file of x.target.files) {
          if (file.size > 15 * 1048576) { UI.toast('Tệp "' + file.name + '" lớn hơn 15 MB. Hãy dùng liên kết thay vì đính kèm.', 'bad'); continue; }
          try {
            const a = await S.addFile(file); if (HS) a.loai = HS.doanLoai(o.coll, file.name);
            list.push(a); dirty = true; renderFiles(f);
            if (HS) { const id = await HS.dayTep(file, o.coll, (o.rec || {}).id); if (id) { a.driveId = id; renderFiles(f); } }
          } catch (er) { UI.fail(er); }
        }
        renderFiles(f);
      };
      $$('[data-floai]', box).forEach(s => s.onchange = () => { const a = list[+s.dataset.floai]; if (s.value) a.loai = s.value; else delete a.loai; dirty = true; renderFiles(f); });
      $('[data-flink]', box).onclick = () => {
        const m = UI.modal({
          title: 'Thêm liên kết tài liệu', size: 'sm', body: '<div class="fld"><label for="lk_t">Tên hiển thị</label><input class="inp" id="lk_t"></div><div class="fld mt"><label for="lk_u">Đường dẫn (iOffice, Google Drive, thư mục dùng chung…)</label><input class="inp" id="lk_u" placeholder="https://…"></div>',
          buttons: [{ label: 'Hủy', on: a => a.close() }, { label: 'Thêm liên kết', cls: 'primary', on: a => { const u = $('#lk_u', a.body).value.trim(), t = $('#lk_t', a.body).value.trim(); if (!u) { UI.toast('Chưa nhập đường dẫn.', 'bad'); return; } list.push({ url: u, ten: t || u }); dirty = true; a.close(); renderFiles(f); } }]
        });
      };
      $$('[data-fdel]', box).forEach(b => b.onclick = () => { list.splice(+b.dataset.fdel, 1); dirty = true; renderFiles(f); });
    };
    const shown = secs.flatMap(s => s.keys).filter(k => !hide.has(k)).map(k => Sc.field(o.coll, k));
    shown.forEach(f => { if (f.type === 'rows') renderRows(f); if (f.type === 'refs') renderRefs(f); if (f.type === 'files') renderFiles(f); });
    if (sc.afterRender) sc.afterRender(form, w);
    if (A.lienKetForm) A.lienKetForm(o.coll, form, o.rec || {});
    if (o.afterRender) o.afterRender(form, w);

    function collect() {
      const r = Object.assign({}, w, o.lock || {}); const bad = [];
      shown.forEach(f => {
        if (['rows', 'refs', 'files'].includes(f.type)) return;
        const el = $('[data-k="' + f.k + '"]', form); if (!el) return;
        const v = readInput(f, el);
        if (typeof v === 'number' && isNaN(v)) { bad.push('"' + f.label + '" phải là số.'); r[f.k] = ''; } else r[f.k] = v;
      });
      shown.filter(f => f.type === 'rows').forEach(f => { r[f.k] = (r[f.k] || []).filter(row => f.cols.some(c => row[c.k] !== undefined && row[c.k] !== '' && row[c.k] !== null && !(c.def !== undefined && row[c.k] === c.def))); });
      return { r, bad };
    }
    async function save(skipWarn) {
      const { r, bad } = collect();
      if (sc.autoMa && !r.ma) r.ma = Sc.nextMa(o.coll);
      const chk = Sc.check(o.coll, r); const errs = bad.concat(chk.errors);
      const box = $('.errbox', form);
      $$('.fld.err', form).forEach(x => x.classList.remove('err'));
      if (errs.length) {
        box.classList.remove('hide'); box.innerHTML = '<b>Chưa lưu được. Cần sửa:</b><ul>' + errs.map(x => '<li>' + e(x) + '</li>').join('') + '</ul>';
        sc.fields.forEach(f => { if (errs.some(x => x.includes('"' + f.label + '"'))) { const fl = $('[data-fld="' + f.k + '"]', form); if (fl) fl.classList.add('err'); } });
        box.scrollIntoView({ block: 'nearest' }); return;
      }
      box.classList.add('hide');
      if (chk.warnings.length && !skipWarn) {
        const ok = await UI.confirm({ title: 'Kiểm tra lại trước khi lưu', msg: chk.warnings.map(x => '• ' + x).join('\n') + '\n\nVẫn lưu?', ok: 'Vẫn lưu', cancel: 'Quay lại sửa' });
        if (!ok) return;
      }
      if (sc.normalize) sc.normalize(r);
      try {
        const saved = await S.save(o.coll, r);
        dirty = false; modal.close(true);
        UI.toast(isNew ? 'Đã thêm ' + sc.label.toLowerCase() + '.' : 'Đã lưu thay đổi.', 'ok');
        if (o.onSaved) o.onSaved(saved);
      } catch (er) { UI.fail(er); }
    }
    const modal = UI.modal({
      title: o.title || ((isNew ? 'Thêm ' : 'Sửa ') + sc.label.toLowerCase()), sub: o.sub, size: o.size || (sc.fields.length > 14 ? 'lg' : ''), body: root,
      beforeClose: () => !dirty || window.confirm('Dữ liệu đang nhập chưa được lưu. Đóng và bỏ thay đổi?'),
      buttons: [{ label: 'Hủy', on: a => a.close() }, { label: isNew ? 'Thêm' : 'Lưu thay đổi', cls: 'primary', icon: 'check', on: () => save() }]
    });
    return modal;
  };

  /* ============================================================
     XEM CHI TIẾT sinh từ khai báo trường
     ============================================================ */
  UI.valueHtml = (f, v, rec) => {
    if (f.type === 'rows') {
      if (!(v || []).length) return '';
      return '<div class="rows"><table><thead><tr>' + f.cols.map(c => '<th>' + e(c.label) + '</th>').join('') + '</tr></thead><tbody>' + v.map(r => '<tr>' + f.cols.map(c => '<td class="' + (c.type === 'money' ? 'num' : '') + '">' + e(Sc.text(c, r[c.k])) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    }
    if (f.type === 'files') return (v || []).map((a, i) => a.url ? '<a class="file" href="' + e(/^https?:\/\//i.test(a.url) ? a.url : '#') + '" target="_blank" rel="noopener">' + ic('link', 16) + '<span class="nm">' + e(a.ten) + '</span></a>' : '<button type="button" class="file" data-openfile="' + i + '" data-fk="' + f.k + '" style="cursor:pointer;width:100%;text-align:left">' + ic('clip', 16) + '<span class="nm">' + e(a.ten) + '</span><span class="muted small">' + U.fileSize(a.size || 0) + '</span>' + ic('download', 15) + '</button>').join('');
    if (f.type === 'ref' && v) { const n = Sc.refName(f.ref, v); return n ? (f.ref === 'canbo' || f.ref === 'donvi' ? e(n) : '<a href="#" data-open="' + f.ref + ':' + e(v) + '">' + e(n) + '</a>') : '<span class="muted">(bản ghi đã xóa)</span>'; }
    if (f.type === 'refs') return (v || []).map(id => { const n = Sc.refName(f.ref, id); return n ? (f.ref === 'canbo' ? '<span class="tag">' + e(n) + '</span>' : '<div><a href="#" data-open="' + f.ref + ':' + e(id) + '">' + e(n) + '</a></div>') : ''; }).join(' ');
    return e(Sc.text(f, v));
  };
  // them: [{ sau: khóa trường, nhan, html }] — dòng bổ sung (không phải trường dữ liệu) chèn sau trường tương ứng
  UI.dl = (coll, rec, keys, them) => {
    const sc = Sc.C[coll], ds = them || [];
    const rows = (keys || sc.fields.map(f => f.k)).map(k => { const f = Sc.field(coll, k), h = UI.valueHtml(f, rec[k], rec); return (h ? '<dt>' + e(f.label) + '</dt><dd>' + h + '</dd>' : '') + ds.filter(x => x.sau === k && x.html).map(x => '<dt>' + e(x.nhan) + '</dt><dd>' + x.html + '</dd>').join(''); }).join('');
    return '<dl class="dl">' + rows + '</dl>';
  };
  UI.histHtml = (coll, id) => {
    const hs = S.all('lichsu').filter(h => h.coll === coll && h.recId === id).sort((a, b) => a.time < b.time ? 1 : -1);
    if (!hs.length) return '<p class="muted small">Chưa có lịch sử chỉnh sửa.</p>';
    return '<div class="tl">' + hs.map(h => '<div class="tl-i ' + (h.action === 'Thêm' ? 'hoanthanh' : 'dang') + '"><div class="tt">' + e(h.action) + ' — ' + e(h.user) + '</div><div class="dd">' + U.fmtDateTime(h.time) + '</div>' + (h.changes || []).map(c => '<div class="small"><b>' + e(c.label) + ':</b> <span class="muted">' + (e(c.cu) || '(trống)') + '</span> → ' + (e(c.moi) || '(trống)') + '</div>').join('') + '</div>').join('') + '</div>';
  };
  UI.bindDetail = (root, coll, rec) => {
    UI.on(root, 'click', '[data-open]', (t, x) => { x.preventDefault(); const [c, id] = t.dataset.open.split(':'); A.open(c, id); });
    UI.on(root, 'click', '[data-openfile]', async t => {
      try { const f = await S.openFile(rec[t.dataset.fk][+t.dataset.openfile]); UI.download(f.blob, f.name); } catch (er) { UI.fail(er); }
    });
  };
  UI.removeRec = async (coll, rec, after) => {
    const sc = Sc.C[coll]; let extra = '';
    if (coll === 'duan') { const n = S.all('von').filter(v => v.duAnId === rec.id).length + S.all('goithau').filter(g => g.duAnId === rec.id).length; if (n) extra = '\n\nLưu ý: có ' + n + ' kế hoạch vốn, gói thầu đang gắn với dự án này; các bản ghi đó được giữ lại nhưng mất liên kết.'; }
    if (coll === 'canbo') { const n = S.all('nhiemvu').filter(t => t.chuTriId === rec.id && t.trangThai !== 'hoanthanh').length; if (n) extra = '\n\nLưu ý: cán bộ này đang chủ trì ' + n + ' nhiệm vụ chưa hoàn thành. Nên chuyển sang trạng thái "Nghỉ, chuyển công tác" thay vì xóa.'; }
    if (coll === 'ngansach') { const n = S.all('ngansach').filter(x => x.parentId === rec.id).length; if (n) extra = '\n\nLưu ý: dòng này có ' + n + ' dòng con; các dòng con sẽ chuyển lên cấp trên.'; }
    const ok = await UI.confirm({ title: 'Xóa ' + sc.label.toLowerCase() + '?', msg: '"' + U.trunc(sc.title(rec), 160) + '"\n\nThao tác được ghi vào nhật ký. Muốn lấy lại phải khôi phục từ bản sao lưu.' + extra, ok: 'Xóa', danger: true });
    if (!ok) return false;
    try {
      if (coll === 'ngansach') await S.saveMany(S.all('ngansach').filter(x => x.parentId === rec.id).map(x => ({ c: 'ngansach', rec: Object.assign({}, x, { parentId: rec.parentId || '' }) })), { silent: true });
      await S.remove(coll, rec.id); UI.toast('Đã xóa.', 'ok'); if (after) after(); return true;
    } catch (er) { UI.fail(er); return false; }
  };
  /* o: {coll, id, head(html), keys, extraTabs:[{t, html(rec)}], actions:[{label,icon,on}], formOpts} */
  UI.detail = o => {
    const sc = Sc.C[o.coll], rec = S.get(o.coll, o.id);
    if (!rec) { UI.toast('Bản ghi không còn tồn tại.', 'bad'); return; }
    const tabs = [{ t: 'Thông tin', html: () => (A.extNote ? A.extNote(rec) : '') + (o.head ? o.head(rec) : '') + UI.dl(o.coll, rec, o.keys, o.dlThem ? o.dlThem(rec) : null) }].concat(o.extraTabs || []).concat([{ t: 'Lịch sử cập nhật', html: () => UI.histHtml(o.coll, rec.id) }]);
    const body = document.createElement('div');
    const show = i => {
      body.innerHTML = '<div class="tabs" role="tablist">' + tabs.map((t, j) => '<button role="tab" aria-selected="' + (i === j) + '" class="' + (i === j ? 'on' : '') + '" data-tab="' + j + '">' + e(t.t) + '</button>').join('') + '</div><div>' + tabs[i].html(rec) + '</div>';
      $$('[data-tab]', body).forEach(b => b.onclick = () => show(+b.dataset.tab));
      if (tabs[i].bind) tabs[i].bind(body, rec, m);
    };
    const reopen = () => { m.close(true); UI.detail(o); };
    const m = UI.modal({
      title: sc.title(rec), sub: sc.label + (rec.ma ? ' · ' + rec.ma : '') + ' · cập nhật ' + U.fmtDateTime(rec.updatedAt) + ' bởi ' + (rec.updatedBy || '—'), size: o.size || 'lg', body, noFocus: true,
      buttons: [{ label: 'Xóa', cls: 'ghost xoa', icon: 'trash', on: async a => { if (await UI.removeRec(o.coll, rec)) a.close(true); } }, 'sp']
        .concat((o.actions || []).map(x => ({ label: x.label, icon: x.icon, cls: x.cls, on: a => x.on(rec, a, reopen) })))
        .concat([{ label: 'Sửa', cls: 'primary', icon: 'edit', on: a => { a.close(true); UI.form(Object.assign({ coll: o.coll, rec, onSaved: () => UI.detail(o) }, o.formOpts || {})); } }])
    });
    UI.bindDetail(body, o.coll, rec);
    show(o.tab || 0);
    return m;
  };

  /* ============================================================
     BẢNG: sắp xếp, phân trang
     ============================================================ */
  // cfg: {cols:[{k,label,html(r),val(r),cls,noSort}], rows, onRow(r), page:25, sort:{k,dir}, state, foot(html), rowCls(r)}
  UI.table = (box, cfg) => {
    const st = cfg.state || (cfg.state = {}); st.page = st.page || 0; st.size = st.size || cfg.page || 25;
    if (!st.sort && cfg.sort) st.sort = cfg.sort;
    const draw = () => {
      let rows = cfg.rows.slice();
      if (st.sort) { const c = cfg.cols.find(x => x.k === st.sort.k); if (c) { const val = c.val || (r => r[c.k]); rows.sort((a, b) => { const x = val(a), y = val(b); const ex = x === '' || x === null || x === undefined, ey = y === '' || y === null || y === undefined; if (ex || ey) return ex && ey ? 0 : ex ? 1 : -1; return U.cmp(x, y) * st.sort.dir; }); } }
      const G = cfg.group, nhom = G ? (() => { const m = new Map(); rows.forEach(r => { const k = G.key(r) || ''; (m.get(k) || m.set(k, []).get(k)).push(r); }); const ks = Array.from(m.keys()); if (G.order) ks.sort((a, b) => G.order(a, b, m.get(a), m.get(b))); return ks.map(k => [k, m.get(k)]); })() : null;
      const pages = G ? 1 : Math.max(1, Math.ceil(rows.length / st.size)); if (st.page >= pages) st.page = pages - 1;
      const view = G ? rows : rows.slice(st.page * st.size, st.page * st.size + st.size);
      const dongTr = r => '<tr class="' + (cfg.onRow ? 'click ' : '') + (cfg.rowCls ? cfg.rowCls(r) : '') + '" data-id="' + e(r.id || '') + '"' + (cfg.onRow ? ' tabindex="0"' : '') + '>' + cfg.cols.map(c => '<td class="' + (c.cls || '') + '">' + (c.html ? c.html(r) : e(r[c.k] === undefined || r[c.k] === null ? '' : r[c.k])) + '</td>').join('') + '</tr>';
      st.dong = st.dong || {};
      box.innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + cfg.cols.map(c => '<th scope="col" class="' + (c.noSort ? '' : 'sort ') + (c.cls || '') + '" ' + (c.noSort ? '' : 'data-sort="' + c.k + '" tabindex="0" aria-sort="' + (st.sort && st.sort.k === c.k ? (st.sort.dir > 0 ? 'ascending' : 'descending') : 'none') + '"') + '>' + e(c.label) + (st.sort && st.sort.k === c.k ? '<span class="ar">' + (st.sort.dir > 0 ? '▲' : '▼') + '</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' +
        (G ? nhom.map(([k, rs], gi) => { const dong = st.dong[k] !== undefined ? st.dong[k] : !!(G.dongMacDinh && G.dongMacDinh(k, rs)); return '<tr class="tbl-grp' + (dong ? ' dong' : '') + '" data-grp="' + gi + '"><td colspan="' + cfg.cols.length + '"><div class="grp-row"><button type="button" class="grp-tg" aria-expanded="' + !dong + '" aria-label="' + (dong ? 'Mở' : 'Thu gọn') + ' nhóm">' + ic('chevR', 15) + '</button><div class="grp-c">' + G.head(k, rs) + '</div></div></td></tr>' + (dong ? '' : rs.map(dongTr).join('')); }).join('') : view.map(dongTr).join('')) +
        '</tbody>' + (cfg.foot ? '<tfoot>' + cfg.foot(rows) + '</tfoot>' : '') + '</table></div>' +
        '<div class="pager"><span>' + (G ? nhom.length + ' nhóm · ' + rows.length + ' dòng' + (nhom.length > 1 ? ' · <button type="button" class="btn sm ghost" data-grp-all="1">Mở hết</button><button type="button" class="btn sm ghost" data-grp-all="0">Thu gọn hết</button>' : '') : (rows.length ? (st.page * st.size + 1) + '–' + Math.min(rows.length, (st.page + 1) * st.size) + ' / ' : '') + rows.length + ' dòng') + '</span><span class="sp"></span>' +
        (pages > 1 ? '<button class="btn sm" data-pg="-1"' + (st.page === 0 ? ' disabled' : '') + '>' + ic('chevL', 14) + 'Trước</button><span>Trang ' + (st.page + 1) + '/' + pages + '</span><button class="btn sm" data-pg="1"' + (st.page >= pages - 1 ? ' disabled' : '') + '>Sau' + ic('chevR', 14) + '</button>' : '') +
        '<select class="sel" style="width:auto;height:30px" aria-label="Số dòng mỗi trang">' + [25, 50, 100, 500].map(n => '<option' + (n === st.size ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div>';
      $$('[data-sort]', box).forEach(th => { const go = () => { const k = th.dataset.sort; st.sort = st.sort && st.sort.k === k ? { k, dir: -st.sort.dir } : { k, dir: 1 }; draw(); }; th.onclick = go; th.onkeydown = x => { if (x.key === 'Enter') go(); }; });
      $$('[data-pg]', box).forEach(b => b.onclick = () => { st.page += +b.dataset.pg; draw(); });
      if (G) $$('tr[data-grp]', box).forEach(tr => tr.onclick = x => { if (x.target.closest('a,input,select,[data-grp-act]')) return; const k = nhom[+tr.dataset.grp][0]; st.dong[k] = !tr.classList.contains('dong'); draw(); });
      if (G && G.after) G.after(box, nhom);
      $('.pager select', box).onchange = x => { st.size = +x.target.value; st.page = 0; draw(); };
      $$('[data-grp-all]', box).forEach(b => b.onclick = () => { const mo = b.dataset.grpAll === '1'; nhom.forEach(([k]) => { st.dong[k] = !mo; }); draw(); });
      if (G) $('.pager select', box).classList.add('hide');
      if (cfg.onRow) $$('tbody tr:not(.tbl-grp)', box).forEach(tr => { const go = x => { if (x.target.closest('button,a,input,select')) return; const r = cfg.rows.find(q => q.id === tr.dataset.id); if (r) cfg.onRow(r); }; tr.onclick = go; tr.onkeydown = x => { if (x.key === 'Enter') go(x); }; });
      if (cfg.after) cfg.after(box, view);
    };
    draw(); return { draw };
  };

  /* ============================================================
     MÀN HÌNH DANH SÁCH chung (tìm, lọc, thêm, nhập/xuất Excel)
     ============================================================ */
  A.vs = {};  // trạng thái từng màn hình (giữ khi chuyển trang)
  // Chọn nhanh khoảng thời gian: [mã, nhãn, hôm nay (ISO) → [từ, đến]]
  const p2 = n => String(n).padStart(2, '0'), cuoiThang = (y, m) => y + '-' + p2(m) + '-' + p2(new Date(y, m, 0).getDate());
  const DR_NHANH = [
    ['thang', 'Tháng này', t => { const y = +t.slice(0, 4), m = +t.slice(5, 7); return [y + '-' + p2(m) + '-01', cuoiThang(y, m)]; }],
    ['quy', 'Quý này', t => { const y = +t.slice(0, 4), q = Math.floor((+t.slice(5, 7) - 1) / 3); return [y + '-' + p2(q * 3 + 1) + '-01', cuoiThang(y, q * 3 + 3)]; }],
    ['6t', '6 tháng đầu năm', t => [t.slice(0, 4) + '-01-01', t.slice(0, 4) + '-06-30']],
    ['nam', 'Năm nay', t => [t.slice(0, 4) + '-01-01', t.slice(0, 4) + '-12-31']],
    ['namtr', 'Năm trước', t => { const y = +t.slice(0, 4) - 1; return [y + '-01-01', y + '-12-31']; }],
    ['den', 'Đến hôm nay', t => ['', t]],
    ['30n', '30 ngày tới', t => { const d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() + 30); return [t, U.toISO(d)]; }]];
  /* cfg: {key, coll, rows(), cols, filters:[{k,label,opts():[[v,l]],test(r,v)}], searchText(r), onRow, add:true|fn, addLabel, excel:true, sort, extra:[html], empty:{t,p}, top(html), foot} */
  UI.listView = (root, cfg) => {
    const st = A.vs[cfg.key] || (A.vs[cfg.key] = { q: '', f: {}, tbl: {} });
    if (cfg.preset) { st.f = Object.assign({}, cfg.preset); st.q = ''; st.tbl.page = 0; }
    const sc = Sc.C[cfg.coll];
    // Lọc thời gian: mặc định theo mọi trường ngày của bản ghi; cfg.dateRange: false để tắt
    if (cfg.dateRange === undefined) { const ds = sc.fields.filter(f => f.type === 'date').map(f => ({ k: f.k, label: f.label, val: r => r[f.k] })); cfg = Object.assign({}, cfg, { dateRange: ds.length ? ds : false }); }
    if (st.d && cfg.dateRange && !cfg.dateRange.some(d => d.k === st.d.k)) st.d.k = cfg.dateRange[0].k;
    // Lọc khoảng tiền: mặc định theo mọi trường tiền; cfg.moneyRange: false để tắt
    if (cfg.moneyRange === undefined) { const ms = sc.fields.filter(f => f.type === 'money').map(f => ({ k: f.k, label: f.label.replace(/\s*\(đồng\)/, ''), val: r => U.num(r[f.k]) })); cfg = Object.assign({}, cfg, { moneyRange: ms.length ? ms : false }); }
    if (cfg.moneyRange && (!st.m || !cfg.moneyRange.some(x => x.k === st.m.k))) st.m = { k: cfg.moneyRange[0].k, tu: '', den: '' };
    const cfg0 = cfg, mauAll = () => (S.cfg.mauLoc || {}), mau = () => mauAll()[cfg.key] || [];
    const soTien = v => { const n = U.parseNum(v); return n === null || n === '' || isNaN(n) ? '' : +n; };
    root.innerHTML = (cfg.top || '') + '<div class="toolbar"><div class="search">' + ic('search', 16) + '<input class="inp" type="search" placeholder="Tìm trong danh sách…" value="' + e(st.q) + '" aria-label="Tìm trong danh sách"></div><div class="small muted tim-gy" data-timgy></div>' +
      (cfg.filters || []).map(f => '<select class="sel" data-f="' + f.k + '" aria-label="' + e(f.label) + '"><option value="">' + e(f.label) + ': tất cả</option>' + f.opts().map(o => '<option value="' + e(o[0]) + '"' + (st.f[f.k] === o[0] ? ' selected' : '') + '>' + e(o[1]) + '</option>').join('') + '</select>').join('') +
      (cfg.groups ? '<select class="sel" data-grpby aria-label="Nhóm theo"><option value="">Không nhóm</option>' + cfg.groups.map(g => '<option value="' + g.k + '"' + ((st.g === undefined ? cfg.groupDefault : st.g) === g.k ? ' selected' : '') + '>Nhóm theo: ' + e(g.label) + '</option>').join('') + '</select>' : '') +
      '<button class="btn sm ghost" data-clear>Bỏ lọc</button>' +
      (mau().length ? '<select class="sel" data-mau aria-label="Bộ lọc đã lưu"><option value="">Bộ lọc đã lưu…</option>' + mau().map((x, i) => '<option value="' + i + '"' + (st.mau === x.ten ? ' selected' : '') + '>' + e(x.ten) + '</option>').join('') + '</select>' : '') +
      '<button class="btn sm ghost" data-luumau title="Lưu điều kiện lọc hiện tại để dùng lại">' + ic('plus', 14) + 'Lưu bộ lọc</button>' +
      (st.mau && mau().some(x => x.ten === st.mau) ? '<button class="btn sm ghost" data-xoamau title="Xóa bộ lọc đã lưu đang chọn">' + ic('trash', 14) + 'Xóa bộ lọc đã lưu</button>' : '') +
      '<span class="sp"></span>' + (cfg.extra || []).join('') +
      (cfg.excel !== false ? '<button class="btn" data-xls title="Xuất danh sách đang lọc ra Excel">' + ic('download', 16) + 'Xuất Excel</button><button class="btn" data-imp title="Nhập từ tệp Excel theo mẫu">' + ic('upload', 16) + 'Nhập Excel</button>' : '') +
      (cfg.add !== false ? '<button class="btn primary" data-add>' + ic('plus', 16) + e(cfg.addLabel || 'Thêm ' + sc.label.toLowerCase()) + '</button>' : '') + '</div>' +
      (cfg.dateRange || cfg.moneyRange ? '<div class="toolbar" data-drange>' : '') +
      (cfg.dateRange ? '<select class="sel" data-dk aria-label="Lọc thời gian theo">' + cfg.dateRange.map(d => '<option value="' + d.k + '"' + (st.d && st.d.k === d.k ? ' selected' : '') + '>Thời gian theo: ' + e(d.label) + '</option>').join('') + '</select>' +
        '<select class="sel" data-dp aria-label="Chọn nhanh khoảng thời gian"><option value="">Khoảng: tự chọn</option>' + DR_NHANH.map(p => '<option value="' + p[0] + '">' + p[1] + '</option>').join('') + '</select>' +
        '<label class="muted" for="dr_tu_' + cfg.key + '">Từ ngày</label><input class="inp" type="date" id="dr_tu_' + cfg.key + '" data-dtu value="' + e((st.d && st.d.tu) || '') + '" min="1990-01-01" max="2100-12-31">' +
        '<label class="muted" for="dr_den_' + cfg.key + '">đến ngày</label><input class="inp" type="date" id="dr_den_' + cfg.key + '" data-dden value="' + e((st.d && st.d.den) || '') + '" min="1990-01-01" max="2100-12-31">' : '') +
      (cfg.moneyRange ? '<select class="sel" data-mk aria-label="Lọc số tiền theo">' + cfg.moneyRange.map(x => '<option value="' + x.k + '"' + (st.m.k === x.k ? ' selected' : '') + '>Số tiền theo: ' + e(x.label) + '</option>').join('') + '</select>' +
        '<input class="inp" data-mtu inputmode="numeric" style="width:150px" placeholder="từ (đồng)" aria-label="Số tiền từ" value="' + e(st.m.tu === '' ? '' : U.fmtMoney(st.m.tu)) + '">' +
        '<input class="inp" data-mden inputmode="numeric" style="width:150px" placeholder="đến (đồng)" aria-label="Số tiền đến" value="' + e(st.m.den === '' ? '' : U.fmtMoney(st.m.den)) + '">' : '') +
      (cfg.dateRange || cfg.moneyRange ? '</div>' : '') +
      '<div data-body></div>';
    const body = $('[data-body]', root);
    const text = cfg.searchText || (r => sc.fields.filter(f => ['text', 'textarea', 'select', 'ref', 'refs'].includes(f.type)).map(f => Sc.text(f, r[f.k])).join(' '));
    let current = [];
    if (cfg.dateRange && !st.d) st.d = { k: cfg.dateRange[0].k, tu: '', den: '' };
    const dField = () => cfg.dateRange && (cfg.dateRange.find(d => d.k === st.d.k) || cfg.dateRange[0]);
    const mField = () => cfg.moneyRange && (cfg.moneyRange.find(x => x.k === st.m.k) || cfg.moneyRange[0]);
    // Mô tả điều kiện lọc đang áp dụng (ghi lên tệp Excel xuất ra)
    const moTaLoc = () => {
      const p = (cfg.filters || []).filter(f => st.f[f.k]).map(f => { const o = f.opts().find(q => q[0] === st.f[f.k]); return f.label + ': ' + (o ? o[1] : st.f[f.k]); });
      if (st.d && (st.d.tu || st.d.den)) p.push(dField().label + (st.d.tu ? ' từ ' + U.fmtDate(st.d.tu) : '') + (st.d.den ? ' đến ' + U.fmtDate(st.d.den) : ''));
      if (st.m && (st.m.tu !== '' || st.m.den !== '')) p.push(mField().label + (st.m.tu !== '' ? ' từ ' + U.fmtMoney(st.m.tu) : '') + (st.m.den !== '' ? ' đến ' + U.fmtMoney(st.m.den) : '') + ' đồng');
      if (st.q) p.push('Từ khóa: "' + st.q + '"');
      return p.join('; ');
    };
    const draw = () => {
      const all = cfg.rows(), nq = U.norm(st.q), km = U.khop(st.q), df = dField(), dtu = st.d && st.d.tu, dden = st.d && st.d.den, mf = mField(), mtu = st.m ? st.m.tu : '', mden = st.m ? st.m.den : '';
      current = all.filter(r => {
        if (df && (dtu || dden)) { const v = df.val(r); if (!U.isISO(v) || (dtu && v < dtu) || (dden && v > dden)) return false; }
        if (mf && (mtu !== '' || mden !== '')) { const v = mf.val(r); if (!v || (mtu !== '' && v < mtu) || (mden !== '' && v > mden)) return false; }
        for (const f of (cfg.filters || [])) { const v = st.f[f.k]; if (v && !f.test(r, v)) return false; }
        if (km && !km.cum(text(r))) return false;
        return true;
      });
      // Không có dòng nào chứa nguyên cụm từ: tìm lại theo từng từ rời (như trước) và báo cho người dùng biết
      let tuRoi = false;
      if (km && km.nhieu && !current.length) { tuRoi = true; current = all.filter(r => { if (df && (dtu || dden)) { const v = df.val(r); if (!U.isISO(v) || (dtu && v < dtu) || (dden && v > dden)) return false; } if (mf && (mtu !== '' || mden !== '')) { const v = mf.val(r); if (!v || (mtu !== '' && v < mtu) || (mden !== '' && v > mden)) return false; } for (const f of (cfg.filters || [])) { const v = st.f[f.k]; if (v && !f.test(r, v)) return false; } return km.tu(text(r)); }); }
      const gy = $('[data-timgy]', root); if (gy) gy.innerHTML = km && km.nhieu ? (tuRoi ? 'Không có dòng chứa liền cụm "' + e(km.tuKhoa) + '" — đang hiện các dòng có đủ các từ (không liền nhau).' : 'Tìm theo cụm từ liền nhau "' + e(km.tuKhoa) + '". Đặt trong ngoặc kép để khớp nguyên văn.') : '';
      const filtered = !!(nq || Object.values(st.f).some(Boolean) || dtu || dden || mtu !== '' || mden !== '');
      $('[data-clear]', root).classList.toggle('hide', !filtered); $('[data-luumau]', root).classList.toggle('hide', !filtered);
      if (!all.length) { body.innerHTML = '<div class="card">' + UI.empty((cfg.empty && cfg.empty.t) || 'Chưa có dữ liệu', (cfg.empty && cfg.empty.p) || 'Bấm "Thêm" để nhập bản ghi đầu tiên, hoặc "Nhập Excel" để đưa dữ liệu có sẵn vào.') + '</div>'; return; }
      if (!current.length) { body.innerHTML = '<div class="card">' + UI.empty('Không có dòng nào khớp điều kiện lọc', 'Thử bỏ bớt điều kiện hoặc từ khóa tìm kiếm.', '<button class="btn" data-clear2>Bỏ lọc</button>') + '</div>'; $('[data-clear2]', body).onclick = clear; return; }
      const gk = st.g === undefined ? cfg.groupDefault : st.g, grp = cfg.groups && gk ? cfg.groups.find(g => g.k === gk) : null;
      if (cfg.render) cfg.render(body, current); else UI.table(body, { cols: cfg.cols, rows: current, onRow: cfg.onRow, sort: cfg.sort, state: st.tbl, foot: cfg.foot, rowCls: cfg.rowCls, group: grp });
    };
    const clear = () => { st.q = ''; st.f = {}; $('.search input', root).value = ''; $$('[data-f]', root).forEach(s => s.value = ''); if (st.d) { st.d.tu = st.d.den = ''; $$('[data-dtu],[data-dden],[data-dp]', root).forEach(s => s.value = ''); } if (st.m) { st.m.tu = st.m.den = ''; $$('[data-mtu],[data-mden]', root).forEach(s => s.value = ''); } st.mau = ''; const ms = $('[data-mau]', root); if (ms) ms.value = ''; draw(); };
    $('.search input', root).addEventListener('input', U.debounce(x => { st.q = x.target.value; st.tbl.page = 0; draw(); }, 160));
    $$('[data-f]', root).forEach(s => s.onchange = () => { st.f[s.dataset.f] = s.value; st.tbl.page = 0; draw(); });
    $('[data-clear]', root).onclick = clear;
    const gsel = $('[data-grpby]', root); if (gsel) gsel.onchange = () => { st.g = gsel.value; draw(); };
    if (cfg.dateRange) {
      const dtu = $('[data-dtu]', root), dden = $('[data-dden]', root), dp = $('[data-dp]', root);
      $('[data-dk]', root).onchange = x => { st.d.k = x.target.value; st.tbl.page = 0; draw(); };
      dtu.onchange = () => { st.d.tu = U.isISO(dtu.value) ? dtu.value : ''; dp.value = ''; st.tbl.page = 0; draw(); };
      dden.onchange = () => { st.d.den = U.isISO(dden.value) ? dden.value : ''; dp.value = ''; st.tbl.page = 0; draw(); };
      dp.onchange = () => { const k = DR_NHANH.find(q => q[0] === dp.value); if (!k) return; const [tu, den] = k[2](U.today()); st.d.tu = dtu.value = tu; st.d.den = dden.value = den; st.tbl.page = 0; draw(); };
    }
    if (cfg.moneyRange) {
      const mtu = $('[data-mtu]', root), mden = $('[data-mden]', root);
      $('[data-mk]', root).onchange = x => { st.m.k = x.target.value; st.tbl.page = 0; draw(); };
      [[mtu, 'tu'], [mden, 'den']].forEach(([i, k]) => { i.onchange = () => { st.m[k] = soTien(i.value); i.value = st.m[k] === '' ? '' : U.fmtMoney(st.m[k]); st.tbl.page = 0; draw(); }; });
    }
    // Bộ lọc đã lưu (lưu trên máy này): áp lại toàn bộ điều kiện, vẽ lại thanh công cụ
    const veLai = () => UI.listView(root, Object.assign({}, cfg0, { preset: undefined }));
    const msel = $('[data-mau]', root);
    if (msel) msel.onchange = () => { const x = mau()[+msel.value]; if (!x) return; st.q = x.q || ''; st.f = Object.assign({}, x.f); st.d = x.d ? Object.assign({}, x.d) : st.d; st.m = x.m ? Object.assign({}, x.m) : st.m; st.mau = x.ten; st.tbl.page = 0; veLai(); };
    $('[data-luumau]', root).onclick = () => {
      const m = UI.modal({ title: 'Lưu bộ lọc', size: 'sm', body: '<div class="fld"><label for="ml_ten">Tên bộ lọc</label><input class="inp" id="ml_ten" value="' + e(st.mau || U.trunc(moTaLoc(), 60)) + '"><div class="help">' + e(moTaLoc()) + '</div></div>',
        buttons: [{ label: 'Hủy', on: a => a.close() }, { label: 'Lưu', cls: 'primary', on: async a => {
          const ten = $('#ml_ten', m.body).value.trim(); if (!ten) return UI.toast('Nhập tên bộ lọc.', 'warn');
          const ds = mau().filter(x => x.ten !== ten).concat([{ ten, q: st.q, f: Object.assign({}, st.f), d: st.d ? Object.assign({}, st.d) : null, m: st.m ? Object.assign({}, st.m) : null }]);
          await S.setCfg({ mauLoc: Object.assign({}, mauAll(), { [cfg.key]: ds }) }); st.mau = ten; a.close(true); UI.toast('Đã lưu bộ lọc "' + ten + '".', 'ok'); veLai();
        } }] });
    };
    const xm = $('[data-xoamau]', root);
    if (xm) xm.onclick = async () => { if (!await UI.confirm({ title: 'Xóa bộ lọc đã lưu', msg: 'Xóa bộ lọc "' + st.mau + '"? Danh sách không bị ảnh hưởng.', ok: 'Xóa', danger: true })) return; await S.setCfg({ mauLoc: Object.assign({}, mauAll(), { [cfg.key]: mau().filter(x => x.ten !== st.mau) }) }); st.mau = ''; veLai(); };
    const add = $('[data-add]', root); if (add) add.onclick = () => typeof cfg.add === 'function' ? cfg.add() : UI.form(Object.assign({ coll: cfg.coll }, cfg.formOpts || {}));
    const xls = $('[data-xls]', root); if (xls) xls.onclick = () => cfg.exportDlg ? cfg.exportDlg(current, moTaLoc()) : UI.xuatDlg(cfg.coll, current, moTaLoc(), cfg.xlsName);
    const imp = $('[data-imp]', root); if (imp) imp.onclick = () => UI.importColl(cfg.coll, cfg.importDefaults);
    draw();
    return { draw, rows: () => current };
  };

  /* ============================================================
     EXCEL
     ============================================================ */
  UI.xlsx = (name, sheets) => {
    const wb = XLSX.utils.book_new();
    sheets.forEach(s => { const ws = XLSX.utils.aoa_to_sheet(s.aoa); if (s.widths) ws['!cols'] = s.widths.map(w => ({ wch: w })); if (s.merges) ws['!merges'] = s.merges; if (s.fmt) Object.keys(ws).forEach(a => { if (a[0] !== '!' && ws[a].t === 'n') ws[a].z = s.fmt; }); XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31)); });
    XLSX.writeFile(wb, name);
  };
  /* Xuất bảng ra Word (.doc) làm phụ lục kèm văn bản: A4 ngang, Times New Roman 12.
     o: {ten (tên tệp), tieuDe, kemTheo (dòng "Kèm theo …"), moTa, head:[], rows:[[...] | {nhom:true, cells:[]} | {tong:true, cells:[]}], tien:[chỉ số cột số tiền]} */
  UI.xuatWord = o => {
    const td = (v, j, b) => '<td style="border:1px solid #000;padding:2pt 4pt;vertical-align:top;' + ((o.tien || []).includes(j) || j === 0 ? 'text-align:' + (j === 0 && !b ? 'center' : 'right') + ';' : '') + (b ? 'font-weight:bold;' : '') + '">' + (typeof v === 'number' && j > 0 ? U.fmtMoney(v) : e(v === undefined || v === null ? '' : v)) + '</td>';
    const tr = r => Array.isArray(r) ? '<tr>' + r.map((v, j) => td(v, j)).join('') + '</tr>' : '<tr' + (r.nhom ? ' style="background:#f2f2f2"' : '') + '>' + r.cells.map((v, j) => td(v, j, true)).join('') + '</tr>';
    const html = '<p style="text-align:center;font-weight:bold;font-size:13pt;margin:0">' + e(o.tieuDe) + '</p>' + (o.kemTheo ? '<p style="text-align:center;font-style:italic;margin:0">(' + e(o.kemTheo) + ')</p>' : '') + (o.moTa ? '<p style="text-align:center;margin:0 0 6pt">' + e(o.moTa) + '</p>' : '') +
      '<table style="border-collapse:collapse;width:100%;font-size:11pt"><thead><tr>' + o.head.map(h => '<th style="border:1px solid #000;padding:3pt;background:#f2f2f2">' + e(h) + '</th>').join('') + '</tr></thead><tbody>' + o.rows.map(tr).join('') + '</tbody></table>';
    UI.download(new Blob(['﻿<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + e(o.tieuDe) + '</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]--><style>@page Section1{size:29.7cm 21cm;mso-page-orientation:landscape;margin:2cm 1.5cm 1.5cm 2cm}div.Section1{page:Section1}body{font-family:"Times New Roman";font-size:12pt}</style></head><body><div class="Section1">' + html + '</div></body></html>'], { type: 'application/msword' }), o.ten + '-' + UI.stamp() + '.doc');
    UI.toast('Đã tải tệp Word.', 'ok');
  };
  const xField = f => f.type !== 'files';
  const xVal = (f, v) => {
    if (v === undefined || v === null || v === '') return '';
    if (f.type === 'money' || f.type === 'number' || f.type === 'percent' || f.type === 'year') return +v;
    if (f.type === 'rows') return (v || []).map(r => f.cols.map(c => Sc.text(c, r[c.k])).join(' | ')).join('\n');
    if (f.type === 'ref' && f.ref === 'canbo') { const c = S.get('canbo', v); return c ? c.hoTen : ''; }
    if (f.type === 'refs' && f.ref === 'canbo') return (v || []).map(id => { const c = S.get('canbo', id); return c ? c.hoTen : ''; }).filter(Boolean).join('; ');
    if (f.type === 'ref' && f.ref === 'donvi') { const c = S.get('donvi', v); return c ? c.ten : ''; }
    if (f.type === 'refs') return (v || []).map(id => Sc.refName(f.ref, id)).filter(Boolean).join('; ');
    return Sc.text(f, v);
  };
  UI.exportColl = (coll, rows, name) => {
    const sc = Sc.C[coll], fs = sc.fields.filter(xField);
    const aoa = [fs.map(f => f.label)].concat(rows.map(r => fs.map(f => xVal(f, r[f.k]))));
    UI.xlsx((name || U.norm(sc.label).replace(/[^a-z0-9]+/g, '-')) + '-' + UI.stamp() + '.xlsx', [{ name: 'Du lieu', aoa, widths: fs.map(f => ['textarea', 'rows'].includes(f.type) ? 46 : f.type === 'money' ? 18 : 22) }]);
    UI.toast('Đã xuất ' + rows.length + ' dòng ra Excel.', 'ok');
  };
  // Xuất danh sách đang lọc: chọn cột (trường), ghi điều kiện lọc, dòng tổng cộng các cột tiền
  UI.xuatDlg = (coll, rows, moTa, name) => {
    const sc = Sc.C[coll], fs = sc.fields.filter(xField), XV = A.vs.xuat || (A.vs.xuat = {});
    const macDinh = () => { const t = fs.filter(f => f.table).map(f => f.k); return t.length ? t : fs.slice(0, 8).map(f => f.k); };
    const chon0 = XV[coll] || macDinh();
    const m = UI.modal({
      title: 'Xuất ' + sc.label.toLowerCase() + ' ra Excel, Word', size: 'lg',
      body: '<p>Xuất <b>' + rows.length + '</b> dòng đang hiển thị' + (moTa ? ' — điều kiện lọc: <i>' + e(moTa) + '</i>' : ' (không lọc)') + '. Muốn xuất theo khoảng thời gian, tình trạng… thì đóng hộp này, đặt bộ lọc phía trên danh sách rồi bấm lại "Xuất Excel".</p>' +
        '<div class="gap mt"><b>Cột cần xuất</b><span class="sp"></span><button type="button" class="btn sm ghost" data-c="all">Chọn hết</button><button type="button" class="btn sm ghost" data-c="def">Mặc định</button><button type="button" class="btn sm ghost" data-c="none">Bỏ hết</button></div>' +
        '<div class="gap mt" data-cots>' + fs.map(f => '<label class="check"><input type="checkbox" value="' + f.k + '"' + (chon0.includes(f.k) ? ' checked' : '') + '>' + e(f.label) + '</label>').join('') + '</div>',
      buttons: [{ label: 'Bảng đầy đủ mọi trường (để nhập lại)', cls: 'ghost', on: a => { a.close(true); UI.exportColl(coll, rows, name); } }, 'sp', { label: 'Đóng', on: a => a.close() },
        { label: 'Xuất Word (phụ lục)', icon: 'doc', on: a => xuat(a, 'doc') },
        { label: 'Xuất Excel', cls: 'primary', icon: 'download', on: a => xuat(a, 'xls') }]
    });
    const tenTep = name || U.norm(sc.label).replace(/[^a-z0-9]+/g, '-');
    const xuat = (a, kieu) => {
      const chon = $$('[data-cots] input:checked', m.body).map(i => i.value);
      if (!chon.length) return UI.toast('Chọn ít nhất một cột.', 'warn');
      XV[coll] = chon;
      const cs = fs.filter(f => chon.includes(f.k)), n = cs.length + 1, tien = f => f.type === 'money';
      const head = ['STT'].concat(cs.map(f => f.label)), data = rows.map((r, i) => [i + 1].concat(cs.map(f => f.type === 'date' ? U.fmtDate(r[f.k]) : xVal(f, r[f.k]))));
      const tong = cs.some(tien) ? ['TỔNG CỘNG (' + rows.length + ' dòng)'].concat(cs.map(f => tien(f) ? U.sum(rows, r => U.num(r[f.k])) : '')) : null;
      if (kieu === 'doc') {
        UI.xuatWord({ ten: tenTep, tieuDe: 'DANH SÁCH ' + sc.label.toUpperCase(), moTa: moTa ? 'Điều kiện lọc: ' + moTa : '', head, rows: data.concat(tong ? [{ tong: true, cells: tong }] : []), tien: cs.map((f, j) => tien(f) ? j + 1 : -1).filter(j => j > 0) });
        return a.close(true);
      }
      const aoa = [['DANH SÁCH ' + sc.label.toUpperCase()], [moTa ? 'Điều kiện lọc: ' + moTa : 'Toàn bộ dữ liệu trong phần mềm'], ['Xuất ngày ' + U.fmtDate(U.today()) + ' · ' + rows.length + ' dòng'], [], head].concat(data);
      if (tong) aoa.push(tong);
      UI.xlsx(tenTep + '-' + UI.stamp() + '.xlsx', [{ name: 'Du lieu', aoa, fmt: '#,##0', merges: [0, 1, 2].map(r => ({ s: { r, c: 0 }, e: { r, c: n - 1 } })), widths: [6].concat(cs.map(f => ['textarea', 'rows'].includes(f.type) ? 46 : tien(f) ? 18 : f.type === 'date' ? 12 : 22)) }]);
      UI.toast('Đã xuất ' + rows.length + ' dòng ra Excel.', 'ok'); a.close(true);
    };
    UI.on(m.body, 'click', '[data-c]', b => { const v = b.dataset.c, d = macDinh(); $$('[data-cots] input', m.body).forEach(i => { i.checked = v === 'all' || (v === 'def' && d.includes(i.value)); }); });
  };
  UI.templateColl = coll => {
    const sc = Sc.C[coll], fs = sc.fields.filter(f => xField(f) && f.type !== 'rows');
    const guide = [['Cột', 'Bắt buộc', 'Kiểu dữ liệu / giá trị cho phép']].concat(fs.map(f => [f.label, f.required ? 'Có' : '', f.type === 'date' ? 'Ngày dạng dd/mm/yyyy' : f.type === 'money' ? 'Số (đồng)' : f.type === 'percent' ? 'Số 0–100' : f.type === 'year' ? 'Năm, ví dụ 2026' : f.type === 'bool' ? 'x hoặc Có' : (f.type === 'select' || f.type === 'multi') ? Sc.options(f).filter(o => o[0] !== '').map(o => o[1]).join(' / ') : f.type === 'ref' ? 'Tên đúng như trong phần mềm (' + Sc.C[f.ref].label + ')' : f.type === 'refs' ? 'Nhiều tên, cách nhau bằng dấu chấm phẩy (' + Sc.C[f.ref].label + ')' : 'Văn bản']));
    UI.xlsx('mau-nhap-' + U.norm(sc.label).replace(/[^a-z0-9]+/g, '-') + '.xlsx', [{ name: 'Du lieu', aoa: [fs.map(f => f.label)], widths: fs.map(() => 24) }, { name: 'Huong dan', aoa: guide, widths: [36, 10, 90] }]);
  };
  UI.pickFile = (accept, multi) => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (multi) i.multiple = true; i.onchange = () => res(multi ? Array.from(i.files) : (i.files[0] || null)); i.click(); });
  UI.readWorkbook = async file => XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
  // Chuyển giá trị ô Excel → giá trị trường. Trả {v} hoặc {err}
  function xParse(f, cell) {
    if (cell === null || cell === undefined || String(cell).trim() === '') return { v: ['refs', 'multi'].includes(f.type) ? [] : '' };
    const s = String(cell).trim(), n = U.norm(s);
    switch (f.type) {
      case 'date': { const d = U.parseDate(cell); return d === null ? { err: 'ngày "' + s + '" không hợp lệ' } : { v: d }; }
      case 'money': case 'number': case 'percent': case 'year': { const x = U.parseNum(cell); return (x === null || x === '') ? { err: '"' + s + '" không phải số' } : { v: f.type === 'year' ? Math.round(x) : x }; }
      case 'bool': return { v: ['x', 'co', '1', 'true', 'yes'].includes(n) };
      case 'select': { const o = Sc.options(f).find(q => U.norm(q[1]) === n || U.norm(q[0]) === n); if (o) return { v: o[0] }; return f.list ? { v: s } : { err: 'giá trị "' + s + '" không có trong danh sách' }; }
      case 'multi': { const out = []; for (const p of s.split(/[;,]/)) { const o = Sc.options(f).find(q => U.norm(q[1]) === U.norm(p) || U.norm(q[0]) === U.norm(p)); if (!o) return { err: 'giá trị "' + p.trim() + '" không có trong danh sách' }; out.push(o[0]); } return { v: out }; }
      case 'ref': { const r = findRef(f.ref, s); return r ? { v: r.id } : { err: 'không tìm thấy ' + Sc.C[f.ref].label.toLowerCase() + ' "' + U.trunc(s, 50) + '"' }; }
      case 'refs': { const out = []; for (const p of s.split(';')) { if (!p.trim()) continue; const r = findRef(f.ref, p.trim()); if (!r) return { err: 'không tìm thấy ' + Sc.C[f.ref].label.toLowerCase() + ' "' + U.trunc(p.trim(), 50) + '"' }; out.push(r.id); } return { v: out }; }
      default: return { v: s };
    }
  }
  function findRef(coll, s) {
    const n = U.norm(s);
    return S.all(coll).find(r => [r.hoTen, r.tenGoi, r.ten, r.tenTat, r.ma, r.soKyHieu, r.so].some(x => x && U.norm(x) === n)) || null;
  }
  UI.importColl = async (coll, defaults) => {
    const sc = Sc.C[coll], fs = sc.fields.filter(f => xField(f) && f.type !== 'rows');
    const m = UI.modal({
      title: 'Nhập ' + sc.label.toLowerCase() + ' từ Excel', body: '<p>Dùng tệp Excel có dòng tiêu đề trùng tên cột của phần mềm. Dòng sai dữ liệu hoặc trùng sẽ được báo trước khi nhập; không có gì được ghi cho đến khi bấm "Nhập".</p><div class="gap"><button class="btn" data-tpl>' + ic('download', 16) + 'Tải tệp mẫu</button><button class="btn primary" data-pick>' + ic('upload', 16) + 'Chọn tệp Excel</button></div><div data-res class="mt"></div>',
      buttons: [{ label: 'Đóng', on: a => a.close() }]
    });
    $('[data-tpl]', m.body).onclick = () => UI.templateColl(coll);
    $('[data-pick]', m.body).onclick = async () => {
      const file = await UI.pickFile('.xlsx,.xls,.csv'); if (!file) return;
      try {
        const wb = await UI.readWorkbook(file), ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
        let hr = -1, map = {};
        for (let i = 0; i < Math.min(rows.length, 15); i++) { const mm = {}; (rows[i] || []).forEach((c, j) => { const f = fs.find(q => U.norm(q.label) === U.norm(c)); if (f) mm[f.k] = j; }); if (Object.keys(mm).length >= 2 || (Object.keys(mm).length === 1 && fs.length < 3)) { hr = i; map = mm; break; } }
        const res = $('[data-res]', m.body);
        if (hr < 0) { res.innerHTML = '<div class="note bad">Không nhận ra dòng tiêu đề. Tên cột phải trùng với tệp mẫu (ví dụ: "' + e(fs[0].label) + '", "' + e(fs[1].label) + '").</div>'; return; }
        const miss = fs.filter(f => f.required && map[f.k] === undefined && !(defaults && defaults[f.k] !== undefined));
        if (miss.length) { res.innerHTML = '<div class="note bad">Tệp thiếu cột bắt buộc: ' + miss.map(f => e(f.label)).join(', ') + '.</div>'; return; }
        const good = [], bad = [], dup = [], seen = new Set(), nhac = [];
        for (let i = hr + 1; i < rows.length; i++) {
          const row = rows[i] || []; if (!row.some(c => c !== null && String(c).trim() !== '')) continue;
          const rec = Object.assign({}, defaults || {}), errs = [];
          // Tham chiếu không tìm thấy (đơn vị, dòng dự toán, dự án…) ở trường không bắt buộc: để trống và nhắc, không bỏ cả dòng
          fs.forEach(f => { if (map[f.k] === undefined) return; const p = xParse(f, row[map[f.k]]); if (p.err && (f.type === 'ref' || f.type === 'refs') && !f.required) { nhac.push('Dòng ' + (i + 1) + ': ' + f.label + ' — ' + p.err + ', để trống'); rec[f.k] = f.type === 'refs' ? [] : ''; } else if (p.err) errs.push(f.label + ': ' + p.err); else rec[f.k] = p.v; });
          sc.fields.forEach(f => { if (rec[f.k] === undefined) { if (f.def !== undefined) rec[f.k] = f.def; else if (['rows', 'files', 'refs', 'multi'].includes(f.type)) rec[f.k] = []; } });
          const chk = errs.length ? { errors: errs, warnings: [] } : Sc.check(coll, rec);
          if (chk.errors.length) { bad.push({ line: i + 1, errs: chk.errors }); continue; }
          const key = sc.unique ? sc.unique(rec) : '';
          const isDup = chk.warnings.some(x => x.startsWith('Đã có bản ghi trùng')) || (key && key.replace(/\|/g, '') && seen.has(key));
          if (key) seen.add(key);
          (isDup ? dup : good).push({ line: i + 1, rec });
        }
        res.innerHTML = '<div class="note">Tệp <b>' + e(file.name) + '</b> — nhận ' + Object.keys(map).length + '/' + fs.length + ' cột.</div>' +
          '<div class="kpis mt"><div class="kpi ok static"><span class="k-l">Hợp lệ</span><span class="k-v">' + good.length + '</span></div><div class="kpi warn static"><span class="k-l">Trùng với dữ liệu đã có</span><span class="k-v">' + dup.length + '</span></div><div class="kpi bad static"><span class="k-l">Lỗi, không nhập</span><span class="k-v">' + bad.length + '</span></div></div>' +
          (bad.length ? '<div class="note bad mt"><b>Các dòng lỗi:</b><ul style="margin:4px 0 0;padding-left:18px">' + bad.slice(0, 12).map(b => '<li>Dòng ' + b.line + ': ' + e(b.errs.join('; ')) + '</li>').join('') + (bad.length > 12 ? '<li>… và ' + (bad.length - 12) + ' dòng khác</li>' : '') + '</ul></div>' : '') +
          (nhac.length ? '<details class="note warn mt"><summary><b>' + nhac.length + ' ô liên kết không tìm thấy, sẽ để trống</b> (dòng vẫn được nhập; chọn lại sau trong từng bản ghi)</summary><ul style="margin:4px 0 0;padding-left:18px">' + nhac.slice(0, 15).map(x => '<li>' + e(x) + '</li>').join('') + (nhac.length > 15 ? '<li>… và ' + (nhac.length - 15) + ' ô khác</li>' : '') + '</ul></details>' : '') +
          (dup.length ? '<label class="check mt"><input type="checkbox" data-dup> Nhập cả ' + dup.length + ' dòng trùng (tạo bản ghi mới)</label>' : '');
        m.setFooter([{ label: 'Đóng', on: a => a.close() }, {
          label: 'Nhập ' + good.length + ' dòng hợp lệ', cls: 'primary', icon: 'check', on: async a => {
            const withDup = $('[data-dup]', m.body) && $('[data-dup]', m.body).checked, list = good.concat(withDup ? dup : []);
            if (!list.length) { UI.toast('Không có dòng nào để nhập.', 'bad'); return; }
            try {
              const items = []; let seq = 0;
              list.forEach(x => { if (sc.autoMa && !x.rec.ma) { const base = Sc.nextMa(coll); x.rec.ma = base.replace(/(\d+)$/, d => String(+d + seq++).padStart(3, '0')); } if (sc.normalize) sc.normalize(x.rec); items.push({ c: coll, rec: x.rec }); });
              await S.saveMany(items, { note: 'Nhập ' + items.length + ' ' + sc.label.toLowerCase() + ' từ tệp ' + file.name });
              a.close(); UI.toast('Đã nhập ' + items.length + ' dòng.', 'ok');
            } catch (er) { UI.fail(er); }
          }
        }]);
      } catch (er) { UI.fail(er); }
    };
  };

  /* ============================================================
     BIỂU ĐỒ SVG (không phụ thuộc thư viện ngoài)
     ============================================================ */
  UI.PAL = { ok: 'var(--ok)', info: 'var(--info)', warn: 'var(--warn)', bad: 'var(--bad)', idle: 'var(--idle)', teal: 'var(--teal)', violet: 'var(--violet)', acc: 'var(--accent)' };
  const nice = max => { if (max <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))), n = max / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
  // Cột nhóm. o: {cats:[], series:[{name,color,vals:[]}], fmt, h, line:{name,color,vals}}
  UI.bars = o => {
    const W = 720, H = o.h || 250, L = 46, R = 10, T = 14, B = 30, n = o.cats.length, fmt = o.fmt || (v => U.fmtNum(v, 0));
    const all = o.series.flatMap(s => s.vals).concat(o.line ? o.line.vals : []).filter(v => v !== null && v !== undefined);
    const max = nice(Math.max(1, ...all)), pw = (W - L - R) / n, y = v => T + (H - T - B) * (1 - v / max);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = max * i / 4, yy = y(v); g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (L - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + e(fmt(v)) + '</text>'; }
    const bw = Math.min(28, (pw - 8) / o.series.length);
    o.cats.forEach((c, i) => {
      const x0 = L + pw * i + (pw - bw * o.series.length) / 2;
      o.series.forEach((s, j) => { const v = s.vals[i]; if (v === null || v === undefined) return; const yy = y(v), hh = Math.max(0, H - B - yy); g += '<rect x="' + (x0 + j * bw + 1) + '" y="' + yy + '" width="' + (bw - 2) + '" height="' + hh + '" rx="3" fill="' + s.color + '"><title>' + e(c + ' — ' + s.name + ': ' + fmt(v)) + '</title></rect>'; if (o.labels && v > 0) g += '<text class="vl" x="' + (x0 + j * bw + bw / 2) + '" y="' + (yy - 4) + '" text-anchor="middle">' + e(fmt(v)) + '</text>'; });
      g += '<text x="' + (L + pw * i + pw / 2) + '" y="' + (H - 10) + '" text-anchor="middle">' + e(c) + '</text>';
    });
    if (o.line) {
      const pts = o.line.vals.map((v, i) => v === null || v === undefined ? null : [L + pw * i + pw / 2, y(v)]).filter(Boolean);
      if (pts.length) g += '<polyline fill="none" stroke="' + o.line.color + '" stroke-width="2.5" stroke-linejoin="round" points="' + pts.map(p => p.join(',')).join(' ') + '"/>' + pts.map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="' + o.line.color + '"><title>' + e(o.cats[i] + ' — ' + o.line.name + ': ' + fmt(o.line.vals[i])) + '</title></circle>').join('');
    }
    const leg = o.series.concat(o.line ? [o.line] : []);
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + e(o.label || 'Biểu đồ cột') + '">' + g + '</svg><div class="legend">' + leg.map(s => '<span><i style="background:' + s.color + '"></i>' + e(s.name) + '</span>').join('') + '</div>';
  };
  // Vành khuyên. parts:[{name,val,color}]
  UI.donut = (parts, center, sub) => {
    const tot = U.sum(parts, p => p.val), R = 62, C = 2 * Math.PI * R; let off = 0, g = '';
    if (!tot) g = '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="var(--grid)" stroke-width="18"/>';
    else parts.forEach(p => { if (!p.val) return; const len = p.val / tot * C; g += '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="' + p.color + '" stroke-width="18" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 80 80)"><title>' + e(p.name + ': ' + p.val + ' (' + U.fmtPct(p.val / tot * 100) + ')') + '</title></circle>'; off += len; });
    return '<div class="donut-wrap"><svg class="chart" style="width:160px;height:160px;flex:none" viewBox="0 0 160 160" role="img" aria-label="' + e(sub || 'Tỷ lệ') + '">' + g + '<text class="donut-c" x="80" y="82" text-anchor="middle">' + e(center) + '</text><text class="donut-s" x="80" y="100" text-anchor="middle">' + e(sub || '') + '</text></svg><div class="legend" style="flex-direction:column;gap:6px;margin:0">' + parts.map(p => '<span><i style="background:' + p.color + '"></i>' + e(p.name) + ' <b style="color:var(--text)">' + p.val + '</b></span>').join('') + '</div></div>';
  };
  // Thanh ngang xếp chồng. rows:[{name, parts:[{val,color,name}], total, right, act}]
  UI.hbars = rows => {
    const max = Math.max(1, ...rows.map(r => r.total !== undefined ? r.total : U.sum(r.parts, p => p.val)));
    return '<div class="hbars">' + rows.map(r => '<div class="hbar"' + (r.act ? ' data-act="' + e(r.act) + '" style="cursor:pointer"' : '') + '><span class="nm" title="' + e(r.name) + '">' + e(r.name) + '</span><span class="tr">' + r.parts.map(p => '<i style="width:' + (p.val / max * 100) + '%;background:' + p.color + '" title="' + e(p.name + ': ' + (p.label || p.val)) + '"></i>').join('') + '</span><span class="vv">' + e(r.right !== undefined ? r.right : U.sum(r.parts, p => p.val)) + '</span></div>').join('') + '</div>';
  };

  /* ============================================================
     GANTT. rows:[{label, group, bars:[{a,b,st,title,thin}], dots:[{d,st,title}], act}]
     ============================================================ */
  UI.gantt = (rows, o) => {
    o = o || {}; const ds = [];
    rows.forEach(r => { (r.bars || []).forEach(b => { if (U.isISO(b.a)) ds.push(b.a); if (U.isISO(b.b)) ds.push(b.b); }); (r.dots || []).forEach(d => { if (U.isISO(d.d)) ds.push(d.d); }); });
    if (!ds.length) return '<div class="note">Chưa có mốc nào có ngày bắt đầu hoặc hạn hoàn thành nên chưa vẽ được biểu đồ tiến độ.</div>';
    ds.sort(); const today = U.today();
    let a = ds[0].slice(0, 8) + '01', bEnd = ds[ds.length - 1];
    if (today >= U.addDays(a, -62) && today <= U.addDays(bEnd, 62)) { if (today < a) a = today.slice(0, 8) + '01'; if (today > bEnd) bEnd = today; }
    const by = +bEnd.slice(0, 4), bm = +bEnd.slice(5, 7); const b = by + '-' + U.pad(bm) + '-' + U.pad(U.lastDayOfMonth(by, bm));
    const span = Math.max(1, U.diffDays(b, a) + 1), pos = d => (U.diffDays(d, a) / span * 100);
    const months = []; let y = +a.slice(0, 4), m = +a.slice(5, 7);
    while (y < by || (y === by && m <= bm)) { months.push([y, m]); m++; if (m > 12) { m = 1; y++; } if (months.length > 240) break; }
    const step = months.length > 30 ? 3 : 1;
    const head = months.map(([yy, mm], i) => { const s = yy + '-' + U.pad(mm) + '-01', w = U.lastDayOfMonth(yy, mm) / span * 100; return '<div class="g-m" style="left:' + pos(s) + '%;width:' + w + '%">' + (i % step === 0 ? 'T' + mm + (mm === 1 || i === 0 ? '/' + yy : '') : '') + '</div>'; }).join('');
    const grid = months.map(([yy, mm]) => '<div class="g-m" style="left:' + pos(yy + '-' + U.pad(mm) + '-01') + '%"></div>').join('');
    const todayLine = (today >= a && today <= b) ? '<div class="g-today" style="left:' + pos(today) + '%"></div>' : '';
    const minW = Math.max(760, 260 + months.length * (step === 3 ? 26 : 54));
    return '<div class="gantt"><div class="gantt-in" style="min-width:' + minW + 'px;--gl:' + (o.labelW || 260) + 'px"><div class="g-row head"><div class="g-l">' + e(o.head || 'Nội dung') + '</div><div class="g-t">' + head + '</div></div>' +
      rows.map(r => r.group ? '<div class="g-row grp"' + (r.act ? ' data-act="' + e(r.act) + '"' : '') + '><div class="g-l" title="' + e(r.label) + '">' + e(r.label) + '</div><div class="g-t">' + grid + todayLine + (r.bars || []).map(bar).join('') + '</div></div>'
        : '<div class="g-row"' + (r.act ? ' data-act="' + e(r.act) + '" style="cursor:pointer"' : '') + '><div class="g-l" title="' + e(r.label) + '">' + (r.chip || '') + '<span style="overflow:hidden;text-overflow:ellipsis">' + e(r.label) + '</span></div><div class="g-t">' + grid + todayLine + (r.bars || []).map(bar).join('') + (r.dots || []).filter(d => U.isISO(d.d)).map(d => '<div class="g-dot ' + e(d.st) + '" style="left:' + pos(d.d) + '%" title="' + e(d.title) + '"></div>').join('') + '</div></div>').join('') + '</div></div>' +
      '<div class="legend"><span><i style="background:var(--ok)"></i>Đã hoàn thành</span><span><i style="background:var(--info)"></i>Đang thực hiện</span><span><i style="background:var(--warn)"></i>Sắp đến hạn</span><span><i style="background:var(--bad)"></i>Quá hạn</span><span><i style="background:var(--idle)"></i>Chưa thực hiện</span><span><i style="background:var(--violet)"></i>Hôm nay</span></div>';
    function bar(x) {
      let s = U.isISO(x.a) ? x.a : x.b, t = U.isISO(x.b) ? x.b : x.a; if (!U.isISO(s)) return '';
      if (t < s) t = s; const l = pos(s), w = Math.max(0.6, (U.diffDays(t, s) + 1) / span * 100);
      return '<div class="g-bar ' + e(x.st || '') + (x.thin ? ' thin' : '') + '" style="left:' + l + '%;width:' + w + '%" title="' + e(x.title || '') + '"></div>';
    }
  };
})(App);
