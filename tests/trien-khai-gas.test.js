// Kiểm thử công cụ triển khai Code.gs (scripts/trien-khai-gas.js) bằng clasp giả. node --test tests/trien-khai-gas.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');

const GOC = path.resolve(__dirname, '..'), SCRIPT = path.join(GOC, 'scripts', 'trien-khai-gas.js');
const DEP = 'AKfycbwTHUNGHIEMtrienkhai0123456789abcdefghij';

test('triển khai Code.gs: cài đặt từ URL Web App, giữ tệp khác, đẩy Code.gs mới, cập nhật đúng bản triển khai', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'khtc-gas-')), log = path.join(tmp, 'clasp.log'), gia = path.join(tmp, 'clasp.js');
  fs.writeFileSync(gia, "const fs = require('fs'), a = process.argv.slice(2); fs.appendFileSync(process.env.CLASP_LOG, a.join(' ') + '\\n');" +
    "if (a[0] === 'pull') { fs.writeFileSync('appsscript.json', '{\"webapp\":{\"access\":\"ANYONE_ANONYMOUS\"}}'); fs.writeFileSync('Code.gs', '// cu'); fs.writeFileSync('Khac.gs', '// tep khac'); }");
  const env = Object.assign({}, process.env, { CLASP_CMD: process.execPath + ' ' + gia, CLASP_LOG: log, KHTC_GAS_CAU_HINH: path.join(tmp, 'cau-hinh.json'), KHTC_GAS_TAM: path.join(tmp, 'tam') });
  const chay = a => spawnSync(process.execPath, [SCRIPT].concat(a), { env, encoding: 'utf8', cwd: GOC });

  let r = chay([]); assert.notEqual(r.status, 0); assert.match(r.stderr, /Chưa cài đặt/);
  r = chay(['--cai-dat', 'MA_TAP_LENH_1234567890abcdefgh', 'https://script.google.com/macros/s/khong-hop-le/exec']); assert.notEqual(r.status, 0, 'mã triển khai sai thì không lưu');
  r = chay(['--cai-dat', '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', 'https://script.google.com/macros/s/' + DEP + '/exec']);
  assert.equal(r.status, 0, r.stderr); assert.equal(JSON.parse(fs.readFileSync(env.KHTC_GAS_CAU_HINH, 'utf8')).deploymentId, DEP);

  r = chay(['--khong-kiem-tra']); assert.equal(r.status, 0, r.stderr + r.stdout);
  const lenh = fs.readFileSync(log, 'utf8').trim().split('\n');
  assert.deepEqual(lenh.map(x => x.split(' ')[0]), ['pull', 'push', 'deploy']);
  assert.match(lenh[2], new RegExp('^deploy -i ' + DEP + ' -d KHTC so \\d{4}-\\d{2}-\\d{2}'), 'cập nhật bản triển khai đang dùng (giữ địa chỉ), không tạo bản mới');
  assert.equal(fs.readFileSync(path.join(env.KHTC_GAS_TAM, 'Code.gs'), 'utf8'), fs.readFileSync(path.join(GOC, 'gas', 'Code.gs'), 'utf8'), 'Code.gs đẩy lên là bản trong kho');
  assert.ok(fs.existsSync(path.join(env.KHTC_GAS_TAM, 'Khac.gs')) && fs.existsSync(path.join(env.KHTC_GAS_TAM, 'appsscript.json')), 'giữ tệp khác và cấu hình Web App của dự án');
  fs.rmSync(tmp, { recursive: true, force: true });
});
