#!/usr/bin/env node
// Triển khai gas/Code.gs lên Apps Script bằng clasp, GIỮ NGUYÊN địa chỉ Web App (cập nhật bản triển khai đang dùng, không tạo bản mới).
//
// Một lần trên máy của người quản trị:
//   1. Bật Google Apps Script API: https://script.google.com/home/usersettings
//   2. npx -y @google/clasp@2.4.2 login              (đăng nhập tài khoản Google sở hữu dự án Apps Script)
//   3. node scripts/trien-khai-gas.js --cai-dat <Mã tập lệnh> <URL Web App hoặc Mã triển khai>
//      Mã tập lệnh: Apps Script → Cài đặt dự án → Mã tập lệnh. URL Web App: Triển khai → Quản lý triển khai.
// Mỗi lần cập nhật:  npm run gas:deploy   (= node scripts/trien-khai-gas.js)
//   build.js (chép src/shared vào Code.gs) → kiểm thử máy chủ → tải dự án về thư mục tạm → thay Code.gs → đẩy lên → cập nhật bản triển khai
//   → mở địa chỉ Web App kiểm tra ngày cập nhật.
// Tùy chọn: --thu (chỉ in các bước, không đẩy), --khong-kiem-tra (bỏ bước mở địa chỉ Web App).
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process');

const GOC = path.resolve(__dirname, '..'), CAU_HINH = process.env.KHTC_GAS_CAU_HINH || path.join(GOC, 'gas', '.clasp-trien-khai.json'), TAM = process.env.KHTC_GAS_TAM || path.join(GOC, '.gas-tam');
const CLASP = process.env.CLASP_CMD ? process.env.CLASP_CMD.split(' ') : ['npx', '-y', '@google/clasp@2.4.2'];
const args = process.argv.slice(2), co = f => args.includes(f);
const loi = m => { console.error('✗ ' + m); process.exit(1); };
const buoc = m => console.log('• ' + m);
const maTrienKhai = s => { const m = String(s || '').match(/\/s\/([A-Za-z0-9_-]{20,})\/(exec|dev)/); return m ? m[1] : String(s || '').trim(); };

if (co('--cai-dat')) {
  const i = args.indexOf('--cai-dat'), scriptId = (args[i + 1] || '').trim(), dep = maTrienKhai(args[i + 2]);
  if (!/^[A-Za-z0-9_-]{20,}$/.test(scriptId)) loi('Mã tập lệnh không hợp lệ (Apps Script → Cài đặt dự án → Mã tập lệnh).');
  if (!/^AKfy[A-Za-z0-9_-]{20,}$/.test(dep)) loi('Mã triển khai không hợp lệ: dán URL Web App (…/macros/s/AKfy…/exec) hoặc Mã triển khai bắt đầu bằng AKfy.');
  fs.writeFileSync(CAU_HINH, JSON.stringify({ scriptId, deploymentId: dep }, null, 2) + '\n');
  console.log('✓ Đã lưu ' + path.relative(GOC, CAU_HINH) + ' (không đưa lên git). Chạy: npm run gas:deploy');
  process.exit(0);
}

if (!fs.existsSync(CAU_HINH)) loi('Chưa cài đặt. Chạy một lần: node scripts/trien-khai-gas.js --cai-dat <Mã tập lệnh> <URL Web App>');
const ch = JSON.parse(fs.readFileSync(CAU_HINH, 'utf8'));
if (!ch.scriptId || !ch.deploymentId) loi('Tệp ' + path.relative(GOC, CAU_HINH) + ' thiếu scriptId hoặc deploymentId.');
const chay = (cmd, a, o) => {
  if (co('--thu')) { console.log('  (thử) ' + [cmd].concat(a).join(' ')); return ''; }
  const r = spawnSync(cmd, a, Object.assign({ stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' }, o || {}));
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.status !== 0) loi('Lệnh lỗi: ' + [cmd].concat(a).join(' '));
  return r.stdout || '';
};
const clasp = a => chay(CLASP[0], CLASP.slice(1).concat(a), { cwd: TAM });

buoc('Đóng gói (chép src/shared vào gas/Code.gs)');
execFileSync(process.execPath, [path.join(GOC, 'build.js')], { cwd: GOC, stdio: ['ignore', 'ignore', 'inherit'] });
const code = fs.readFileSync(path.join(GOC, 'gas', 'Code.gs'), 'utf8');
const capNhat = (code.match(/var CAP_NHAT_MAY_CHU = '([\d-]+)'/) || [])[1];
if (!capNhat) loi('Không thấy CAP_NHAT_MAY_CHU trong gas/Code.gs.');

buoc('Kiểm thử máy chủ (tests/gas.test.js, tests/trich-van-ban.test.js)');
const kt = spawnSync(process.execPath, ['--test', 'tests/gas.test.js', 'tests/trich-van-ban.test.js'], { cwd: GOC, encoding: 'utf8' });
if (kt.status !== 0) { process.stdout.write(kt.stdout || ''); loi('Kiểm thử lỗi: không triển khai.'); }

buoc('Tải dự án Apps Script về thư mục tạm .gas-tam (giữ các tệp khác, appsscript.json)');
fs.rmSync(TAM, { recursive: true, force: true }); fs.mkdirSync(TAM);
fs.writeFileSync(path.join(TAM, '.clasp.json'), JSON.stringify({ scriptId: ch.scriptId, rootDir: '.', fileExtension: 'gs' }));
clasp(['pull']);
if (!co('--thu') && !fs.existsSync(path.join(TAM, 'appsscript.json'))) loi('Không tải được appsscript.json — kiểm tra đã clasp login, đã bật Apps Script API, Mã tập lệnh đúng.');

buoc('Thay Code.gs (ngày cập nhật ' + capNhat + ') và đẩy lên');
fs.writeFileSync(path.join(TAM, 'Code.gs'), code);
clasp(['push', '-f']);

let sha = ''; try { sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: GOC, encoding: 'utf8' }).trim(); } catch (x) { /* không có git */ }
buoc('Cập nhật bản triển khai ' + ch.deploymentId.slice(0, 12) + '… (giữ nguyên địa chỉ Web App)');
clasp(['deploy', '-i', ch.deploymentId, '-d', 'KHTC so ' + capNhat + (sha ? ' ' + sha : '')]);

if (co('--thu') || co('--khong-kiem-tra')) { console.log('✓ Xong' + (co('--thu') ? ' (chạy thử, chưa đẩy gì)' : '') + '.'); process.exit(0); }
const url = 'https://script.google.com/macros/s/' + ch.deploymentId + '/exec';
buoc('Kiểm tra ' + url);
fetch(url, { redirect: 'follow' }).then(r => r.json()).then(j => {
  if (j.service !== 'khtc-so-son-la') loi('Địa chỉ Web App trả dữ liệu lạ: ' + JSON.stringify(j).slice(0, 200));
  if (j.capNhat !== capNhat) loi('Máy chủ vẫn báo ngày cập nhật ' + j.capNhat + ' (cần ' + capNhat + '). Kiểm tra Mã triển khai trong ' + path.relative(GOC, CAU_HINH) + '.');
  console.log('✓ Máy chủ đã chạy Code.gs ngày ' + capNhat + ', địa chỉ Web App giữ nguyên.');
}).catch(er => loi('Không mở được địa chỉ Web App: ' + er.message + ' (bản triển khai có thể vẫn đã cập nhật; mở thử trên trình duyệt).'));
