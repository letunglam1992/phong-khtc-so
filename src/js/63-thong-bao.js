/* ============================================================
   63-thong-bao.js — Thông báo trên điện thoại/máy tính khi đã cài phần mềm như ứng dụng
   - Việc mức Đỏ (xử lý ngay) ở Bảng điều hành; bảo lãnh, thời hạn hợp đồng chạm mốc 30, 15, 7 ngày, hết hạn hôm nay.
   - Kiểm tra khi mở phần mềm, khi quay lại ứng dụng và mỗi 30 phút lúc đang mở; mỗi việc chỉ báo một lần mỗi ngày.
   - Không có máy chủ đẩy tin: khi ứng dụng đóng hẳn thì không có thông báo (thư điện tử sáng thứ Hai, nhắc theo mốc vẫn gửi).
   ============================================================ */
'use strict';
(function (A) {
  const U = A.U, S = A.Store, UI = A.UI, e = U.esc, $ = UI.$;
  const TB = A.TB = {};
  const CHU_KY = 30 * 60e3;
  let lanCuoi = 0;
  TB.hoTro = () => typeof Notification !== 'undefined' && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
  TB.daCai = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  TB.dangBat = () => !!S.cfg.tbOn && TB.hoTro() && Notification.permission === 'granted';

  // Danh sách việc cần báo hôm nay: [{ key, nhom: 'do' | 'moc', t, route }]
  TB.viec = () => {
    const out = [], today = U.today();
    try { (A.dashAlerts ? A.dashAlerts(A.year()) : []).filter(a => a.sev === 3).forEach(a => out.push({ key: 'do|' + (a.coll || a.loai) + '|' + (a.id || '') + '|' + a.title, nhom: 'do', t: a.title + (a.detail ? ': ' + a.detail : ''), route: 'tongquan' })); } catch (x) { console.warn(x); }
    try {
      if (typeof NhacViec !== 'undefined') {
        const t = NhacViec.tomTat({ hopdong: S.all('hopdong'), goithau: S.all('goithau'), ngansach: S.all('ngansach'), canbo: S.all('canbo'), donvi: S.all('donvi') }, { today, sapHet: A.nguong('hdSapHet') }), m = NhacViec.mocHomNay(t);
        const con = c => c === 0 ? 'hết hạn hôm nay' : 'còn ' + c + ' ngày';
        m.hd.forEach(x => out.push({ key: 'moc|hd|' + x.ten + '|' + x.han, nhom: 'moc', t: 'Hợp đồng ' + x.ten + ': ' + con(x.con), route: 'dauthau' }));
        m.bl.forEach(x => out.push({ key: 'moc|bl|' + x.ten + '|' + x.loai + '|' + x.han, nhom: 'moc', t: (x.loai || 'Bảo lãnh') + ' ' + x.ten + ': ' + con(x.con), route: 'dauthau' }));
      }
    } catch (x) { console.warn(x); }
    return out;
  };

  async function hien(tieuDe, dong, tag, route) {
    const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return false;
    await reg.showNotification(tieuDe, { body: dong.slice(0, 4).join('\n') + (dong.length > 4 ? '\n… và ' + (dong.length - 4) + ' việc khác' : ''), tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { route } });
    return true;
  }
  // thu: gửi thông báo thử (bỏ qua "đã báo hôm nay")
  TB.kiemTra = async thu => {
    if (!TB.dangBat()) return 0;
    lanCuoi = Date.now();
    const today = U.today(), da = S.cfg.tbDaGui && S.cfg.tbDaGui.ngay === today ? S.cfg.tbDaGui.keys : [], ds = TB.viec(), moi = thu ? ds : ds.filter(x => !da.includes(x.key));
    if (!moi.length) { if (thu) await hien('Phòng KH-TC số', ['Hôm nay không có việc mức Đỏ hay hợp đồng, bảo lãnh chạm mốc.'], 'khtc-thu', 'tongquan'); return 0; }
    const doN = moi.filter(x => x.nhom === 'do'), moc = moi.filter(x => x.nhom === 'moc');
    if (doN.length) await hien(doN.length + ' việc cần xử lý ngay', doN.map(x => x.t), 'khtc-do', 'tongquan');
    if (moc.length) await hien('Hợp đồng, bảo lãnh chạm mốc hôm nay (' + moc.length + ')', moc.map(x => x.t), 'khtc-moc', 'dauthau');
    await S.setCfg({ tbDaGui: { ngay: today, keys: Array.from(new Set(da.concat(moi.map(x => x.key)))).slice(-300) } });
    return moi.length;
  };

  TB.bat = async () => {
    if (!TB.hoTro()) throw new Error('Trình duyệt này không hỗ trợ thông báo, hoặc phần mềm đang mở từ tệp trên máy. Mở bằng địa chỉ web (https) và cài như ứng dụng.');
    const q = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (q !== 'granted') throw new Error('Chưa được cho phép hiển thị thông báo. Mở cài đặt trang web của trình duyệt (biểu tượng ổ khóa cạnh địa chỉ) để cho phép.');
    await S.setCfg({ tbOn: true }); return TB.kiemTra(true);
  };
  TB.tat = () => S.setCfg({ tbOn: false });

  // Thẻ ở trang Thiết lập
  TB.veThe = box => {
    if (!box) return;
    const ve = () => {
      const ht = TB.hoTro(), q = ht ? Notification.permission : '', on = TB.dangBat();
      box.innerHTML = '<div class="card-h"><h3>Thông báo trên điện thoại</h3><div class="sub">Việc mức Đỏ; bảo lãnh, thời hạn hợp đồng còn 30, 15, 7 ngày và ngày hết hạn</div></div><div class="card-b">' +
        (!ht ? '<p class="small soft">Cần mở phần mềm bằng địa chỉ web (https), trên Chrome, Edge hoặc Safari (iPhone: iOS 16.4 trở lên, phải <b>Thêm vào Màn hình chính</b> rồi mở từ biểu tượng).</p>'
          : '<label class="check"><input type="checkbox" data-tb-on' + (on ? ' checked' : '') + '> Bật thông báo trên máy này</label>' +
            '<p class="small soft mt">Phần mềm kiểm tra khi mở, khi quay lại ứng dụng và mỗi 30 phút lúc đang mở; mỗi việc chỉ báo một lần mỗi ngày. Khi ứng dụng đã đóng hẳn thì không có thông báo: việc gấp vẫn được gửi qua thư điện tử (Đồng bộ, nhắc việc).' + (TB.daCai() ? '' : ' <b>Nên cài phần mềm như ứng dụng</b> (nút Cài ứng dụng trên đầu trang, hoặc Thêm vào Màn hình chính) để thông báo hiện như ứng dụng khác.') + '</p>' +
            (q === 'denied' ? '<div class="note bad small mt">Trình duyệt đang chặn thông báo của trang này. Mở cài đặt trang web (biểu tượng ổ khóa cạnh địa chỉ) → Thông báo → Cho phép.</div>' : '') +
            (on ? '<div class="gap mt"><button class="btn" data-tb-thu>' + A.icon('alert', 15) + 'Gửi thông báo thử</button></div>' : '')) + '</div>';
      const cb = $('[data-tb-on]', box); if (cb) cb.onchange = async () => { try { if (cb.checked) { const n = await TB.bat(); UI.toast('Đã bật thông báo' + (n ? ': ' + n + ' việc hôm nay' : '') + '.', 'ok'); } else { await TB.tat(); UI.toast('Đã tắt thông báo trên máy này.', 'ok'); } } catch (er) { await TB.tat(); UI.fail(er); } ve(); };
      const t = $('[data-tb-thu]', box); if (t) t.onclick = async () => { try { await TB.kiemTra(true); } catch (er) { UI.fail(er); } };
    };
    ve();
  };

  // Lịch kiểm tra
  TB.khoiDong = () => {
    if (!TB.hoTro()) return;
    navigator.serviceWorker.addEventListener('message', ev => { const r = ev.data && ev.data.khtcGo; if (r && A.go) A.go(r); });
    setTimeout(() => TB.kiemTra().catch(x => console.warn(x)), 6000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lanCuoi > 5 * 60e3) TB.kiemTra().catch(x => console.warn(x)); });
    setInterval(() => { if (Date.now() - lanCuoi >= CHU_KY) TB.kiemTra().catch(x => console.warn(x)); }, 5 * 60e3);
  };
})(App);
