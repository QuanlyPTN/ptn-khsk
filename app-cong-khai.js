/* Trang chủ công khai PTN Khoa KHSK: một mã QR tổng → 8 biểu mẫu, Biểu mẫu PTN, Đơn của tôi. Giai đoạn 2 – 3. */
(function () {
  'use strict';
  const DEMO = typeof window.PTN_DEMO === 'function';
  const $ = (id) => document.getElementById(id);
  const S = { dm: null, hs: null, bb: {} };
  const QR_TEN = { QR1: 'Mượn phòng; mượn – trả thiết bị, dụng cụ trong ngày', QR2: 'Giảng viên mượn thiết bị dài ngày', QR3: 'Cấp hóa chất – vật tư bổ sung',
    QR4: 'Mượn chìa khóa tại phòng Bảo vệ', QR5: 'Nhật ký sử dụng phòng, thiết bị', QR6: 'Đăng ký sử dụng tủ', QR7: 'Hồ sơ đề tài KLTN – NCKH', QR8: 'Đăng ký mượn thêm dụng cụ' };
  // đối tượng dùng mã (nhãn góc ô); QR2, QR3, QR4 nằm ở nhóm "Giảng viên – thiết bị"
  // công dụng từng mã (anh Phú duyệt 30/10/2026): [dòng ngắn trên ô mã, ghi chú đầy đủ ở đầu biểu mẫu]
  const QR_CONG = {
    QR1: ['Thực hành, ôn tập – dùng xong trả trong ngày', '<b>GV, SV:</b> mượn phòng; mượn – trả thiết bị, dụng cụ dùng trong ngày (thực hành, ôn tập…).'],
    QR2: ['Mang thiết bị đi, dùng dài ngày', '<b>GV:</b> mượn thiết bị mang đi, dùng dài ngày (cho lớp, đồ án SV hướng dẫn, đề tài cá nhân).'],
    QR3: ['Cấp thêm ngoài dự trù buổi thực hành', '<b>GV:</b> đề nghị cấp thêm hóa chất – vật tư ngoài dự trù của buổi thực hành.'],
    QR4: ['Mượn – trả chìa khóa phòng', '<b>GV:</b> mượn chìa khóa phòng tại phòng Bảo vệ, trả chìa sau khi dùng xong.'],
    QR5: ['Bắt buộc quét trước khi dùng thiết bị', '<b>GV, SV:</b> <b>bắt buộc quét trước khi dùng thiết bị</b> – ghi nhật ký sử dụng phòng, thiết bị.'],
    QR6: ['Cất đồ, mẫu thí nghiệm', '<b>GV, SV:</b> đăng ký sử dụng tủ để cất đồ, mẫu thí nghiệm.'],
    QR7: ['Hồ sơ đề tài · Đăng ký thí nghiệm ngoài giờ', '<b>SV:</b> khai hồ sơ đề tài Đồ án – KLTN – NCKH (nhóm, GVHD, phòng, thiết bị, dụng cụ) → in đơn → GVHD ký → nộp đơn về PTN. <b>Đăng ký thí nghiệm ngoài giờ</b> (nhóm lớp thực hành) → GV dạy thực hành, GV quản lý phòng xác nhận → mỗi buổi đến làm quét QR1.'],
    QR8: ['GV: thêm dụng cụ cho lớp TH<br>SV: thêm cho đề tài', '<b>GV:</b> đăng ký mượn thêm dụng cụ cho lớp thực hành.<br><b>SV:</b> mượn thêm phòng, thiết bị, dụng cụ cho Đồ án – KLTN – NCKH (nhập mã hồ sơ QR7).'] };
  const HS_SUA = ['Chờ nộp bản ký', 'Đã nhận đơn ký']; // hồ sơ QR7 người tạo còn sửa được (PTN duyệt rồi thì khóa)
  const congDung = (q) => QR_CONG[q] ? '<div class="cd">' + QR_CONG[q][1] + '</div>' : '';
  const QR_AI = { QR1: 'Giảng viên, Sinh viên', QR5: 'Giảng viên, Sinh viên', QR6: 'Giảng viên, Sinh viên', QR8: 'Giảng viên, Sinh viên', QR7: 'Sinh viên', QR2: 'Giảng viên', QR3: 'Giảng viên', QR4: 'Giảng viên' };
  const QR_GV = ['QR2', 'QR3', 'QR4'];
  // 02/11/2026 (chiều): anh Phú chốt chỉ dùng 01 mã QR tổng, trang chủ luôn đủ biểu mẫu → TRANG_CHUNG = true. Đặt false nếu cần lại chế độ: trang chủ đủ các mã chỉ khi máy vào bằng mã QR tổng (?qr=TONG);
  // vào bằng mã QR riêng (?qr=QRx) → trang chủ chỉ còn Đơn của tôi, Biểu mẫu PTN. Lần quét sau cùng quyết định. Mở trang chung cho mọi người: TRANG_CHUNG = true
  // (bản chạy thử vẫn hiện đủ để kiểm thử; thêm ?chiqr=1 để thử chế độ này)
  const TRANG_CHUNG = true, duMa = () => TRANG_CHUNG || !!doc('khsk_qr_tong') || (DEMO && !/[?&]chiqr=1/.test(location.search));
  const BIEU = { DT: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 14h10"/>', QR1: '<path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 21v-6h6v6"/>', QR2: '<path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2z"/>',
    QR3: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>', QR4: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    QR5: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', QR6: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18"/><path d="M9 12h.01M15 12h.01"/>',
    QR7: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>', QR8: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 12v6M9 15h6"/>',
    nhom_hd: '<circle cx="9" cy="7" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
    phong_toi: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/><path d="M9 20h6"/>',
    lich_phong: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h2M14 14h2M8 18h2"/>',
    noi_quy: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/>',
    mau: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    'GV-BH': '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    'GV-SC': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    'GV-BS': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/>',
    'GV-BG': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    'GV-TS': '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.3a1 1 0 0 0-.2-.6L18.3 9H14v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>', cua_toi: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>' };
  const bieu = (k) => '<span class="bieu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + BIEU[k] + '</svg></span>';
  const DOI_TUONG = ['Sinh viên', 'Học viên', 'Giảng viên', 'Khác'];
  const BO_MON = ['Dược học', 'Dinh dưỡng', 'Điều dưỡng', 'Khác'];
  const BM_KHOA = ['Dược học – KSK', 'Dinh dưỡng – KSK']; // QR7: bộ môn – khoa (khác thì tự nhập tay)
  const BIEU_MAU = [
    ['Đơn KLTN – luận văn (Phụ lục 1)', [['PL1A_Don-de-nghi-muon-dung-cu_KLTN_luan-van.docx', 'Phụ lục 1A – Đơn đề nghị mượn dụng cụ'], ['PL1B_Don-de-nghi-muon-phong-thi-nghiem_KLTN_luan-van.docx', 'Phụ lục 1B – Đơn đề nghị mượn phòng thí nghiệm'], ['PL1C_Don-de-nghi-muon-thiet-bi_KLTN_luan-van.docx', 'Phụ lục 1C – Đơn đề nghị mượn thiết bị']]],
    ['Đơn NCKH (Phụ lục 2)', [['PL2A_Don-de-nghi-muon-dung-cu_NCKH.docx', 'Phụ lục 2A – Đơn đề nghị mượn dụng cụ'], ['PL2B_Don-de-nghi-muon-phong-thi-nghiem_NCKH.docx', 'Phụ lục 2B – Đơn đề nghị mượn phòng thí nghiệm'], ['PL2C_Don-de-nghi-muon-thiet-bi_NCKH.docx', 'Phụ lục 2C – Đơn đề nghị mượn thiết bị']]],
    ['Sinh viên ngoài đơn vị (Phụ lục 3)', [['PL3_Don-dang-ky-su-dung-PTN_SV-ngoai-don-vi.docx', 'Phụ lục 3 – Đơn đăng ký sử dụng phòng thí nghiệm']]],
    ['Giảng viên – thiết bị', [['Don-de-nghi-muon-thiet-bi-dai-ngay_GV_Mau-QR2.docx', 'Đơn đề nghị mượn thiết bị dài ngày (mẫu QR2)'], ['Bieu-mau-bao-hong-thiet-bi.docx', 'Biểu mẫu báo hỏng thiết bị'], ['Phieu-de-nghi-sua-chua-thiet-bi.docx', 'Phiếu đề nghị sửa chữa thiết bị'], ['Phieu-de-nghi-du-tru-thiet-bi-ke-hoach-nam.docx', 'Phiếu đề nghị dự trù thiết bị – kế hoạch năm'], ['Bien-ban-ban-giao-thiet-bi-PTN-cho-giang-vien.docx', 'Biên bản bàn giao thiết bị PTN cho giảng viên'], ['Giay-bao-mang-tai-san-vao-ra-co-quan_TCHC-mau-28.docx', 'Giấy báo mang tài sản vào / ra cơ quan (mẫu của Trường – TCHC mẫu số 28)'], ['Phieu-de-nghi-giai-quyet-cong-viec_mang-tai-san-ra.docx', 'Phiếu đề nghị giải quyết công việc (tờ trình BGH) – kèm giấy báo mang tài sản ra']]]
  ];

  // ---------------- Tiện ích ----------------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const homNay = (n) => { const d = new Date(Date.now() + (n || 0) * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // giờ hiện tại + phut (không vượt sang ngày hôm sau: tối muộn thì giờ trả mặc định là 23:59)
  const gioNay = (phut) => { const n = new Date(), d = new Date(n.getTime() + (phut || 0) * 6e4); return d.getDate() !== n.getDate() ? '23:59' : pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const ngayVN = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] + m[4] : (s || ''); };
  const boDau = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  function doc(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function ghi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* trình duyệt chặn lưu trữ */ } }
  function M(h) { $('m').innerHTML = h; window.scrollTo(0, 0); }
  // nút ← Quay lại ở đầu trang (trừ trang chủ)
  // nút ‹ Quay lại / › Tiếp (cần khi cài ra màn hình chính – không có thanh trình duyệt): hiện khi đã đi qua trang khác
  function nutLui(hien) { const co = hien || history.length > 1; $('hl').classList.toggle('hide', !co); $('hn').classList.toggle('hide', !co); }
  function toast(t, bad) { const x = $('toast'); x.textContent = t; x.className = 'toast' + (bad ? ' bad' : ''); clearTimeout(toast._t); toast._t = setTimeout(() => { x.className = 'toast hide'; }, bad ? 5000 : 2600); }

  // hồ sơ cá nhân (chuyển từ bản cũ nếu có) + mã máy và khóa bí mật của máy
  // hồ sơ gửi lên máy chủ: đối tượng "Khác" kèm phần ghi rõ ("Khác – Nhân viên …")
  function ngGui() { const p = Object.assign({}, hoSo()); if (p.doi_tuong === 'Khác' && p.doi_tuong_khac) p.doi_tuong = 'Khác – ' + p.doi_tuong_khac; delete p.doi_tuong_khac; return p; }
  function hoSo() {
    let p = doc('khsk_ho_so');
    if (!p) {
      const c = doc('khsk_profile');
      if (c && c.hoTen) { p = { ho_ten: c.hoTen, doi_tuong: /giảng/i.test(c.doiTuong) ? 'Giảng viên' : /học viên/i.test(c.doiTuong) ? 'Học viên' : 'Sinh viên', ma_so: c.ma || '', lop: c.lop || '', bo_mon: c.boMon || '', sdt: c.sdt || '', email: '' }; ghi('khsk_ho_so', p); }
    }
    return p;
  }
  function may() {
    let ma = doc('khsk_dev');
    if (!/^TB-[A-Z0-9]{6}$/.test(ma || '')) { ma = 'TB-' + Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''); ghi('khsk_dev', ma); }
    let k = doc('khsk_khoa');
    if (!/^[a-f0-9]{32}$/.test(k || '')) {
      const b = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach((x, i) => { b[i] = Math.floor(Math.random() * 256); });
      k = Array.from(b, x => (x + 256).toString(16).slice(1)).join(''); ghi('khsk_khoa', k);
    }
    return { ma, khoa: k };
  }

  async function api(act, data) {
    const body = Object.assign({ act }, data || {});
    let j;
    if (DEMO) j = window.PTN_DEMO(body);
    else {
      if (!window.PTN_API || window.PTN_API.indexOf('http') !== 0) throw new Error(location.protocol === 'file:' ? 'Đang mở tệp trên máy nhưng không ở chế độ chạy thử – mở tệp chay-thu.html (hoặc thêm ?demo=1 vào địa chỉ).' : 'Hệ thống đang được cài đặt, vui lòng quay lại sau');
      let r;
      try { r = await fetch(window.PTN_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' }); }
      catch (e) { throw new Error(navigator.onLine === false ? 'Không có kết nối mạng' : 'Không kết nối được máy chủ, thử lại sau ít phút'); }
      j = await r.json();
    }
    // gửi đơn / hồ sơ mà còn tài liệu nội quy bắt buộc chưa xác nhận: mở hộp đọc – xác nhận, xong thì gửi lại (dữ liệu đơn giữ nguyên)
    if (!j.ok && j.code === 'NQ_CHUA_XN' && /^ck_gui_(don|hs)$/.test(act) && !(data || {}).__nq && await hopXacNhanNQ()) return api(act, Object.assign({}, data, { __nq: 1 }));
    if (!j.ok) { const e = new Error(j.err || 'Lỗi máy chủ'); e.code = j.code; throw e; }
    return j.r;
  }
  async function danhMuc(moi) {
    if (S.dm && !moi) return S.dm;
    const nap = () => api('ck_danh_muc').then(r => { S.dm = r; ghi('khsk_dm', r); window.PTN_KY = r.ky || {}; return r; });
    const cu = !moi && !DEMO && doc('khsk_dm');
    if (cu && cu.phong) { S.dm = cu; window.PTN_KY = cu.ky || {}; nap().catch(() => { /* giữ bản đã lưu */ }); return S.dm; } // hiện ngay bản đã lưu, nạp bản mới phía sau
    return nap();
  }
  async function hoSoCuaToi() { // hồ sơ đề tài đang thực hiện mà MSSV của tôi là thành viên
    const p = hoSo(); if (!p || !p.ma_so) return [];
    if (S.hs && S.hs.ma === p.ma_so) return S.hs.ds;
    const ds = await api('ck_ho_so_mssv', { ma_so: p.ma_so }); S.hs = { ma: p.ma_so, ds }; return ds;
  }

  // ---------------- Thành phần biểu mẫu ----------------
  const truong = (nhan, inner, o) => '<div class="f' + (o && o.cls ? ' ' + o.cls : '') + '"' + (o && o.id ? ' id="' + o.id + '"' : '') + '><label class="t">' + nhan + (o && o.req ? ' <span class="req">*</span>' : '') + '</label>' + (o && o.h ? '<div class="h">' + o.h + '</div>' : '') + inner + '</div>';
  const nhap = (name, nhan, o) => { o = o || {}; return truong(nhan, o.area ? '<textarea name="' + name + '" placeholder="' + esc(o.ph || '') + '">' + esc(o.v || '') + '</textarea>'
    : '<input type="' + (o.type || 'text') + '" name="' + name + '" value="' + esc(o.v == null ? '' : o.v) + '" placeholder="' + esc(o.ph || '') + '"' + (o.extra || '') + '>', o); };
  const chon = (name, nhan, ds, o) => { o = o || {}; const kieu = o.nhieu ? 'checkbox' : 'radio';
    return truong(nhan, ds.map(x => { const v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x, tat = Array.isArray(x) && x[2];
      const on = o.nhieu ? (o.v || []).indexOf(v) >= 0 : String(o.v) === String(v);
      return '<label class="opt' + (on ? ' on' : '') + (tat ? ' tat' : '') + '"><input type="' + kieu + '" name="' + name + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + (tat ? ' disabled' : '') + (o.nhieu ? ' data-nhieu="1"' : '') + '><span>' + t + '</span></label>'; }).join('') || '<div class="note">Không có lựa chọn.</div>', o); };
  const chonO = (name, nhan, ds, o) => { o = o || {}; return truong(nhan, '<select name="' + name + '"><option value="">– Chọn –</option>' + ds.map(x => '<option value="' + esc(x[0]) + '"' + (String(o.v) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>', o); };
  function giaTri(root) {
    const o = {};
    root.querySelectorAll('[name]').forEach(el => {
      if (el.type === 'checkbox') { if (el.dataset.nhieu) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = ''; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }
  function danhDau(root) { root.addEventListener('change', (e) => { const n = e.target.name; if (!n || !e.target.closest('.opt')) return; root.querySelectorAll('[name="' + n + '"]').forEach(i => i.closest('.opt').classList.toggle('on', i.checked)); }); }
  const camKet = (qr) => '<div class="warn">' + (qr === 'QR5' ? '⚠ BẮT BUỘC quét mã QR5 TRƯỚC KHI sử dụng thiết bị. Tự ý sử dụng thiết bị mà không quét mã, nếu bị phát hiện sẽ bị buộc ngừng sử dụng và lập biên bản.\n' : '') +
    'Đăng ký thay / mạo danh người khác bị xử lý như vi phạm nội quy.</div>' +
    '<label class="opt"><input type="checkbox" name="cam_ket"><span>Tôi cam kết thông tin trên là đúng; thực hiện đúng nội quy, quy định của PTN Khoa KHSK và chịu trách nhiệm bồi thường nếu làm hư hỏng, mất mát tài sản.</span></label>';
  const MON_TAY = '__tay'; // QR3: chọn "Môn khác – nhập thủ công"
  const PHONG_TB_QR2 = 'D11.01'; // QR2: chỉ cho mượn thiết bị đặt tại phòng này
  const dsPhong = () => S.dm.phong.map(p => [p.ma, '<b>' + esc(p.ma) + '</b> – ' + esc(p.ten)]);
  // khu tủ sắt hành lang (QR6, QR7): "HL F4 – Tủ sắt hành lang F4 (3 trống)"
  const tuSatHL = () => [].concat(...(S.dm.khu_tu || []).map(k => (k.tu_sat || []).filter(t => +t.so_o > 0).map(t => ({ ma: t.ma, so_tu: t.so_o, khu: k, ten: k.ma.replace(/^HL-/, 'HL ') + ' – Tủ ' + t.so + (t.ghi_chu ? ' (' + t.ghi_chu + ')' : '') }))));
  const dsKhuTu = () => tuSatHL().map(t => [t.ma, '<b>' + esc(t.ten) + '</b> – ' + esc(t.khu.ten) + ' <span class="note">(' + (S.dm.tu_trong[t.ma] || []).length + ' ô trống)</span>']);
  // phòng gom theo tòa – tầng (F4, F5… D10): bấm nhóm thì hiện phòng của nhóm; phòng đã chọn ở mọi nhóm vẫn giữ (ô chọn ẩn vẫn nằm trong form)
  const TEN_NHOM_PHONG = {};
  // tủ sắt hành lang HL-F4-2 thuộc tầng F4 (cùng nhóm với phòng F4.xx)
  const nhomPhong = (ma) => { const m = /^(?:HL-)?([A-Z])0*(\d+)/.exec(ma || ''); return m ? m[1] + m[2] : 'Khác'; };
  const tenChon = (ma) => /^HL-/.test(ma) ? ma.replace(/^HL-(.+)-(\d+)$/, 'HL $1 – Tủ $2') : ma;
  // them: mục thêm vào nhóm tầng (QR6: tủ sắt hành lang [{ma, html}]); chonSan: mã chọn sẵn – bung đúng tầng
  const chonPhongNhom = (nhan, o, them, chonSan) => {
    const nhom = [], vao = (k, x) => { let g = nhom.find(y => y.k === k); if (!g) nhom.push(g = { k, ds: [] }); g.ds.push(x); };
    S.dm.phong.forEach(p => vao(nhomPhong(p.ma), { ma: p.ma, html: '<b>' + esc(p.ma) + '</b> – ' + esc(p.ten) }));
    (them || []).forEach(x => vao(nhomPhong(x.ma), x));
    const moSan = chonSan ? nhomPhong(chonSan) : '';
    return truong(nhan, '<div class="nhom-phong">' + nhom.map(g => '<button type="button" class="np' + (g.k === moSan ? ' on' : '') + '" data-np="' + esc(g.k) + '">' + esc(TEN_NHOM_PHONG[g.k] || g.k) + (g.ds.some(x => /^HL-/.test(x.ma)) ? ' <small>🗄</small>' : '') + '<b class="np-so"></b></button>').join('') + '</div>' +
      '<div class="h' + (moSan ? ' hide' : '') + '" id="np-goi-y">Bấm tòa – tầng để hiện các phòng' + ((them || []).length ? ' và tủ sắt hành lang (🗄)' : '') + '; bấm lại để thu gọn.</div>' +
      nhom.map(g => '<div class="np-ds' + (g.k === moSan ? '' : ' hide') + '" data-np-ds="' + esc(g.k) + '">' + g.ds.map(p => '<label class="opt"><input type="checkbox" name="phong" value="' + esc(p.ma) + '" data-nhieu="1"' + (p.ma === chonSan ? ' checked' : '') + '><span>' + p.html + '</span></label>').join('') + '</div>').join('') +
      '<div class="note" id="np-chon"></div>', o);
  };
  function ganNhomPhong(form) {
    if (!form.querySelector('[data-np]')) return;
    const dem = () => { const chon = [...form.querySelectorAll('[name=phong]:checked')].map(i => i.value);
      form.querySelectorAll('[data-np]').forEach(b => { const n = chon.filter(m => nhomPhong(m) === b.dataset.np).length; b.querySelector('.np-so').textContent = n || ''; });
      $('np-chon').innerHTML = chon.length ? 'Đã chọn: <b>' + chon.map(m => esc(tenChon(m))).join(', ') + '</b>' : ''; };
    form.querySelectorAll('[data-np]').forEach(b => { b.onclick = () => { const mo = !b.classList.contains('on');
      form.querySelectorAll('[data-np]').forEach(x => x.classList.toggle('on', mo && x === b));
      form.querySelectorAll('[data-np-ds]').forEach(d => d.classList.toggle('hide', !(mo && d.dataset.npDs === b.dataset.np)));
      $('np-goi-y').classList.toggle('hide', mo); }; });
    form.addEventListener('change', (e) => { if (e.target.name === 'phong') dem(); }); dem();
  }
  const dsTB = (phong) => S.dm.thiet_bi.filter(t => (!phong || t.phong === phong) && (!t.muon || (hoSo() || {}).doi_tuong === 'Giảng viên')).map(t => [t.id, esc(t.ten) + (t.khung_gio ? ' <span class="kg-nhan">⏱ mượn theo khung ' + esc(t.khung_gio) + ' phút</span>' : '') + (t.ma_ts ? ' <span class="note">' + esc(t.ma_ts) + '</span>' : '') + (phong ? '' : ' <span class="note">· ' + esc(t.phong || '—') + '</span>') + (t.ban ? ' <span class="note">(đang bận / hỏng)</span>' : ''), t.ban]);
  // QR2, QR3: môn thực hành – giảng viên (gộp các lớp / nhóm cùng môn, cùng GV; giá trị = một lớp học phần đại diện)
  // QR3 (loai 'hc'): chỉ môn đã có biên bản hóa chất → số liệu ghi vào biên bản của môn
  const dsMonGV = (loai) => { const da = {}, out = []; S.dm.lop.filter(l => !loai || l['bb_' + loai]).forEach(l => { const k = l.ten_mon + '|' + (l.gv || ''); if (da[k]) return; da[k] = 1;
    out.push([l.ma_lhp, l.ten_mon + (l.gv ? ' – ' + l.gv : '')]); }); return out.sort((a, b) => a[1].localeCompare(b[1], 'vi')); };

  // bảng chọn dòng (hóa chất / dụng cụ) từ biên bản + dòng gõ thêm
  function bangDong(id, dong, them) {
    return '<div id="' + id + '">' + (dong.length ? dong.map(d => '<div class="dong" data-dong="' + esc(d.id) + '"><span>' + esc(d.ten) + (d.dvt ? ' <span class="note">(' + esc(d.dvt) + ')</span>' : '') + '</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="SL"></div>').join('')
      : '<div class="note">Biên bản chưa có dòng nào – gõ thêm ở dưới.</div>') +
      '<div class="sec" style="margin-top:12px">' + them + '</div><div class="them"></div><button type="button" class="lnk" data-them-dong>+ Thêm dòng</button></div>';
  }
  function ganBangDong(root, id, coQuyCach) {
    const box = $(id); if (!box) return;
    const add = () => { const r = document.createElement('div'); r.className = 'dong tu-do';
      r.innerHTML = '<input type="text" placeholder="Tên – quy cách" data-k="ten">' + (coQuyCach ? '<input type="text" placeholder="Đặc điểm, NSX" data-k="quy_cach">' : '') + '<input type="number" min="0" step="any" placeholder="SL" data-k="sl" style="max-width:80px"><input type="text" placeholder="ĐVT" data-k="dvt" style="max-width:70px">';
      r.querySelectorAll('input').forEach(i => i.setAttribute('autocomplete', 'off')); box.querySelector('.them').appendChild(r); };
    box.querySelector('[data-them-dong]').onclick = add; add();
  }
  function docBangDong(id) {
    const box = $(id); if (!box) return [];
    const a = [...box.querySelectorAll('[data-dong]')].map(r => ({ dong: r.dataset.dong, sl: +r.querySelector('input').value || 0 })).filter(x => x.sl > 0);
    const b = [...box.querySelectorAll('.tu-do')].map(r => { const o = {}; r.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.value.trim(); }); o.sl = +o.sl || 0; return o; }).filter(x => x.ten && x.sl > 0);
    return a.concat(b);
  }

  // ---------------- Trang chủ ----------------
  const MAU_TT = { 'Chờ duyệt': 'c', 'Đã duyệt': 'i', 'Đang xử lý': 'w', 'Hoàn tất': 'o', 'Đang mượn': 'w', 'Đang dùng': 'w', 'Đã trả – hoàn tất': 'o', 'Đã cấp phát': 'o', 'Từ chối': 'b', 'Chờ nộp bản ký': 'c', 'Đã nhận đơn ký': 'i',
    'Đã duyệt – đang thực hiện': 'w', 'Gia hạn': 'w', 'Chờ trả đồ': 'w', 'Đã đóng': 'o' };
  const tagTT = (t, qh) => '<span class="tag t-' + (qh ? 'b' : MAU_TT[t] || 'c') + '">' + esc(qh ? 'Quá hạn' : t) + '</span>';
  const oQR = (q) => '<a class="tile" href="#/' + q + '">' + bieu(q) + (QR_AI[q] ? '<span class="ai">' + QR_AI[q] + '</span>' : '') + '<span class="q">' + q + '</span>' + QR_TEN[q] + (QR_CONG[q] ? '<span class="cd2">' + QR_CONG[q][0] + '</span>' : '') + '</a>';
  // thông báo hạn trả cho người đăng ký: đơn đang mượn / đang dùng quá hạn hoặc đến hạn hôm nay – ngày mai; hồ sơ đề tài quá hạn
  function canhBaoHan(r) {
    const hn = homNay(), mai = homNay(1), qua = (s) => Math.max(1, Math.round((new Date(hn) - new Date(String(s).slice(0, 10))) / 864e5));
    const ten = (d) => [d.qr + ' ' + d.id, (d.ten_tb || []).join(', ') || (d.tu ? 'tủ ' + d.tu + ' (' + d.phong + ')' : '') || (d.nd.dong || []).map(x => x.ten).join(', ') || (d.phong ? 'phòng ' + d.phong : '')].filter(Boolean).join(' – ');
    const dang = r.don.filter(d => (d.trang_thai === 'Đang mượn' || d.trang_thai === 'Đang dùng') && d.den_ngay && d.qr !== 'QR5' && !(d.qr === 'QR1' && d.nd.tai_cho && d.trang_thai === 'Đang dùng')); // tại chỗ: tự kết thúc, không có đồ phải trả
    const hs = r.ho_so.filter(x => ['Đã duyệt – đang thực hiện', 'Gia hạn', 'Chờ trả đồ'].indexOf(x.trang_thai) >= 0 && x.den_ngay && x.den_ngay < hn);
    return dang.filter(d => d.qua_han).map(d => '<div class="warn han-qua">⚠ <b>Quá hạn trả</b>: ' + esc(ten(d)) + ' – hạn ' + esc(ngayVN(d.den_ngay)) + ' (quá ' + qua(d.den_ngay) + ' ngày)' +
        (d.nd.so_lan_doi ? '. PTN đã nhắc ' + d.nd.so_lan_doi + ' lần' : '') + '. Vui lòng trả ngay cho PTN hoặc liên hệ PTN để gia hạn.</div>').join('') +
      hs.map(x => '<div class="warn han-qua">⚠ <b>Hồ sơ đề tài quá hạn</b>: ' + esc(x.id + ' – ' + x.ten) + ' – hết hạn ' + esc(ngayVN(x.den_ngay)) + '. Liên hệ PTN để gia hạn, hoặc trả đồ cho PTN.</div>').join('') +
      dang.filter(d => !d.qua_han && d.den_ngay.slice(0, 10) <= mai).map(d => '<div class="warn han-sap" style="background:#FFF8E1;border-color:#F2D58A;color:#6B4A00">⏰ <b>Sắp đến hạn trả</b>: ' + esc(ten(d)) + ' – hạn ' +
        (d.den_ngay.slice(0, 10) === hn ? 'hôm nay' : 'ngày mai') + ' ' + esc(ngayVN(d.den_ngay)) + '.</div>').join('');
  }
  // giờ làm việc hành chính của PTN (hiện ở trang chủ) – sửa ở đây khi PTN đổi giờ
  const GIO_LAM_VIEC = { ngay: 'Thứ 2 – Thứ 7', ca: [['Sáng', '07:00', '11:30'], ['Chiều', '13:00', '16:30']] };
  function theGioLamViec() {
    const vn = new Date(Date.now() + (new Date().getTimezoneOffset() + 420) * 60000), thu = vn.getDay(), hm = String(vn.getHours()).padStart(2, '0') + ':' + String(vn.getMinutes()).padStart(2, '0');
    const mo = thu >= 1 && thu <= 6 && GIO_LAM_VIEC.ca.some(c => hm >= c[1] && hm < c[2]);
    const gio = (s) => s.replace(':00', 'h').replace(':', 'h');
    return '<div class="card gio-lv"><div><b>🕘 Giờ làm việc PTN</b> <span class="tag ' + (mo ? 't-ok">Đang trong giờ làm việc' : 't-gray">Ngoài giờ làm việc') + '</span></div>' +
      '<div class="note" style="margin-top:4px">' + GIO_LAM_VIEC.ca.map(c => c[0] + ': <b>' + gio(c[1]) + ' – ' + gio(c[2]) + '</b>').join(' · ') + ' · ' + GIO_LAM_VIEC.ngay + '</div></div>';
  }
  const laApp = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); // đang mở từ màn hình chính
  // lưu ý đầu trang khi mở bằng trình duyệt (chưa phải ứng dụng màn hình chính): thêm vào màn hình chính TRƯỚC rồi mới nhập thông tin
  // (iPhone: ứng dụng màn hình chính có bộ nhớ riêng – nhập trên Safari rồi mới cài thì phải nhập lại, báo "đã đăng ký trên thiết bị khác")
  const luuYApp = (tat) => laApp() || (tat && doc('khsk_an_luu_y_app')) ? '' : '<div class="pre" id="luu-y-app" style="white-space:pre-line;border-color:#9FD0B3;color:#14482B">📲 <b>LƯU Ý: Thêm trang vào màn hình chính TRƯỚC, rồi mở ứng dụng vừa thêm và nhập thông tin cá nhân ở đó.</b> Nhập trên trình duyệt rồi mới thêm sẽ phải nhập lại và bị báo "đã đăng ký trên thiết bị khác".\n' +
    '• iPhone (Safari): bấm Chia sẻ → <i>Thêm vào MH chính</i> → Thêm.\n• Android (Chrome): bấm ⋮ → <i>Thêm vào màn hình chính</i>.' + (tat ? '\n<button type="button" class="btn o" id="b-an-luu-y" style="margin-top:6px">Đã hiểu</button>' : '') + '</div>';
  async function trangChu() {
    $('hb').classList.add('hide'); nutLui(false);
    const p = hoSo();
    const du = duMa(), nhom1 = du ? Object.keys(QR_TEN).filter(q => QR_GV.indexOf(q) < 0) : [];
    let h = luuYApp(1) + '<div class="card prof"><div class="av">' + esc((p.ho_ten || '?').trim().split(' ').pop().charAt(0)) + '</div><div class="i"><b>' + esc(p.ho_ten) + '</b><span>' + esc([p.ma_so, ngGui().doi_tuong, p.lop].filter(Boolean).join(' · ')) +
      '</span></div><a class="lnk" href="#/ho-so">Thông tin</a></div>' +
      theGioLamViec() + '<div id="tb-moi"></div><div id="nq-nhac"></div><div id="tb"></div>' +
      (nhom1.length ? '<div class="tieu-de-nhom">Đăng ký – biểu mẫu</div><div class="grid">' + nhom1.map(oQR).join('') + '</div>' : '') +
      (du ? '<div class="tieu-de-nhom">Giảng viên – thiết bị</div><div class="grid">' + QR_GV.map(oQR).join('') : '<div class="hide">') +
      (du ? Object.keys(GV().LOAI).filter(q => !GV().LOAI[q].ngung).map(q => '<a class="tile" href="#/' + q + '">' + bieu(q) + '<span class="qv">' + q + '</span>' + esc(GV().LOAI[q].ten) + '</a>').join('') +
      '<a class="tile" href="#/DT">' + bieu('DT') + '<span class="qv">DT</span>Dự trù hóa chất môn học<span class="note" style="font-size:12px">Nhập bằng mã PTN cấp</span></a>' : '') +
      '</div><div class="tieu-de-nhom">Tiện ích</div><div class="grid"><a class="tile t2" href="#/don-cua-toi">' + bieu('cua_toi') + '<span><b>Đơn của tôi</b><br><span class="note" id="dem-don">Trạng thái các đơn đã gửi</span></span></a>' +
      '<a class="tile t2" href="#/bieu-mau">' + bieu('mau') + '<span><b>Biểu mẫu PTN</b><br><span class="note">Mẫu đơn, phiếu trống</span></span></a>' +
      '<a class="tile t2" href="#/lich-phong">' + bieu('lich_phong') + '<span><b>Lịch phòng thực hành</b><br><span class="note">Phòng nào đang học, còn trống</span></span></a>' +
      '<a class="tile t2" href="#/noi-quy">' + bieu('noi_quy') + '<span><b>Nội quy – quy định</b><br><span class="note">' + (S.nqCho ? '<b style="color:var(--bad,#B42318)">' + S.nqCho + ' tài liệu cần xác nhận</b>' : 'Quy định PTN, an toàn – PCCC') + '</span></span></a>' +
      (ngGui().doi_tuong === 'Giảng viên' ? '<a class="tile t2" href="#/phong-toi">' + bieu('phong_toi') + '<span><b>Thiết bị phòng tôi quản lý</b><br><span class="note">Danh sách, file in / Excel, kiểm kê</span></span></a>' +
        '<a class="tile t2" href="#/nhom-hd">' + bieu('nhom_hd') + '<span><b>Nhóm đồ án của tôi</b><br><span class="note">Nhóm KLTN, đồ án, NCKH Thầy/Cô hướng dẫn</span></span></a>' : '') +
      (ngGui().doi_tuong !== 'Giảng viên' ? '<a class="tile t2" href="#/nhom-sv">' + bieu('nhom_hd') + '<span><b>Báo cáo tiến độ đề tài</b><br><span class="note">Nộp báo cáo mốc, báo cáo tuần cho GVHD</span></span></a>' : '') + '</div>' +
      (navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ? '' : '<div class="card note" style="margin-top:14px"><b>Cài như ứng dụng:</b> iPhone (Safari): bấm Chia sẻ → <i>Thêm vào MH chính</i>. Android (Chrome): bấm ⋮ → <i>Thêm vào màn hình chính</i>.</div>') +
      '<p class="note" style="text-align:center;margin-top:18px"><a href="' + (DEMO ? 'quan-ly/chay-thu.html' : 'quan-ly/') + '">Cán bộ PTN đăng nhập</a></p>';
    M(h); veDongTB();
    if (S.nqCho && $('nq-nhac')) $('nq-nhac').innerHTML = '<div class="warn">📘 Cần đọc và xác nhận <b>' + S.nqCho + '</b> tài liệu bắt buộc (nội quy, an toàn PTN) trước khi gửi đơn. <a href="#/noi-quy"><b>Đọc ngay ›</b></a></div>';
    if ($('b-an-luu-y')) $('b-an-luu-y').onclick = () => { ghi('khsk_an_luu_y_app', true); $('luu-y-app').remove(); };
    try {
      const dm = await danhMuc(true);
      if (dm.thong_bao && $('tb')) $('tb').innerHTML = '<div class="warn" style="background:#FFF8E1;border-color:#F2D58A;color:#6B4A00">📢 ' + esc(dm.thong_bao) + '</div>';
      const r = await api('ck_cua_toi', { khoa: may().khoa });
      const mo = r.don.filter(d => ['Chờ duyệt', 'Đã duyệt', 'Đang mượn', 'Đang dùng', 'Đang xử lý'].indexOf(d.trang_thai) >= 0).length + r.ho_so.filter(x => ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0).length
        + (r.xn_ngoai_gio || []).filter(d => d.trang_thai === 'Chờ duyệt' && (d.nd.xn || []).some(x => (x.ma_so || []).indexOf(String((hoSo() || {}).ma_so || '')) >= 0 && !x.tt)).length;
      const dang = r.don.find(d => d.qr === 'QR5' && d.trang_thai === 'Đang dùng');
      if ($('dem-don')) $('dem-don').innerHTML = mo ? '<b style="color:var(--b)">' + mo + ' đơn đang xử lý</b>' : 'Trạng thái các đơn đã gửi';
      if ($('tb')) $('tb').insertAdjacentHTML('beforeend', canhBaoHan(r));
      if (dang && $('tb')) $('tb').insertAdjacentHTML('beforeend', '<div class="warn">⏱ Bạn đang sử dụng ' + esc(dang.ten_tb.join(', ') || 'phòng ' + dang.phong) + ' từ ' + esc(dang.tu_ngay.slice(11)) + '. <a href="#/don-cua-toi">Bấm "Kết thúc sử dụng" khi xong</a>.</div>');
    } catch (e) { if ($('tb')) $('tb').innerHTML = '<div class="warn">' + esc(e.message) + '</div>'; }
  }

  // ---------------- Hồ sơ cá nhân: nhập một lần, gắn với máy này; sửa / đổi máy → gửi đề nghị, PTN duyệt ----------------
  // thông tin trên máy chủ → dạng lưu trên máy ("Khác – …" tách ra ô ghi rõ)
  const tuMayChu = (n) => { const o = { ho_ten: n.ho_ten, doi_tuong: n.doi_tuong, ma_so: n.ma_so, lop: n.lop || '', bo_mon: n.bo_mon || '', sdt: n.sdt, email: n.email || '' };
    const m = /^Khác – (.+)$/.exec(n.doi_tuong || ''); if (m) { o.doi_tuong = 'Khác'; o.doi_tuong_khac = m[1]; } return o; };
  const ngTu = (v) => { const p = Object.assign({}, v); if (p.doi_tuong === 'Khác' && p.doi_tuong_khac) p.doi_tuong = 'Khác – ' + p.doi_tuong_khac; delete p.doi_tuong_khac; return p; };
  // ---------- Thông báo của PTN (máy chủ trả kèm ck_nguoi_dung): chuông 🔔 trên đầu trang, trang danh sách, khung nổi cho tin quan trọng ----------
  const chuaDoc = () => (S.tb || []).filter(t => !t.da_doc);
  function capChuong() {
    const n = chuaDoc().length; $('hchuong').classList.toggle('hide', !S.nd);
    $('hchuong-so').textContent = n > 99 ? '99+' : n; $('hchuong-so').classList.toggle('hide', !n);
  }
  function docTB(ids) {
    ids = ids.filter(id => (S.tb || []).some(t => t.id === id && !t.da_doc)); if (!ids.length) return;
    (S.tb || []).forEach(t => { if (ids.indexOf(t.id) >= 0) t.da_doc = 1; }); capChuong(); veDongTB();
    api('ck_doc_tb', { khoa: may().khoa, ids }).catch(() => null);
  }
  const theTB = (t) => '<div class="tbao' + (t.da_doc ? '' : ' moi') + (t.muc === 'quan_trong' ? ' qt' : '') + '"><h3>' + (t.muc === 'quan_trong' ? '❗ ' : '') + esc(t.tieu_de) + (t.da_doc ? '' : ' <span class="tag t-info" style="font-size:11px">mới</span>') + '</h3>' +
    (t.noi_dung ? '<div class="nd">' + esc(t.noi_dung) + '</div>' : '') + (t.lien_ket ? '<div style="margin-top:6px"><a class="lnk" href="' + esc(t.lien_ket) + '"' + (/^https?:/.test(t.lien_ket) ? ' target="_blank" rel="noopener"' : '') + '>Xem chi tiết ›</a></div>' : '') +
    '<div class="tg">' + (t.tu_dong ? 'Tin tự động · ' : 'PTN · ') + esc(String(t.tg || '').slice(0, 16).replace(/^(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1')) + '</div></div>';
  function trangThongBao() {
    $('hb').classList.remove('hide'); nutLui(true);
    const ds = S.tb || [], moi = chuaDoc();
    M('<h2>Thông báo</h2>' + (!ds.length ? '<div class="card note">Chưa có thông báo nào.</div>' : ds.map(theTB).join('')) + '<a class="btn o" href="#/">Về trang chủ</a>');
    docTB(moi.map(t => t.id)); // mở danh sách = đã xem các tin mới
  }
  // dòng "Bạn có n thông báo mới" ở trang chủ (vẽ lại mỗi lần lấy thông báo)
  function veDongTB() {
    const o = $('tb-moi'), n = chuaDoc().length; if (!o) return;
    o.innerHTML = n ? '<a class="warn" href="#/thong-bao" style="display:block;background:#EEF3FE;border-color:#CFDCF8;color:#1C3A8A;text-decoration:none">🔔 Bạn có <b>' + n + '</b> thông báo mới từ PTN – bấm để xem</a>' : '';
  }
  // lấy thông báo mới khi trang đang mở: mở lại ứng dụng từ nền và mỗi 60 giây (chỉ đọc, không ghi dữ liệu)
  async function lamMoiTB(tuNen) {
    if (!S.nd || document.hidden || (tuNen && Date.now() - (S.nenLuc || 0) < 3000)) return; // mở lại từ nền bắn nhiều sự kiện cùng lúc → gọi một lần
    if (tuNen) S.nenLuc = Date.now();
    S.ndXong = false; const cu = (S.tb || []).map(t => t.id).join();
    try { await dongBoNguoi(); noiQuanTrong(); } catch (e) { /* mất mạng: thử lại lần sau */ }
    // Đơn của tôi đang mở: nạp lại danh sách đơn khi mở lại từ nền hoặc có thông báo mới (PTN vừa duyệt / nhận bản ký…)
    if (/^#\/don-cua-toi/.test(location.hash) && (tuNen || (S.tb || []).map(t => t.id).join() !== cu)) trangDonCuaToi(true).catch(() => null);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lamMoiTB(true); });
  ['focus', 'pageshow', 'online'].forEach(ev => window.addEventListener(ev, () => lamMoiTB(true))); // quay lại tab, Safari / iPhone khôi phục trang từ nền, có mạng lại
  setInterval(lamMoiTB, 60000);
  // tin quan trọng chưa đọc: hiện khung nổi ngay khi mở trang, bấm "Đã đọc" mới tắt
  function noiQuanTrong() {
    if (document.querySelector('.noi-tb') || /^#\/thong-bao/.test(location.hash)) return;
    const t = chuaDoc().find(x => x.muc === 'quan_trong'); if (!t) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="noi-tb"><div>' + theTB(t) + '<button class="btn" id="b-da-doc" style="width:100%">Đã đọc</button></div></div>');
    $('b-da-doc').onclick = () => { document.querySelector('.noi-tb').remove(); docTB([t.id]); noiQuanTrong(); };
  }
  // đồng bộ với máy chủ (mỗi lần mở trang): máy đã đăng ký → dùng thông tin trên máy chủ (kể cả sau khi PTN duyệt sửa)
  async function dongBoNguoi() {
    if (S.ndXong && Date.now() - (S.ndLuc || 0) < 20000) return S.nd; // lấy lại sau 20 giây: thông báo mới, PTN vừa duyệt sửa thông tin
    const r = await api('ck_nguoi_dung', { khoa: may().khoa });
    S.nd = r.nd; S.yc = r.yeu_cau || []; S.tb = r.thong_bao || []; S.nqCho = r.nq_cho || 0; S.ndXong = true; S.ndLuc = Date.now(); capChuong(); veDongTB();
    if (r.nd) { ghi('khsk_ho_so', tuMayChu(r.nd)); S.hs = null; }
    return r.nd;
  }
  const oTT = (p, khoaMa) => nhap('ho_ten', 'Họ và tên', { v: p.ho_ten, req: 1, extra: ' autocomplete="name"' }) + chon('doi_tuong', 'Đối tượng', DOI_TUONG, { v: p.doi_tuong || 'Sinh viên', req: 1 }) +
      nhap('ma_so', 'MSSV / mã học viên / mã viên chức', { v: p.ma_so, req: 1, extra: khoaMa ? ' readonly' : '' }) + nhap('lop', 'Lớp (sinh viên, học viên)', { v: p.lop }) +
      '<div id="o-dt-khac" class="' + (p.doi_tuong === 'Khác' ? '' : 'hide') + '">' + nhap('doi_tuong_khac', 'Đối tượng khác (ghi rõ)', { v: p.doi_tuong_khac, ph: 'VD: Nhân viên, nghiên cứu viên, khách mời…', req: 1 }) + '</div>' +
      chon('bo_mon', 'Bộ môn / ngành', BO_MON, { v: p.bo_mon && BO_MON.indexOf(p.bo_mon) < 0 ? 'Khác' : p.bo_mon || 'Dược học', req: 1 }) +
      '<div id="o-bm-khac" class="' + (p.bo_mon && BO_MON.indexOf(p.bo_mon) < 0 ? '' : 'hide') + '">' + nhap('bo_mon_khac', 'Bộ môn / ngành khác (ghi rõ)', { v: p.bo_mon && BO_MON.indexOf(p.bo_mon) < 0 ? p.bo_mon : '', ph: 'VD: Công nghệ sinh học – Khoa CNSH', req: 1 }) + '</div>' +
      nhap('sdt', 'Số điện thoại', { type: 'tel', v: p.sdt, req: 1, extra: ' inputmode="tel" autocomplete="tel"' }) + nhap('email', 'Email', { type: 'email', v: p.email, extra: ' autocomplete="email"' });
  const ganTT = (f) => { danhDau(f); f.addEventListener('change', (e) => {
    if (e.target.name === 'doi_tuong') $('o-dt-khac').classList.toggle('hide', e.target.value !== 'Khác');
    if (e.target.name === 'bo_mon') $('o-bm-khac').classList.toggle('hide', e.target.value !== 'Khác');
  }); };
  // đọc + kiểm tra form thông tin → [giá trị, lỗi]
  function docTT(f) {
    const v = giaTri(f); v.sdt = (v.sdt || '').replace(/\s/g, ''); v.ma_so = (v.ma_so || '').toUpperCase().trim(); v.ho_ten = (v.ho_ten || '').trim();
    if (v.doi_tuong !== 'Khác') delete v.doi_tuong_khac; else if (!v.doi_tuong_khac) return [v, 'Ghi rõ đối tượng khác'];
    if (v.bo_mon === 'Khác') { if (!v.bo_mon_khac) return [v, 'Ghi rõ bộ môn / ngành']; v.bo_mon = v.bo_mon_khac; } delete v.bo_mon_khac;
    delete v.xac_nhan; delete v.ly_do;
    return [v, !v.ho_ten ? 'Nhập họ và tên' : !v.ma_so ? 'Nhập MSSV / mã viên chức' : !/^0\d{9,10}$/.test(v.sdt) ? 'Số điện thoại gồm 10 – 11 chữ số, bắt đầu bằng 0' : v.email && !/^\S+@\S+\.\S+$/.test(v.email) ? 'Email không hợp lệ' : ''];
  }
  const TT_YC = { 'Chờ duyệt': '⏳ đang chờ PTN duyệt', 'Đã duyệt': '✓ PTN đã duyệt', 'Từ chối': '✗ PTN không duyệt' };
  const dongYC = (y) => '<div class="' + (y.trang_thai === 'Từ chối' ? 'warn' : 'pre') + '" style="margin-bottom:8px"><b>' + (y.loai === 'chuyen_may' ? 'Đề nghị chuyển sang máy này' : 'Đề nghị sửa thông tin') + '</b> (' + esc(ngayVN(y.tg)) + ') – ' + (TT_YC[y.trang_thai] || esc(y.trang_thai)) +
    '<br><span class="note">Lý do: ' + esc(y.ly_do) + (y.ghi_chu ? ' · PTN: ' + esc(y.ghi_chu) : '') + '</span></div>';
  async function trangHoSo(lanDau) {
    nutLui(!lanDau);
    let nd = null; try { nd = await dongBoNguoi(); } catch (e) { nd = S.nd || null; }
    const cho = (S.yc || []).find(y => y.trang_thai === 'Chờ duyệt');
    if (nd) { // đã đăng ký: chỉ xem; sửa → đề nghị
      const p = tuMayChu(nd);
      M('<div class="card"><h2>Thông tin cá nhân</h2><div class="pre">🔒 Thông tin đã khóa – gắn với thiết bị này (đăng ký ' + esc(ngayVN(nd.tg)) + '). Muốn sửa: gửi đề nghị kèm lý do, PTN duyệt rồi thông tin tự cập nhật.</div>' +
        '<dl class="kv">' + [['Họ và tên', p.ho_ten], ['Đối tượng', nd.doi_tuong], ['MSSV / mã', p.ma_so], ['Lớp', p.lop], ['Bộ môn / ngành', p.bo_mon], ['Điện thoại', p.sdt], ['Email', p.email]].filter(x => x[1]).map(x => '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl>' +
        (S.yc || []).slice(0, 3).map(dongYC).join('') +
        (cho ? '' : '<details id="de-nghi"><summary class="btn o">✎ Đề nghị sửa thông tin</summary><form id="f" style="margin-top:10px">' + oTT(p) +
          nhap('ly_do', 'Lý do sửa', { req: 1, area: 1, ph: 'VD: nhập sai số điện thoại; đổi lớp…' }) + '<div class="err" id="err"></div><button class="btn g">Gửi đề nghị cho PTN</button></form></details>') +
        '<a class="btn o" href="#/" style="margin-top:10px">Về trang chủ</a></div>');
      if (!$('f')) return;
      ganTT($('f'));
      $('f').onsubmit = async (e) => {
        e.preventDefault(); const [v, loi] = docTT(e.target), ly = e.target.ly_do.value.trim();
        if (loi || !ly) { $('err').textContent = loi || 'Ghi rõ lý do sửa'; return; }
        try { await api('ck_yeu_cau_nd', { may: may(), loai: 'sua', ng: ngTu(v), ly_do: ly }); S.ndXong = false; toast('Đã gửi đề nghị – chờ PTN duyệt'); trangHoSo(false); }
        catch (x) { $('err').textContent = x.message; }
      };
      return;
    }
    const p = hoSo() || {}, chuyen = (S.yc || []).find(y => y.loai === 'chuyen_may' && y.trang_thai === 'Chờ duyệt');
    if (chuyen) {
      M('<div class="card"><h2>Đang chờ PTN duyệt chuyển máy</h2>' + dongYC(chuyen) + '<p class="note">PTN duyệt xong, mở lại trang này là dùng được. Cần gấp: liên hệ PTN.</p><button class="btn o" id="b-tai">Kiểm tra lại</button></div>');
      $('b-tai').onclick = () => { S.ndXong = false; trangHoSo(true); };
      return;
    }
    const cuMay = !!(p && p.ma_so); // máy đã có thông tin từ trước khi khóa → xác nhận một lần
    const dich = (/^#\/(QR[1-8])/.exec(location.hash) || [])[1]; // đang quét QR riêng → báo bước tiếp theo
    M(luuYApp(0) + (dich ? '<div class="pre"><b>Bước 1/2:</b> nhập thông tin cá nhân (chỉ lần đầu). <b>Bước 2/2:</b> điền đơn ' + dich + ' – ' + esc(QR_TEN[dich]) + '.</div>' : '') + '<div class="card"><h2>Thông tin cá nhân (nhập một lần)</h2>' +
      '<div class="warn">⚠ <b>Nhập đúng và đầy đủ.</b> Thông tin chỉ nhập <b>một lần</b>, gắn với thiết bị này và tự điền vào mọi biểu mẫu. Sau khi lưu, muốn sửa phải gửi đề nghị kèm lý do và được PTN duyệt.\n' +
      '• Mỗi người chỉ dùng <b>một thiết bị</b> (điện thoại hoặc máy tính). Thiết bị khác khai cùng MSSV sẽ bị báo lỗi.\n• Không nhập thay người khác.</div>' +
      (cuMay ? '<p class="note">Thông tin đang lưu trên máy này – kiểm tra lại rồi xác nhận.</p>' : '') +
      (S.yc || []).filter(y => y.trang_thai === 'Từ chối').slice(0, 1).map(dongYC).join('') +
      '<form id="f">' + oTT(p) + '<label class="check" style="margin-top:6px"><input type="checkbox" name="xac_nhan"> Tôi đã kiểm tra: thông tin <b>đúng, đầy đủ</b> và là của tôi.</label>' +
      '<div class="err" id="err"></div><div id="o-chuyen"></div><button class="btn g" id="b-luu">' + (dich ? 'Lưu và tiếp tục điền đơn ' + dich + ' ›' : 'Lưu thông tin') + '</button></form></div>');
    ganTT($('f'));
    $('f').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, [v, loi] = docTT(f);
      if (loi) { $('err').textContent = loi; return; }
      if (!f.xac_nhan.checked) { $('err').textContent = 'Đánh dấu ô xác nhận thông tin đúng, đầy đủ'; return; }
      try {
        const r = await api('ck_dang_ky_nd', { may: may(), ng: ngTu(v), xac_nhan: 1 });
        ghi('khsk_ho_so', tuMayChu(r)); S.hs = null; S.ndXong = false; toast('Đã lưu'); if (lanDau) dieuHuong(); else location.hash = '#/'; // quét QR riêng: lưu xong vào thẳng đơn của mã đó
      } catch (x) {
        $('err').textContent = x.message;
        if (x.code === 'MAY_KHAC') { // đã đăng ký ở máy khác → đề nghị chuyển sang máy này
          $('o-chuyen').innerHTML = '<div class="pre"><b>Đã đổi thiết bị?</b> Gửi đề nghị chuyển sang máy này, PTN duyệt thì máy cũ không dùng được nữa.' +
            nhap('ly_do', 'Lý do đổi máy', { req: 1, area: 1, ph: 'VD: mất điện thoại; đổi máy mới…' }) + '<button type="button" class="btn" id="b-chuyen">Gửi đề nghị chuyển máy</button></div>';
          $('b-chuyen').onclick = async () => {
            const ly = f.ly_do.value.trim(); if (!ly) { $('err').textContent = 'Ghi rõ lý do đổi máy'; return; }
            try { await api('ck_yeu_cau_nd', { may: may(), loai: 'chuyen_may', ng: ngTu(v), ly_do: ly }); S.ndXong = false; toast('Đã gửi đề nghị chuyển máy'); trangHoSo(true); }
            catch (x2) { $('err').textContent = x2.message; }
          };
        }
      }
    };
  }

  // ---------------- Biểu mẫu QR1 – QR8 ----------------
  // mã QR dán ở tủ sắt (HL-F4-2) chọn sẵn tủ đó; mã của cả khu (HL-F4) chọn tủ sắt đầu tiên còn ô trống
  const chonTuSat = (ma) => { const ds = tuSatHL(); if (ds.some(t => t.ma === ma)) return ma; const c = ds.filter(t => t.khu.ma === ma); return ((c.find(t => (S.dm.tu_trong[t.ma] || []).length) || c[0]) || {}).ma || ma; };
  async function trangQR(qr, chonSan) {
    $('hb').classList.remove('hide'); nutLui(true);
    M('<div class="spin"></div>');
    await danhMuc();
    const p = hoSo(), gv = p.doi_tuong === 'Giảng viên';
    if (qr === 'QR7') return trangQR7();
    const ngMode = qr === 'QR1' && chonSan === '~NG'; // QR7 → "Đăng ký thí nghiệm ngoài giờ": dùng lại form QR1, mục đích cố định ngoai_gio
    let h = (ngMode ? '<h2>QR7 – Đăng ký thí nghiệm ngoài giờ</h2>' + chuyenQR7('ng') + (gv ? '<div class="warn">Đăng ký thí nghiệm ngoài giờ dành cho sinh viên.</div>' : '') : '<h2>' + qr + ' – ' + esc(QR_TEN[qr]) + '</h2>' + congDung(qr)) + '<div class="pre"><b>✓ Người đăng ký:</b> ' + esc(p.ho_ten + ' · ' + p.ma_so + ' · ' + p.sdt) + ' <a class="lnk" href="#/ho-so">Thông tin</a></div>';
    if ((qr === 'QR2' || qr === 'QR4') && !gv) h += '<div class="warn">' + qr + ' dành cho giảng viên. Nếu bạn là giảng viên, sửa "Đối tượng" trong thông tin cá nhân.</div>';
    const ds = await hoSoCuaToi().catch(() => []);
    const dotNG = qr === 'QR1' && !gv && (hoSo() || {}).ma_so ? await api('ck_dot_ng', { ma_so: hoSo().ma_so }).catch(() => []) : []; // đợt ngoài giờ đã duyệt của nhóm
    const chonHS = ds.length ? chonO('hs', 'Thuộc hồ sơ đề tài (nếu có)', ds.map(x => [x.id, x.id + ' – ' + x.ten])) : '';
    let f = '';
    switch (qr) {
      case 'QR1':
        { // Mục đích sử dụng: đồ án / NCKH (hồ sơ QR7 có tên mình) → chỉ phòng, thiết bị đã đăng ký; nội dung khác → phòng quản lý (S.dm.phong_qr1); giảng viên chọn mọi phòng
          const pql = (S.dm.phong_qr1 || []).join(', ');
          const muc = (gv ? [] : ds).map(x => ['hs:' + x.id, '<b>Đồ án / NCKH ' + esc(x.id) + '</b> – ' + esc(x.ten)])
            .concat(dotNG.map(x => ['ng:' + x.id, '<b>🌙 Ngoài giờ ' + esc(x.id) + '</b> – ' + esc(x.ten_mon) + ' <span class="note">(từ ' + esc(x.tu.split('-').reverse().join('/')) + ')</span>']), [['th', 'Học thực hành'], ['khac', 'Nội dung khác']]);
          f = chon('noi_dung', 'Nội dung đăng ký', ['Mượn phòng', 'Mượn thiết bị – dụng cụ', 'Mượn phòng + thiết bị – dụng cụ'], { v: 'Mượn phòng', req: 1 }) +
            (ngMode ? '<input type="radio" name="muc" value="ngoai_gio" checked hidden>' : chon('muc', 'Mục đích sử dụng', muc, { v: !gv && ds.length ? 'hs:' + ds[0].id : dotNG.length ? 'ng:' + dotNG[0].id : 'khac', req: 1,
              h: gv ? '' : 'Đồ án / NCKH: chỉ mượn được phòng, thiết bị đã đăng ký trong hồ sơ QR7. Học thực hành: phòng của lớp học phần theo thời khóa biểu. Ngoài giờ <mã>: buổi làm theo đợt thí nghiệm ngoài giờ đã duyệt (tự duyệt; đăng ký đợt ở QR7). Nội dung khác: mượn phòng, thiết bị tại ' + esc(pql) + '.' })) +
            '<div id="o-muc"></div>' + (ngMode ? '' : nhap('ngay', 'Ngày sử dụng', { type: 'date', v: homNay(), req: 1 }) +
            '<div class="hai">' + nhap('gio_bd', 'Giờ bắt đầu', { type: 'time', v: gioNay(), req: 1 }) + nhap('gio_kt', 'Giờ trả', { type: 'time', v: gioNay(180), req: 1 }) + '</div>') +
            '<div id="o-tb"></div><div id="o-khung"></div><div id="o-dc-them">' + truong('Thiết bị, dụng cụ cần mượn thêm', '<div class="h">Tên, số lượng (bắt buộc), ghi chú – mỗi thứ một khung.</div><div id="dc-them"></div><button type="button" class="lnk" id="them-dc">+ Thêm thiết bị, dụng cụ</button>') + '</div>' +
            nhap('gvhd', 'Giảng viên hướng dẫn / giảng viên dạy thực hành');
        }
        break;
      case 'QR2':
        { // thiết bị phòng D11.01 (kho thiết bị cho mượn) + gõ tay thiết bị ngoài danh sách; Dùng cho thay cho "Mục đích sử dụng"
          const tb = dsTB(PHONG_TB_QR2), mon = dsMonGV('');
          f = truong('Thiết bị cần mượn (phòng ' + PHONG_TB_QR2 + ')', tb.length ? '<input type="search" id="tim-tb" placeholder="Tìm tên thiết bị…">' : '<div class="h">Phòng ' + PHONG_TB_QR2 + ' chưa có thiết bị trong danh mục – nhập ở ô dưới.</div>', { req: 1 }) +
            '<div id="o-tb2">' + (tb.length ? chon('thiet_bi', '', tb, { nhieu: 1 }) : '') + '</div>' +
            truong('Thiết bị khác (ngoài danh sách)', '<div class="h">Không có trong danh sách trên thì ghi vào đây. Có tên thiết bị thì phải nhập số lượng.</div><div id="tb-khac"></div><button type="button" class="lnk" id="them-tb-khac">+ Thêm thiết bị</button>') +
            '<div class="hai">' + nhap('tu_ngay', 'Ngày mượn', { type: 'date', v: homNay(), req: 1 }) + nhap('den_ngay', 'Ngày dự kiến trả', { type: 'date', req: 1, h: 'Tối đa 03 tháng kể từ ngày mượn' }) + '</div>' +
            chon('dung_cho', 'Dùng cho', [['lop', 'Lớp thực hành'], ['hs', 'Đồ án / đề tài của sinh viên (hồ sơ QR7)'], ['ca_nhan', 'Đề tài cá nhân']], { v: 'lop', req: 1 }) +
            '<div id="o-lop">' + (mon.length ? chonO('lop_hp', 'Môn thực hành – giảng viên', mon, { h: 'Mỗi môn – giảng viên một dòng (GV dạy nhiều nhóm chỉ chọn một lần)' })
              : nhap('mon_tu_nhap', 'Môn thực hành – giảng viên', { ph: 'VD: TH Bào chế 1 – ThS. Nguyễn Văn A', h: 'Chưa có thời khóa biểu học kỳ trên hệ thống – gõ tên môn và giảng viên' })) + '</div>' +
            '<div id="o-hs" class="hide">' + nhap('hs', 'Mã hồ sơ đề tài', { ph: 'VD: KL-2627-015' }) + '</div>' +
            '<div id="o-ca-nhan" class="hide">' + nhap('de_tai', 'Tên đề tài (không bắt buộc)') + '</div>' +
            nhap('noi_su_dung', 'Nơi sử dụng thiết bị', { ph: 'Phòng / địa điểm' });
        }
        break;
      case 'QR3':
        f = chonO('lop_hp', 'Môn thực hành – giảng viên', dsMonGV('hc').concat([[MON_TAY, '✎ Môn khác – nhập thủ công (không có trong thời khóa biểu)']]), { req: 1, h: 'Mỗi môn – giảng viên một dòng (GV dạy nhiều nhóm chỉ chọn một lần); số liệu ghi vào biên bản bàn giao hóa chất của môn, học kỳ ' + esc(S.dm.hk) }) + '<div id="o-mon-tay" class="hide">' + nhap('mon_tu_nhap', 'Tên môn thực hành – giảng viên', { ph: 'VD: TH Hóa phân tích – ThS. Nguyễn Văn A', req: 1 }) + '</div>' + '<div id="o-dong"></div>' +
          nhap('ngay_can', 'Ngày cần nhận', { type: 'date', v: homNay() }) +
          nhap('gvhd', 'Giảng viên dạy thực hành', { h: 'Sinh viên đăng ký thay giảng viên: ghi tên giảng viên' });
        break;
      case 'QR4':
        f = chon('phong', 'Phòng mượn chìa khóa (chọn được nhiều phòng)', dsPhong(), { nhieu: 1, req: 1 }) + nhap('ngay', 'Ngày', { type: 'date', v: homNay(), req: 1 }) +
          '<div class="hai">' + nhap('gio_bd', 'Giờ nhận', { type: 'time', v: gioNay() }) + nhap('gio_tra', 'Giờ dự kiến trả chìa khóa', { type: 'time', req: 1 }) + '</div>' +
          nhap('muc_dich', 'Mục đích', { req: 1 }) + nhap('hoc_phan', 'Học phần / lớp (nếu có)');
        break;
      case 'QR5':
        f = chon('phong', 'Phòng sử dụng (chọn được nhiều phòng)', dsPhong(), { nhieu: 1, req: 1 }) + '<div id="o-tb"></div>' + nhap('muc_dich', 'Mục đích sử dụng', { req: 1 }) +
          nhap('gvhd', 'Giảng viên hướng dẫn / giảng viên dạy thực hành') + nhap('so_nguoi', 'Số người sử dụng', { type: 'number', v: 1 }) +
          chon('tinh_trang_truoc', 'Tình trạng thiết bị trước khi sử dụng', ['Bình thường', 'Bất thường'], { v: 'Bình thường' }) + nhap('ghi_chu', 'Ghi chú / bất thường (nếu có)') + chonHS;
        break;
      case 'QR6':
        f = chonPhongNhom('Phòng / tủ sắt hành lang đề nghị sử dụng (chọn được nhiều – mỗi nơi một tủ / ô)', { req: 1 }, dsKhuTu().map(x => ({ ma: x[0], html: '🗄 ' + x[1] })), chonSan ? chonTuSat(chonSan) : '') + '<div id="o-tu"></div>' +
          ((S.dm.khu_tu || []).length && S.dm.tu_hl_gh && S.dm.tu_hl_gh.nguoi ? '<div class="note" style="margin:-6px 0 12px">Tủ sắt hành lang mượn theo ô: mỗi người tối đa ' + S.dm.tu_hl_gh.nguoi + ' ô' + (S.dm.tu_hl_gh.nhom ? ', mỗi nhóm đề tài tối đa ' + S.dm.tu_hl_gh.nhom + ' ô' : '') + '.</div>' : '') +
          ((S.dm.khu_tu || []).length && !gv ? '<div class="note" style="margin:-6px 0 12px">' + (ds.length ? 'Tủ sắt hành lang mượn cho nhóm đề tài: chọn hồ sơ ở ô "Thuộc hồ sơ đề tài" bên dưới (hạn trả không quá ngày kết thúc đề tài).' : '⚠ Tủ sắt hành lang chỉ cho sinh viên có hồ sơ đề tài QR7 đã được PTN duyệt – bạn chưa có hồ sơ nào.') + '</div>' : '') +
          '<div class="hai">' + nhap('tu_ngay', 'Ngày bắt đầu', { type: 'date', v: homNay(), req: 1 }) + nhap('den_ngay', 'Ngày dự kiến trả tủ', { type: 'date', req: 1 }) + '</div>' +
          nhap('muc_dich', 'Mục đích sử dụng tủ', { req: 1 }) + nhap('do_dung', 'Đồ dùng cất trong tủ') + nhap('gvhd', 'Giảng viên hướng dẫn') + chonHS;
        break;
      case 'QR8': // hai nhánh: lớp thực hành (biên bản dụng cụ của lớp) / Đồ án – KLTN – NCKH (biên bản dụng cụ của hồ sơ QR7)
        f = chon('nhanh', 'Mượn thêm dụng cụ cho', [['lop', '<b>Lớp học thực hành</b><br><span class="note">Theo lớp học phần – ghi vào biên bản dụng cụ của lớp</span>'],
          ['hs', '<b>Đồ án / KLTN / NCKH</b><br><span class="note">Theo hồ sơ đề tài (QR7) – ghi vào biên bản dụng cụ của đề tài</span>']], { v: ds.length && !gv ? 'hs' : 'lop', req: 1 }) +
          '<div id="o-lop">' + chonO('lop_hp', 'Lớp học phần thực hành', S.dm.lop.map(l => [l.ma_lhp, l.ten_mon + ' – ' + l.lop + (l.nhom ? ' nhóm ' + l.nhom : '') + (l.gv ? ' – ' + l.gv : '') + (l.bb_dc ? '' : ' (chưa có biên bản dụng cụ)')]).concat([[MON_TAY, '✎ Lớp khác – nhập tay (không có trong thời khóa biểu)']]), { req: 1 }) + '<div id="o-lop-tay" class="hide">' + nhap('lop_tu_nhap', 'Môn – lớp – giảng viên', { ph: 'VD: TH Vi sinh – DHDUOC18A nhóm 2 – ThS. Nguyễn Văn A', req: 1 }) +
            nhap('phong_tu_nhap', 'Phòng sử dụng', { ph: 'VD: D11.02' }) + '</div></div>' +
          '<div id="o-hs" class="hide">' + (ds.length ? chonO('hs_chon', 'Hồ sơ đề tài của bạn', ds.map(x => [x.id, x.id + ' – ' + x.ten]), { v: ds[0].id }) : '') +
          nhap('hs_ma', ds.length ? 'Hoặc nhập mã hồ sơ khác' : 'Mã hồ sơ đề tài', { ph: 'VD: KL-2627-015', h: gv ? 'Giảng viên nhập mã hồ sơ của nhóm mình hướng dẫn (in trên đơn QR7).' : ds.length ? '' : 'Không thấy hồ sơ đã duyệt có MSSV của bạn – nhập mã hồ sơ in trên đơn QR7.', req: !ds.length }) +
          '<div id="hs-tb" class="note" style="margin-bottom:12px"></div></div><div id="o-dong"></div>' +
          nhap('den_ngay', 'Ngày trả', { type: 'date', v: homNay(1), req: 1 }) + nhap('muc_dich', 'Mục đích') ;
        break;
    }
    M(h + '<form class="card" id="f" autocomplete="off">' + f + camKet(qr) + '<div id="err" class="err"></div><button class="btn" id="sb">Gửi đăng ký</button></form>');
    const form = $('f'); danhDau(form); ganNhomPhong(form);
    // khung giờ của thiết bị mượn theo khung (QR1): lịch ngày đã chọn – khung trống chọn được, tối đa 2 khung liền nhau / thiết bị
    const KH = {};
    const veKhung = async () => {
      const box = $('o-khung'); if (!box) return;
      if (form.dataset.muc === 'ngoai_gio') { box.innerHTML = ''; Object.keys(KH).forEach(k => delete KH[k]); return; } // đơn đợt ngoài giờ: khung giờ chọn ở từng buổi (QR1)
      const ngay = (form.querySelector('[name=ngay]') || {}).value, ids = [...form.querySelectorAll('[name=thiet_bi]:checked')].map(i => i.value).filter(id => (S.dm.thiet_bi.find(t => t.id === id) || {}).khung_gio);
      Object.keys(KH).forEach(id => { if (ids.indexOf(id) < 0) delete KH[id]; });
      const gio = (khoa) => ['gio_bd', 'gio_kt'].forEach(n => { const i = form.querySelector('[name=' + n + ']'); if (i) { i.readOnly = khoa; i.classList.toggle('khoa', khoa); } });
      if (!ids.length || !ngay) { box.innerHTML = ''; gio(false); return; }
      box.innerHTML = '<div class="spin"></div>';
      let r; try { r = await api('ck_lich_khung', { ngay, tb: ids }); } catch (e) { box.innerHTML = '<div class="warn">' + esc(e.message) + '</div>'; return; }
      const NHAN = { trong: '', da_dk: 'Đã có người đăng ký', qua: 'Đã qua giờ', khoa: 'Khóa' };
      r.thiet_bi.forEach(t => { KH[t.id] = (KH[t.id] || []).filter(k => (t.khung.find(x => x.k === k) || {}).tt === 'trong'); });
      const dienGio = () => { const ks = [].concat(...Object.values(KH)); gio(!!ks.length); if (!ks.length) return;
        form.querySelector('[name=gio_bd]').value = ks.map(k => k.slice(0, 5)).sort()[0]; form.querySelector('[name=gio_kt]').value = ks.map(k => k.slice(6)).sort().pop(); };
      box.innerHTML = r.thiet_bi.map(t => truong('Khung giờ mượn – ' + esc(t.ten) + ' (' + esc(t.khung_gio) + ' phút / khung)',
        (r.nghi ? '<div class="warn">Ngày ' + esc(ngay.split('-').reverse().join('/')) + ' là ngày nghỉ – chọn ngày từ thứ 2 đến thứ 7.</div>' : '') +
        '<div class="khung">' + t.khung.map(k => '<button type="button" class="kg kg-' + k.tt + ((KH[t.id] || []).indexOf(k.k) >= 0 ? ' chon' : '') + '" data-kg-tb="' + esc(t.id) + '" data-kg="' + esc(k.k) + '"' + (k.tt !== 'trong' ? ' disabled' : '') + '>' +
          esc(k.k.replace('-', ' – ')) + (NHAN[k.tt] ? '<small>' + esc(k.ly_do || NHAN[k.tt]) + '</small>' : '') + '</button>').join('') + '</div>' +
        '<div class="h">Chọn tối đa ' + r.toi_da + ' khung liền nhau. Đến PTN nhận thiết bị đúng giờ: quá ' + r.phut_tu_dong + ' phút từ giờ bắt đầu khung chưa nhận thì đơn tự đóng, khung mở cho người khác.</div>', { req: 1 })).join('');
      box.querySelectorAll('[data-kg]').forEach(b => { b.onclick = () => {
        const t = r.thiet_bi.find(x => x.id === b.dataset.kgTb), hop = t.khung.map(x => x.k), k = b.dataset.kg; let c = (KH[t.id] || []).slice();
        if (c.indexOf(k) >= 0) c = c.filter(x => x !== k);
        else { c.push(k); c.sort((a, z) => hop.indexOf(a) - hop.indexOf(z));
          const lien = c.every((x, i) => !i || (hop.indexOf(x) === hop.indexOf(c[i - 1]) + 1 && x.slice(0, 5) === c[i - 1].slice(6)));
          if (c.length > r.toi_da || !lien) c = [k]; }
        KH[t.id] = c; box.querySelectorAll('[data-kg-tb="' + t.id + '"]').forEach(x => x.classList.toggle('chon', c.indexOf(x.dataset.kg) >= 0)); dienGio(); }; });
      dienGio();
    };
    form.khungChon = () => { const o = {}; Object.keys(KH).forEach(id => { if (KH[id].length) o[id] = KH[id]; }); return o; };
    form.khungThieu = () => [...form.querySelectorAll('[name=thiet_bi]:checked')].map(i => S.dm.thiet_bi.find(t => t.id === i.value)).filter(t => t && t.khung_gio && !(KH[t.id] || []).length).map(t => t.ten);
    const phongChon = () => [...form.querySelectorAll('[name=phong]:checked')].map(i => i.value);
    // thiết bị của các phòng đã chọn (giữ lựa chọn cũ khi đổi phòng)
    const chuanP = (p) => String(p || '').toUpperCase().replace(/^([A-Z]+)0+(?=\d)/, '$1'); // TKB ghi "D9.03" ↔ danh mục "D09.03"
    const phongLop = (l) => { const ds = String(l.phong || '').split(/[\s,;]+/).map(chuanP); return S.dm.phong.map(p => p.ma).filter(p => ds.indexOf(chuanP(p)) >= 0); }; // phòng của lớp (TKB) có trong danh mục
    const dotQR1 = () => qr === 'QR1' && form.dataset.muc === 'ngd' ? dotNG.find(z => z.id === form.dataset.ng) : null;
    const hsQR1 = () => qr === 'QR1' && form.dataset.muc === 'hs' ? ds.find(y => y.id === form.dataset.hs) : null;
    const veTB = () => { if (!$('o-tb')) return; const ps = phongChon(), cu = [...form.querySelectorAll('[name=thiet_bi]:checked')].map(i => i.value), x = hsQR1(), y = dotQR1(), gioi = x ? x.thiet_bi || [] : y ? y.thiet_bi || [] : null;
      $('o-tb').innerHTML = ps.length ? chon('thiet_bi', x || y ? 'Thiết bị đã đăng ký trong ' + (x ? 'hồ sơ ' + esc(x.id) : 'đợt ngoài giờ ' + esc(y.id)) + ' (chọn thiết bị cần dùng)' + (ps.some(p => pChung().indexOf(p) >= 0) ? ' + thiết bị phòng dùng chung' : '') : 'Thiết bị sử dụng (nếu có)',
        [].concat(...ps.map(p => dsTB(p).filter(t => !gioi || gioi.indexOf(t[0]) >= 0 || pChung().indexOf(p) >= 0).map(t => [t[0], (ps.length > 1 ? '<span class="note">' + esc(p) + ' · </span>' : '') + t[1], t[2]]))), { nhieu: 1, v: cu }) : ''; hienDC(); veLich(); };
    // phòng dùng chung (điều phối: S.dm.phong_qr1) – đồ án / thực hành chọn thêm được; khung "mượn thêm" hiện khi không phải đồ án hoặc có chọn phòng dùng chung
    const pChung = () => qr === 'QR1' ? S.dm.phong_qr1 || [] : [];
    const hienDC = () => { if ($('o-dc-them')) $('o-dc-them').classList.toggle('hide', !!hsQR1() && !phongChon().some(p => pChung().indexOf(p) >= 0)); };
    // QR1 – khung dưới "Mục đích sử dụng": đồ án → thông tin hồ sơ, phòng đã đăng ký; nội dung khác → ô nội dung + phòng quản lý
    // ô giảng viên: tự điền theo hồ sơ / lớp; chỉ thay khi ô trống hoặc còn giá trị đã tự điền (không đè chữ người dùng gõ)
    const dienGV = (ten) => { const g = form.querySelector('[name=gvhd]'); if (!g || !ten) return; if (!g.value || g.value === g.dataset.tuDien) { g.value = ten; g.dataset.tuDien = ten; } };
    // gửi xong đơn ngoài giờ: nói đúng GV nào nhận đơn trên web, GV nào chưa có tài khoản (in đơn, lấy chữ ký trực tiếp)
    const tbXNGui = (xn) => { const vai = (x) => (x.vai === 'th' ? 'GV dạy thực hành' : 'GV quản lý phòng ' + esc(x.phong)) + (x.ten ? ' <b>' + esc(x.ten) + '</b>' : '');
      const co = xn.filter(x => x.web), chua = xn.filter(x => !x.web);
      return (co.length ? 'Đơn đã gửi tới ' + co.map(vai).join(', ') + ' để xác nhận trực tuyến. ' : '') +
        chua.map(x => '<br>⚠ ' + (x.vai === 'th' && !x.ten ? 'Lớp chưa có tên GV dạy thực hành trong thời khóa biểu' : vai(x) + ' chưa có tài khoản trên web') + ' – <b>in đơn và lấy chữ ký trực tiếp</b>.').join('') +
        (chua.length ? '<br>' + (co.length ? 'Đủ chữ ký / xác nhận thì nộp đơn cho PTN duyệt.' : 'Lấy đủ chữ ký rồi nộp đơn cho PTN duyệt.') : '<br>Tất cả GV đồng ý là đơn được duyệt, không cần in.') + ' Theo dõi ở <b>Đơn của tôi</b>.'; };
    // thành viên nhóm (thí nghiệm ngoài giờ): ô không có name → không lẫn vào giaTri(); đọc riêng bằng docTV()
    const dongTVNG = (m) => '<div class="tv-ng" style="display:flex;gap:6px;margin-bottom:6px"><input data-k="ho_ten" placeholder="Họ tên" value="' + esc(m.ho_ten || '') + '" style="flex:2"><input data-k="ma_so" placeholder="MSSV" inputmode="numeric" value="' + esc(m.ma_so || '') + '" style="flex:1"><input data-k="sdt" placeholder="Điện thoại" inputmode="tel" value="' + esc(m.sdt || '') + '" style="flex:1"><button type="button" class="lnk" data-xoa-tv title="Bỏ dòng">✕</button></div>';
    const docTV = () => [...form.querySelectorAll('#tv-ng .tv-ng')].map(r => { const o = {}; r.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.value.trim(); }); return o; }).filter(m => m.ho_ten || m.ma_so);
    // lịch học thực hành (TKB) tại các phòng đã chọn – để nhóm tránh giờ lớp khác đang học (trùng giờ: cần GV đang dạy đồng ý)
    const veLich = () => { const box = $('o-lich'); if (!box) return; const ps = phongChon().map(chuanP);
      const l = S.dm.lop.filter(y => y.thu && String(y.phong || '').split(/[\s,;]+/).map(chuanP).some(p => ps.indexOf(p) >= 0)), da = {}, dong = [];
      l.forEach(y => { const k = y.phong + '|' + y.thu + '|' + y.tiet + '|' + y.ma_lhp; if (da[k]) return; da[k] = 1; dong.push('<div>• ' + esc(y.phong) + ': thứ ' + esc(y.thu) + ', tiết ' + esc(y.tiet || '') + ' – ' + esc(y.ten_mon) + ' – ' + esc(y.lop) + (y.gv ? ' (' + esc(y.gv) + ')' : '') + '</div>'); });
      box.innerHTML = dong.length ? '<div class="pre"><b>📅 Lịch học thực hành tại phòng đã chọn</b> (học kỳ ' + esc(S.dm.hk || '') + ')' + dong.slice(0, 15).join('') + (dong.length > 15 ? '<div class="note">… còn ' + (dong.length - 15) + ' buổi</div>' : '') + '<div class="note">Làm trùng giờ lớp khác đang học: cần GV đang dạy đồng ý cho vào.</div></div>' : ''; };
    const veMuc = () => {
      const box = $('o-muc'); if (!box) return;
      const m = (form.querySelector('[name=muc]:checked') || {}).value || 'khac', x = m.indexOf('hs:') === 0 ? ds.find(y => y.id === m.slice(3)) : null;
      const nd = (form.querySelector('[name=muc_dich]') || {}).value || '', tenP = (p) => '<b>' + esc(p) + '</b> – ' + esc((S.dm.phong.find(q => q.ma === p) || {}).ten || '');
      const pc = pChung(), them = (ps) => ps.concat(pc.filter(p => ps.indexOf(p) < 0)), tenP2 = (p, rieng) => tenP(p) + (rieng.indexOf(p) < 0 ? ' <span class="note">(phòng dùng chung)</span>' : '');
      const oPhong = (ps) => chon('phong', 'Phòng (chọn được nhiều phòng)', them(ps).map(p => [p, tenP2(p, ps)]), { nhieu: 1, v: ps.length === 1 ? ps : [], req: 1, h: 'Phòng dùng chung ' + esc(pc.join(', ')) + ': mượn được mọi thiết bị, dụng cụ của phòng.' });
      const y = m.indexOf('ng:') === 0 ? dotNG.find(z => z.id === m.slice(3)) : null;
      form.dataset.muc = x ? 'hs' : y ? 'ngd' : m === 'th' || m === 'ngoai_gio' ? m : 'khac'; form.dataset.hs = x ? x.id : ''; form.dataset.ng = y ? y.id : '';
      if (y) { // buổi làm theo đợt ngoài giờ đã duyệt: tự điền, chỉ chọn ngày – giờ – thiết bị
        const ps = String(y.phong || '').split(/\s*,\s*/).filter(Boolean), vn = (x) => x.split('-').reverse().join('/');
        box.innerHTML = '<div class="pre">🌙 Đợt ngoài giờ <b>' + esc(y.id) + '</b> – ' + esc(y.ten_mon) + ' – ' + esc(y.lop_th) + '<br>Nội dung: ' + esc(y.noi_dung) + '<br>Trưởng nhóm: ' + esc(y.truong_nhom) + ' · ' + y.so_tv + ' thành viên' + (y.gvhd ? ' · GV dạy TH: ' + esc(y.gvhd) : '') +
          '<br>Hiệu lực: <b>từ ' + vn(y.tu) + ' đến khi PTN kết thúc đợt</b> · phòng đã đăng ký: <b>' + esc(ps.join(', ')) + '</b><br><span class="note">GV đã xác nhận cả đợt – buổi này gửi xong là được duyệt, không cần GV xác nhận lại. Chọn "Ngày sử dụng" từ ngày bắt đầu đợt trở đi.</span></div>' +
          oPhong(ps) + nhap('muc_dich', 'Nội dung buổi này (không bắt buộc)', { v: nd, ph: 'VD: đo mẫu lặp lại lần 2' });
        dienGV(y.gvhd);
      } else if (m === 'ngoai_gio') { // thí nghiệm ngoài giờ: lớp học phần + nhóm + phòng bất kỳ (phòng của lớp, dùng chung, phòng khác ngoài lịch học) + đến ngày
        const cu = (form.querySelector('[name=lop_hp]') || {}).value || '', l = S.dm.lop.find(y => y.ma_lhp === cu), ps = l ? phongLop(l) : [], tv = docTV();
        const khac = S.dm.phong.map(p => p.ma).filter(p => them(ps).indexOf(p) < 0), den = (form.querySelector('[name=den_ngay_ng]') || {}).value || '', tu = (form.querySelector('[name=ngay]') || {}).value || homNay();
        box.innerHTML = '<div class="pre">Nhóm sinh viên đăng ký vào PTN làm thí nghiệm ngoài giờ học thực hành. Gửi xong, đơn hiện trên điện thoại: <b>in đơn, lấy chữ ký GV dạy thực hành và GV quản lý phòng, nộp PTN</b> – hoặc chờ hai GV <b>xác nhận trực tuyến</b> (đủ xác nhận là đơn được duyệt, không cần in).</div>' +
          (S.dm.lop.length ? chonO('lop_hp', 'Lớp học phần thực hành', S.dm.lop.map(y => [y.ma_lhp, y.ten_mon + ' – ' + y.lop + (y.nhom ? ' nhóm ' + y.nhom : '') + (y.gv ? ' – ' + y.gv : '') + (y.phong ? ' (' + y.phong + ')' : '')]), { v: cu, req: 1, h: 'Theo thời khóa biểu học kỳ ' + esc(S.dm.hk || '') })
            : '<div class="warn">Chưa có thời khóa biểu thực hành học kỳ này – liên hệ PTN.</div>') +
          nhap('muc_dich', 'Nội dung thí nghiệm', { v: nd, req: 1, ph: 'VD: Bài 3 – định lượng vitamin C, làm lại mẫu' }) +
          truong('Thành viên nhóm (ngoài bạn)', '<div class="h">Bạn là trưởng nhóm. Họ tên, MSSV (bắt buộc), điện thoại – mỗi bạn một dòng.</div><div id="tv-ng">' + tv.map(dongTVNG).join('') + '</div><button type="button" class="lnk" id="them-tv-ng">+ Thêm thành viên</button>') +
          (l ? (ps.length ? '' : '<div class="warn">Phòng của lớp trong thời khóa biểu chưa có trong danh mục – chọn phòng dùng chung hoặc phòng khác.</div>') + oPhong(ps) +
            (ps.length ? '<div class="note" style="margin:-4px 0 8px">Phòng thực hành của lớp (<b>' + esc(ps.join(', ')) + '</b>) luôn được ghi vào đơn, có chỗ ký của GV quản lý phòng. Phòng dùng chung do cán bộ PTN quản lý, không cần GV quản lý phòng ký.</div>' : '') +
            (khac.length ? '<details class="ngoai-ds"><summary>Phòng khác – ngoài lịch học (' + khac.length + ' phòng)</summary>' + chon('phong', 'Phòng khác', khac.map(p => [p, tenP(p)]), { nhieu: 1, v: [] }) + '</details>' : '') + '<div id="o-lich"></div>' : '') +
          '<div class="hai">' + nhap('ngay', 'Từ ngày', { type: 'date', v: tu, req: 1 }) + nhap('den_ngay_ng', 'Dự kiến kết thúc (không bắt buộc)', { type: 'date', v: den }) + '</div><div class="note" style="margin:-4px 0 8px">Đợt còn hiệu lực đến khi PTN xác nhận kết thúc. Giờ vào – ra chọn khi quét <b>QR1</b> mỗi buổi đến làm.</div>';
        dienGV(l && l.gv);
        $('them-tv-ng').onclick = () => $('tv-ng').insertAdjacentHTML('beforeend', dongTVNG({}));
        $('tv-ng').onclick = (e) => { const b = e.target.closest('[data-xoa-tv]'); if (b) b.closest('.tv-ng').remove(); };
      } else if (m === 'th') { // học thực hành: chọn lớp học phần (TKB học kỳ) → chỉ phòng của lớp
        const cu = (form.querySelector('[name=lop_hp]') || {}).value || '', l = S.dm.lop.find(y => y.ma_lhp === cu), ps = l ? phongLop(l) : [];
        box.innerHTML = S.dm.lop.length ? chonO('lop_hp', 'Lớp học phần thực hành', S.dm.lop.map(y => [y.ma_lhp, y.ten_mon + ' – ' + y.lop + (y.nhom ? ' nhóm ' + y.nhom : '') + (y.gv ? ' – ' + y.gv : '') + (y.phong ? ' (' + y.phong + ')' : '')]), { v: cu, req: 1, h: 'Theo thời khóa biểu học kỳ ' + esc(S.dm.hk || '') })
          + (l ? (ps.length ? '' : '<div class="warn">Phòng của lớp trong thời khóa biểu chưa có trong danh mục – chỉ chọn được phòng dùng chung; liên hệ PTN.</div>') + oPhong(ps) : '')
          + nhap('muc_dich', 'Nội dung công việc (không bắt buộc)', { v: nd, ph: 'VD: chuẩn bị mẫu bài 3' })
          : '<div class="warn">Chưa có thời khóa biểu thực hành học kỳ này – chọn "Nội dung khác" hoặc liên hệ PTN.</div>';
        dienGV(l && l.gv);
      } else if (x) {
        const tb = x.thiet_bi || [], ps = String(x.phong || '').split(/\s*,\s*/).filter(Boolean).concat(tb.map(id => (S.dm.thiet_bi.find(t => t.id === id) || {}).phong).filter(Boolean)).filter((v, i, a) => a.indexOf(v) === i);
        box.innerHTML = '<div class="pre">Hồ sơ <b>' + esc(x.id) + '</b> – ' + esc(x.ten) + (x.gvhd ? '<br>GVHD: ' + esc(x.gvhd) : '') + '<br>Phòng đã đăng ký: <b>' + esc(ps.join(', ') || 'chưa có') + '</b> · thiết bị đã đăng ký: <b>' + tb.length + '</b></div>' +
          (ps.length ? '' : '<div class="warn">Hồ sơ chưa đăng ký phòng riêng – chỉ chọn được phòng dùng chung; cần phòng khác liên hệ PTN bổ sung hồ sơ QR7.</div>') + oPhong(ps) +
          nhap('muc_dich', 'Nội dung công việc (không bắt buộc)', { v: nd, ph: 'VD: chạy mẫu đợt 2' });
        dienGV(x.gvhd);
      } else {
        const pql = S.dm.phong_qr1 || [];
        box.innerHTML = nhap('muc_dich', 'Ghi rõ nội dung sử dụng', { v: nd, req: 1 }) + (gv ? chonPhongNhom('Phòng (chọn được nhiều phòng)', { req: 1 })
          : chon('phong', 'Phòng (chọn được nhiều phòng)', pql.map(p => [p, tenP(p)]), { nhieu: 1, v: pql.length === 1 ? pql : [], req: 1, h: 'Nội dung khác chỉ mượn phòng, thiết bị tại phòng quản lý. Phòng khác: đăng ký trong hồ sơ đồ án / NCKH (QR7).' }));
        if (gv) ganNhomPhong(form);
      }
      hienDC();
      danhDau(box); khongTuDien(box);
    };
    // mỗi phòng đã chọn một sơ đồ tủ (chọn một tủ trống / phòng)
    const veTu = () => {
      const cu = {}; form.querySelectorAll('[name^="tu_"]:checked').forEach(i => { cu[i.name] = i.value; });
      $('o-tu').innerHTML = phongChon().map(v => { const khu = tuSatHL().find(x => x.ma === v), ph = S.dm.phong.find(x => x.ma === v) || khu; if (!ph) return '';
        const trong = S.dm.tu_trong[v] || [], n = khu ? +ph.so_tu : +ph.so_tu || 20, ten = 'tu_' + v;
        return truong(khu ? 'Chọn ô – ' + esc(khu.ten) + ' (chỉ ô trống)' : 'Chọn tủ – phòng ' + v + ' (chỉ tủ trống)', '<div class="tu">' + Array.from({ length: n }, (_, i) => { const so = pad(i + 1), ok = trong.indexOf(so) >= 0;
          return '<label class="' + (ok ? '' : 'tat') + '"><input type="radio" name="' + ten + '" value="' + so + '"' + (ok ? '' : ' disabled') + (cu[ten] === so ? ' checked' : '') + '><span>' + so + '</span></label>'; }).join('') + '</div><div class="note">' + trong.length + (khu ? ' ô trống / ' : ' tủ trống / ') + n + '</div>', { req: 1 }); }).join('');
    };
    const veDong = async () => {
      const box = $('o-dong'); if (!box) return;
      const nh = (form.querySelector('[name=nhanh]:checked') || {}).value || 'lop';
      if ($('o-lop')) $('o-lop').classList.toggle('hide', nh !== 'lop');
      if ($('o-hs')) $('o-hs').classList.toggle('hide', nh !== 'hs');
      let dong = [], ten = '';
      if (nh === 'hs') {
        const ma = ((form.querySelector('[name=hs_ma]') || {}).value || (form.querySelector('[name=hs_chon]') || {}).value || '').trim().toUpperCase();
        if (!ma) { $('hs-tb').innerHTML = ''; return veBang('Dụng cụ cần mượn thêm', 'Nhập mã hồ sơ đề tài ở trên (in trên đơn QR7) để hiện dụng cụ trong biên bản của đề tài; hoặc gõ dụng cụ cần mượn ở dưới.', []); }
        let x = ds.find(y => y.id === ma);
        if (!x) { $('hs-tb').innerHTML = '<div class="spin"></div>';
          try { x = await api('ck_ho_so_ma', { ma, ma_so: p.ma_so, doi_tuong: p.doi_tuong }); $('hs-tb').innerHTML = '✓ ' + esc(x.id + ' – ' + x.ten); }
          catch (err) { $('hs-tb').innerHTML = '<div class="warn">' + esc(err.message) + '</div>'; delete form.dataset.hs; return veBang('Dụng cụ cần mượn thêm', 'Chưa dùng được mã hồ sơ này (xem thông báo ở trên).', []); } }
        else $('hs-tb').innerHTML = '';
        form.dataset.hs = x.id; dong = x.dung_cu; ten = x.dung_cu.length ? 'Dụng cụ trong biên bản đề tài ' + x.id : 'Hồ sơ ' + x.id + ' chưa có biên bản dụng cụ – gõ dụng cụ cần mượn';
      } else {
        const l = S.dm.lop.find(x => x.ma_lhp === (form.querySelector('[name=lop_hp]') || {}).value), bb = l && (qr === 'QR3' ? l.bb_hc : l.bb_dc);
        if (qr === 'QR3') { const tay = (form.querySelector('[name=lop_hp]') || {}).value === MON_TAY; $('o-mon-tay').classList.toggle('hide', !tay);
          if (tay) return veBang('Hóa chất – vật tư cần cấp', 'Môn không có trong thời khóa biểu: gõ tên hóa chất, số lượng, đơn vị tính.', []); }
        if (qr === 'QR8') { const tay = (form.querySelector('[name=lop_hp]') || {}).value === MON_TAY; $('o-lop-tay').classList.toggle('hide', !tay);
          if (tay) return veBang('Dụng cụ cần mượn', 'Lớp không có trong thời khóa biểu: gõ tên dụng cụ, số lượng, đơn vị tính. PTN lập biên bản bàn giao riêng theo danh sách này.', []); }
        if (!l) return qr === 'QR8' ? veBang('Dụng cụ cần mượn thêm', 'Chọn lớp học phần ở trên để hiện dụng cụ trong biên bản của lớp; hoặc gõ dụng cụ cần mượn ở dưới.', []) : (box.innerHTML = '');
        if (!bb && qr === 'QR8') ten = 'Lớp chưa có biên bản dụng cụ – gõ dụng cụ cần mượn, PTN sẽ ghi vào biên bản của lớp';
      }
      if (nh === 'lop' && !ten) {
        const l = S.dm.lop.find(x => x.ma_lhp === (form.querySelector('[name=lop_hp]') || {}).value), bb = l && (qr === 'QR3' ? l.bb_hc : l.bb_dc);
        if (!bb) { box.innerHTML = ''; return; }
        box.innerHTML = '<div class="spin"></div>';
        S.bb[bb] = S.bb[bb] || await api('ck_bien_ban', { id: bb }); dong = S.bb[bb].dong; ten = (qr === 'QR3' ? 'Hóa chất – vật tư trong biên bản ' : 'Dụng cụ trong biên bản ') + S.bb[bb].ten_mon;
        if (qr === 'QR3' && l.gv && form.querySelector('[name=gvhd]') && !form.querySelector('[name=gvhd]').value) form.querySelector('[name=gvhd]').value = l.gv;
      }
      veBang(ten, 'Nhập số lượng ở dòng cần ' + (qr === 'QR3' ? 'cấp bổ sung' : 'mượn thêm') + '.', dong);
    };
    // bảng nhập số lượng (luôn hiện ở QR8 – kể cả khi chưa chọn lớp / hồ sơ – để thấy ngay ô nhập dụng cụ)
    function veBang(ten, hd, dong) {
      const box = $('o-dong'); if (!box) return;
      box.innerHTML = truong(ten, '<div class="h">' + esc(hd) + '</div>' + (dong.length ? bangDong('bang-dong', dong, qr === 'QR3' ? 'Hóa chất ngoài danh sách' : 'Dụng cụ khác')
        : bangDong('bang-dong', [], qr === 'QR3' ? 'Hóa chất cần cấp' : 'Dụng cụ cần mượn').replace(/<div class="note">Biên bản chưa có dòng nào – gõ thêm ở dưới.<\/div>/, '')), { req: 1 });
      ganBangDong(form, 'bang-dong');
    }
    if (qr === 'QR6' && chonSan) veTu(); // mở từ mã QR của khu tủ: hiện sơ đồ tủ ngay
    form.addEventListener('change', (e) => {
      if (e.target.name === 'phong') { if (qr === 'QR6') veTu(); else veTB(); }
      if (qr === 'QR1' && (e.target.name === 'muc' || e.target.name === 'lop_hp' && (form.dataset.muc === 'th' || form.dataset.muc === 'ngoai_gio'))) { veMuc(); veTB(); }
      if (qr === 'QR1' && ['phong', 'thiet_bi', 'ngay', 'muc'].indexOf(e.target.name) >= 0) veKhung();
      if (e.target.name === 'lop_hp' || e.target.name === 'nhanh' || e.target.name === 'hs_chon' || e.target.name === 'hs_ma') veDong();
      if (e.target.name === 'dung_cho') { $('o-lop').classList.toggle('hide', e.target.value !== 'lop'); $('o-hs').classList.toggle('hide', e.target.value !== 'hs'); if ($('o-ca-nhan')) $('o-ca-nhan').classList.toggle('hide', e.target.value !== 'ca_nhan'); }
    });
    // khung nhập từng thiết bị / dụng cụ: tên, số lượng (bắt buộc), [tình trạng], ghi chú – QR1 "mượn thêm", QR2 "ngoài danh sách"
    const khungDong = (hop, nut, tenGoiY, coTinhTrang) => {
      if (!$(hop)) return;
      const them = () => { const r = document.createElement('div'); r.className = 'tb-khac';
        r.innerHTML = '<input type="text" data-k="ten" placeholder="' + tenGoiY + '"><div class="hai"><input type="number" min="0" step="any" inputmode="decimal" data-k="sl" placeholder="Số lượng *">' +
          (coTinhTrang ? '<input type="text" data-k="tinh_trang" placeholder="Tình trạng thiết bị"></div><input type="text" data-k="ghi_chu" placeholder="Ghi chú">' : '<input type="text" data-k="ghi_chu" placeholder="Ghi chú"></div>');
        khongTuDien(r); $(hop).appendChild(r); };
      them(); $(nut).onclick = them;
    };
    // tắt tự điền / gợi ý của trình duyệt (điện thoại hay chép dữ liệu đã gõ trước vào ô mới)
    function khongTuDien(root) { root.querySelectorAll('input:not([type=checkbox]):not([type=radio]), textarea').forEach(i => { i.setAttribute('autocomplete', 'off'); i.setAttribute('autocorrect', 'off'); i.setAttribute('spellcheck', 'false'); }); }
    khongTuDien(form);
    if (qr === 'QR1') { veMuc(); veTB(); }
    const docDong = (hop) => [...document.querySelectorAll('#' + hop + ' .tb-khac')].map(r => { const o = {}; r.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.value.trim(); }); return o; }).filter(x => x.ten);
    khungDong('tb-khac', 'them-tb-khac', 'Tên thiết bị (model, hãng)', true);
    khungDong('dc-them', 'them-dc', 'Tên thiết bị / dụng cụ');
    if ($('tim-tb')) $('tim-tb').oninput = (e) => { const q = boDau(e.target.value); $('o-tb2').querySelectorAll('.opt').forEach(o => { o.style.display = !q || boDau(o.textContent).indexOf(q) >= 0 ? '' : 'none'; }); };
    if (qr === 'QR8') {
      veDong();
      // mã hồ sơ: tự tra khi gõ đủ mã (không cần rời ô nhập)
      const o = form.querySelector('[name=hs_ma]'); let hen;
      if (o) o.addEventListener('input', () => { clearTimeout(hen); if (o.value.trim().length >= 8 || !o.value.trim()) hen = setTimeout(veDong, 450); });
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = giaTri(form), d = Object.assign({}, v);
      if (qr === 'QR3' || qr === 'QR8') d.dong = docBangDong('bang-dong');
      if (qr === 'QR3') { if (v.lop_hp === MON_TAY) { delete d.lop_hp; if (!v.mon_tu_nhap) { $('err').textContent = 'Nhập tên môn thực hành – giảng viên'; return; } } else delete d.mon_tu_nhap; }
      if (qr === 'QR8' && v.nhanh !== 'hs') { if (v.lop_hp === MON_TAY) { delete d.lop_hp; if (!v.lop_tu_nhap) { $('err').textContent = 'Nhập môn – lớp – giảng viên'; return; } } else { delete d.lop_tu_nhap; delete d.phong_tu_nhap; } }
      if (qr === 'QR8') { if (v.nhanh === 'hs') { d.hs = form.dataset.hs || (v.hs_ma || v.hs_chon || '').toUpperCase(); delete d.lop_hp; if (!d.hs) { $('err').textContent = 'Chọn hoặc nhập mã hồ sơ đề tài'; return; } } else delete d.hs; delete d.hs_chon; delete d.hs_ma; d.nhanh = v.nhanh; }
      if (qr === 'QR2') {
        if (v.dung_cho !== 'lop') { delete d.lop_hp; delete d.mon_tu_nhap; } if (v.dung_cho !== 'hs') delete d.hs; if (v.dung_cho !== 'ca_nhan') delete d.de_tai;
        d.tb_khac = docDong('tb-khac'); const thieuSL = d.tb_khac.find(x => !(+x.sl > 0));
        if (thieuSL) { $('err').textContent = 'Nhập số lượng cho thiết bị "' + thieuSL.ten + '"'; return; }
        if (!(v.thiet_bi || []).length && !d.tb_khac.length) { $('err').textContent = 'Chọn thiết bị cần mượn hoặc nhập thiết bị ngoài danh sách'; return; }
        if (v.dung_cho === 'hs' && !v.hs) { $('err').textContent = 'Nhập mã hồ sơ đề tài'; return; }
        if (v.tu_ngay && v.den_ngay) { const d = new Date(v.tu_ngay + 'T00:00:00'); d.setMonth(d.getMonth() + 3); const max = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
          if (v.den_ngay > max) { $('err').textContent = 'Mượn thiết bị dài ngày tối đa 03 tháng – ngày trả muộn nhất ' + max.split('-').reverse().join('/'); return; } }
        if (v.dung_cho === 'lop' && !v.lop_hp && !v.mon_tu_nhap) { $('err').textContent = 'Chọn (hoặc gõ) môn thực hành – giảng viên'; return; }
      }
      if (qr === 'QR1') { d.muc = form.dataset.muc || 'khac'; if (d.muc === 'hs') d.hs = form.dataset.hs; else delete d.hs; if (d.muc === 'ngd') d.ng = form.dataset.ng; else delete d.ng;
        if (d.muc === 'th' || d.muc === 'ngoai_gio') { if (!v.lop_hp) { $('err').textContent = 'Chọn lớp học phần thực hành'; return; } } else delete d.lop_hp;
        if (d.muc === 'ngoai_gio') { if (!(v.muc_dich || '').trim()) { $('err').textContent = 'Ghi rõ nội dung thí nghiệm'; return; }
          d.nhom = docTV(); const tvThieu = d.nhom.find(m => !m.ho_ten || !m.ma_so); if (tvThieu) { $('err').textContent = 'Nhập đủ họ tên và MSSV cho thành viên ' + (tvThieu.ho_ten || tvThieu.ma_so); return; } }
        else delete d.den_ngay_ng;
        if (d.muc === 'khac' && !(v.muc_dich || '').trim()) { $('err').textContent = 'Ghi rõ nội dung sử dụng'; return; } }
      if (qr === 'QR1') { d.dung_cu = $('o-dc-them') && $('o-dc-them').classList.contains('hide') ? [] : docDong('dc-them'); const thieu = d.dung_cu.find(x => !(+x.sl > 0)); if (thieu) { $('err').textContent = 'Nhập số lượng cho "' + thieu.ten + '"'; return; }
        const kt = d.muc === 'ngoai_gio' ? [] : form.khungThieu(); if (kt.length) { $('err').textContent = 'Chọn khung giờ cho thiết bị "' + kt[0] + '"'; return; } d.khung = form.khungChon(); }
      if (['QR1', 'QR4', 'QR5', 'QR6'].indexOf(qr) >= 0 && !(v.phong || []).length) { $('err').textContent = 'Chọn ít nhất một phòng'; return; }
      if (qr === 'QR6') { // mỗi phòng một tủ
        d.tu_ds = v.phong.map(p => ({ phong: p, so: v['tu_' + p] || '' })); Object.keys(d).filter(k => /^tu_[A-Z]/.test(k)).forEach(k => delete d[k]);
        const thieuTu = d.tu_ds.find(x => !x.so); if (thieuTu) { $('err').textContent = 'Chọn tủ cho phòng ' + thieuTu.phong; return; }
        if (!gv && d.tu_ds.some(x => /^HL-/.test(x.phong)) && !ds.length) { $('err').textContent = 'Tủ sắt hành lang chỉ cho sinh viên có hồ sơ đề tài QR7 đã được PTN duyệt'; return; }
        if (!gv && d.tu_ds.some(x => /^HL-/.test(x.phong)) && !d.hs) d.hs = ds[0].id; // một sinh viên chỉ có một hồ sơ đang thực hiện
      }
      if (qr !== 'QR8') delete d.nhanh; if (qr !== 'QR2') delete d.dung_cho;
      const thieu = !v.cam_ket ? 'Đánh dấu ô cam kết' : (qr === 'QR3' || qr === 'QR8') && !d.dong.length ? 'Nhập số lượng ít nhất một dòng' : '';
      if (thieu) { $('err').textContent = thieu; return; }
      $('sb').disabled = true; $('sb').textContent = 'Đang gửi…'; $('err').textContent = '';
      try {
        const r = await api('ck_gui_don', { qr, ng: ngGui(), may: may(), d });
        if (qr === 'QR6') S.dm = null; // tủ vừa đăng ký không còn trống: lần mở form sau nạp lại danh mục tủ
        const ng1 = qr === 'QR1' && d.muc === 'ngoai_gio';
        M('<div class="card msg"><div class="ok">✓</div><h2>Đã gửi ' + (ng1 ? 'đơn đăng ký thí nghiệm ngoài giờ' : qr) + '</h2><p>Mã đơn <b>' + esc(r.id) + '</b> · ' + tagTT(r.trang_thai) + '</p><p class="note">' +
          (ng1 ? tbXNGui(r.xn || []) + '</p>' +
            '<div class="dong-don" style="justify-content:center;gap:8px"><button type="button" class="nho" id="in-ngay">Xem – in đơn</button><button type="button" class="nho o" id="word-ngay">Word</button></div><p class="note">' : '') +
          (ng1 ? '' : qr === 'QR5' ? 'Bắt đầu tính giờ sử dụng từ ' + esc(r.tg.slice(11)) + '. Dùng xong, vào <b>Đơn của tôi</b> bấm <b>Kết thúc sử dụng</b>.' : r.tai_cho ? (r.trang_thai === 'Đã duyệt' ? '📍 Đơn sử dụng tại chỗ đã được <b>duyệt tự động</b>. Đến giờ đăng ký vào sử dụng; hết giờ hệ thống tự kết thúc, không cần đến PTN nhận, trả. Không dùng nữa thì vào <b>Đơn của tôi</b> bấm <b>Hủy đăng ký</b>.' : '⏳ Đơn chờ PTN duyệt: ' + esc(r.ly_cho || '') + '. Theo dõi ở <b>Đơn của tôi</b>.') : 'Cán bộ PTN sẽ xử lý; theo dõi trạng thái ở <b>Đơn của tôi</b>. Mang theo thẻ SV / CCCD khi nhận đồ.') + '</p>' +
          khoiVaiCua(r.cua, r.noi_chia) + '<a class="btn" href="#/don-cua-toi">Đơn của tôi</a><a class="btn o" href="#/">Về trang chủ</a></div>');
        if (ng1) { const mo = async (word) => { const t = await api('ck_cua_toi', { khoa: may().khoa }), x = t.don.find(y => y.id === r.id); if (x) inDon(x, word); };
          $('in-ngay').onclick = () => mo(false).catch(err => toast(err.message, true)); $('word-ngay').onclick = () => mo(true).catch(err => toast(err.message, true)); }
      } catch (err) { $('sb').disabled = false; $('sb').textContent = 'Gửi đăng ký'; $('err').textContent = err.message; }
    };
  }

  // ---------------- Phiếu giảng viên: báo hỏng, đề nghị sửa chữa / bổ sung, biên bản bàn giao TB, giấy báo mang tài sản (phieu-gv.js) ----------------
  const GV = () => window.PTN_PHIEU_GV;
  async function trangGV(qr) {
    $('hb').classList.remove('hide'); nutLui(true);
    M('<div class="spin"></div>');
    await danhMuc();
    const p = hoSo(), L = GV().LOAI[qr];
    M('<h2>' + esc(L.ten) + '</h2><div class="pre"><b>✓ Người đề nghị:</b> ' + esc([p.ho_ten, p.ma_so, p.bo_mon, p.sdt].filter(Boolean).join(' · ')) + ' <a class="lnk" href="#/ho-so">Thông tin</a></div>' +
      (p.doi_tuong === 'Giảng viên' ? '' : '<div class="warn">Biểu mẫu dành cho giảng viên. Nếu bạn là giảng viên, sửa "Đối tượng" trong thông tin cá nhân.</div>') +
      '<form class="card" id="f" autocomplete="off"><div id="pg"></div><label class="opt"><input type="checkbox" name="cam_ket"><span>Tôi xác nhận thông tin trên là đúng.</span></label>' +
      '<div id="err" class="err"></div><button class="btn" id="sb">Gửi phiếu</button></form><p class="note">Cần bản trống để in viết tay: <a href="bieu-mau/' + esc(L.mau) + '" download>tải mẫu Word</a>.</p>');
    GV().ve($('pg'), qr, { dm: /^GV-(BH|SC|BS)$/.test(qr) && S.dm.tb_tat_ca ? Object.assign({}, S.dm, { thiet_bi: S.dm.tb_tat_ca }) : S.dm, bo_mon: p.bo_mon ? (/^(BM|Bộ môn)\b/i.test(p.bo_mon) ? p.bo_mon : 'BM ' + p.bo_mon) : '' });
    danhDau($('f'));
    $('f').onsubmit = async (e) => {
      e.preventDefault();
      const x = GV().doc($('pg'), qr), loi = x.loi || ($('f').querySelector('[name=cam_ket]').checked ? '' : 'Đánh dấu ô xác nhận');
      if (loi) { $('err').textContent = loi; return; }
      $('sb').disabled = true; $('sb').textContent = 'Đang gửi…'; $('err').textContent = '';
      try {
        const r = await api('ck_gui_gv', { qr, ng: ngGui(), may: may(), d: Object.assign({ cam_ket: true }, x.d) });
        M('<div class="card msg"><div class="ok">✓</div><h2>Đã gửi ' + esc(L.ten.toLowerCase()) + '</h2><p>Mã phiếu <b>' + esc(r.id) + '</b> · ' + tagTT(r.trang_thai) + '</p>' +
          '<p class="note">Cán bộ PTN sẽ tiếp nhận, xử lý; theo dõi trạng thái và in phiếu ở <b>Đơn của tôi</b>.</p>' +
          '<div class="dong-don" style="justify-content:center;gap:8px"><button type="button" class="nho" id="in-ngay">Xem – in phiếu</button><button type="button" class="nho o" id="word-ngay">Word</button></div>' +
          '<a class="btn" href="#/don-cua-toi">Đơn của tôi</a><a class="btn o" href="#/">Về trang chủ</a></div>');
        const mo = async (word) => { const t = await api('ck_cua_toi', { khoa: may().khoa }), d = t.don.find(y => y.id === r.id); if (d) inDon(d, word); };
        $('in-ngay').onclick = () => mo(false).catch(err => toast(err.message, true)); $('word-ngay').onclick = () => mo(true).catch(err => toast(err.message, true));
      } catch (err) { $('sb').disabled = false; $('sb').textContent = 'Gửi phiếu'; $('err').textContent = err.message; }
    };
  }

  // ---------------- QR7: hồ sơ đề tài · đăng ký thí nghiệm ngoài giờ ----------------
  // hai lựa chọn của QR7: hồ sơ đề tài (#/QR7) và đăng ký thí nghiệm ngoài giờ (#/QR7/ngoai-gio – form QR1, mục đích ngoai_gio)
  const chuyenQR7 = (dang) => '<div class="nhom-don" style="margin:6px 0 10px">' +
    '<a style="text-decoration:none" class="chip' + (dang === 'hs' ? ' on' : '') + '" href="#/QR7">🎓 Hồ sơ đề tài KLTN – NCKH</a>' +
    '<a style="text-decoration:none" class="chip' + (dang === 'ng' ? ' on' : '') + '" href="#/QR7/ngoai-gio">🌙 Đăng ký thí nghiệm ngoài giờ</a></div>' +
    (dang === 'ng' ? '<div class="card note">Nhóm sinh viên lớp thực hành đăng ký <b>một lần</b> cho cả đợt (còn hiệu lực đến khi PTN xác nhận kết thúc). Đợt được duyệt khi GV dạy thực hành và GV quản lý phòng xác nhận trên web, hoặc ký đơn giấy nộp PTN. <b>Mỗi buổi đến làm:</b> thành viên quét <b>QR1</b> → chọn <b>🌙 Ngoài giờ &lt;mã&gt;</b>.</div>' : '');
  async function trangQR7(sua) {
    $('hb').classList.remove('hide'); nutLui(true);
    await danhMuc();
    const p = hoSo(), x = sua || { loai: 'kltn', nhom: [], don: 'PB', dung_cu: [] }, tv = (x.nhom || []).filter(m => !m.truong_nhom);
    const dsLoai = S.dm.loai_de_tai.map(l => [l.ma, l.ten]);
    // bộ môn – khoa: theo hồ sơ đang sửa, không thì đoán theo bộ môn của người đăng ký
    const bmChon = x.bo_mon ? (BM_KHOA.indexOf(x.bo_mon) >= 0 ? x.bo_mon : '~khac') : (BM_KHOA.find(b => p.bo_mon && b.indexOf(p.bo_mon) === 0) || '');
    const h = '<h2>QR7 – ' + (sua ? 'Sửa hồ sơ ' + esc(sua.id) : 'Hồ sơ đề tài KLTN – NCKH') + '</h2>' + (sua ? '' : chuyenQR7('hs')) +
      '<div class="card note">Điền một lần → hệ thống tạo sẵn đơn đúng mẫu Phụ lục (1A – 3) → tải về, in, ký, đề nghị GVHD ký → nộp bản giấy cho PTN. Cán bộ quét mã trên đơn để mở đúng hồ sơ.</div>' +
      '<form class="card" id="f" autocomplete="off"><div class="sec">Đề tài</div>' + (sua ? '<input type="hidden" name="loai" value="' + esc(x.loai) + '"><p><b>Loại:</b> ' + esc(x.ten_loai) + '</p>' : chon('loai', 'Loại đề tài', dsLoai, { v: x.loai, req: 1 })) +
      nhap('ten', 'Tên đề tài', { v: x.ten, req: 1, area: 1 }) + nhap('gvhd', 'Giảng viên hướng dẫn', { v: x.gvhd, req: 1 }) +
      chon('bm_chon', 'Bộ môn – khoa', BM_KHOA.map(b => [b, b]).concat([['~khac', 'Khoa khác (tự nhập tay)']]), { v: bmChon, req: 1 }) +
      '<div id="o-bm-khac">' + nhap('bm_khac', 'Ghi rõ bộ môn – khoa', { v: bmChon === '~khac' ? x.bo_mon : '', ph: 'VD: Bộ môn Hóa phân tích – Khoa Công nghệ Hóa học' }) + '</div>' +
      '<div id="o-pl3">' + nhap('muc_dich', 'Mục đích làm thí nghiệm – nghiên cứu', { v: x.muc_dich, area: 1, h: 'Phụ lục 3 (SV không thuộc đơn vị quản lý). Lệ phí: ' + esc(S.dm.le_phi_ngoai || 'theo quy định') }) + '</div>' +
      '<div id="o-mc">' + (sua ? '' : truong('Minh chứng đề tài NCKH (không bắt buộc)', '<input type="file" id="mc" accept=".pdf,image/*">', { h: 'Quyết định / thuyết minh – ảnh hoặc PDF, tối đa 5 MB' })) + '</div>' +
      '<div class="sec">Nhóm thực hiện</div><div class="pre"><b>Trưởng nhóm:</b> ' + esc(p.ho_ten + ' · ' + p.ma_so + ' · ' + p.sdt) + '</div><div id="tv">' +
      tv.map(m => dongTV(m)).join('') + '</div><button type="button" class="lnk" id="them-tv">+ Thêm thành viên</button>' +
      '<div id="o-don"><div class="sec">Đơn cần làm</div>' + chon('don', '', [['PB', 'Mượn phòng thí nghiệm'], ['TB', 'Mượn thiết bị'], ['DC', 'Mượn dụng cụ']], { nhieu: 1, v: String(x.don || '').split(',') }) + '</div>' +
      '<div id="o-phong"><div class="sec">Phòng – thời gian</div>' + chon('phong', 'Phòng (chọn được nhiều phòng)', dsPhong(), { nhieu: 1, v: String(x.phong || '').split(/\s*,\s*/), req: 1 }) +
      '<div class="hai">' + nhap('tu_ngay', 'Từ ngày', { type: 'date', v: x.tu_ngay || homNay(), req: 1 }) + nhap('den_ngay', 'Đến ngày', { type: 'date', v: x.den_ngay, req: 1 }) + '</div>' +
      '<label class="opt"><input type="checkbox" name="ngoai_gio"' + (x.ngoai_gio === 'Có' ? ' checked' : '') + '><span>Có làm ngoài giờ hành chính</span></label></div>' +
      '<div id="o-tb"><div class="sec">Thiết bị</div><input type="search" id="tim-tb" placeholder="Tìm thiết bị…" style="margin-bottom:8px"><div id="ds-tb">' + chon('thiet_bi', '', dsTB(''), { nhieu: 1, v: String(x.thiet_bi || '').split(',') }) + '</div></div>' +
      '<div id="o-dc"><div class="sec">Dụng cụ</div><div id="bang-dc"><div class="them">' + (x.dung_cu || []).map(d => dongDC(d)).join('') + '</div><button type="button" class="lnk" data-them-dc>+ Thêm dụng cụ</button></div></div>' +
      '<div class="sec">Cam kết</div>' + camKet('QR7') + '<div id="err" class="err"></div><button class="btn" id="sb">' + (sua ? 'Lưu & tạo lại đơn' : 'Hoàn thành') + '</button>' + (sua ? '<a class="btn o" href="#/don-cua-toi">Hủy</a>' : '') + '</form>';
    M(h);
    const form = $('f'); danhDau(form);
    const capNhat = () => {
      const loai = (form.querySelector('[name=loai]:checked') || form.querySelector('[name=loai]') || {}).value, pl3 = loai === 'ngoai', nckh = /^nckh/.test(loai);
      const don = [...form.querySelectorAll('[name=don]:checked')].map(i => i.value);
      $('o-pl3').classList.toggle('hide', !pl3); $('o-mc').classList.toggle('hide', !nckh); $('o-don').classList.toggle('hide', pl3);
      $('o-phong').classList.toggle('hide', !pl3 && don.indexOf('PB') < 0 && don.indexOf('TB') < 0);
      $('o-tb').classList.toggle('hide', pl3 || don.indexOf('TB') < 0); $('o-dc').classList.toggle('hide', pl3 || don.indexOf('DC') < 0);
      $('o-bm-khac').classList.toggle('hide', (form.querySelector('[name=bm_chon]:checked') || {}).value !== '~khac');
    };
    form.addEventListener('change', capNhat); capNhat();
    $('them-tv').onclick = () => $('tv').insertAdjacentHTML('beforeend', dongTV({}));
    form.querySelector('[data-them-dc]').onclick = () => $('bang-dc').querySelector('.them').insertAdjacentHTML('beforeend', dongDC({}));
    if (!(x.dung_cu || []).length) $('bang-dc').querySelector('.them').insertAdjacentHTML('beforeend', dongDC({}));
    $('tim-tb').oninput = (e) => { const q = boDau(e.target.value); $('ds-tb').querySelectorAll('.opt').forEach(o => { o.style.display = !q || boDau(o.textContent).indexOf(q) >= 0 ? '' : 'none'; }); };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = giaTri(form), loai = v.loai, pl3 = loai === 'ngoai';
      const bo_mon = v.bm_chon === '~khac' ? v.bm_khac : v.bm_chon;
      const hs = { cam_ket: v.cam_ket, loai, ten: v.ten, gvhd: v.gvhd, bo_mon, muc_dich: pl3 ? v.muc_dich : '', don: pl3 ? ['PB'] : (v.don || []),
        phong: v.phong, tu_ngay: v.tu_ngay, den_ngay: v.den_ngay, ngoai_gio: v.ngoai_gio, thiet_bi: v.thiet_bi || [],
        nhom: [...$('tv').querySelectorAll('.tv')].map(r => { const o = {}; r.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.value.trim(); }); return o; }).filter(m => m.ho_ten),
        dung_cu: [...$('bang-dc').querySelectorAll('.tu-do')].map(r => { const o = {}; r.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.value.trim(); }); o.sl = +o.sl || 0; return o; }).filter(d => d.ten && d.sl > 0) };
      if (!hs.don.includes('TB')) hs.thiet_bi = [];
      if (!hs.don.includes('DC')) hs.dung_cu = [];
      if (!bo_mon) { $('err').textContent = v.bm_chon === '~khac' ? 'Ghi rõ bộ môn – khoa' : 'Chọn bộ môn – khoa'; return; }
      if (!$('o-phong').classList.contains('hide') && !(v.phong || []).length) { $('err').textContent = 'Chọn ít nhất một phòng'; return; }
      if (!v.cam_ket) { $('err').textContent = 'Đánh dấu ô cam kết'; return; }
      if (hs.nhom.some(m => !m.ma_so)) { $('err').textContent = 'Nhập MSSV cho mọi thành viên'; return; }
      $('sb').disabled = true; $('sb').textContent = 'Đang lưu…'; $('err').textContent = '';
      try {
        const r = sua ? await api('ck_sua_hs', { id: sua.id, khoa: may().khoa, ng: ngGui(), hs }) : await api('ck_gui_hs', { ng: ngGui(), may: may(), hs });
        const mc = $('mc') && $('mc').files[0];
        if (mc) { try { await guiMinhChung(r.id, mc); } catch (err) { toast('Chưa tải được minh chứng: ' + err.message, true); } }
        S.hs = null; xongQR7(r);
      } catch (err) { $('sb').disabled = false; $('sb').textContent = sua ? 'Lưu & tạo lại đơn' : 'Hoàn thành'; $('err').textContent = err.message; }
    };
  }
  const dongTV = (m) => '<div class="dong tv"><input type="text" placeholder="Họ và tên" data-k="ho_ten" value="' + esc(m.ho_ten) + '"><input type="text" placeholder="MSSV" data-k="ma_so" value="' + esc(m.ma_so) + '" style="max-width:110px">' +
    '<input type="tel" placeholder="Điện thoại" data-k="sdt" value="' + esc(m.sdt) + '" style="max-width:120px"><input type="email" placeholder="Email" data-k="email" value="' + esc(m.email) + '"></div>';
  const dongDC = (d) => '<div class="dong tu-do"><input type="text" placeholder="Tên dụng cụ" data-k="ten" value="' + esc(d.ten) + '"><input type="text" placeholder="Quy cách, NSX" data-k="quy_cach" value="' + esc(d.quy_cach) + '">' +
    '<input type="number" min="0" step="any" placeholder="SL" data-k="sl" value="' + esc(d.sl) + '" style="max-width:70px"><input type="text" placeholder="ĐVT" data-k="dvt" value="' + esc(d.dvt) + '" style="max-width:64px"></div>';
  function docB64(file) { return new Promise((ok, loi) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => loi(new Error('Không đọc được tệp')); r.readAsDataURL(file); }); }
  async function guiMinhChung(id, file) {
    if (file.size > 5 * 1024 * 1024) throw new Error('Tệp lớn hơn 5 MB');
    return api('ck_tep_hs', { id, khoa: may().khoa, ten: file.name, mime: file.type || 'application/octet-stream', b64: await docB64(file) });
  }
  function xongQR7(hs) {
    M('<div class="card msg"><div class="ok">✓</div><h2>Hồ sơ ' + esc(hs.id) + '</h2><p>' + tagTT(hs.trang_thai) + '</p></div>' + khoiDon(hs) +
      '<div class="card note"><b>Bước tiếp theo:</b><ol style="margin:6px 0 0 18px;padding:0"><li>Tải / in các đơn ở trên (in được trên máy tính hoặc lưu PDF).</li><li>Ký tên, đề nghị GVHD ký xác nhận.</li><li>Nộp bản giấy cho PTN – cán bộ quét mã trên đơn để mở đúng hồ sơ.</li></ol></div>' +
      '<a class="btn" href="#/don-cua-toi">Đơn của tôi</a><a class="btn o" href="#/">Về trang chủ</a>');
    ganKhoiDon(hs);
  }
  // nút tải các đơn Phụ lục của một hồ sơ
  // "*" = bộ hồ sơ in: một file gồm hướng dẫn + mọi đơn của hồ sơ (mỗi phần một trang)
  const khoiDon = (hs) => '<div class="card"><b>Đơn cần in</b>' + (window.PTN_PHU_LUC.danhSach(hs).length > 1 ? '<div class="dong-don" style="background:#F3F7FF;border-radius:8px;padding:6px 8px"><span>📦 <b>Bộ hồ sơ in: hướng dẫn + ' + (window.PTN_PHU_LUC.danhSach(hs).length - 1) + ' đơn</b> (một file)</span><span><button type="button" class="nho" data-in="*" data-hs="' + esc(hs.id) + '">Xem – in</button><button type="button" class="nho o" data-word="*" data-hs="' + esc(hs.id) + '">Word</button></span></div>' : '') +
    window.PTN_PHU_LUC.danhSach(hs).map(d => '<div class="dong-don"><span>📄 ' + esc(d.ten) + '</span><span><button type="button" class="nho" data-in="' + d.ma + '" data-hs="' + esc(hs.id) + '">Xem – in</button><button type="button" class="nho o" data-word="' + d.ma + '" data-hs="' + esc(hs.id) + '">Word</button></span></div>').join('') + '</div>';
  async function anhQRHoSo(hs) {
    try { await napQR(); const q = window.qrcode(0, 'M'); q.addData(new URL('quan-ly/#/de-tai/' + hs.id, location.href.split('#')[0]).href); q.make(); return q.createDataURL(4, 1); } catch (e) { return ''; } // in không có mã QR
  }
  const ngayTruoc = (n) => new Date(Date.now() + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
  // giấy xác nhận hoàn thành (hồ sơ đã đóng): dùng chung khuôn in với trang quản lý (quan-ly/xuat-file.js + mau-in.js, tải khi cần)
  const napJS = (src) => new Promise((ok, loi) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => loi(new Error('Không tải được ' + src)); document.head.appendChild(s); });
  async function inGiayXN(hs, nut) {
    if (!hs) return;
    const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang tạo…';
    try {
      if (!window.PTN_IN) await napJS('quan-ly/xuat-file.js');
      if (!window.PTN_MAU) await napJS('quan-ly/mau-in.js');
      xemInTL({ ten: 'Giay xac nhan hoan thanh ' + hs.id, trang: [window.PTN_MAU.giayXacNhan(hs, await anhQRHoSo(hs))] }, 'Giấy xác nhận hoàn thành – ' + hs.id);
    } catch (e) { toast(e.message, true); }
    nut.disabled = false; nut.textContent = cu;
  }
  // phiếu kiểm kê thiết bị phòng (trống, để in ghi tay hoặc tải Excel) – GV quản lý phòng
  async function inPhieuKK(p, nut, kq) {
    if (!p) return;
    const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang tạo…';
    try {
      if (!window.PTN_IN) await napJS('quan-ly/xuat-file.js');
      if (!window.PTN_MAU) await napJS('quan-ly/mau-in.js');
      xemInTL({ ten: 'Phieu kiem ke phong ' + p.ma + (kq ? ' ' + kq.id : ''), trang: [window.PTN_MAU.phieuKiemKePhong(p, kq)] }, 'Phiếu kiểm kê ' + (kq ? kq.id + ' – ' : '') + 'phòng ' + p.ma);
    } catch (e) { toast(e.message, true); }
    nut.disabled = false; nut.textContent = cu;
  }
  // xem trước bản in (PTN_IN): In / Tải Excel / Đóng; điện thoại thu nhỏ trang A4 cho vừa màn hình
  function xemInTL(tl, tieuDe) {
    {
      const d = document.createElement('div'); d.id = 'xem-don';
      d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#E9ECF2;display:flex;flex-direction:column;font-family:"Times New Roman",Times,serif';
      const kieu = 'padding:8px 14px;border-radius:8px;border:1px solid #1E4FC2;font:inherit;font-size:15px;cursor:pointer;';
      d.innerHTML = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.12)"><b style="font-size:16px">' + esc(tieuDe) + '</b><span style="flex:1"></span>' +
        '<button data-x="in" style="' + kieu + 'background:#1E4FC2;color:#fff">🖨 In</button><button data-x="excel" style="' + kieu + 'background:#fff;color:#1E4FC2">Tải Excel</button><button data-x="dong" style="' + kieu + 'background:#fff;color:#333;border-color:#bbb">Đóng</button></div>' +
        '<iframe title="Giấy xác nhận" style="flex:1;border:0;width:100%"></iframe>';
      document.body.appendChild(d);
      const f = d.querySelector('iframe'); f.srcdoc = window.PTN_IN.html(tl);
      f.onload = () => { // điện thoại: thu nhỏ trang A4 cho vừa màn hình (chỉ khi xem, in vẫn đúng khổ)
        const doc = f.contentDocument, w = doc.documentElement.scrollWidth, v = f.clientWidth;
        if (w > v + 4) { const st = doc.createElement('style'); st.textContent = '@media screen{html{zoom:' + (v / w).toFixed(3) + '}}'; doc.head.appendChild(st); }
      };
      d.querySelector('[data-x=in]').onclick = () => f.contentWindow.print();
      d.querySelector('[data-x=excel]').onclick = async (e) => { const b = e.target, t = b.textContent; b.disabled = true; b.textContent = 'Đang tạo…'; try { await window.PTN_IN.taiExcel(tl); } catch (err) { toast(err.message, true); } b.disabled = false; b.textContent = t; };
      d.querySelector('[data-x=dong]').onclick = () => d.remove();
    }
  }
  // Nhóm đồ án của tôi (GVHD): các hồ sơ QR7 GV hướng dẫn – thành viên, hoạt động tại PTN, cảnh báo; xác nhận hướng dẫn, đề nghị gia hạn / kết thúc
  // (máy chủ: 31_NhomDoAn.gs; trạng thái hồ sơ vẫn do PTN quyết định)
  const HS_DANG_CK = ['Đã duyệt – đang thực hiện', 'Gia hạn', 'Chờ trả đồ'], HS_CHO_CK = ['Chờ nộp bản ký', 'Đã nhận đơn ký'];
  async function trangNhomHD() {
    const r = await api('ck_nhom_hd', { khoa: may().khoa }), ds = r.ds || [];
    const LOC = [['dang', 'Đang thực hiện', d => HS_DANG_CK.indexOf(d.trang_thai) >= 0], ['cho', 'Chờ duyệt', d => HS_CHO_CK.indexOf(d.trang_thai) >= 0],
      ['xong', 'Đã đóng / từ chối', d => HS_DANG_CK.concat(HS_CHO_CK).indexOf(d.trang_thai) < 0], ['tat', 'Tất cả', () => true]];
    let loc = S.nhomLoc || (ds.some(LOC[0][2]) ? 'dang' : 'tat');
    const mauTT = (t) => HS_DANG_CK.indexOf(t) >= 0 ? '#1B7A3D' : HS_CHO_CK.indexOf(t) >= 0 ? '#9A6200' : '#6B7280';
    const the = (d) => {
      const hd = d.hoat_dong || {}, dn = d.gv_dn, xn = d.gv_xn;
      return '<div class="card" style="margin-bottom:12px"><div class="dong-don" style="align-items:flex-start;border:0"><span><b>' + esc(d.ten) + '</b><div class="note">' + esc(d.ten_loai || '') + ' · hồ sơ ' + esc(d.id) +
        (d.tu_ngay ? ' · ' + ngayVN(d.tu_ngay) + ' – ' + ngayVN(d.den_ngay) : '') + '</div></span><span class="note" style="font-weight:700;color:' + mauTT(d.trang_thai) + '">' + esc(d.trang_thai) + '</span></div>' +
        ((d.canh_bao || []).length ? '<div class="warn" style="margin:6px 0">' + d.canh_bao.map(c => '⚠ ' + esc(c)).join('\n') + '</div>' : '') +
        '<div style="font-weight:700;margin-top:6px">Sinh viên (' + (d.nhom || []).length + ')</div>' + (d.nhom || []).map(m => '<div class="note">• ' + esc(m.ho_ten) + ' – ' + esc(m.ma_so) + (m.lop ? ' – ' + esc(m.lop) : '') +
          (m.truong_nhom ? ' (trưởng nhóm)' : '') + (m.sdt ? ' · <a href="tel:' + esc(m.sdt) + '">' + esc(m.sdt) + '</a>' : '') + '</div>').join('') +
        ((d.phong_ds || []).length ? '<div class="note" style="margin-top:4px"><b>Phòng:</b> ' + d.phong_ds.map(p => esc(p.ma)).join(', ') + '</div>' : '') +
        ((d.ten_tb || []).length ? '<div class="note"><b>Thiết bị đăng ký:</b> ' + d.ten_tb.map(esc).join('; ') + '</div>' : '') +
        '<div style="font-weight:700;margin-top:8px">Hoạt động tại PTN</div><div class="note">' + (hd.so_buoi ? 'Đã đăng ký vào PTN ' + hd.so_buoi + ' buổi (' + (hd.so_luot || hd.so_buoi) + ' lượt) · ' + ngayVN(hd.lan_dau) + ' – ' + ngayVN(hd.lan_cuoi) : 'Chưa có lượt mượn phòng, thiết bị nào gắn với hồ sơ') + '</div>' +
        ((hd.theo_tv || []).length && hd.so_luot ? '<div class="note">Theo thành viên: ' + hd.theo_tv.map(m => esc(m.ho_ten) + ' <b style="color:' + (m.so_luot ? '#1B7A3D' : '#B42318') + '">' + m.so_luot + ' lượt</b>' + (m.lan_cuoi ? ' (cuối ' + ngayVN(m.lan_cuoi) + ')' : '')).join('; ') + '</div>' : '') +
        ((hd.thiet_bi || []).length ? '<div class="note">Thiết bị đã dùng: ' + hd.thiet_bi.slice(0, 6).map(t => esc(t.ten) + ' (' + t.so_lan + ')').join('; ') + '</div>' : '') +
        ((d.no || []).length ? '<div class="note" style="color:#B42318">Còn nợ: ' + d.no.map(esc).join('; ') + '</div>' : '') +
        (d.tien_do ? '<div style="font-weight:700;margin-top:8px">Tiến độ</div><div class="note">Mốc đạt ' + d.tien_do.moc_dat + ' / ' + d.tien_do.so_moc + ' · nhật ký ' + d.tien_do.so_nk + ' lần' + (d.tien_do.nk_cuoi ? ' (gần nhất ' + ngayVN(d.tien_do.nk_cuoi) + ')' : '') +
          (d.tien_do.nk_chua_nx ? ' · <b style="color:#1C47B4">' + d.tien_do.nk_chua_nx + ' chưa nhận xét</b>' : '') + '</div>' +
          (d.tien_do.bc_cho ? '<div class="note" style="color:#1C47B4;font-weight:700">📥 ' + d.tien_do.bc_cho + ' báo cáo chờ Thầy/Cô xem</div>' : '') + (d.tien_do.bc_tuan ? '<div class="note">Đang yêu cầu báo cáo tuần' + (d.tien_do.bc_tuan_cuoi ? ' · lần cuối ' + ngayVN(d.tien_do.bc_tuan_cuoi) : '') + '</div>' : '') +
          (d.tien_do.hen_toi ? '<div class="note">📅 Hẹn gặp: ' + ngayVN(d.tien_do.hen_toi.ngay) + (d.tien_do.hen_toi.gio ? ' ' + esc(d.tien_do.hen_toi.gio) : '') + ' · ' + esc(d.tien_do.hen_toi.dia_diem) + '</div>' : '') : '') +
        '<div class="note" style="margin-top:8px">' + (xn ? '✓ Thầy/Cô đã xác nhận hướng dẫn ' + ngayVN(xn.tg) : HS_CHO_CK.indexOf(d.trang_thai) >= 0 ? '<b style="color:#9A6200">Chưa xác nhận hướng dẫn</b>' : '') + '</div>' +
        (dn ? '<div class="note" style="color:#1C47B4;font-weight:600">Đã gửi PTN đề nghị ' + (dn.loai === 'gia_han' ? 'gia hạn đến ' + ngayVN(dn.den_ngay) : 'kết thúc đề tài') + ' (' + ngayVN(dn.tg) + ') – chờ PTN xử lý</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><a class="nho" href="#/tien-do/' + esc(d.id) + '">📈 Tiến độ, báo cáo' + (d.tien_do && d.tien_do.bc_cho ? ' (' + d.tien_do.bc_cho + ' mới)' : '') + '</a>' +
        (!xn && HS_CHO_CK.indexOf(d.trang_thai) >= 0 ? '<button type="button" class="nho" data-nh-xn="' + esc(d.id) + '">✓ Xác nhận hướng dẫn nhóm</button>' : '') +
        (!dn && HS_DANG_CK.indexOf(d.trang_thai) >= 0 ? '<button type="button" class="nho o" data-nh-gh="' + esc(d.id) + '">Đề nghị gia hạn</button><button type="button" class="nho o" data-nh-kt="' + esc(d.id) + '">Đề nghị kết thúc</button>' : '') +
        (dn ? '<button type="button" class="nho o" data-nh-huy="' + esc(d.id) + '">Hủy đề nghị</button>' : '') + '</div></div>';
    };
    const ve = () => {
      const f = LOC.find(x => x[0] === loc) || LOC[3], l = ds.filter(f[2]), cb = ds.filter(d => (d.canh_bao || []).length).length;
      M('<h2>Nhóm đồ án của tôi</h2><p class="note">Các hồ sơ đề tài (QR7) Thầy/Cô là GVHD: ' + esc(r.gv.ho_ten) + ' – ' + ds.length + ' nhóm' + (cb ? ', <b style="color:#B42318">' + cb + ' nhóm cần chú ý</b>' : '') +
        '. Không thấy nhóm của mình: báo PTN để gán đúng GVHD cho hồ sơ.</p>' +
        '<label class="note" style="display:block;margin-bottom:10px">🔔 Thông báo khi nhóm đăng ký vào PTN (QR1): <select id="nh-tb">' + [['', 'Không nhận'], ['moi_luot', 'Mỗi lượt đăng ký'], ['tom_tat', 'Tóm tắt mỗi sáng 6:00 (lượt hôm trước)']].map(o => '<option value="' + o[0] + '"' + (o[0] === (r.tb_luot || '') ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
        LOC.map(x => '<button type="button" class="nho' + (x[0] === loc ? '' : ' o') + '" data-nh-loc="' + x[0] + '">' + x[1] + ' (' + ds.filter(x[2]).length + ')</button>').join('') +
        (ds.length ? '<button type="button" class="nho o" id="nh-in">📄 Danh sách (in / Excel)</button>' : '') + '<a class="nho" href="#/khung-moc">🗂 Khung mốc – gửi đồng loạt</a></div>' +
        (l.length ? l.map(the).join('') : '<div class="card note">Không có nhóm nào' + (loc === 'tat' ? ' – chưa có hồ sơ QR7 ghi Thầy/Cô là GVHD.' : ' ở mục này.') + '</div>') +
        '<a class="btn o" href="#/">‹ Về trang chủ</a>');
      document.querySelectorAll('[data-nh-loc]').forEach(b => { b.onclick = () => { loc = S.nhomLoc = b.dataset.nhLoc; ve(); }; });
      $('nh-tb').onchange = async (e) => { const v = e.target.value; e.target.disabled = true;
        try { r.tb_luot = (await api('ck_tb_luot', { khoa: may().khoa, che_do: v })).tb_luot; toast(v === 'moi_luot' ? 'Thầy/Cô sẽ nhận thông báo mỗi khi nhóm đăng ký vào PTN' : v === 'tom_tat' ? 'Thầy/Cô sẽ nhận bản tóm tắt lúc 6:00 sáng' : 'Đã tắt thông báo lượt vào PTN'); }
        catch (err) { toast(err.message, true); e.target.value = r.tb_luot || ''; } e.target.disabled = false; };
      const goi = async (b, x, msg) => { b.disabled = true; try { await api('ck_hs_gv', Object.assign({ khoa: may().khoa }, x)); toast(msg); trangNhomHD(); } catch (e) { toast(e.message, true); b.disabled = false; } };
      document.querySelectorAll('[data-nh-xn]').forEach(b => { b.onclick = () => { if (confirm('Xác nhận Thầy/Cô hướng dẫn nhóm này (hồ sơ ' + b.dataset.nhXn + ')?')) goi(b, { id: b.dataset.nhXn, hd: 'xac_nhan' }, 'Đã xác nhận hướng dẫn'); }; });
      document.querySelectorAll('[data-nh-gh]').forEach(b => { b.onclick = () => { const d = ds.find(x => x.id === b.dataset.nhGh), den = prompt('Gia hạn đến ngày (năm-tháng-ngày, sau ' + (d.den_ngay || '') + '):', '');
        if (!den) return; const ly = prompt('Lý do gia hạn:', ''); if (!ly) return; goi(b, { id: d.id, hd: 'gia_han', den_ngay: den.trim(), ghi_chu: ly }, 'Đã gửi PTN đề nghị gia hạn'); }; });
      document.querySelectorAll('[data-nh-kt]').forEach(b => { b.onclick = () => { const ly = prompt('Ghi chú cho PTN (VD: nhóm đã hoàn thành thí nghiệm):', ''); if (ly === null) return; goi(b, { id: b.dataset.nhKt, hd: 'ket_thuc', ghi_chu: ly }, 'Đã gửi PTN đề nghị kết thúc'); }; });
      document.querySelectorAll('[data-nh-huy]').forEach(b => { b.onclick = () => { if (confirm('Hủy đề nghị đã gửi PTN?')) goi(b, { id: b.dataset.nhHuy, hd: 'huy_dn' }, 'Đã hủy đề nghị'); }; });
      if ($('nh-in')) $('nh-in').onclick = async () => { const nut = $('nh-in'); nut.disabled = true;
        try { if (!window.PTN_IN) await napJS('quan-ly/xuat-file.js');
          xemInTL({ ten: 'Nhom do an ' + r.gv.ma_so, trang: [window.PTN_IN.bieuMau({ ten: 'Nhom do an', tieuDe: 'DANH SÁCH NHÓM ĐỒ ÁN, KHÓA LUẬN, NCKH DO GIẢNG VIÊN HƯỚNG DẪN', phuDe: 'GVHD: ' + r.gv.ho_ten + ' – ' + l.length + ' nhóm (' + f[1].toLowerCase() + ')',
            cot: ['Mã hồ sơ', 'Loại', 'Tên đề tài', 'Sinh viên', 'Phòng', 'Thời gian', 'Trạng thái', { ten: 'Số buổi vào PTN', so: 1 }, { ten: 'Số lượt', so: 1 }, 'Lần cuối', 'Theo thành viên', 'Cần chú ý'],
            dong: l.map(d => [d.id, d.ten_loai, d.ten, (d.nhom || []).map(m => m.ho_ten + ' (' + m.ma_so + ')').join('; '), (d.phong_ds || []).map(p => p.ma).join(', '), d.tu_ngay ? ngayVN(d.tu_ngay) + ' – ' + ngayVN(d.den_ngay) : '', d.trang_thai,
              (d.hoat_dong || {}).so_buoi || 0, (d.hoat_dong || {}).so_luot || 0, (d.hoat_dong || {}).lan_cuoi ? ngayVN(d.hoat_dong.lan_cuoi) : '',
              ((d.hoat_dong || {}).theo_tv || []).map(m => m.ho_ten + ': ' + m.so_luot).join('; '), (d.canh_bao || []).join('; ')]),
            ky: [['GIẢNG VIÊN HƯỚNG DẪN', '(Ký, ghi rõ họ tên)', r.gv.ho_ten]] })] }, 'Danh sách nhóm đồ án'); } catch (e) { toast(e.message, true); }
        nut.disabled = false; };
    };
    ve();
  }
  // Tiến độ đề tài (#/tien-do/<mã hồ sơ>): GVHD đặt mốc, đánh giá, nhận xét nhật ký; SV trong nhóm báo xong mốc, ghi nhật ký thí nghiệm (ảnh nén trên máy)
  const hnCK = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  function nenAnh(file) {
    return new Promise((ok, loi) => { const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); let q = 0.72, d = c.toDataURL('image/jpeg', q); while (d.length > 520000 && q > 0.3) { q -= 0.12; d = c.toDataURL('image/jpeg', q); }
        URL.revokeObjectURL(url); ok({ ten: String(file.name || 'anh').replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', b64: d.split(',')[1] }); };
      img.onerror = () => { URL.revokeObjectURL(url); loi(new Error('Không đọc được ảnh – chọn ảnh JPG / PNG')); }; img.src = url; });
  }
  // Khung mốc của GV (#/khung-moc): sửa một lần (tên, yêu cầu, thời điểm theo % thời gian đề tài) → gửi đồng loạt cho các nhóm; hạn tự tính theo thời gian từng nhóm
  async function trangKhungMoc() {
    const r = await api('ck_khung_moc', { khoa: may().khoa });
    let ds = r.khung.ds.map(m => Object.assign({}, m)), tuDong = !!r.khung.tu_dong;
    const chon = {}; r.nhom.forEach(n => { chon[n.id] = !n.so_moc; });
    const hanTL = (n, ty) => { const a = n.bat_dau, z = n.den_ngay; if (!a || !z || z <= a) return ''; const t = new Date(a + 'T00:00:00'), so = Math.round((new Date(z + 'T00:00:00') - t) / 864e5);
      t.setDate(t.getDate() + Math.round(so * Math.max(0, Math.min(100, +ty || 0)) / 100)); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
    const docDs = () => { const l = [...document.querySelectorAll('[data-km]')]; if (l.length) ds = l.map(d => ({ ten: d.querySelector('[data-k=ten]').value.trim(), ty_le: d.querySelector('[data-k=ty]').value, yeu_cau: d.querySelector('[data-k=yc]').value.trim() })); };
    const ve = () => {
      const vd = r.nhom.find(n => n.den_ngay) || null;
      M('<h2>Khung mốc của tôi</h2><p class="note">Chỉnh khung <b>một lần</b>: tên mốc, yêu cầu / sản phẩm cần nộp, thời điểm theo <b>% thời gian đề tài</b> (0% = ngày bắt đầu, 100% = ngày kết thúc). Khi gửi, hạn từng mốc tự tính theo thời gian riêng của mỗi nhóm.</p>' +
        (r.khung.mac_dinh ? '<div class="note" style="color:#9A6200;font-weight:600;margin-bottom:8px">Đang là khung gợi ý 7 mốc – sửa theo cách Thầy/Cô hướng dẫn rồi lưu.</div>' : '') +
        '<div class="card"><b>Các mốc trong khung</b>' + ds.map((m, i) => '<div data-km style="border-bottom:1px solid #EEF1F6;padding:8px 0"><div style="display:flex;gap:6px;align-items:center"><b>' + (i + 1) + '.</b><input data-k="ten" value="' + esc(m.ten) + '" placeholder="Tên mốc" style="flex:1">' +
          '<input data-k="ty" type="number" min="1" max="100" value="' + esc(m.ty_le) + '" style="width:64px" title="% thời gian đề tài"><span class="note">%</span><button type="button" class="nho o" data-kx="' + i + '">✕</button></div>' +
          '<input data-k="yc" value="' + esc(m.yeu_cau || '') + '" placeholder="Yêu cầu / sản phẩm cần nộp" style="width:100%;box-sizing:border-box;margin-top:4px">' +
          (vd ? '<div class="note">VD nhóm ' + esc(vd.id) + ': hạn ' + ngayVN(hanTL(vd, m.ty_le)) + '</div>' : '') + '</div>').join('') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="nho o" id="km-them">+ Thêm mốc</button><button type="button" class="nho" id="km-luu">Lưu khung</button></div>' +
        '<label class="note" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="km-tu"' + (tuDong ? ' checked' : '') + '> Tự áp khung cho nhóm đăng ký sau (nhóm mới chưa có mốc nhận khung ngay, kèm thông báo)</label></div>' +
        '<div class="card"><b>Gửi khung cho các nhóm (' + r.nhom.length + ')</b><p class="note">Mặc định chọn nhóm chưa có mốc. Nhóm đã có mốc: chỉ thay khi bật ô "Thay mốc" và nhóm chưa nộp báo cáo mốc nào.</p>' +
        (r.nhom.length ? r.nhom.map(n => '<label class="dong-don" style="align-items:flex-start;gap:8px;justify-content:flex-start"><input type="checkbox" data-kn="' + esc(n.id) + '"' + (chon[n.id] ? ' checked' : '') + '><span><b>' + esc(n.ten) + '</b><div class="note">' + esc(n.id) + ' · ' + n.so_sv + ' SV · ' +
          (n.den_ngay ? ngayVN(n.bat_dau) + ' – ' + ngayVN(n.den_ngay) : '<span style="color:#B42318">chưa có ngày kết thúc – mốc không có hạn</span>') + ' · ' + (n.so_moc ? 'đã có ' + n.so_moc + ' mốc' + (n.co_bc ? ', đã nộp báo cáo' : '') : '<b>chưa có mốc</b>') + (n.bc_tuan ? ' · đang yêu cầu báo cáo tuần' : '') + '</div>' +
          (ds.length && n.den_ngay ? '<div class="note">Hạn sẽ là: ' + ds.map(m => ngayVN(hanTL(n, m.ty_le))).join(' · ') + '</div>' : '') + '</span></label>').join('') : '<div class="note">Chưa có nhóm nào.</div>') +
        '<label class="note" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="km-thay"> Thay mốc của nhóm đã có mốc (nhóm chưa nộp báo cáo mốc)</label>' +
        '<label class="note" style="display:block;margin-top:6px">Báo cáo tuần cho các nhóm đã chọn: <select id="km-bt"><option value="">Giữ nguyên</option><option value="1">Bật – yêu cầu báo cáo hằng tuần</option><option value="0">Tắt</option></select></label>' +
        '<button type="button" class="nho" style="margin-top:10px" id="km-gui">📤 Lưu khung và gửi cho các nhóm đã chọn</button></div><a class="btn o" href="#/nhom-hd">‹ Nhóm đồ án của tôi</a>');
      const q = (s) => document.querySelector(s), qa = (s) => document.querySelectorAll(s);
      qa('[data-km] input').forEach(i => { i.onchange = () => { docDs(); ve(); }; });
      qa('[data-kx]').forEach(b => { b.onclick = () => { docDs(); ds.splice(+b.dataset.kx, 1); ve(); }; });
      qa('[data-kn]').forEach(c => { c.onchange = () => { chon[c.dataset.kn] = c.checked; }; });
      q('#km-tu').onchange = (e) => { tuDong = e.target.checked; };
      q('#km-them').onclick = () => { docDs(); ds.push({ ten: '', ty_le: 100, yeu_cau: '' }); ve(); };
      const luu = async () => { docDs(); const l = ds.filter(m => m.ten); if (!l.length) throw new Error('Khung cần ít nhất 1 mốc');
        const k = await api('ck_khung_luu', { khoa: may().khoa, ds: l, tu_dong: tuDong ? 1 : 0 }); ds = k.khung.ds.map(m => Object.assign({}, m)); r.khung = k.khung; };
      q('#km-luu').onclick = async (e) => { e.target.disabled = true; try { await luu(); toast('Đã lưu khung mốc'); ve(); } catch (err) { toast(err.message, true); e.target.disabled = false; } };
      q('#km-gui').onclick = async (e) => { const ids = Object.keys(chon).filter(k => chon[k]); if (!ids.length) return toast('Chọn nhóm cần gửi', true);
        if (!confirm('Gửi khung ' + ds.filter(m => m.ten).length + ' mốc cho ' + ids.length + ' nhóm? Các nhóm nhận thông báo.')) return;
        const b = e.target; b.disabled = true;
        try { await luu(); const bt = q('#km-bt').value, x = await api('ck_khung_gui', { khoa: may().khoa, ids, thay: q('#km-thay').checked ? 1 : 0, bc_tuan: bt === '' ? '' : +bt });
          toast('Đã gửi ' + x.da_gui.length + ' nhóm' + (x.bo_qua.length ? '; bỏ qua ' + x.bo_qua.length + ': ' + x.bo_qua.map(y => y.id + ' (' + y.ly_do + ')').join('; ') : ''), !!x.bo_qua.length);
          setTimeout(trangKhungMoc, 400); } catch (err) { toast(err.message, true); b.disabled = false; } };
    };
    ve();
  }
  async function trangNhomSV() {
    const r = await api('ck_nhom_sv', { khoa: may().khoa }), ds = r.ds || [];
    M('<h2>Báo cáo tiến độ đề tài</h2><p class="note">Các hồ sơ đề tài (QR7) bạn là thành viên. Bấm vào đề tài để xem mốc GVHD giao, <b>nộp báo cáo mốc</b>, <b>gửi báo cáo tuần</b>, xem lịch hẹn và ghi nhật ký thí nghiệm.</p>' +
      (ds.length ? ds.map(d => { const t = d.tien_do || {};
        return '<a class="card" style="display:block;text-decoration:none;color:inherit;margin-bottom:10px" href="#/tien-do/' + esc(d.id) + '"><b>' + esc(d.ten) + '</b><div class="note">' + esc(d.ten_loai) + ' · ' + esc(d.id) + ' · GVHD ' + esc(d.gvhd || '') + ' · ' + esc(d.trang_thai) + '</div>' +
          '<div class="btn" style="margin:8px 0 4px;display:inline-block;padding:6px 14px;font-size:14px">📤 Báo cáo tiến độ</div>' + (t.bc_tuan ? '<div class="note" style="color:#1C47B4;font-weight:600">GVHD yêu cầu báo cáo hằng tuần' + (t.bc_tuan_cuoi ? ' (lần cuối ' + ngayVN(t.bc_tuan_cuoi) + ')' : '') + '</div>' : '') +
          '<div class="note">Mốc đạt ' + (t.moc_dat || 0) + ' / ' + (t.so_moc || 0) + (t.moc_qua_han && t.moc_qua_han.length ? ' · <b style="color:#B42318">quá hạn: ' + t.moc_qua_han.map(esc).join(', ') + '</b>' : '') + ' · ' + (t.so_nk || 0) + ' lần ghi nhật ký' + (t.nk_cuoi ? ' (gần nhất ' + ngayVN(t.nk_cuoi) + ')' : '') + '</div>' +
          (t.hen_toi ? '<div class="note" style="color:#1C47B4;font-weight:600">📅 GVHD hẹn gặp: ' + ngayVN(t.hen_toi.ngay) + (t.hen_toi.gio ? ' ' + esc(t.hen_toi.gio) : '') + ' · ' + esc(t.hen_toi.dia_diem) + '</div>' : '') + '</a>'; }).join('')
        : '<div class="card note">Bạn chưa có tên trong hồ sơ đề tài nào. Nhóm tạo hồ sơ ở QR7; thành viên phải có đúng MSSV trong hồ sơ.</div>') + '<a class="btn o" href="#/">‹ Về trang chủ</a>');
  }
  async function trangTienDo(id) {
    const r = await api('ck_tien_do', { khoa: may().khoa, id }), gv = r.vai === 'gv', h = r.hs, hn = hnCK(), mo = ['Từ chối', 'Đã đóng'].indexOf(h.trang_thai) < 0;
    let moc = r.moc, nk = r.nk, hen = r.hen || [], bc = r.bc || [], bcTuan = r.bc_tuan, mocSua = null, nopMoc = null, henSua = null, moTuan = false, luotHet = false;
    const luot = r.luot || [], theoTV = r.theo_tv || [], luotTinh = luot.filter(l => l.trang_thai !== 'Từ chối'), soBuoi = new Set(luotTinh.map(l => l.ngay)).size;
    const MAU_L = { 'Chờ duyệt': '#9A6200', 'Từ chối': '#6B7280', 'Đã trả – hoàn tất': '#1B7A3D' };
    // lượt vào PTN: QR1 gắn hồ sơ của mọi thành viên; tóm tắt theo thành viên + danh sách lượt (20 lượt gần nhất, bấm xem tất cả)
    const veLuot = () => '<div class="note" style="margin:6px 0">' + (luotTinh.length ? soBuoi + ' buổi, ' + luotTinh.length + ' lượt đăng ký (mượn phòng, thiết bị qua QR1, mục đích Đồ án / NCKH)' : 'Chưa có lượt mượn QR1 nào gắn hồ sơ này. SV chọn mục đích "Đồ án / NCKH" và mã hồ sơ ' + esc(h.id) + ' khi quét QR1 thì lượt mới được tính.') + '</div>' +
      (theoTV.length ? '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:8px"><tr style="text-align:left;border-bottom:1px solid #D5DEEE"><th style="padding:4px">Thành viên</th><th style="text-align:right;padding:4px">Lượt</th><th style="text-align:right;padding:4px">Buổi</th><th style="text-align:right;padding:4px">Lần cuối</th></tr>' +
        theoTV.map(m => '<tr style="border-bottom:1px solid #EEF1F6"><td style="padding:4px">' + esc(m.ho_ten) + ' <span class="note">' + esc(m.ma_so) + (m.truong_nhom ? ' · trưởng nhóm' : '') + (m.ngoai_nhom ? ' · không còn trong nhóm' : '') + '</span></td><td style="text-align:right;padding:4px;font-weight:700;color:' + (m.so_luot ? '#1B7A3D' : '#B42318') + '">' + m.so_luot + '</td><td style="text-align:right;padding:4px">' + m.so_buoi + '</td><td style="text-align:right;padding:4px;white-space:nowrap">' + (m.lan_cuoi ? ngayVN(m.lan_cuoi) : '–') + '</td></tr>').join('') + '</table>' : '') +
      (luot.length ? (luotHet ? luot : luot.slice(0, 20)).map(l => '<div style="border-bottom:1px solid #EEF1F6;padding:6px 0"><div><b>' + ngayVN(l.ngay) + '</b>' + (l.gio ? ' ' + esc(l.gio) : '') + ' · <span class="note" style="font-weight:700;color:' + (MAU_L[l.trang_thai] || '#1C47B4') + '">' + esc(l.trang_thai) + '</span></div>' +
        '<div class="note">' + esc(l.ho_ten) + ' (' + esc(l.ma_so) + ') · Phòng ' + esc(l.phong) + (l.thiet_bi.length ? ' · ' + l.thiet_bi.map(esc).join('; ') : '') + (l.noi_dung ? ' · ' + esc(l.noi_dung) : '') + '</div></div>').join('') +
        (luot.length > 20 && !luotHet ? '<button type="button" class="nho o" style="margin-top:6px" id="luot-het">Xem tất cả ' + luot.length + ' lượt</button>' : '') : '') +
      (luot.length ? '<button type="button" class="nho o" style="margin-top:8px" id="luot-in">📄 Lượt vào PTN (in / Excel)</button>' : '');
    const MAU = { 'Đạt': '#1B7A3D', 'Cần bổ sung': '#B42318', 'Đã nộp': '#1C47B4', 'Chờ GV xem': '#1C47B4', 'Đã xem': '#6B7280', 'Chưa nộp': '#6B7280' };
    const tag = (t) => '<span class="note" style="font-weight:700;color:' + (MAU[t] || '#6B7280') + '">' + esc(t) + '</span>';
    const goi = async (b, act, x, msg) => { if (b) b.disabled = true; try { const k = await api(act, Object.assign({ khoa: may().khoa, id }, x)); if (k.moc) moc = k.moc; if (k.nk) nk = k.nk; if (k.bc) bc = k.bc; if (k.bc_tuan !== undefined) bcTuan = k.bc_tuan;
      if (k.hen) { hen = k.hen; henSua = null; } mocSua = null; nopMoc = null; moTuan = false; if (msg) toast(msg); ve(); } catch (e) { toast(e.message, true); if (b) b.disabled = false; } };
    const TEP_OK = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png';
    // khung soạn báo cáo (mốc hoặc tuần): nội dung, kết quả, khó khăn, kế hoạch, % hoàn thành (tuần), link, file
    const formBC = (tuan) => '<div class="card" style="background:#F7FAFF;margin-top:6px" id="bc-form"><b>' + (tuan ? 'Báo cáo tuần' : 'Nộp báo cáo mốc') + '</b>' +
      '<textarea id="bc-nd" rows="3" placeholder="Đã làm được gì (bắt buộc)" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea>' +
      '<textarea id="bc-kq" rows="2" placeholder="Kết quả chính, số liệu" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea>' +
      '<textarea id="bc-kk" rows="2" placeholder="Khó khăn, cần GVHD hỗ trợ (nếu có)" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea>' +
      (tuan ? '<textarea id="bc-kh" rows="2" placeholder="Kế hoạch tuần tới" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea><label class="note" style="display:block;margin-top:6px">Ước tính hoàn thành đề tài <input type="number" id="bc-pt" min="0" max="100" style="width:70px"> %</label>' : '') +
      '<input id="bc-link" placeholder="Đường link (Google Drive, OneDrive…) – không bắt buộc" style="width:100%;box-sizing:border-box;margin-top:6px">' +
      '<label class="note" style="display:block;margin-top:6px">Hoặc đính kèm 1 file Word, Excel, PowerPoint, PDF, ảnh (tối đa 10 MB) <input type="file" id="bc-tep" accept="' + TEP_OK + '"></label>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="nho" id="bc-gui">📤 Gửi báo cáo cho GVHD</button><button type="button" class="nho o" id="bc-huy">Hủy</button></div></div>';
    const dongBC = (x) => '<div style="border-left:3px solid #D5DEEE;padding:4px 0 4px 10px;margin:6px 0"><div class="note"><b>' + (x.loai === 'moc' ? 'Lần ' + esc(x.lan) : 'Báo cáo tuần') + '</b> · ' + esc(x.ho_ten) + ' · ' + ngayVN(x.tao) + ' · ' + tag(x.trang_thai) + '</div>' +
      '<div style="white-space:pre-line">' + esc(x.noi_dung) + '</div>' + (x.ket_qua ? '<div class="note" style="white-space:pre-line">Kết quả: ' + esc(x.ket_qua) + '</div>' : '') +
      (x.kho_khan ? '<div class="note" style="white-space:pre-line">Khó khăn: ' + esc(x.kho_khan) + '</div>' : '') + (x.ke_hoach ? '<div class="note" style="white-space:pre-line">Kế hoạch tới: ' + esc(x.ke_hoach) + '</div>' : '') +
      (x.phan_tram !== '' && x.phan_tram != null ? '<div class="note">Ước tính hoàn thành: <b>' + esc(x.phan_tram) + '%</b></div>' : '') +
      (x.link ? '<div class="note">🔗 <a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.link.length > 60 ? x.link.slice(0, 60) + '…' : x.link) + '</a></div>' : '') +
      (x.tep ? '<button type="button" class="nho o" data-bc-tep="' + esc(x.id) + '">📎 ' + esc(x.ten_tep || 'Tải file') + '</button>' : '') +
      (x.phan_hoi ? '<div class="note" style="color:#1C47B4">GVHD phản hồi (' + ngayVN(x.ph_tg) + '): ' + esc(x.phan_hoi) + '</div>' : '') +
      (gv && mo ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><select data-ph-tt="' + esc(x.id) + '">' + (x.loai === 'moc' ? ['Đạt', 'Cần bổ sung', 'Đã xem'] : ['Đã xem', 'Cần bổ sung', 'Đạt']).map(t => '<option' + (t === x.trang_thai ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
        '<input data-ph="' + esc(x.id) + '" value="' + esc(x.phan_hoi || '') + '" placeholder="Phản hồi cho nhóm" style="flex:1;min-width:140px"><button type="button" class="nho" data-ph-luu="' + esc(x.id) + '">Lưu</button></div>' : '') + '</div>';
    const formMoc = (m) => '<div class="card" style="background:#F7FAFF;margin-top:6px" id="moc-form"><b>' + (m.id ? 'Sửa mốc' : 'Thêm mốc') + '</b><input id="mf-ten" value="' + esc(m.ten || '') + '" placeholder="Tên mốc" style="width:100%;box-sizing:border-box;margin-top:6px">' +
      '<label class="note" style="display:block;margin-top:6px">Hạn nộp <input type="date" id="mf-han" value="' + esc(m.han || '') + '"></label><textarea id="mf-yc" rows="2" placeholder="Yêu cầu / sản phẩm cần nộp (VD: đề cương 5 – 7 trang, có tài liệu tham khảo)" style="width:100%;box-sizing:border-box;margin-top:6px">' + esc(m.yeu_cau || '') + '</textarea>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="nho" id="mf-luu">Lưu và báo nhóm</button><button type="button" class="nho o" id="mf-huy">Hủy</button></div></div>';
    const veMoc = () => (!moc.length ? '<div class="note" style="margin:6px 0">' + (gv ? 'Nhóm chưa có mốc. Dùng khung mốc của Thầy/Cô (sửa một lần, gửi cho nhiều nhóm) hoặc thêm từng mốc.' : 'GVHD chưa giao mốc tiến độ. Bạn vẫn gửi được báo cáo tuần và ghi nhật ký.') + '</div>' +
        (gv && mo ? '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="nho" id="td-ap-khung">Áp khung mốc của tôi cho nhóm này</button><a class="nho o" href="#/khung-moc">🗂 Khung mốc của tôi – gửi đồng loạt</a></div>' : '') : '') +
      moc.map((m, i) => { const qua = m.han && m.han < hn && ['Đạt', 'Đã nộp'].indexOf(m.trang_thai) < 0, ds = bc.filter(x => x.moc === m.id);
        return '<div style="border-bottom:1px solid #EEF1F6;padding:8px 0"><div class="dong-don" style="border:0;padding:0"><span><b>' + (i + 1) + '. ' + esc(m.ten) + '</b>' + (m.han ? '<span class="note" style="' + (qua ? 'color:#B42318;font-weight:700' : '') + '"> · hạn ' + ngayVN(m.han) + (qua ? ' (quá hạn)' : '') + '</span>' : '') + '</span>' + tag(m.trang_thai) + '</div>' +
          (m.yeu_cau ? '<div class="note">Yêu cầu: ' + esc(m.yeu_cau) + '</div>' : '') + (m.nhan_xet && !ds.length ? '<div class="note">GVHD: ' + esc(m.nhan_xet) + '</div>' : '') +
          ds.map(dongBC).join('') +
          (mocSua && mocSua.id === m.id ? formMoc(m) : '') + (nopMoc === m.id ? formBC(false) : '') +
          (gv && mo && !(mocSua && mocSua.id === m.id) ? '<div style="display:flex;gap:6px;margin-top:4px"><button type="button" class="nho o" data-moc-sua="' + esc(m.id) + '">✎ Sửa</button>' + (ds.length ? '' : '<button type="button" class="nho o" data-moc-xoa="' + esc(m.id) + '">🗑 Xóa</button>') + '</div>' : '') +
          (!gv && mo && m.trang_thai !== 'Đạt' && nopMoc !== m.id ? '<button type="button" class="nho" style="margin-top:4px" data-nop="' + esc(m.id) + '">📤 ' + (ds.length ? 'Nộp lại báo cáo' : 'Nộp báo cáo mốc') + '</button>' : '') + '</div>'; }).join('') +
      (gv && mo ? (mocSua && !mocSua.id ? formMoc({}) : '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="nho o" id="td-them-moc">+ Thêm mốc</button>' + (moc.length ? '<a class="nho o" href="#/khung-moc">🗂 Khung mốc của tôi</a>' : '') + '</div>') : '');
    const veTuan = () => { const ds = bc.filter(x => x.loai === 'tuan');
      return (gv && mo ? '<label class="note" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="bt-bat"' + (bcTuan ? ' checked' : '') + '> Yêu cầu nhóm báo cáo hằng tuần (nhóm được nhắc, quá 7 ngày chưa gửi thì thẻ nhóm báo)</label>' : '') +
        (!gv ? '<div class="note" style="margin:6px 0">' + (bcTuan ? '<b style="color:#1C47B4">GVHD yêu cầu báo cáo hằng tuần.</b> ' : '') + 'Gửi tóm tắt việc đã làm, khó khăn, kế hoạch tuần tới cho GVHD.</div>' + (mo && !moTuan ? '<button type="button" class="nho" id="bt-moi">📝 Gửi báo cáo tuần</button>' : '') + (moTuan ? formBC(true) : '') : '') +
        (ds.length ? ds.map(dongBC).join('') : '<div class="note">Chưa có báo cáo tuần.</div>'); };
    const mauHen = (t) => t === 'Đã gặp' ? '#1B7A3D' : t === 'Hủy' ? '#6B7280' : '#1C47B4';
    const veHen = () => { const e = henSua || {};
      return (gv && mo ? '<div class="card" style="background:#F7FAFF"><b>' + (e.id ? 'Sửa lịch hẹn' : 'Hẹn gặp nhóm') + '</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><input type="date" id="hen-ngay" min="' + hn + '" value="' + esc(e.ngay || '') + '"><input type="time" id="hen-gio" value="' + esc(e.gio || '') + '"></div>' +
        '<input id="hen-dd" placeholder="Địa điểm (phòng) hoặc link họp trực tuyến" value="' + esc(e.dia_diem || '') + '" style="width:100%;box-sizing:border-box;margin-top:6px"><input id="hen-nd" placeholder="Nội dung buổi gặp" value="' + esc(e.noi_dung || '') + '" style="width:100%;box-sizing:border-box;margin-top:6px">' +
        '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="nho" id="hen-luu">' + (e.id ? 'Lưu thay đổi' : 'Gửi lịch hẹn cho nhóm') + '</button>' + (e.id ? '<button type="button" class="nho o" id="hen-huy-sua">Hủy sửa</button>' : '') + '</div></div>' : '') +
      (hen.length ? hen.map(k => '<div style="border-bottom:1px solid #EEF1F6;padding:8px 0"><div class="dong-don" style="border:0;padding:0"><span><b>' + ngayVN(k.ngay) + (k.gio ? ' ' + esc(k.gio) : '') + '</b> · ' + esc(k.dia_diem) + '</span><span class="note" style="font-weight:700;color:' + mauHen(k.trang_thai) + '">' + esc(k.trang_thai) + '</span></div>' +
          (k.noi_dung ? '<div class="note">' + esc(k.noi_dung) + '</div>' : '') + (k.ket_qua ? '<div class="note">' + (k.trang_thai === 'Hủy' ? 'Lý do hủy: ' : 'Kết quả: ') + esc(k.ket_qua) + '</div>' : '') +
          (gv && mo && k.trang_thai === 'Đã hẹn' ? '<div style="display:flex;gap:6px;margin-top:4px"><button type="button" class="nho" data-hen-gap="' + esc(k.id) + '">Đã gặp – ghi kết quả</button><button type="button" class="nho o" data-hen-sua="' + esc(k.id) + '">Sửa</button><button type="button" class="nho o" data-hen-huy="' + esc(k.id) + '">Hủy hẹn</button></div>' : '') + '</div>').join('')
        : '<div class="note">' + (gv ? 'Chưa có lịch hẹn.' : 'GVHD chưa hẹn gặp nhóm.') + '</div>'); };
    const veNK = () => (!gv && mo ? '<div class="card" style="background:#F7FAFF"><b>Ghi nhật ký buổi làm</b><label class="note" style="display:block;margin-top:6px">Ngày làm <input type="date" id="nk-ngay" value="' + hn + '" max="' + hn + '"></label>' +
        '<textarea id="nk-nd" rows="3" placeholder="Nội dung đã thực hiện (thí nghiệm, phương pháp, mẫu…)" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea>' +
        '<textarea id="nk-kq" rows="2" placeholder="Kết quả, nhận định (nếu có)" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea>' +
        '<label class="note" style="display:block;margin-top:6px">Ảnh kết quả (không bắt buộc, 1 ảnh – tự nén) <input type="file" id="nk-anh" accept="image/*"></label><button type="button" class="nho" style="margin-top:8px" id="nk-gui">Lưu nhật ký</button></div>' : '') +
      (nk.length ? nk.map(k => '<div style="border-bottom:1px solid #EEF1F6;padding:8px 0"><div><b>' + ngayVN(k.ngay) + '</b> · ' + esc(k.ho_ten) + '</div><div style="white-space:pre-line">' + esc(k.noi_dung) + '</div>' +
          (k.ket_qua ? '<div class="note" style="white-space:pre-line">Kết quả: ' + esc(k.ket_qua) + '</div>' : '') + (k.anh ? '<button type="button" class="nho o" data-anh="' + esc(k.id) + '">🖼 Xem ảnh</button>' : '') +
          (k.nhan_xet ? '<div class="note" style="color:#1C47B4">GVHD nhận xét (' + ngayVN(k.nx_tg) + '): ' + esc(k.nhan_xet) + '</div>' : '') +
          (gv ? '<div style="display:flex;gap:6px;margin-top:4px"><input data-nxk="' + esc(k.id) + '" value="' + esc(k.nhan_xet || '') + '" placeholder="Nhận xét" style="flex:1"><button type="button" class="nho" data-nxk-luu="' + esc(k.id) + '">' + (k.nhan_xet ? 'Sửa' : 'Nhận xét') + '</button></div>' : '') +
          (!gv && !k.nhan_xet && k.ma_so === r.toi.ma_so ? '<button type="button" class="nho o" data-nk-xoa="' + esc(k.id) + '">Xóa</button>' : '') + '</div>').join('') : '<div class="note">Chưa có nhật ký.</div>');
    function ve() {
      M('<h2>' + (gv ? 'Tiến độ, báo cáo của nhóm' : 'Báo cáo tiến độ đề tài') + '</h2><div class="card"><b>' + esc(h.ten) + '</b><div class="note">' + esc(h.ten_loai) + ' · ' + esc(h.id) + (h.tu_ngay ? ' · ' + ngayVN(h.tu_ngay) + ' – ' + ngayVN(h.den_ngay) : '') + ' · ' + esc(h.trang_thai) + '</div>' +
        '<div class="note">GVHD: ' + esc(h.gvhd || '') + ' · SV: ' + h.nhom.map(m => esc(m.ho_ten) + ' (' + esc(m.ma_so) + ')').join(', ') + '</div>' +
        '<button type="button" class="nho o" style="margin-top:8px" id="td-in">📄 Tiến độ, báo cáo, nhật ký (in / Excel)</button></div>' +
        '<div class="card"><b>Mốc tiến độ và báo cáo mốc</b> <span class="note">– đạt ' + moc.filter(m => m.trang_thai === 'Đạt').length + ' / ' + moc.length + (moc.some(m => m.trang_thai === 'Đã nộp') ? ' · ' + moc.filter(m => m.trang_thai === 'Đã nộp').length + ' chờ GVHD xem' : '') + '</span>' + veMoc() + '</div>' +
        '<div class="card"><b>Báo cáo tuần (' + bc.filter(x => x.loai === 'tuan').length + ')</b>' + veTuan() + '</div>' +
        '<div class="card"><b>Lịch hẹn nhóm</b>' + veHen() + '</div>' +
        '<div class="card"><b>Lượt vào PTN (' + luotTinh.length + ')</b>' + veLuot() + '</div>' +
        '<div class="card"><b>Nhật ký thí nghiệm (' + nk.length + ')</b>' + veNK() + '</div><a class="btn o" href="' + (gv ? '#/nhom-hd' : '#/nhom-sv') + '">‹ ' + (gv ? 'Nhóm đồ án của tôi' : 'Báo cáo tiến độ đề tài') + '</a>');
      const q = (s) => document.querySelector(s), qa = (s) => document.querySelectorAll(s);
      // mốc (GV): thêm, sửa, xóa từng mốc; áp khung của tôi
      if (q('#td-ap-khung')) q('#td-ap-khung').onclick = async (e) => { const b = e.target; b.disabled = true;
        try { const x = await api('ck_khung_gui', { khoa: may().khoa, ids: [id] }); if (x.bo_qua.length) toast(x.bo_qua[0].ly_do, true); else toast('Đã áp khung mốc – nhóm nhận thông báo'); trangTienDo(id); } catch (err) { toast(err.message, true); b.disabled = false; } };
      if (q('#td-them-moc')) q('#td-them-moc').onclick = () => { mocSua = {}; ve(); setTimeout(() => q('#mf-ten') && q('#mf-ten').focus(), 50); };
      qa('[data-moc-sua]').forEach(b => { b.onclick = () => { mocSua = moc.find(m => m.id === b.dataset.mocSua); ve(); }; });
      qa('[data-moc-xoa]').forEach(b => { b.onclick = () => { const m = moc.find(x => x.id === b.dataset.mocXoa); if (confirm('Xóa mốc "' + m.ten + '"?')) goi(b, 'ck_moc_xoa', { moc: m.id }, 'Đã xóa mốc'); }; });
      if (q('#mf-huy')) q('#mf-huy').onclick = () => { mocSua = null; ve(); };
      if (q('#mf-luu')) q('#mf-luu').onclick = (e) => { const ten = q('#mf-ten').value.trim(); if (!ten) return toast('Nhập tên mốc', true);
        goi(e.target, 'ck_moc_sua', { moc: (mocSua || {}).id || '', ten, han: q('#mf-han').value, yeu_cau: q('#mf-yc').value.trim() }, 'Đã lưu – nhóm nhận thông báo'); };
      // báo cáo (SV): nộp theo mốc, báo cáo tuần
      qa('[data-nop]').forEach(b => { b.onclick = () => { nopMoc = b.dataset.nop; moTuan = false; ve(); setTimeout(() => q('#bc-nd') && q('#bc-nd').focus(), 50); }; });
      if (q('#bt-moi')) q('#bt-moi').onclick = () => { moTuan = true; nopMoc = null; ve(); };
      if (q('#bc-huy')) q('#bc-huy').onclick = () => { nopMoc = null; moTuan = false; ve(); };
      if (q('#bc-gui')) q('#bc-gui').onclick = async (e) => { const b = e.target, nd = q('#bc-nd').value.trim(), f = q('#bc-tep').files[0], link = q('#bc-link').value.trim();
        if (nd.length < 5) return toast('Ghi đã làm được gì', true);
        if (link && !/^https?:\/\//i.test(link)) return toast('Đường link phải bắt đầu bằng https://', true);
        if (f && f.size > 10 * 1024 * 1024) return toast('File lớn hơn 10 MB – nén lại hoặc gửi đường link', true);
        let tep = null; if (f) { b.disabled = true; b.textContent = 'Đang tải file…'; try { tep = { ten: f.name, mime: f.type || 'application/octet-stream', b64: await docB64(f) }; } catch (err) { b.disabled = false; return toast(err.message, true); } }
        goi(b, 'ck_bc_gui', { moc: nopMoc || '', noi_dung: nd, ket_qua: q('#bc-kq').value.trim(), kho_khan: q('#bc-kk').value.trim(), ke_hoach: q('#bc-kh') ? q('#bc-kh').value.trim() : '', phan_tram: q('#bc-pt') ? q('#bc-pt').value : '', link, tep }, 'Đã gửi báo cáo – GVHD nhận thông báo'); };
      qa('[data-bc-tep]').forEach(b => { b.onclick = async () => { b.disabled = true; try { const f = await api('ck_bc_tep', { khoa: may().khoa, id, bc: b.dataset.bcTep }), bin = atob(f.b64), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([u8], { type: f.mime })), a = document.createElement('a'); a.href = url; a.download = f.ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); }
        catch (err) { toast(err.message, true); } b.disabled = false; }; });
      // phản hồi báo cáo (GV), bật báo cáo tuần
      qa('[data-ph-luu]').forEach(b => { b.onclick = () => { const k = b.dataset.phLuu; goi(b, 'ck_bc_ph', { bc: k, trang_thai: q('[data-ph-tt="' + k + '"]').value, phan_hoi: q('[data-ph="' + k + '"]').value.trim() }, 'Đã gửi phản hồi cho nhóm'); }; });
      if (q('#bt-bat')) q('#bt-bat').onchange = (e) => goi(e.target, 'ck_bc_tuan', { bat: e.target.checked ? 1 : 0 }, e.target.checked ? 'Đã yêu cầu báo cáo tuần – nhóm nhận thông báo' : 'Đã tắt yêu cầu báo cáo tuần');
      qa('[data-nxk-luu]').forEach(b => { b.onclick = () => goi(b, 'ck_nk_nx', { nk: b.dataset.nxkLuu, nhan_xet: q('[data-nxk="' + b.dataset.nxkLuu + '"]').value.trim() }, 'Đã lưu nhận xét'); });
      if (q('#hen-luu')) q('#hen-luu').onclick = (e) => { const v = { id: (henSua || {}).id || '', ngay: q('#hen-ngay').value, gio: q('#hen-gio').value, dia_diem: q('#hen-dd').value.trim(), noi_dung: q('#hen-nd').value.trim() };
        if (!v.ngay) return toast('Chọn ngày hẹn', true); if (!v.dia_diem) return toast('Nhập địa điểm hoặc link họp', true); goi(e.target, 'ck_hen_luu', { hen: v }, 'Đã gửi lịch hẹn – nhóm nhận thông báo'); };
      if (q('#hen-huy-sua')) q('#hen-huy-sua').onclick = () => { henSua = null; ve(); };
      qa('[data-hen-sua]').forEach(b => { b.onclick = () => { henSua = hen.find(k => k.id === b.dataset.henSua); ve(); }; });
      qa('[data-hen-gap]').forEach(b => { b.onclick = () => { const kq = prompt('Kết quả buổi gặp (nội dung đã thống nhất, việc nhóm cần làm):', ''); if (kq === null) return; goi(b, 'ck_hen_tt', { hen: b.dataset.henGap, trang_thai: 'Đã gặp', ket_qua: kq }, 'Đã ghi kết quả'); }; });
      qa('[data-hen-huy]').forEach(b => { b.onclick = () => { const ly = prompt('Lý do hủy hẹn (gửi cho nhóm):', ''); if (ly === null) return; goi(b, 'ck_hen_tt', { hen: b.dataset.henHuy, trang_thai: 'Hủy', ket_qua: ly }, 'Đã hủy hẹn'); }; });
      qa('[data-nk-xoa]').forEach(b => { b.onclick = () => { if (confirm('Xóa dòng nhật ký này?')) goi(b, 'ck_nk_xoa', { nk: b.dataset.nkXoa }, 'Đã xóa'); }; });
      qa('[data-anh]').forEach(b => { b.onclick = async () => { b.disabled = true; try { const f = await api('ck_nk_anh', { khoa: may().khoa, id, nk: b.dataset.anh });
        const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:99;display:flex;align-items:center;justify-content:center'; d.innerHTML = '<img style="max-width:96vw;max-height:90vh" src="data:' + f.mime + ';base64,' + f.b64 + '">'; d.onclick = () => d.remove(); document.body.appendChild(d); }
        catch (e) { toast(e.message, true); } b.disabled = false; }; });
      if (q('#nk-gui')) q('#nk-gui').onclick = async (e) => { const b = e.target, f = q('#nk-anh').files[0]; let anh = null;
        if (q('#nk-nd').value.trim().length < 5) return toast('Ghi nội dung đã thực hiện', true);
        if (f) { try { anh = await nenAnh(f); } catch (err) { return toast(err.message, true); } }
        goi(b, 'ck_nk_gui', { ngay: q('#nk-ngay').value, noi_dung: q('#nk-nd').value.trim(), ket_qua: q('#nk-kq').value.trim(), anh }, 'Đã lưu nhật ký'); };
      if (q('#luot-het')) q('#luot-het').onclick = () => { luotHet = true; ve(); };
      if (q('#luot-in')) q('#luot-in').onclick = async () => { const b = q('#luot-in'); b.disabled = true;
        try { if (!window.PTN_IN) await napJS('quan-ly/xuat-file.js');
          const ky = [['GIẢNG VIÊN HƯỚNG DẪN', '(Ký, ghi rõ họ tên)', h.gvhd || '']], phu = h.ten + ' – ' + h.id + ' – ' + soBuoi + ' buổi, ' + luotTinh.length + ' lượt';
          xemInTL({ ten: 'Luot vao PTN ' + h.id, trang: [window.PTN_IN.bieuMau({ ten: 'Theo thanh vien', tieuDe: 'SỐ LƯỢT VÀO PHÒNG THÍ NGHIỆM THEO THÀNH VIÊN', phuDe: phu, cot: ['Họ tên', 'MSSV', 'Vai trò', { ten: 'Số lượt', so: 1 }, { ten: 'Số buổi', so: 1 }, 'Lần cuối'],
            dong: theoTV.map(m => [m.ho_ten, m.ma_so, m.truong_nhom ? 'Trưởng nhóm' : m.ngoai_nhom ? 'Không còn trong nhóm' : 'Thành viên', m.so_luot, m.so_buoi, m.lan_cuoi ? ngayVN(m.lan_cuoi) : '']), ky }),
            window.PTN_IN.bieuMau({ ten: 'Luot vao PTN', tieuDe: 'DANH SÁCH LƯỢT ĐĂNG KÝ VÀO PHÒNG THÍ NGHIỆM CỦA NHÓM', phuDe: phu, cot: ['Ngày', 'Giờ', 'Người đăng ký', 'MSSV', 'Phòng', 'Thiết bị', 'Nội dung', 'Trạng thái'],
              dong: luot.slice().reverse().map(l => [ngayVN(l.ngay), l.gio || '', l.ho_ten, l.ma_so, l.phong, l.thiet_bi.join('; '), l.noi_dung || '', l.trang_thai]), ky })] }, 'Lượt vào PTN'); } catch (e) { toast(e.message, true); }
        b.disabled = false; };
      q('#td-in').onclick = async () => { const b = q('#td-in'); b.disabled = true;
        try { if (!window.PTN_IN) await napJS('quan-ly/xuat-file.js');
          const ky = [['GIẢNG VIÊN HƯỚNG DẪN', '(Ký, ghi rõ họ tên)', h.gvhd || '']], phu = h.ten + ' – ' + h.id + ' – SV: ' + h.nhom.map(m => m.ho_ten).join(', ');
          xemInTL({ ten: 'Tien do ' + h.id, trang: [window.PTN_IN.bieuMau({ ten: 'Moc tien do', tieuDe: 'BẢNG THEO DÕI TIẾN ĐỘ ĐỀ TÀI', phuDe: phu, cot: ['Mốc', 'Hạn', 'Yêu cầu', 'Trạng thái', 'Số lần nộp', 'Nhận xét GVHD'],
            dong: moc.map(m => [m.ten, m.han ? ngayVN(m.han) : '', m.yeu_cau || '', m.trang_thai || '', bc.filter(x => x.moc === m.id).length, m.nhan_xet || '']), ky }),
            window.PTN_IN.bieuMau({ ten: 'Bao cao', tieuDe: 'BÁO CÁO TIẾN ĐỘ CỦA NHÓM', phuDe: phu, cot: ['Ngày gửi', 'Loại', 'Người gửi', 'Đã làm được', 'Khó khăn', 'Kế hoạch tới', '% hoàn thành', 'Link / file', 'Trạng thái', 'Phản hồi GVHD'],
              dong: bc.slice().reverse().map(x => [ngayVN(x.tao), x.loai === 'moc' ? 'Mốc: ' + ((moc.find(m => m.id === x.moc) || {}).ten || '') + ' (lần ' + x.lan + ')' : 'Báo cáo tuần', x.ho_ten, x.noi_dung, x.kho_khan || '', x.ke_hoach || '', x.phan_tram || '', [x.link, x.ten_tep].filter(Boolean).join(' · '), x.trang_thai, x.phan_hoi || '']), ky }),
            window.PTN_IN.bieuMau({ ten: 'Nhat ky', tieuDe: 'NHẬT KÝ THÍ NGHIỆM', phuDe: phu, cot: ['Ngày', 'Người ghi', 'Nội dung', 'Kết quả', 'Nhận xét GVHD'],
              dong: nk.slice().reverse().map(k => [ngayVN(k.ngay), k.ho_ten, k.noi_dung, k.ket_qua || '', k.nhan_xet || '']), ky }),
            window.PTN_IN.bieuMau({ ten: 'Lich hen', tieuDe: 'LỊCH GẶP NHÓM CỦA GIẢNG VIÊN HƯỚNG DẪN', phuDe: phu, cot: ['Ngày', 'Giờ', 'Địa điểm', 'Nội dung', 'Trạng thái', 'Kết quả'],
              dong: hen.slice().reverse().map(k => [ngayVN(k.ngay), k.gio || '', k.dia_diem, k.noi_dung || '', k.trang_thai, k.ket_qua || '']), ky })] }, 'Tiến độ đề tài'); } catch (e) { toast(e.message, true); }
        b.disabled = false; };
    }
    ve();
  }
  // Thiết bị phòng tôi quản lý (GV): mỗi phòng một thẻ – bảng thiết bị (tìm), file danh sách thiết bị (in / Excel), phiếu kiểm kê, kiểm kê trên điện thoại
  async function inDsTB(p, nut) {
    if (!p) return;
    const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang tạo…';
    try {
      if (!window.PTN_IN) await napJS('quan-ly/xuat-file.js');
      if (!window.PTN_MAU) await napJS('quan-ly/mau-in.js');
      xemInTL({ ten: 'Danh sach thiet bi phong ' + p.ma, trang: [window.PTN_MAU.danhSachTBPhong(p)] }, 'Danh sách thiết bị phòng ' + p.ma);
    } catch (e) { toast(e.message, true); }
    nut.disabled = false; nut.textContent = cu;
  }
  async function trangPhongToi() {
    const r = await api('ck_cua_toi', { khoa: may().khoa }), ds = r.tb_phong || [];
    const mau = (t) => /Hỏng|Đang sửa/.test(t) ? '#B42318' : /Ngưng/.test(t) ? '#6B7280' : /cho mượn/.test(t) ? '#9A6200' : '#1B7A3D';
    M('<h2>Thiết bị phòng tôi quản lý</h2>' + (ds.length ? '<p class="note">Danh sách lấy trực tiếp từ hệ thống tài sản của PTN. Thấy sai / thiếu thì kiểm kê và gửi PTN (nút "Kiểm kê trên điện thoại").</p>' +
      (ds.length > 1 || ds.some(p => p.tb.length > 8) ? '<input id="pt-q" type="search" placeholder="🔍 Tìm tên, mã tài sản, model, serial…" style="width:100%;box-sizing:border-box;margin-bottom:10px">' : '') +
      ds.map(p => '<div class="card" data-pt="' + esc(p.ma) + '"><div class="dong-don"><span><b>Phòng ' + esc(p.ma) + '</b></span><span class="tag t-info">' + p.tb.length + ' thiết bị</span></div><div class="note">' + esc(p.ten || '') + '</div>' +
        (p.dot ? '<div class="note" style="font-weight:600;color:' + (p.dot.da_nop ? '#1B7A3D' : '#B42318') + '">📋 Đợt kiểm kê "' + esc(p.dot.ten) + '"' + (p.dot.han ? ' – hạn ' + ngayVN(p.dot.han) : '') + (p.dot.da_nop ? ' – đã nộp' : ' – chưa nộp') + '</div>' : '') +
        (p.kk ? '<div class="note">Kiểm kê gần nhất: ' + ngayVN(p.kk.tg) + ' – ' + esc(p.kk.trang_thai) + '</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button type="button" class="nho" data-ds-in="' + esc(p.ma) + '">📄 Danh sách thiết bị (in / Excel)</button><button type="button" class="nho o" data-kk-in="' + esc(p.ma) + '">🖨 Phiếu kiểm kê</button>' +
        '<button type="button" class="nho o" data-kk-dt="' + esc(p.ma) + '">✅ Kiểm kê trên điện thoại</button></div>' +
        (p.tb.length ? p.tb.map((t, i) => '<div class="dong-don" data-tim="' + esc([t.ten, t.ma_ts, t.hang, t.model, t.serial].join(' ').toLowerCase()) + '" style="align-items:flex-start"><span><b>' + (i + 1) + '. ' + esc(t.ten) + '</b>' +
          '<div class="note">' + esc([t.ma_ts, t.ma_kt && 'KT ' + t.ma_kt, [t.hang, t.model].filter(Boolean).join(' – '), t.serial ? 'SN ' + t.serial : ''].filter(Boolean).join(' · ') || 'Chưa có mã tài sản') + (t.bgtb ? ' · biên bản ' + esc(t.bgtb) : '') + '</div></span>' +
          '<span class="note" style="white-space:nowrap;font-weight:600;color:' + mau(t.tinh_trang) + '">' + esc(t.tinh_trang) + '</span></div>').join('') : '<div class="note">Phòng chưa có thiết bị trên hệ thống.</div>') +
        // phiếu kiểm kê đã gửi: xem lại từng máy, phản hồi PTN, in / Excel phiếu kết quả
        ((p.kk_ds || []).length ? '<div style="margin-top:12px;font-weight:700">Phiếu kiểm kê đã gửi (' + p.kk_ds.length + ')</div>' + p.kk_ds.map(k => '<details style="border-top:1px solid #E3E7EF;padding:6px 0"><summary style="cursor:pointer"><b>' + esc(k.id) + '</b> · ' + ngayVN(k.tg) +
          ' · <span style="color:' + (k.trang_thai === 'Đã xử lý' ? '#1B7A3D' : '#9A6200') + ';font-weight:600">' + esc(k.trang_thai) + '</span> · ' + k.so_tb + ' máy' + (+k.so_hong ? ', ' + k.so_hong + ' hỏng' : '') + (+k.so_khong ? ', ' + k.so_khong + ' không thấy' : '') + '</summary>' +
          (k.ghi_chu_xl || k.tg_xl ? '<div class="note" style="margin:4px 0">PTN: ' + esc(k.ghi_chu_xl || 'đã xem') + (k.tg_xl ? ' (' + ngayVN(k.tg_xl) + ')' : '') + '</div>' : '') +
          k.dong.map((x, i) => '<div class="note">' + (i + 1) + '. ' + esc(x.ten) + ' – <b style="color:' + (x.kq === 'co' ? '#1B7A3D' : x.kq === 'hong' ? '#9A6200' : '#B42318') + '">' + ({ co: 'Có, tốt', hong: 'Hỏng', khong: 'Không thấy' }[x.kq] || '') + '</b>' + (x.ghi_chu ? ': ' + esc(x.ghi_chu) : '') + '</div>').join('') +
          (k.ngoai_ds ? '<div class="note">Ngoài danh sách: ' + esc(k.ngoai_ds) + '</div>' : '') +
          '<div style="margin-top:6px"><button type="button" class="nho o" data-kk-kq="' + esc(p.ma) + '|' + esc(k.id) + '">🖨 In / Excel phiếu này</button></div></details>').join('') : '') + '</div>').join('') :
      '<div class="card note">Thầy/Cô chưa được ghi là GV quản lý phòng nào. PTN ghi GV quản lý phòng theo đúng họ tên Thầy/Cô đã đăng ký trên trang này – liên hệ PTN nếu cần bổ sung.</div>') +
      '<a class="btn o" href="#/">Về trang chủ</a>');
    if ($('pt-q')) $('pt-q').oninput = (e) => { const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('[data-tim]').forEach(x => { x.style.display = !q || x.dataset.tim.indexOf(q) >= 0 ? '' : 'none'; }); };
    document.querySelectorAll('[data-ds-in]').forEach(b => { b.onclick = () => inDsTB(ds.find(x => x.ma === b.dataset.dsIn), b); });
    document.querySelectorAll('[data-kk-kq]').forEach(b => { b.onclick = () => { const [m, id] = b.dataset.kkKq.split('|'), p = ds.find(x => x.ma === m); inPhieuKK(p, b, (p.kk_ds || []).find(k => k.id === id)); }; });
    document.querySelectorAll('[data-kk-in]').forEach(b => { b.onclick = () => inPhieuKK(ds.find(x => x.ma === b.dataset.kkIn), b); });
    document.querySelectorAll('[data-kk-dt]').forEach(b => { b.onclick = () => { location.hash = '#/kiem-ke/' + encodeURIComponent(b.dataset.kkDt); }; });
  }
  // Kiểm kê thiết bị phòng trên điện thoại (GV quản lý phòng): đánh dấu từng máy ✓ Có, tốt / ⚠ Hỏng / ✕ Không thấy + ghi chú; tự lưu nháp trên máy; gửi PTN (ck_kk_gui)
  async function trangKiemKe(ma) {
    const r = await api('ck_cua_toi', { khoa: may().khoa }), p = (r.tb_phong || []).find(x => x.ma === ma);
    if (!p) return M('<div class="warn">Thầy/Cô không phải GV quản lý phòng ' + esc(ma) + ' trên hệ thống (PTN ghi GV quản lý phòng theo họ tên Thầy/Cô đã đăng ký).</div><a class="btn o" href="#/don-cua-toi">Về Đơn của tôi</a>');
    const K = 'khsk_kk_' + ma, nhap = doc(K) || {}, kq = nhap.kq || {}, gc = nhap.gc || {};
    const luu = () => ghi(K, { kq, gc, ngoai: ($('kk-ngoai') || {}).value || '' });
    const NUT = [['co', '✓ Có, tốt', '#E7F6EC', '#1B7A3D'], ['hong', '⚠ Hỏng', '#FFF4DB', '#9A6200'], ['khong', '✕ Không thấy', '#FDECEC', '#B42318']];
    const nutHtml = (id) => NUT.map(([k, t, nen, mau]) => '<button type="button" class="nho' + (kq[id] === k ? '' : ' o') + '" data-kq="' + k + '"' + (kq[id] === k ? ' style="background:' + nen + ';color:' + mau + ';border-color:' + mau + '"' : '') + '>' + t + '</button>').join('');
    M('<h2>Kiểm kê thiết bị phòng ' + esc(p.ma) + '</h2><p class="note">' + esc(p.ten || '') + (p.dot ? ' · Đợt <b>' + esc(p.dot.ten) + '</b>' + (p.dot.han ? ' – hạn ' + ngayVN(p.dot.han) : '') : '') + '</p>' +
      '<div class="card"><div class="note">Đi quanh phòng, đánh dấu từng thiết bị theo thực tế. Kết quả tự lưu trên máy này – làm dở, lần sau mở lại vẫn còn.</div>' +
      '<div class="dong-don"><span id="kk-dem"></span><span><button type="button" class="nho o" id="kk-tat">✓ Các máy còn lại: Có, tốt</button></span></div></div>' +
      (p.tb.length ? '' : '<div class="card note">Phòng chưa có thiết bị trên hệ thống – ghi thiết bị đang có ở phòng vào ô bên dưới.</div>') +
      p.tb.map((t, i) => '<div class="card" data-the="' + esc(t.id) + '"><div><b>' + (i + 1) + '. ' + esc(t.ten) + '</b></div><div class="note">' + esc([t.ma_ts, t.hang, t.model, t.serial ? 'SN ' + t.serial : ''].filter(Boolean).join(' · ')) +
        ' · trên hệ thống: ' + esc(t.tinh_trang || '') + '</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0" data-nut="' + esc(t.id) + '">' + nutHtml(t.id) + '</div>' +
        '<input data-gc="' + esc(t.id) + '" placeholder="Ghi chú (bắt buộc khi Hỏng / Không thấy)" value="' + esc(gc[t.id] || '') + '" style="width:100%;box-sizing:border-box"></div>').join('') +
      '<div class="card"><b>Thiết bị có ở phòng nhưng chưa có trong danh sách</b><textarea id="kk-ngoai" rows="3" maxlength="1000" placeholder="Tên, số lượng, tình trạng – để trống nếu không có" style="width:100%;box-sizing:border-box;margin-top:6px">' + esc(nhap.ngoai || '') + '</textarea></div>' +
      '<div id="err" class="err"></div><button class="btn" id="kk-gui">Gửi kết quả kiểm kê cho PTN</button> <a class="btn o" href="#/phong-toi">Để sau</a>');
    const ve = () => { $('kk-dem').innerHTML = 'Đã đánh dấu <b>' + p.tb.filter(t => kq[t.id]).length + '/' + p.tb.length + '</b> thiết bị'; };
    const ganNut = (id) => { const o = document.querySelector('[data-nut="' + id + '"]'); o.querySelectorAll('[data-kq]').forEach(b => { b.onclick = () => { kq[id] = b.dataset.kq; o.innerHTML = nutHtml(id); ganNut(id); luu(); ve(); }; }); };
    p.tb.forEach(t => ganNut(t.id));
    document.querySelectorAll('[data-gc]').forEach(i => { i.oninput = () => { gc[i.dataset.gc] = i.value; luu(); }; });
    $('kk-ngoai').oninput = luu;
    $('kk-tat').onclick = () => { p.tb.forEach(t => { if (!kq[t.id]) { kq[t.id] = 'co'; document.querySelector('[data-nut="' + t.id + '"]').innerHTML = nutHtml(t.id); ganNut(t.id); } }); luu(); ve(); };
    ve();
    $('kk-gui').onclick = async (e) => {
      const den = (t, m) => { $('err').textContent = m; const x = document.querySelector('[data-the="' + t.id + '"]'); if (x) x.scrollIntoView({ block: 'center' }); };
      const chua = p.tb.filter(t => !kq[t.id]); if (chua.length) return den(chua[0], 'Còn ' + chua.length + ' thiết bị chưa đánh dấu: ' + chua.slice(0, 3).map(t => t.ten).join(', ') + (chua.length > 3 ? '…' : ''));
      const thieu = p.tb.filter(t => kq[t.id] !== 'co' && !String(gc[t.id] || '').trim()); if (thieu.length) return den(thieu[0], 'Ghi chú cho thiết bị Hỏng / Không thấy: ' + thieu.map(t => t.ten).join(', '));
      if (!p.tb.length && !$('kk-ngoai').value.trim()) return ($('err').textContent = 'Ghi thiết bị đang có ở phòng (nếu có).');
      if (!confirm('Gửi kết quả kiểm kê phòng ' + p.ma + ' cho PTN?')) return;
      e.target.disabled = true;
      try { const x = await api('ck_kk_gui', { khoa: may().khoa, phong: p.ma, dong: p.tb.map(t => ({ tb: t.id, kq: kq[t.id], ghi_chu: gc[t.id] || '' })), ngoai_ds: $('kk-ngoai').value.trim() });
        try { localStorage.removeItem(K); } catch (er) { /* trình duyệt chặn lưu trữ */ }
        toast('Đã gửi phiếu kiểm kê ' + x.id + ' – PTN sẽ xem và phản hồi'); location.hash = '#/phong-toi';
      } catch (er) { $('err').textContent = er.message; e.target.disabled = false; }
    };
  }
  // thẻ biên bản bàn giao thiết bị (Đơn của tôi của giảng viên nhận) – chỉ biên bản PTN đã nhận bản ký, để xem / tải, không cần xác nhận
  const theBG = (b) => '<div class="card"><div class="dong-don"><span><span class="q">BG</span> <b>' + esc(b.id) + '</b></span><span class="tag ' + (/thay thế|Đã trả/.test(b.trang_thai) ? 't-gray' : 't-info') + '">' + esc(b.trang_thai) + '</span></div>' +
    '<div>Biên bản bàn giao thiết bị – phòng <b>' + esc(b.phong) + '</b> ' + esc(b.ten_phong || '') + '</div><div class="note">Ngày ' + ngayVN(b.ngay) + ' · bên giao ' + esc(b.ben_giao) + ' · ' + b.so_tb + ' thiết bị</div>' +
    '<div style="margin:6px 0">' + b.dong.map((d, i) => '<div class="note">' + (i + 1) + '. <b>' + esc(d.ten) + '</b>' + (d.model ? ' – ' + esc(d.model) : '') + ' · SL ' + esc(d.sl) + ' · ' + esc(d.tinh_trang) +
      ((d.tb_ct || []).some(t => t.ma_ts) ? ' · ' + d.tb_ct.map(t => t.ma_ts).filter(Boolean).map(esc).join(', ') : '') + '</div>').join('') + '</div>' +
    ((b.tra || []).length ? '<div class="note">↩ Đã trả PTN ' + b.tra.length + '/' + b.so_tb + ' thiết bị: ' + b.tra.map(x => esc(x.ten) + ' (' + ngayVN(x.ngay) + ')').join(', ') + '</div>' : '') +
    '<div class="dong-don"><span>📄 Biên bản bàn giao ' + esc(b.id) + '</span><span><button type="button" class="nho" data-bg-in="' + esc(b.id) + '">Xem – in</button></span></div>' +
    (b.tep || []).map(t => '<div class="dong-don"><span>📎 Bản scan đã ký: ' + esc(t.ten) + '</span><span><button type="button" class="nho o" data-bg-tep="' + esc(t.id) + '">Tải về</button></span></div>').join('') +
    (b.gv_xn || []).map(x => '<div class="note">⚠ Thầy/Cô đã báo ' + ngayVN(x.tg) + ': ' + esc(x.noi_dung) + (x.xong ? ' – <b>PTN đã xử lý</b>' + (x.ghi_chu_xl ? ': ' + esc(x.ghi_chu_xl) : '') : ' – chờ PTN xử lý') + '</div>').join('') +
    (['Đã bàn giao', 'Đã nhận bản ký'].indexOf(b.trang_thai) >= 0 ? '<div class="dong-don"><span class="note">Danh mục sai / thiếu so với thực tế?</span><span><button type="button" class="nho o" data-bg-bao="' + esc(b.id) + '">⚠ Báo sai / thiếu</button></span></div>' +
      '<div data-bg-form="' + esc(b.id) + '" hidden><textarea rows="3" maxlength="1000" placeholder="Ghi rõ thiết bị sai / thiếu, VD: thiếu 01 máy khuấy từ; sai model cân phân tích…" style="width:100%;box-sizing:border-box"></textarea>' +
      '<div style="text-align:right;margin-top:4px"><button type="button" class="nho" data-bg-gui="' + esc(b.id) + '">Gửi PTN</button></div></div>' : '') + '</div>';
  // thiết bị hiện có trong phòng GV quản lý
  const thePhongTB = (p) => '<div class="card"><div class="dong-don"><span><span class="q">🏷</span> <b>Thiết bị phòng ' + esc(p.ma) + '</b></span><span class="tag t-info">' + p.tb.length + ' thiết bị</span></div>' +
    '<div class="note">' + esc(p.ten || '') + ' – phòng Thầy/Cô quản lý</div>' +
    (p.dot ? '<div class="note" style="font-weight:600;color:' + (p.dot.da_nop ? '#1B7A3D' : '#B42318') + '">📋 Đợt kiểm kê "' + esc(p.dot.ten) + '"' + (p.dot.han ? ' – hạn ' + ngayVN(p.dot.han) : '') + (p.dot.da_nop ? ' – đã nộp' : ' – chưa nộp') + '</div>' : '') +
    (p.kk ? '<div class="note">Kiểm kê gần nhất: ' + ngayVN(p.kk.tg) + ' (phiếu ' + esc(p.kk.id) + ') – ' + esc(p.kk.trang_thai) + (p.kk.so_hong || p.kk.so_khong ? ' · ' + p.kk.so_hong + ' hỏng, ' + p.kk.so_khong + ' không thấy' : '') + (p.kk.ghi_chu_xl ? ' · PTN: ' + esc(p.kk.ghi_chu_xl) : '') + '</div>' : '') +
    '<div class="dong-don"><span class="note">Kiểm kê thiết bị phòng</span><span><button type="button" class="nho o" data-kk-in="' + esc(p.ma) + '">🖨 In / Excel phiếu</button><button type="button" class="nho" data-kk-dt="' + esc(p.ma) + '">✅ Kiểm kê trên điện thoại</button></span></div>' +
    '<div style="margin:6px 0">' + (p.tb.length ? p.tb.map((t, i) => '<div class="note">' + (i + 1) + '. <b>' + esc(t.ten) + '</b>' + (t.model ? ' – ' + esc(t.model) : '') +
      (t.ma_ts ? ' · ' + esc(t.ma_ts) : '') + ' · ' + esc(t.tinh_trang) + (t.bgtb ? ' · biên bản ' + esc(t.bgtb) : ' · <i>chưa có biên bản</i>') + '</div>').join('') : '<div class="note">Chưa có thiết bị.</div>') + '</div></div>';
  async function inBG(b, nut) {
    if (!b) return;
    if (!window.PTN_KY) { try { await danhMuc(true); } catch (e) { /* in không có tên người ký */ } }
    let qr = ''; try { await napQR(); const q = window.qrcode(0, 'M'); q.addData(new URL('quan-ly/#/ban-giao-tb/' + b.id, location.href.split('#')[0]).href); q.make(); qr = q.createDataURL(4, 1); } catch (e) { /* in không có mã QR */ }
    window.PTN_DON_QR.banGiaoTB.xemTruoc(b, qr);
  }
  function ganKhoiDon(hs, root) {
    (root || document).querySelectorAll('[data-hs="' + hs.id + '"]').forEach(b => {
      b.onclick = async () => {
        const qr = await anhQRHoSo(hs);
        if (!window.PTN_KY) { try { await danhMuc(true); } catch (e) { /* in không có tên người ký */ } }
        const ds = (m) => m === '*' ? window.PTN_PHU_LUC.danhSach(hs).map(d => d.ma) : [m];
        if (b.dataset.word) { try { await window.PTN_PHU_LUC.taiWord(ds(b.dataset.word), hs, qr); } catch (e) { toast(e.message, true); } return; }
        window.PTN_PHU_LUC.xemTruoc(ds(b.dataset.in), hs, qr);
      };
    });
  }
  function napQR() {
    if (window.qrcode) return Promise.resolve();
    return new Promise((ok, loi) => { const s = document.createElement('script'); s.src = 'quan-ly/qrcode.js'; s.onload = ok; s.onerror = () => loi(new Error('qr')); document.head.appendChild(s); });
  }

  // ---------------- Đơn của tôi ----------------
  // im: nạp lại ngầm (mở lại ứng dụng từ nền, mỗi 60 giây) – chỉ vẽ lại khi dữ liệu đổi, giữ vị trí cuộn, không vẽ khi đang xem in / gõ
  async function trangDonCuaToi(im) {
    $('hb').classList.remove('hide'); nutLui(true);
    if (!im) M('<h2>Đơn của tôi</h2><div class="spin"></div>');
    let r;
    try { r = await api('ck_cua_toi', { khoa: may().khoa }); } catch (e) { if (!im) M('<h2>Đơn của tôi</h2><div class="warn">' + esc(e.message) + '</div>'); return; }
    const dl = JSON.stringify(r);
    if (im && (dl === S.donDL || !/^#\/don-cua-toi/.test(location.hash) || document.querySelector('#xem-don') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName))) return;
    S.donDL = dl; const cuon = window.scrollY;
    const chiTiet = (d) => /^GV-/.test(d.qr) ? GV().tomTat(d) : [d.phong && 'Phòng ' + d.phong, d.tu && 'Tủ ' + d.tu, d.ten_tb.length && d.ten_tb.join(', '), d.lop_hp && 'LHP ' + d.lop_hp, d.hs && 'Đề tài ' + d.hs,
      (d.nd.dong || []).length && d.nd.dong.map(x => x.ten + ' ' + x.sl + (x.dvt ? ' ' + x.dvt : '')).join('; '), d.tu_ngay && 'Từ ' + ngayVN(d.tu_ngay), d.den_ngay && (d.qr === 'QR5' ? 'đến ' : 'hạn ') + ngayVN(d.den_ngay)].filter(Boolean).join(' · ');
    let h = '<h2>Đơn của tôi</h2><p class="note">Các đơn gửi từ điện thoại này (mã máy ' + esc(may().ma) + ').</p>' + canhBaoHan(r);
    // GV: phòng PTN ghi nhận Thầy/Cô đã mở cửa (mượn chìa ở Bảo vệ / tại PTN không quét mã) – xác nhận, báo đã khóa cửa
    const cuaGV = r.cua_gv || [];
    if (cuaGV.length) h += '<div class="card" style="border-color:#B9D4F2"><h3 style="margin:0 0 6px">🚪 Phòng PTN ghi nhận Thầy/Cô đã mở cửa</h3>' + cuaGV.map(c => '<div style="padding:6px 0;border-top:1px solid #eee"><b>Phòng ' + esc(c.phong) + '</b> – ' + ngayVN(c.ngay) + ', mở lúc ' + esc(c.gio) + (c.den ? ' (dự kiến đến ' + esc(c.den) + ')' : '') +
      '<div class="note">' + esc(c.ai) + ' · ' + esc(c.chia_txt) + ' · ' + esc(c.khoa_txt) + (c.nd ? ' · ' + esc(c.nd) : '') + '</div>' +
      (c.xn === 'Không phải tôi' ? '<div class="err">Thầy/Cô đã báo không phải mình mở – PTN sẽ ghi lại.</div>' : c.cua === 'khoa' ? '<div class="note">🔒 Cửa đã khóa.</div>' : '') +
      '<div class="dong-don" style="gap:6px;justify-content:flex-start">' + (!c.xn ? '<button type="button" class="btn g" data-cua-xn="da_biet" data-p="' + esc(c.phong) + '" data-n="' + esc(c.ngay) + '">✓ Đã biết</button><button type="button" class="btn o" data-cua-xn="khong_phai" data-p="' + esc(c.phong) + '" data-n="' + esc(c.ngay) + '">Không phải tôi</button>' : c.xn === 'Đã biết' ? '<span class="note">✓ Đã xác nhận</span>' : '') +
      (c.khoa === 'gv' && c.cua === 'mo' && c.xn !== 'Không phải tôi' ? '<button type="button" class="btn" data-cua-xn="da_khoa" data-p="' + esc(c.phong) + '" data-n="' + esc(c.ngay) + '">🔒 Đã khóa cửa' + (c.chia === 'gv' ? ', trả chìa về PTN ' + esc(c.noi_chia) : '') + '</button>' : '') + '</div></div>').join('') + '</div>';
    // tủ PTN giao kèm biên bản bàn giao (lớp thực hành / đề tài) – cất hóa chất, dụng cụ; trả tủ khi xong
    const tuG = r.tu_giao || [];
    if (tuG.length) h += '<div class="card"><h3 style="margin:0 0 6px">🗄 Tủ PTN giao cho bạn</h3>' + tuG.map(t => '<div class="dong-don"><span><b>' + esc(t.phong) + ' – tủ ' + esc(t.so) + '</b> · ' + esc(t.cong_dung || '') +
      '<br><span class="note">' + (/^HL-/.test(t.phong) ? 'Tủ sắt hành lang – ô ' + esc(t.so) + ' · ' : '') + (t.bb ? 'Biên bản ' + esc(t.bb) + (t.ten ? ' – ' + esc(t.ten) : '') : esc(t.ten || '')) + (t.han ? ' · hạn trả ' + ngayVN(t.han) : '') + '</span></span></div>').join('') +
      '<div class="note">Dọn sạch tủ, trả chìa khóa cho PTN khi hết hạn hoặc kết thúc đợt thực hành / đề tài.</div></div>';
    const theHS = (x) => '<div class="card"><div class="dong-don"><b>' + esc(x.id) + '</b>' + tagTT(x.trang_thai) + '</div><div>' + esc(x.ten) + '</div><div class="note">' +
      esc(x.ten_loai + ' · GVHD ' + x.gvhd + ' · ' + x.nhom.length + ' thành viên' + (x.phong ? ' · ' + x.phong : '') + (x.den_ngay ? ' · đến ' + ngayVN(x.den_ngay) : '')) + '</div>' +
      (x.le_phi ? '<div class="note">Lệ phí: ' + esc(x.le_phi) + (x.thu_phi ? ' – <b>đã thu ' + Number(x.thu_phi.so_tien).toLocaleString('en-US') + ' đ</b>' : ' – chưa thu') + '</div>' : '') +
      (x.tep.length ? '<div class="note">Minh chứng: ' + x.tep.map(t => esc(t.ten)).join(', ') + '</div>' : '') +
      ((x.tu_hl_giao || []).length ? '<div class="note">🗄 Tủ sắt hành lang của nhóm: ' + x.tu_hl_giao.map(t => esc(t.phong.replace(/^HL-(.+)-(\d+)$/, 'HL $1 – Tủ $2')) + ' – ô ' + esc(t.so) + (t.han ? ' (hạn ' + ngayVN(t.han) + ')' : '')).join(', ') + '</div>' : '') + khoiDon(x).replace('<div class="card">', '<div>') +
      (x.trang_thai === 'Đã đóng' ? '<div class="dong-don"><span>📄 <b>Giấy xác nhận hoàn thành nghĩa vụ trả phòng, thiết bị và dụng cụ</b><br><span class="note">In, nộp GV quản lý phòng ký xác nhận rồi nộp kèm báo cáo</span></span><span><button type="button" class="nho" data-xn="' + esc(x.id) + '">Xem – in</button></span></div>' : '') +
      (['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0 ? '<div class="dong-don"><a class="nho" href="#/tien-do/' + esc(x.id) + '">📤 Báo cáo tiến độ cho GVHD</a></div>' : '') +
      (['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0 ? '<div class="dong-don">' + (HS_SUA.indexOf(x.trang_thai) >= 0 ? '<a class="lnk" href="#/QR7/' + esc(x.id) + '">Sửa hồ sơ / thêm thành viên</a>' : '<span class="note">🔒 PTN đã duyệt – không sửa được; cần đổi phòng, thiết bị, thành viên hoặc gia hạn: liên hệ PTN</span>') + (x.pl === 2 ? '<label class="lnk">+ Minh chứng<input type="file" data-mc="' + esc(x.id) + '" accept=".pdf,image/*" hidden></label>' : '') + '</div>' : '') + '</div>';
    const dsQR = r.don.filter(d => !/^GV-/.test(d.qr)), dsGV = r.don.filter(d => /^GV-/.test(d.qr));
    const the = (d) => '<div class="card"><div class="dong-don"><span><span class="q">' + d.qr + '</span> <b>' + esc(d.id) + '</b></span>' + tagTT(d.trang_thai, d.qua_han) + '</div>' +
      '<div>' + esc(d.ten_qr) + '</div><div class="note">' + esc(chiTiet(d)) + '</div><div class="note">Gửi ' + ngayVN(d.tg) + (d.nguoi_xu_ly ? ' · xử lý: ' + esc(d.nguoi_xu_ly) : '') + '</div>' +
      (d.ly_do ? '<div class="err">Lý do: ' + esc(d.ly_do) + '</div>' : '') + (d.nd.muc === 'ngoai_gio' ? dongXN(d) + (['Chờ duyệt', 'Từ chối', 'Đã trả – hoàn tất'].indexOf(d.trang_thai) < 0 ? '<div class="pre">🌙 Đợt đang hiệu lực (đến khi PTN xác nhận kết thúc). Mỗi buổi đến làm: thành viên trong nhóm quét QR1 → chọn <b>Ngoài giờ ' + esc(d.id) + '</b> → chọn ngày, giờ, thiết bị → gửi (tự duyệt).</div>' : '') : '') +
      (d.qr === 'QR5' && d.trang_thai === 'Đang dùng' ? '<button class="btn g" data-kt="' + esc(d.id) + '" style="margin-top:8px">Kết thúc sử dụng</button>' : '') +
      (d.qr === 'QR1' && d.nd.tai_cho ? (d.trang_thai === 'Chờ duyệt' && d.nd.ly_cho ? '<div class="note">⏳ Chờ PTN duyệt: ' + esc(d.nd.ly_cho) + '</div>' : '') +
        (['Đã duyệt', 'Đang dùng'].indexOf(d.trang_thai) >= 0 && !d.nd.su_co ? '<div class="note">📍 Sử dụng tại chỗ: ' + (d.trang_thai === 'Đã duyệt' ? 'tự bắt đầu lúc ' + ngayVN(d.tu_ngay) : 'đang sử dụng') + ', tự kết thúc lúc ' + ngayVN(d.den_ngay) + ' – không cần đến PTN nhận, trả.</div>' : '') +
        (d.nd.su_co && d.trang_thai === 'Đang dùng' ? '<div class="err">⚠ Đã báo sự cố – chờ PTN kiểm tra.</div>' : '') +
        '<div class="dong-don" style="gap:6px;justify-content:flex-start">' + (d.trang_thai === 'Đang dùng' && !d.nd.su_co ? '<button class="btn g" data-kt="' + esc(d.id) + '">Kết thúc sớm / báo sự cố</button>' : '') +
        (d.trang_thai === 'Đã duyệt' || d.trang_thai === 'Chờ duyệt' ? '<button class="btn o" data-huy-tc="' + esc(d.id) + '">Hủy đăng ký</button>' : '') + '</div>' : '') +
      khoiVaiCua(d.cua, d.noi_chia) +
      (d.nd.gc ? '<div class="note">📝 PTN ghi chú: ' + esc((d.nd.gc.nhanh || []).concat(d.nd.gc.nd ? [d.nd.gc.nd] : []).join('; ')) + '</div>' : '') +
      (window.PTN_DON_QR && window.PTN_DON_QR.coMau(d.qr) && d.trang_thai !== 'Từ chối' ? '<div class="dong-don"><span>📄 ' + esc(window.PTN_DON_QR.tenDon(d)) + '</span><span><button type="button" class="nho" data-in-don="' + esc(d.id) + '">Xem – in</button><button type="button" class="nho o" data-word-don="' + esc(d.id) + '">Word</button></span></div>' : '') + '</div>';
    // thí nghiệm ngoài giờ: dòng xác nhận của từng GV; GV có tên xác nhận → mục "Xác nhận ngoài giờ"
    const dongXN = (d) => '<div class="note">' + (d.nd.xn || []).map(x => (x.vai === 'th' ? 'GV dạy thực hành' : 'GV quản lý phòng ' + esc(x.phong)) + (x.ten ? ' (' + esc(x.ten) + ')' : '') + ': ' +
      (x.tt === 'Đồng ý' ? '<b style="color:#1B7F3B">✓ đồng ý</b>' : x.tt ? '<b style="color:#B3261E">✗ không đồng ý</b>' : (x.ma_so || []).length ? '⏳ chờ xác nhận' : 'ký trên đơn giấy')).join('<br>') + '</div>';
    const maToi = String((hoSo() || {}).ma_so || ''), dsXN = r.xn_ngoai_gio || [];
    const choXN = (d) => d.trang_thai === 'Chờ duyệt' && (d.nd.xn || []).some(x => (x.ma_so || []).indexOf(maToi) >= 0 && !x.tt);
    const theXN = (d) => '<div class="card"><div class="dong-don"><span><span class="q">NG</span> <b>' + esc(d.id) + '</b></span>' + tagTT(d.trang_thai) + '</div>' +
      '<div><b>' + esc(d.ho_ten) + '</b> – ' + esc(d.ma_so) + (d.lop ? ' · ' + esc(d.lop) : '') + (d.sdt ? ' · ' + esc(d.sdt) : '') + '</div>' +
      '<div class="note">' + esc((d.nd.ten_mon || '') + ' – ' + (d.nd.lop_th || '') + ' (LHP ' + d.lop_hp + ')') + '</div>' +
      '<div>Nội dung: ' + esc(d.nd.noi_dung_tn || d.nd.muc_dich || '') + '</div><div class="note">Phòng <b>' + esc(d.phong) + '</b> · ' + esc('từ ' + ngayVN(String(d.tu_ngay).slice(0, 10)) + (d.den_ngay ? ' (dự kiến đến ' + ngayVN(String(d.den_ngay).slice(0, 10)) + ')' : '')) + '</div>' +
      '<div class="note">Nhóm: ' + esc(d.nd.nhom_txt || '') + '</div>' + (d.ten_tb.length ? '<div class="note">Thiết bị: ' + esc(d.ten_tb.join('; ')) + '</div>' : '') + dongXN(d) +
      (d.ly_do ? '<div class="err">' + esc(d.ly_do) + '</div>' : '') +
      (choXN(d) ? '<textarea data-xn-yk="' + esc(d.id) + '" placeholder="Ý kiến (bắt buộc khi không đồng ý)" style="width:100%;margin-top:6px"></textarea><div class="dong-don" style="gap:8px;justify-content:flex-start"><button type="button" class="btn g" data-xn-ok="' + esc(d.id) + '">✓ Đồng ý</button><button type="button" class="btn o" data-xn-no="' + esc(d.id) + '">Không đồng ý</button></div>' : '') +
      '<div class="dong-don"><span>📄 Đơn đăng ký thí nghiệm ngoài giờ</span><span><button type="button" class="nho" data-in-xn="' + esc(d.id) + '">Xem – in</button></span></div></div>';
    // xếp theo mã QR: hàng nút "Cần xử lý · QR1 … QR8 · Phiếu GV · Tất cả"; mã còn đơn chưa xong có chấm cam, quá hạn chuyển đỏ
    const MO = ['Chờ duyệt', 'Đã duyệt', 'Đang mượn', 'Đang dùng', 'Đang xử lý'], hn = homNay();
    const moD = (d) => MO.indexOf(d.trang_thai) >= 0, moH = (x) => ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0;
    const quaH = (x) => moH(x) && ['Đã duyệt – đang thực hiện', 'Gia hạn', 'Chờ trả đồ'].indexOf(x.trang_thai) >= 0 && x.den_ngay && x.den_ngay < hn;
    const nhom = { can: { ten: 'Cần xử lý', don: r.don.filter(moD), hs: r.ho_so.filter(moH), xn: dsXN.filter(choXN) } };
    if (dsXN.length) nhom.XN = { ten: 'Xác nhận ngoài giờ', don: [], hs: [], xn: dsXN };
    Object.keys(QR_TEN).forEach(q => { nhom[q] = { ten: q, don: dsQR.filter(d => d.qr === q), hs: q === 'QR7' ? r.ho_so : [] }; });
    if (dsGV.length) nhom.GV = { ten: 'Phiếu GV', don: dsGV, hs: [] };
    nhom.tat = { ten: 'Tất cả', don: r.don, hs: r.ho_so };
    // biên bản bàn giao thiết bị cho phòng (giảng viên nhận): chỉ để xem, không tính vào "Cần xử lý"
    const dsBG = r.ban_giao_tb || [];
    const dsPhong = r.tb_phong || [];
    if (dsBG.length || dsPhong.length) nhom.BG = { ten: 'Bàn giao TB', don: [], hs: [], bg: dsBG, phong: dsPhong }; nhom.tat.bg = dsBG;
    Object.keys(nhom).forEach(k => { const g = nhom[k], bg = g.bg || []; g.n = g.don.length + g.hs.length + bg.length + (g.phong || []).length + (g.xn || []).length; g.mo = g.don.filter(moD).length + g.hs.filter(moH).length + (g.xn || []).filter(choXN).length; g.qh = g.don.some(d => d.qua_han && moD(d)) || g.hs.some(quaH); });
    const chon = nhom[S.nhomDon] && nhom[S.nhomDon].n ? S.nhomDon : nhom.can.n ? 'can' : 'tat';
    // nhắc việc ở đầu trang
    const viec = [];
    const dangQR5 = r.don.filter(d => d.qr === 'QR5' && d.trang_thai === 'Đang dùng'); if (dangQR5.length) viec.push('⏱ ' + dangQR5.length + ' lượt QR5 đang dùng – bấm <b>Kết thúc sử dụng</b> khi xong');
    const daDong = r.ho_so.filter(x => x.trang_thai === 'Đã đóng' && ((x.xu_ly || []).filter(y => y.hd === 'Đóng hồ sơ').pop() || {}).tg >= ngayTruoc(30)); if (daDong.length) viec.push('✅ Hồ sơ ' + daDong.map(x => esc(x.id)).join(', ') + ' đã đóng: in <b>Giấy xác nhận hoàn thành</b> (tab QR7) → GV quản lý phòng ký → nộp kèm báo cáo');
    const moiBG = dsBG.filter(b => b.trang_thai === 'Đã nhận bản ký' && ((b.xu_ly || []).filter(y => y.hd === 'Đã nhận bản ký').pop() || {}).tg >= ngayTruoc(30)); if (moiBG.length) viec.push('📦 Biên bản bàn giao thiết bị ' + moiBG.map(b => esc(b.id)).join(', ') + ' đã hoàn tất – PTN đã nhận bản ký; xem biên bản và bản scan ở tab Bàn giao TB');
    const bgMoi = dsBG.filter(b => b.trang_thai === 'Đã bàn giao' && String(b.tao || b.cap_nhat || '') >= ngayTruoc(30)); if (bgMoi.length) viec.push('📦 PTN đã lập biên bản bàn giao thiết bị ' + bgMoi.map(b => esc(b.id) + ' (phòng ' + esc(b.phong) + ')').join(', ') + ' – xem danh mục ở mục <b>Bàn giao TB</b>; sai / thiếu thì bấm <b>Báo sai / thiếu</b>');
    (r.tb_phong || []).filter(p => p.dot && !p.dot.da_nop).forEach(p => viec.push('📋 Đợt kiểm kê "' + esc(p.dot.ten) + '"' + (p.dot.han ? ' (hạn ' + ngayVN(p.dot.han) + ')' : '') + ' – phòng ' + esc(p.ma) + ' chưa nộp: trang chủ → <a href="#/phong-toi"><b>Thiết bị phòng tôi quản lý</b></a> → <b>Kiểm kê trên điện thoại</b>'));
    const choNop = r.ho_so.filter(x => x.trang_thai === 'Chờ nộp bản ký'); if (choNop.length) viec.push('📄 Hồ sơ ' + choNop.map(x => esc(x.id)).join(', ') + ' chưa nộp bản ký: in đơn → GVHD ký → nộp PTN');
    const nXN = dsXN.filter(choXN).length; if (nXN) viec.push('🔔 ' + nXN + ' đơn thí nghiệm ngoài giờ của sinh viên chờ Thầy/Cô xác nhận – mục <b>Xác nhận ngoài giờ</b>');
    const choDuyet = r.don.filter(d => d.trang_thai === 'Chờ duyệt').length; if (choDuyet) viec.push('⏳ ' + choDuyet + ' đơn đang chờ PTN duyệt');
    h += (viec.length ? '<div class="pre" style="background:#FFF8E1;border-color:#F2D58A">' + viec.map(v => '<div>' + v + '</div>').join('') + '</div>' : '') +
      '<div class="nhom-don">' + Object.keys(nhom).filter(k => nhom[k].n || k === 'can').map(k => { const g = nhom[k];
        return '<button type="button" class="chip' + (k === chon ? ' on' : '') + (g.qh ? ' qh' : g.mo && k !== 'can' && k !== 'tat' ? ' mo' : '') + '" data-nhom="' + k + '">' + esc(g.ten) + ' <span>' + (k === 'can' ? g.mo : g.n) + '</span></button>'; }).join('') + '</div>';
    const g = nhom[chon];
    h += !g.n ? '<div class="card note">' + (chon === 'can' ? '✓ Không có đơn nào cần xử lý.' : 'Chưa có đơn nào.') + '</div>' : (g.xn || []).map(theXN).join('') + g.hs.map(theHS).join('') + (g.phong || []).map(thePhongTB).join('') + (g.bg || []).map(theBG).join('') + g.don.map(the).join('');
    M(h); if (im) window.scrollTo(0, cuon);
    document.querySelectorAll('[data-nhom]').forEach(b => { b.onclick = () => { S.nhomDon = b.dataset.nhom; trangDonCuaToi(); }; });
    g.hs.forEach(x => ganKhoiDon(x));
    document.querySelectorAll('[data-bg-in]').forEach(b => { b.onclick = () => inBG(r.ban_giao_tb.find(x => x.id === b.dataset.bgIn), b); });
    document.querySelectorAll('[data-bg-tep]').forEach(b => { b.onclick = async () => {
      b.disabled = true;
      try {
        const f = await api('ck_bgtb_tep', { khoa: may().khoa, id: b.dataset.bgTep }), nh = atob(f.b64), u8 = new Uint8Array(nh.length);
        for (let i = 0; i < nh.length; i++) u8[i] = nh.charCodeAt(i);
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u8], { type: f.mime || 'application/octet-stream' })); a.download = f.ten; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      } catch (e) { toast(e.message, true); }
      b.disabled = false;
    }; });
    document.querySelectorAll('[data-kk-in]').forEach(b => { b.onclick = () => inPhieuKK((r.tb_phong || []).find(x => x.ma === b.dataset.kkIn), b); });
    document.querySelectorAll('[data-kk-dt]').forEach(b => { b.onclick = () => { location.hash = '#/kiem-ke/' + encodeURIComponent(b.dataset.kkDt); }; });
    document.querySelectorAll('[data-bg-bao]').forEach(b => { b.onclick = () => { const f = document.querySelector('[data-bg-form="' + b.dataset.bgBao + '"]'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('textarea').focus(); }; });
    document.querySelectorAll('[data-bg-gui]').forEach(b => { b.onclick = async () => { const t = document.querySelector('[data-bg-form="' + b.dataset.bgGui + '"] textarea');
      if (t.value.trim().length < 5) return toast('Ghi rõ thiết bị sai / thiếu', true);
      b.disabled = true; try { await api('ck_bgtb_bao', { khoa: may().khoa, id: b.dataset.bgGui, noi_dung: t.value.trim() }); toast('Đã gửi PTN – PTN sẽ kiểm tra và phản hồi'); trangDonCuaToi(); } catch (e) { toast(e.message, true); b.disabled = false; } }; });
    document.querySelectorAll('[data-xn]').forEach(b => { b.onclick = () => inGiayXN(r.ho_so.find(x => x.id === b.dataset.xn), b); });
    document.querySelectorAll('[data-mc]').forEach(i => { i.onchange = async () => { const f = i.files[0]; if (!f) return; try { await guiMinhChung(i.dataset.mc, f); toast('Đã tải minh chứng'); trangDonCuaToi(); } catch (e) { toast(e.message, true); } }; });
    document.querySelectorAll('[data-kt]').forEach(b => { b.onclick = () => hopKetThuc(b.dataset.kt); });
    document.querySelectorAll('[data-huy-tc]').forEach(b => { b.onclick = async () => { if (!confirm('Hủy đăng ký đơn ' + b.dataset.huyTc + '?')) return; b.disabled = true;
      try { await api('ck_ket_thuc', { id: b.dataset.huyTc, khoa: may().khoa, huy: 1 }); toast('Đã hủy đăng ký'); trangDonCuaToi(); } catch (err) { b.disabled = false; toast(err.message, true); } }; });
    document.querySelectorAll('[data-in-xn]').forEach(b => { b.onclick = () => inDon(dsXN.find(x => x.id === b.dataset.inXn), false); });
    document.querySelectorAll('[data-cua-xn]').forEach(b => { b.onclick = async () => { const xn = b.dataset.cuaXn;
      if (xn === 'khong_phai' && !confirm('Báo PTN: Thầy/Cô KHÔNG mở cửa phòng ' + b.dataset.p + '?')) return;
      b.disabled = true; try { await api('ck_cua_xn', { khoa: may().khoa, phong: b.dataset.p, ngay: b.dataset.n, xn }); toast(xn === 'da_biet' ? 'Đã xác nhận' : xn === 'da_khoa' ? 'Đã báo PTN: cửa đã khóa' : 'Đã báo PTN'); trangDonCuaToi(); } catch (e) { toast(e.message, true); b.disabled = false; } }; });
    document.querySelectorAll('[data-xn-ok],[data-xn-no]').forEach(b => { b.onclick = async () => { const id = b.dataset.xnOk || b.dataset.xnNo, dy = !!b.dataset.xnOk, yk = (document.querySelector('[data-xn-yk="' + id + '"]') || {}).value || '';
      if (!dy && !yk.trim()) return toast('Ghi ý kiến (lý do không đồng ý)', true);
      if (!confirm((dy ? 'Đồng ý' : 'Không đồng ý') + ' cho nhóm sinh viên làm thí nghiệm ngoài giờ (đơn ' + id + ')?')) return;
      b.disabled = true; try { const x = await api('ck_xn_ngoai_gio', { khoa: may().khoa, id, dong_y: dy ? 1 : 0, y_kien: yk.trim() }); toast(dy ? (x.trang_thai === 'Đã duyệt' ? 'Đã xác nhận – đơn đủ xác nhận, đã duyệt' : 'Đã xác nhận – chờ GV còn lại') : 'Đã gửi ý kiến không đồng ý'); trangDonCuaToi(); } catch (e) { toast(e.message, true); b.disabled = false; } }; });
    document.querySelectorAll('[data-in-don],[data-word-don]').forEach(b => { b.onclick = () => inDon(r.don.find(x => x.id === (b.dataset.inDon || b.dataset.wordDon)), !!b.dataset.wordDon); });
  }
  // đơn / phiếu điền sẵn (QR1 – QR6, QR8, phiếu giảng viên): mã QR trên đơn dẫn tới đơn ở trang quản lý (cán bộ quét để mở đúng đơn)
  async function qrDon(d) { try { await napQR(); const q = window.qrcode(0, 'M'); q.addData(new URL('quan-ly/#/don/' + d.qr + '/' + d.id, location.href.split('#')[0]).href); q.make(); return q.createDataURL(4, 1); } catch (e) { return ''; } }
  async function inDon(d, word) {
    const q = await qrDon(d);
    if (!window.PTN_KY) { try { await danhMuc(true); } catch (e) { /* in không có tên người ký */ } }
    if (word) { try { await window.PTN_DON_QR.taiWord(d, q); } catch (e) { toast(e.message, true); } } else window.PTN_DON_QR.xemTruoc(d, q);
  }
  // QR1: việc của nhóm với chìa khóa – cửa phòng (máy chủ: ganVaiCua_) – GV, SV không giữ chìa
  function vaiCuaTxt(c, n) {
    const p = '<b>' + esc(c.phong) + '</b>';
    if (c.mo_san) { const m = c.mo_san, cuoi = /cuoi/.test(c.vai); // PTN ghi nhận phòng đã được mở sẵn (GV dạy TH / Bảo vệ mở)
      return '🚪 ' + p + ': phòng đã được mở sẵn (' + esc(m.ten) + ', lúc ' + esc(m.gio) + ') – <b>không cần mượn chìa mở cửa</b>, đến nơi báo PTN.' +
        (cuoi ? (m.khoa === 'sv' ? ' Nhóm bạn <b>về sau cùng</b> (đến ' + esc(c.kt) + '): trước khi về mượn chìa tại PTN ' + esc(n) + ', <b>khóa cửa rồi trả chìa</b>.' : ' Khóa cửa: ' + esc(m.khoa_txt) + '.') : ''); }
    return { dau: '🔑 ' + p + ': nhóm bạn <b>mở cửa</b> – đến PTN ' + esc(n) + ' mượn chìa, mở cửa rồi <b>trả chìa ngay</b> cho PTN.',
      cuoi: '🔒 ' + p + ': nhóm bạn <b>về sau cùng</b> (đến ' + esc(c.kt) + ') – trước khi về mượn chìa tại PTN ' + esc(n) + ', <b>khóa cửa rồi trả chìa</b>.',
      dau_cuoi: '🔑🔒 ' + p + ': đến PTN ' + esc(n) + ' mượn chìa <b>mở cửa rồi trả ngay</b>; trước khi về mượn chìa <b>khóa cửa rồi trả</b>.',
      giua: '🚪 ' + p + ': đã có nhóm mở cửa trước – <b>không cần lấy chìa</b>, đến nơi báo PTN.' }[c.vai] || '';
  }
  const khoiVaiCua = (ds, n) => (ds || []).length ? '<div class="pre" style="margin-top:6px">' + ds.map(c => '<div>' + vaiCuaTxt(c, n) + '</div>').join('') + '<div class="note">GV, SV không giữ chìa khóa. Việc mở / khóa cửa có thể đổi khi có nhóm khác đăng ký thêm.</div></div>' : '';
  function hopKetThuc(id) {
    M('<h2>Kết thúc sử dụng – ' + esc(id) + '</h2><form class="card" id="f" autocomplete="off">' + chon('tinh_trang', 'Tình trạng thiết bị / phòng sau khi sử dụng', ['Bình thường', 'Bất thường – hư hỏng'], { v: 'Bình thường', req: 1 }) +
      nhap('ghi_chu', 'Mô tả bất thường (nếu có)', { area: 1 }) + '<div id="err" class="err"></div><button class="btn g" id="sb">Xác nhận kết thúc</button><a class="btn o" href="#/don-cua-toi">Quay lại</a></form>');
    danhDau($('f'));
    $('f').onsubmit = async (e) => {
      e.preventDefault(); const v = giaTri(e.target); $('sb').disabled = true;
      try { const r = await api('ck_ket_thuc', { id, khoa: may().khoa, tinh_trang: v.tinh_trang, ghi_chu: v.ghi_chu }); toast('Đã kết thúc sử dụng');
        const k = ((r && r.cua_sau) || []).filter(x => x.khoa); // không còn ai trong phòng → người vừa về khóa cửa
        if (k.length) return M('<div class="card"><h2>🔒 Bạn là người rời phòng cuối</h2>' + k.map(x => '<p>Phòng <b>' + esc(x.phong) + '</b> không còn nhóm nào sử dụng. Trước khi về, đến PTN ' + esc(x.noi_chia) + ' mượn chìa, <b>khóa cửa rồi trả chìa ngay</b> (hoặc báo PTN khóa cửa).</p>').join('') +
          '<button class="btn" id="b-hieu">Đã hiểu</button></div>'), $('b-hieu').onclick = () => { location.hash = '#/don-cua-toi'; trangDonCuaToi(); };
        location.hash = '#/don-cua-toi'; trangDonCuaToi(); }
      catch (err) { $('sb').disabled = false; $('err').textContent = err.message; }
    };
  }

  // ---------------- Nội quy – quy định (PTN tải ở trang quản lý; tài liệu bắt buộc: xác nhận đã đọc trước khi gửi đơn) ----------------
  const kbNQ = (n) => (n = +n || 0) >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const daMoNQ = () => (S.nqMo = S.nqMo || {}); // tài liệu đã mở trong lần dùng này (mở rồi mới được tích xác nhận)
  async function moTepNQ(id, nut) {
    const cu = nut ? nut.textContent : ''; if (nut) { nut.disabled = true; nut.textContent = 'Đang tải…'; }
    try {
      const f = await api('ck_nq_tep', { id }), nh = atob(f.b64), u8 = new Uint8Array(nh.length);
      for (let i = 0; i < nh.length; i++) u8[i] = nh.charCodeAt(i);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u8], { type: f.mime || 'application/octet-stream' })); a.download = f.ten; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } finally { if (nut) { nut.disabled = false; nut.textContent = cu; } }
  }
  const theNQ = (d) => '<div class="card"><div class="dong-don"><span><b>📘 ' + esc(d.ten) + '</b></span><span>' + (d.bat_buoc ? '<span class="tag t-bad">Bắt buộc</span> ' : '') +
      (String(d.cap_nhat || '').slice(0, 10) >= ngayTruoc(14) ? '<span class="tag t-info">Mới</span>' : '') + '</span></div>' + (d.mo_ta ? '<div class="note">' + esc(d.mo_ta) + '</div>' : '') +
    '<div class="note">' + [d.hieu_luc ? 'Hiệu lực từ ' + ngayVN(d.hieu_luc) : '', 'phiên bản ' + d.phien_ban, 'cập nhật ' + ngayVN(d.cap_nhat || d.tao)].filter(Boolean).join(' · ') + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button type="button" class="nho" data-xem="' + esc(d.tep.id) + '" data-nq="' + esc(d.id) + '">📄 Xem / tải (' + kbNQ(d.tep.kich_thuoc) + ')</button>' +
      (d.tep_goc ? '<button type="button" class="nho o" data-xem="' + esc(d.tep_goc.id) + '" data-nq="' + esc(d.id) + '">📝 Bản gốc (' + kbNQ(d.tep_goc.kich_thuoc) + ')</button>' : '') + '</div>' +
    (d.cho_xn ? '<label class="opt"><input type="checkbox" data-xn="' + esc(d.id) + '"' + (daMoNQ()[d.id] ? '' : ' disabled') + '><span>Tôi đã đọc và cam kết thực hiện tài liệu này</span></label>' +
      '<div class="note" data-goi-y="' + esc(d.id) + '">' + (daMoNQ()[d.id] ? '' : 'Bấm "Xem / tải" để mở tài liệu trước khi xác nhận.') + '</div><button type="button" class="btn" data-gui-xn="' + esc(d.id) + '" disabled>Xác nhận</button>'
      : d.da_xn ? '<div class="note" style="color:#1B7A3D;font-weight:600">✓ Đã xác nhận đọc ' + esc(ngayVN(d.da_xn)) + '</div>' : '') + '</div>';
  async function trangNoiQuy() {
    $('hb').classList.remove('hide'); nutLui(true);
    M('<div class="spin"></div>');
    const ds = await api('ck_noi_quy', { khoa: may().khoa }), cho = ds.filter(d => d.cho_xn), nhom = ds.map(d => d.nhom).filter((g, i, a) => a.indexOf(g) === i);
    M('<h2>Nội quy – quy định</h2><p class="note">Quy định, nội quy và hướng dẫn an toàn của phòng thí nghiệm. Bấm <b>Xem / tải</b> để mở tài liệu (PDF mở được trên điện thoại).</p>' +
      (cho.length ? '<div class="warn">📘 Có <b>' + cho.length + '</b> tài liệu <b>bắt buộc</b> cần đọc và xác nhận trước khi gửi đơn: mở từng tài liệu, đọc kỹ rồi tích <b>Tôi đã đọc và cam kết thực hiện</b> → <b>Xác nhận</b>.</div>' : '') +
      (ds.length ? nhom.map(g => '<div class="tieu-de-nhom">' + esc(g) + '</div>' + ds.filter(d => d.nhom === g).map(theNQ).join('')).join('') : '<div class="card note">PTN chưa đăng tài liệu nào.</div>') +
      '<a class="btn o" href="#/">Về trang chủ</a>');
    const ganXn = (id) => { const c = document.querySelector('[data-xn="' + id + '"]'), n = document.querySelector('[data-gui-xn="' + id + '"]'); if (c && n) n.disabled = !c.checked; };
    document.querySelectorAll('[data-xem]').forEach(b => { b.onclick = async () => {
      try { await moTepNQ(b.dataset.xem, b); } catch (e) { return toast(e.message, true); }
      daMoNQ()[b.dataset.nq] = 1; const c = document.querySelector('[data-xn="' + b.dataset.nq + '"]'), g = document.querySelector('[data-goi-y="' + b.dataset.nq + '"]');
      if (c) c.disabled = false; if (g) g.textContent = ''; }; });
    document.querySelectorAll('[data-xn]').forEach(c => { c.onchange = () => ganXn(c.dataset.xn); });
    document.querySelectorAll('[data-gui-xn]').forEach(n => { n.onclick = async () => { n.disabled = true;
      try { await api('ck_nq_xn', { khoa: may().khoa, ids: [n.dataset.guiXn] }); S.ndLuc = 0; toast('Đã xác nhận – cảm ơn bạn'); trangNoiQuy(); } catch (e) { toast(e.message, true); n.disabled = false; } }; });
  }
  // hộp đọc – xác nhận khi gửi đơn bị chặn (NQ_CHUA_XN): trả true khi đã xác nhận đủ → api() gửi lại đơn
  async function hopXacNhanNQ() {
    let ds; try { ds = (await api('ck_noi_quy', { khoa: may().khoa })).filter(d => d.cho_xn); } catch (e) { return false; }
    if (!ds.length) return false;
    return new Promise(ok => {
      document.body.insertAdjacentHTML('beforeend', '<div class="noi-tb" id="hop-nq"><div><h3 style="margin-top:0">📘 Đọc và xác nhận trước khi gửi</h3><p class="note">PTN yêu cầu đọc các tài liệu dưới đây trước khi gửi đơn. Bấm từng tài liệu để mở, đọc kỹ rồi tích ô xác nhận.</p>' +
        ds.map(d => '<div class="dong-don"><span>' + esc(d.ten) + '</span><button type="button" class="nho" data-xem-nq="' + esc(d.tep.id) + '" data-nq="' + esc(d.id) + '">' + (daMoNQ()[d.id] ? '✓ Đã mở' : '📄 Xem') + '</button></div>').join('') +
        '<label class="opt"><input type="checkbox" id="nq-cam-ket"><span>Tôi đã đọc và cam kết thực hiện các tài liệu trên</span></label><div class="note" id="nq-goi-y"></div><div id="nq-err" class="err"></div>' +
        '<button type="button" class="btn" id="nq-ok" style="width:100%">Xác nhận và gửi</button><button type="button" class="btn o" id="nq-huy" style="width:100%;margin-top:6px">Để sau</button></div></div>');
      const h = $('hop-nq'), xong = (v) => { h.remove(); ok(v); };
      const kt = () => { const du = ds.every(d => daMoNQ()[d.id]); $('nq-cam-ket').disabled = !du; if (!du) $('nq-cam-ket').checked = false;
        $('nq-goi-y').textContent = du ? '' : 'Mở từng tài liệu trước khi xác nhận.'; $('nq-ok').disabled = !(du && $('nq-cam-ket').checked); };
      h.querySelectorAll('[data-xem-nq]').forEach(b => { b.onclick = async () => { try { await moTepNQ(b.dataset.xemNq, b); } catch (e) { $('nq-err').textContent = e.message; return; } daMoNQ()[b.dataset.nq] = 1; b.textContent = '✓ Đã mở'; kt(); }; });
      $('nq-cam-ket').onchange = kt; $('nq-huy').onclick = () => xong(false);
      $('nq-ok').onclick = async (e) => { e.target.disabled = true;
        try { await api('ck_nq_xn', { khoa: may().khoa, ids: ds.map(d => d.id) }); S.ndLuc = 0; xong(true); } catch (er) { $('nq-err').textContent = er.message; e.target.disabled = false; } };
      kt();
    });
  }

  // ---------------- Biểu mẫu PTN ----------------
  function trangBieuMau() {
    $('hb').classList.remove('hide'); nutLui(true);
    M('<h2>Biểu mẫu PTN</h2><p class="note">Mẫu đơn trống theo Quy định quản lý, sử dụng PTN Khoa KHSK 2026. Sinh viên làm KLTN / NCKH nên dùng <a href="#/QR7">QR7</a> để có đơn điền sẵn.</p>' +
      BIEU_MAU.map(g => '<div class="card"><b>' + esc(g[0]) + '</b>' + g[1].map(f => '<div class="dong-don"><span>📄 ' + esc(f[1]) + '</span><a class="nho" href="bieu-mau/' + f[0] + '" download>Tải</a></div>').join('') + '</div>').join(''));
  }

  // ---------------- Lịch phòng thực hành (29/12/2026): SV, GV xem phòng nào có lịch – TKB thực hành + buổi đã đăng ký QR1; ai cũng xem, không cần đăng ký ----------------
  const LP_THU = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'Chủ nhật' };
  const lpNgay = (s) => { const a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
  const lpIso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const lpCong = (s, n) => { const d = lpNgay(s); d.setDate(d.getDate() + n); return lpIso(d); };
  const lpThu = (s) => { const g = lpNgay(s).getDay(); return g === 0 ? 8 : g + 1; };
  // "D09.01" ≡ "D9.01"; "F6.03(Sinh học), F1.08" → ["F6.03", "F1.08"]
  const lpChuan = (x) => String(x || '').replace(/\(.*?\)/g, '').trim().toUpperCase().replace(/^([A-Z]+)0+(\d)/, '$1$2');
  const lpDsPhong = (s) => String(s || '').replace(/\(.*?\)/g, '').split(/[,;]/).map(lpChuan).filter(Boolean);
  const lpBayGio = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  // các buổi của một ngày: [{phong, bd, kt, loai: 'th' | 'dk', ...}]
  function lpBuoi(r, n) {
    const th = lpThu(n), out = [], g = r.gio_tiet || {};
    r.lop.forEach(l => {
      const t = /^cn$/i.test(String(l.thu || '').trim()) ? 8 : parseInt(l.thu, 10) || 0;
      if (t !== th || (l.bat_dau && l.bat_dau > n) || (l.ket_thuc && l.ket_thuc < n)) return;
      const m = /(\d+)\D+(\d+)/.exec(String(l.tiet || '')) || /(\d+)/.exec(String(l.tiet || '')), a = m ? +m[1] : 0, b = m ? +(m[2] || m[1]) : 0;
      const bd = a ? String(g[a] || '').split('-')[0] : '', kt = b ? String(g[b] || '').split('-')[1] || '' : '';
      lpDsPhong(l.phong).forEach(p => out.push({ phong: p, bd, kt, loai: 'th', tiet: a ? 'Tiết ' + a + (b !== a ? '–' + b : '') : '',
        ten: l.ten_mon, ct: [l.lop, l.nhom && 'nhóm ' + l.nhom, l.si_so && l.si_so + ' SV'].filter(Boolean).join(' · '), gv: l.gv }));
    });
    r.don.forEach(d => {
      const a = String(d.tu || ''), b = String(d.den || a); if (a.slice(0, 10) > n || b.slice(0, 10) < n) return;
      const bd = a.slice(0, 10) === n ? a.slice(11, 16) : '00:00', kt = b.slice(0, 10) === n ? b.slice(11, 16) : '23:59';
      lpDsPhong(d.phong).forEach(p => out.push({ phong: p, bd, kt, loai: 'dk', ten: d.muc, cho: d.cho }));
    });
    return out.sort((x, y) => (x.bd || '99').localeCompare(y.bd || '99'));
  }
  const lpDang = (x, n) => n === homNay() && x.bd && x.kt && x.bd <= lpBayGio() && lpBayGio() < x.kt;
  const lpDong = (x, n) => '<div class="lp-b' + (x.loai === 'dk' ? ' dk' : '') + (lpDang(x, n) ? ' dang' : '') + '"><div class="lp-gio">' + esc(x.bd && x.kt ? x.bd + '–' + x.kt : '—') + (x.tiet ? '<span>' + esc(x.tiet) + '</span>' : '') + '</div><div class="lp-nd">' +
    (x.loai === 'th' ? '<b>' + esc(x.ten) + '</b>' + (x.ct ? '<div class="note">' + esc(x.ct) + '</div>' : '') + (x.gv ? '<div class="note">GV: ' + esc(x.gv) + '</div>' : '')
      : '<b>' + esc(x.ten) + '</b><div class="note">Đã có người đăng ký QR1' + (x.cho ? ' (chờ PTN duyệt)' : '') + '</div>') +
    (lpDang(x, n) ? '<span class="tag lp-tag-ok">đang diễn ra</span>' : '') + '</div></div>';
  async function trangLichPhong() {
    $('hb').classList.remove('hide'); nutLui(true);
    const q = new URLSearchParams(location.hash.split('?')[1] || ''), ngay = /^\d{4}-\d{2}-\d{2}$/.test(q.get('ngay') || '') ? q.get('ngay') : homNay();
    const che = q.get('xem') === 'tuan' ? 'tuan' : 'ngay', locP = q.get('phong') || 'ptn';
    const tu = che === 'tuan' ? lpCong(ngay, 2 - lpThu(ngay)) : ngay, den = che === 'tuan' ? lpCong(tu, 6) : ngay;
    M('<p class="note">Đang tải lịch phòng…</p>');
    const r = await api('ck_lich_phong', { tu, den }), ptn = r.phong.map(x => lpChuan(x.ma)), tenP = {}; r.phong.forEach(x => { tenP[lpChuan(x.ma)] = x.ten; });
    const ngayDs = Array.from({ length: che === 'tuan' ? 7 : 1 }, (_, i) => lpCong(tu, i)), buoi = {}; ngayDs.forEach(n => { buoi[n] = lpBuoi(r, n); });
    const coLich = [...new Set([].concat(...ngayDs.map(n => buoi[n].map(x => x.phong))))];
    const tatPhong = [...new Set(ptn.concat(coLich.sort()))];
    const di = (o) => { const x = Object.assign({ ngay, xem: che, phong: locP }, o); location.hash = '#/lich-phong?ngay=' + x.ngay + '&xem=' + x.xem + '&phong=' + encodeURIComponent(x.phong); };
    const phongXem = locP === 'ptn' ? ptn : locP === 'tat' ? coLich.slice().sort() : [locP];
    const h = '<style>.lp-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.lp-tools .ca{grid-column:1/-1}.lp-nut{display:flex;gap:6px;grid-column:1/-1}.lp-nut button{flex:1;padding:9px 6px;border:1px solid #C9D3EA;border-radius:11px;background:#fff;color:var(--b);font:600 14px/1.2 inherit;cursor:pointer}' +
      '.lp-b{display:flex;gap:10px;padding:9px 0;border-top:1px solid var(--l)}.lp-b:first-of-type{border-top:0}.lp-gio{flex:none;width:96px;font-weight:700;font-size:14px}.lp-gio span{display:block;font-weight:500;font-size:12.5px;color:var(--m)}.lp-nd{flex:1;min-width:0;font-size:15px}' +
      '.lp-b.dk .lp-nd b{color:#8A5A00}.lp-b.dang{background:#EEF8F1;border-radius:10px;padding:9px 8px}.lp-tag-ok{background:#E3F4E8;color:#17713A;border:1px solid #B9E2C6;margin-top:4px}.lp-tag-gray{background:#F0F1F4;color:#5B6270;border:1px solid #DDE0E6}' +
      '.lp-p{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:4px}.lp-ngay{font-weight:700;font-size:14px;margin:10px 0 2px;color:var(--b)}</style>' +
      '<h2>Lịch phòng thực hành</h2><div class="lp-tools"><input type="date" id="lp-ngay" class="ca" value="' + ngay + '">' +
      '<div class="lp-nut"><button type="button" data-lui="-1">‹ ' + (che === 'tuan' ? 'Tuần trước' : 'Hôm trước') + '</button><button type="button" data-lui="0">Hôm nay</button><button type="button" data-lui="1">' + (che === 'tuan' ? 'Tuần sau' : 'Hôm sau') + ' ›</button></div>' +
      '<select id="lp-xem"><option value="ngay"' + (che === 'ngay' ? ' selected' : '') + '>Theo ngày</option><option value="tuan"' + (che === 'tuan' ? ' selected' : '') + '>Theo tuần</option></select>' +
      '<select id="lp-phong"><option value="ptn">Phòng thí nghiệm – thực hành</option><option value="tat"' + (locP === 'tat' ? ' selected' : '') + '>Mọi phòng có lịch</option>' +
      tatPhong.map(p => '<option value="' + esc(p) + '"' + (locP === p ? ' selected' : '') + '>Phòng ' + esc(p) + '</option>').join('') + '</select>' +
      '<input type="search" id="lp-q" class="ca" placeholder="Tìm môn, giảng viên, lớp…"></div><div id="lp-kq"></div>' +
      '<p class="note">Lịch thực hành theo thời khóa biểu PTN đã cập nhật; "Đã có người đăng ký QR1" là buổi sinh viên, giảng viên đã đăng ký sử dụng phòng. Phòng có lịch vẫn có thể còn chỗ – liên hệ PTN khi cần dùng chung.</p>';
    M(h);
    const ve = () => {
      const tk = boDau(($('lp-q') || {}).value || ''), hop = (x) => !tk || boDau([x.ten, x.ct, x.gv, x.phong].join(' ')).indexOf(tk) >= 0;
      const ds = phongXem.map(p => {
        const theoNgay = ngayDs.map(n => ({ n, b: buoi[n].filter(x => x.phong === p && hop(x)) }));
        if (tk && !theoNgay.some(x => x.b.length)) return '';
        const hn = che === 'ngay' && ngay === homNay(), dang = hn && theoNgay[0].b.some(x => lpDang(x, ngay));
        const trangThai = hn ? (dang ? '<span class="tag lp-tag-ok">Đang sử dụng</span>' : '<span class="tag lp-tag-gray">Đang trống</span>') : '';
        const than = che === 'ngay' ? (theoNgay[0].b.length ? theoNgay[0].b.map(x => lpDong(x, ngay)).join('') : '<p class="note">Không có lịch trong ngày.</p>')
          : (theoNgay.some(x => x.b.length) ? theoNgay.filter(x => x.b.length).map(x => '<div class="lp-ngay">' + LP_THU[lpThu(x.n)] + ', ' + ngayVN(x.n).slice(0, 5) + '</div>' + x.b.map(y => lpDong(y, x.n)).join('')).join('') : '<p class="note">Không có lịch trong tuần.</p>');
        return '<div class="card"><div class="lp-p"><div><b>Phòng ' + esc(p) + '</b>' + (tenP[p] ? '<div class="note">' + esc(tenP[p]) + '</div>' : '') + '</div>' + trangThai + '</div>' + than + '</div>';
      }).join('');
      $('lp-kq').innerHTML = '<p class="note"><b>' + (che === 'ngay' ? LP_THU[lpThu(ngay)] + ', ' + ngayVN(ngay) : 'Tuần ' + ngayVN(tu) + ' – ' + ngayVN(den)) + '</b>' + (che === 'ngay' && ngay === homNay() ? ' · bây giờ ' + lpBayGio() : '') + '</p>' +
        (ds || '<div class="card note">Không có lịch phù hợp.</div>');
    };
    $('lp-ngay').onchange = (e) => { if (e.target.value) di({ ngay: e.target.value }); };
    $('lp-xem').onchange = (e) => di({ xem: e.target.value });
    $('lp-phong').onchange = (e) => di({ phong: e.target.value });
    $('lp-q').oninput = ve;
    document.querySelectorAll('[data-lui]').forEach(bt => { bt.onclick = () => { const k = +bt.dataset.lui; di({ ngay: k ? lpCong(ngay, k * (che === 'tuan' ? 7 : 1)) : homNay() }); }; });
    ve();
  }

  // ---------------- Dự trù hóa chất môn học (GV mở bằng mã PTN cấp cho đúng môn – học kỳ; gửi đề nghị, PTN duyệt) ----------------
  async function trangDTM(ma) {
    $('hb').classList.remove('hide'); nutLui(true);
    if (!ma) {
      M('<h2>Dự trù hóa chất môn học</h2><p class="note">PTN cấp cho mỗi môn một <b>mã dự trù</b> (gửi qua Zalo / email hoặc mã QR). Nhập mã để mở dự trù của môn – chỉ sửa được môn của mã đó; bản gửi đi sẽ được PTN duyệt trước khi áp dụng.</p>' +
        '<form class="card" id="f-ma"><label class="f"><span>Mã dự trù</span><input name="ma" placeholder="VD: DTAB12CD34" autocomplete="off" style="text-transform:uppercase"></label><button class="btn">Mở dự trù</button></form>');
      $('f-ma').onsubmit = (e) => { e.preventDefault(); const v = e.target.ma.value.trim().toUpperCase(); if (v) location.hash = '#/DT/' + v; };
      return;
    }
    M('<div class="spin"></div>');
    const r = await api('ck_dtm_mo', { ma }), p = hoSo(), NH = ['Hóa chất', 'Dược liệu', 'Nguyên liệu thực phẩm', 'Vật tư tiêu hao'], MA_THU = { 1: 0, 2: 1, 3: 3, 4: 2 }, THU_MA = [1, 2, 4, 3] /* mã nhom_dt ↔ vị trí hiển thị */, r3 = (n) => Math.round((+n || 0) * 1000) / 1000;
    let ds = r.dong.map(d => ({ nhom: MA_THU[d.nhom_dt] || 0, ten: d.ten || '', cong_thuc: d.cong_thuc || '', ma_vt: d.ma_vt || '', nsx: d.nsx || '', dvt: d.dvt || '', dm: d.dm === '' || d.dm == null ? '' : +d.dm, sl: +d.sl || '', ghi_chu: d.ghi_chu || '' }));
    let ss = +r.si_so || 0, goiY = [], gc = '', camKet = false; // ghi chú, ô xác nhận giữ qua các lần vẽ lại
    const slCua = (d) => d.dm === '' ? (+d.sl || '') : r3(d.dm * ss);
    const dn = r.de_nghi, tt = !dn ? '' : dn.trang_thai === 'Chờ duyệt' ? '<div class="pre">⏳ Bản đề nghị gửi ' + esc(ngayVN(dn.tg)) + ' đang <b>chờ PTN duyệt</b> – bảng dưới là bản đó; gửi lại sẽ thay bản này.</div>'
      : dn.trang_thai === 'Trả lại' ? '<div class="warn">↩ PTN đã <b>trả lại</b> bản gửi ' + esc(ngayVN(dn.tg)) + ': ' + esc(dn.ly_do) + '. Sửa rồi gửi lại.</div>'
      : dn.trang_thai === 'Đã duyệt' ? '<div class="pre">✓ Bản gửi ' + esc(ngayVN(dn.tg)) + ' đã được PTN duyệt – bảng dưới là dự trù hiện hành của môn.</div>' : '';
    const oSL = (i) => ds[i].dm === '' ? oN(i, 'sl', '80px', 1) : '<b data-sl="' + i + '">' + slCua(ds[i]) + '</b>'; // SL: nhập tay khi không có ĐM
    const oN = (i, k, w, so) => '<input data-i="' + i + '" data-k="' + k + '"' + (so ? ' type="number" step="any" min="0" inputmode="decimal"' : '') + (k === 'ten' ? ' list="dtm-goi-y"' : '') + ' value="' + esc(ds[i][k] === '' || ds[i][k] == null ? '' : ds[i][k]) + '" style="width:' + w + ';padding:6px">';
    // vẽ lại bảng: giữ vị trí cuộn (M() cuộn lên đầu trang); focusI: đặt con trỏ vào ô tên của dòng đó (dòng vừa thêm)
    let lanDau = true;
    const ve = (focusI) => {
      const y = window.scrollY, ve1 = (h) => { if (lanDau) { lanDau = false; M(h); } else { $('m').innerHTML = h; window.scrollTo(0, y); } };
      ve1('<h2>Dự trù hóa chất – ' + esc(r.mon.ten) + '</h2><div class="pre"><b>' + esc(r.hk) + '</b> · mã ' + esc(r.ma) + ' (hạn ' + esc(ngayVN(r.han)) + ')<br><b>Người đề nghị:</b> ' + esc([p.ho_ten, p.ma_so, p.sdt].filter(Boolean).join(' · ')) + ' <a class="lnk" href="#/ho-so">Thông tin</a></div>' + tt +
        '<p class="note">Sửa / thêm / bỏ dòng theo 3 nhóm. Ghi <b>ĐM 1 SV</b> thì SL = ĐM × tổng SV; không ghi ĐM thì nhập thẳng SL. Gõ tên để chọn từ danh mục vật tư (tự điền mã VT, ĐVT).</p>' +
        '<form class="card" id="f" autocomplete="off"><label class="f"><span>Tổng số sinh viên (cả học kỳ)</span><input type="number" min="0" id="dtm-ss" value="' + ss + '"></label><datalist id="dtm-goi-y"></datalist>' +
        NH.map((n, k) => '<div class="tieu-de-nhom" style="margin-top:12px">' + (k + 1) + '. ' + n.toUpperCase() + '</div><div class="dtm-khung"><table class="dtm-bang"><thead><tr style="text-align:left"><th>Tên – quy cách</th><th>ĐVT</th><th>ĐM 1 SV</th><th>SL</th><th>Ghi chú</th><th>Nhóm</th><th></th></tr></thead><tbody>' +
          ds.map((d, i) => [d, i]).filter(([d]) => d.nhom === k).map(([d, i]) => '<tr><td class="c-ten" data-nhan="Tên – quy cách">' + oN(i, 'ten', '100%') + '</td><td data-nhan="ĐVT">' + oN(i, 'dvt', '64px') + '</td><td data-nhan="ĐM 1 SV">' + oN(i, 'dm', '70px', 1) + '</td><td data-nhan="SL">' +
            '<span data-o-sl="' + i + '">' + oSL(i) + '</span></td><td class="c-gc" data-nhan="Ghi chú">' + oN(i, 'ghi_chu', '110px') + '</td><td data-nhan="Nhóm"><select data-i="' + i + '" data-k="nhom">' + NH.map((x, j) => '<option value="' + j + '"' + (j === d.nhom ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></td>' +
            '<td class="c-xoa"><button type="button" class="nho o" data-xoa="' + i + '" title="Bỏ dòng">✕</button></td></tr>').join('') + '</tbody></table></div><button type="button" class="nho o" data-them="' + k + '" style="margin-top:6px">+ Thêm dòng ' + n.toLowerCase() + '</button>').join('') +
        '<label class="f" style="margin-top:12px"><span>Ghi chú gửi PTN</span><textarea id="dtm-gc" rows="2">' + esc(gc) + '</textarea></label><label class="opt"><input type="checkbox" name="cam_ket"' + (camKet ? ' checked' : '') + '><span>Tôi xác nhận dự trù trên là của môn tôi phụ trách.</span></label>' +
        '<div id="err" class="err"></div><button class="btn" id="sb">Gửi PTN duyệt</button></form>');
      const f = $('f');
      f.addEventListener('input', (e) => { const el = e.target, i = el.dataset.i, k = el.dataset.k; if (i === undefined || k === 'nhom') return;
        ds[i][k] = el.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value;
        if (k === 'dm') { const b = f.querySelector('[data-sl="' + i + '"]'); if (b) b.textContent = slCua(ds[i]); else if (ds[i].dm !== '') f.querySelector('[data-o-sl="' + i + '"]').innerHTML = oSL(i); }
        if (k === 'ten' && el.value.trim().length >= 2) { clearTimeout(ve.t); ve.t = setTimeout(async () => { try { goiY = await api('ck_dtm_goi_y', { ma: r.ma, q: el.value.trim() }); const dl = $('dtm-goi-y'); if (dl) dl.innerHTML = goiY.map(v => '<option value="' + esc(v.ten) + '">' + esc((v.ma_vt ? 'MVT ' + v.ma_vt : 'Chưa MVT') + ' · ' + (v.dvt || '')) + '</option>').join(''); } catch (err) { /* bỏ qua gợi ý */ } }, 300); } });
      f.addEventListener('change', (e) => { const el = e.target, i = el.dataset.i, k = el.dataset.k; if (i === undefined) return;
        if (k === 'nhom') { ds[i].nhom = +el.value; ve(); }
        else if (k === 'ten') { const v = goiY.find(x => x.ten === el.value); if (v) { ds[i].ma_vt = v.ma_vt || ''; ds[i].dvt = ds[i].dvt || v.dvt || ''; ds[i].nsx = ds[i].nsx || v.nsx || '';
          const o = f.querySelector('[data-i="' + i + '"][data-k="dvt"]'); if (o) o.value = ds[i].dvt; } }
        else if (k === 'dm' && el.value === '') f.querySelector('[data-o-sl="' + i + '"]').innerHTML = oSL(i); });
      f.querySelectorAll('[data-them]').forEach(b => { b.onclick = () => { ds.push({ nhom: +b.dataset.them, ten: '', cong_thuc: '', ma_vt: '', nsx: '', dvt: '', dm: '', sl: '', ghi_chu: '' }); ve(ds.length - 1); }; });
      if (focusI != null) { const o = f.querySelector('[data-i="' + focusI + '"][data-k="ten"]'); if (o) { o.focus({ preventScroll: true }); o.scrollIntoView({ block: 'nearest' }); } }
      f.querySelectorAll('[data-xoa]').forEach(b => { b.onclick = () => { ds.splice(+b.dataset.xoa, 1); ve(); }; });
      $('dtm-gc').oninput = (e) => { gc = e.target.value; }; f.querySelector('[name=cam_ket]').onchange = (e) => { camKet = e.target.checked; };
      $('dtm-ss').oninput = (e) => { ss = +e.target.value || 0; f.querySelectorAll('[data-sl]').forEach(b => { b.textContent = slCua(ds[+b.dataset.sl]); }); };
      f.onsubmit = async (e) => {
        e.preventDefault();
        // gửi theo thứ tự nhóm (dòng thêm sau của nhóm nào về đúng nhóm đó)
        const dm = [0, 1, 2, 3].reduce((a, k) => a.concat(ds.filter(d => d.nhom === k)), []).filter(d => String(d.ten).trim()).map(d => ({ nhom_dt: String(THU_MA[d.nhom]), ten: String(d.ten).trim(), cong_thuc: d.cong_thuc, ma_vt: d.ma_vt, nsx: d.nsx, dvt: d.dvt, dm: d.dm, sl: slCua(d), ghi_chu: d.ghi_chu }));
        const loi = !dm.length ? 'Chưa có dòng dự trù nào' : !f.querySelector('[name=cam_ket]').checked ? 'Đánh dấu ô xác nhận' : '';
        if (loi) { $('err').textContent = loi; return; }
        $('sb').disabled = true; $('sb').textContent = 'Đang gửi…'; $('err').textContent = '';
        try {
          const k = await api('ck_dtm_gui', { ma: r.ma, ng: ngGui(), may: may(), si_so: ss, dm, ghi_chu: $('dtm-gc').value.trim() });
          M('<div class="card msg"><div class="ok">✓</div><h2>Đã gửi đề nghị dự trù</h2><p>Mã đề nghị <b>' + esc(k.id) + '</b> · ' + k.so_dong + ' dòng · môn ' + esc(r.mon.ten) + '</p>' +
            '<p class="note">PTN sẽ xem và duyệt. Mở lại bằng mã ' + esc(r.ma) + ' để xem trạng thái (chờ duyệt / trả lại / đã duyệt) hoặc gửi lại bản sửa.</p><a class="btn" href="#/DT/' + esc(r.ma) + '">Mở lại dự trù</a><a class="btn o" href="#/">Về trang chủ</a></div>');
        } catch (err) { $('sb').disabled = false; $('sb').textContent = 'Gửi PTN duyệt'; $('err').textContent = err.message; }
      };
    };
    ve();
  }

  // ---------------- Điều hướng ----------------
  async function dieuHuong() {
    const qrCu = (/[?&]qr=(QR[1-8])/i.exec(location.search) || [])[1], boQr = location.pathname + location.search.replace(/([?&])qr=[^&]*&?/i, '$1').replace(/[?&]$/, '');
    // mã QR tổng: giữ ?qr=TONG trên địa chỉ; manifest không có start_url → "Thêm vào màn hình chính" mở đúng địa chỉ đang xem (iPhone: bộ nhớ riêng) vẫn đủ mã
    if (/[?&]qr=TONG\b/i.test(location.search)) ghi('khsk_qr_tong', true);
    else if (qrCu) ghi('khsk_qr_tong', false);
    else if (doc('khsk_qr_tong') && !location.hash.replace(/^#\/?/, '')) history.replaceState(null, '', location.pathname + (location.search ? location.search + '&' : '?') + 'qr=TONG#/');
    if (qrCu && !location.hash) { history.replaceState(null, '', boQr + '#/' + qrCu.toUpperCase()); }
    const p = (location.hash.replace(/^#\/?/, '') || '').split('/');
    // thông tin cá nhân: máy chủ là gốc (gắn với máy này); chưa đăng ký → nhập / xác nhận một lần
    if (p[0].split('?')[0] === 'lich-phong') { try { return await trangLichPhong(); } catch (e) { return M('<div class="warn">' + esc(e.message) + '</div><a class="btn o" href="#/">Về trang chủ</a>'); } } // ai cũng xem, không cần đăng ký
    let nd = S.nd; try { nd = await dongBoNguoi(); } catch (e) { /* mất mạng: dùng thông tin đã lưu trên máy */ nd = hoSo() && hoSo().ma_so ? true : null; }
    if (!nd) return trangHoSo(true);
    setTimeout(noiQuanTrong, 500); // tin quan trọng chưa đọc: khung nổi sau khi trang hiện
    try {
      if (/^QR[1-8]$/.test(p[0])) {
        if (p[0] === 'QR7' && p[1] === 'ngoai-gio') return await trangQR('QR1', '~NG');
        if (p[0] === 'QR7' && p[1]) { const r = await api('ck_cua_toi', { khoa: may().khoa }), x = r.ho_so.find(h => h.id === p[1]); return x && HS_SUA.indexOf(x.trang_thai) >= 0 ? trangQR7(x) : trangDonCuaToi(); }
        return await trangQR(p[0], p[1] ? decodeURIComponent(p[1]) : ''); // QR6/HL-F4: mã QR dán ở khu tủ hành lang → chọn sẵn khu
      }
      if (/^GV-(BH|SC|BS|TS)$/.test(p[0])) return await trangGV(p[0]); // GV-BG: đã bỏ (25/10/2026)
      if (p[0] === 'DT') return await trangDTM(p[1]);
      if (p[0] === 'ho-so') return trangHoSo(false);
      if (p[0] === 'don-cua-toi') return await trangDonCuaToi();
      if (p[0] === 'phong-toi') return await trangPhongToi();
      if (p[0] === 'nhom-hd') return await trangNhomHD();
      if (p[0] === 'nhom-sv') return await trangNhomSV();
      if (p[0] === 'khung-moc') return await trangKhungMoc();
      if (p[0] === 'tien-do' && p[1]) return await trangTienDo(decodeURIComponent(p[1]));
      if (p[0] === 'kiem-ke') return await trangKiemKe(decodeURIComponent(p[1] || '').toUpperCase());
      if (p[0] === 'bieu-mau') return trangBieuMau();
      if (p[0] === 'noi-quy') return await trangNoiQuy();
      if (p[0] === 'thong-bao') return trangThongBao();
      return await trangChu();
    } catch (e) { M('<div class="warn">' + esc(e.message) + '</div><a class="btn o" href="#/">Về trang chủ</a>'); }
  }
  window.addEventListener('hashchange', dieuHuong);
  // đang ở Đơn của tôi mà bấm liên kết tới chính nó (VD "Xem chi tiết ›" của thông báo): hashchange không chạy → tự nạp lại danh sách đơn
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href="#/don-cua-toi"]'); if (a && location.hash === '#/don-cua-toi') { e.preventDefault(); trangDonCuaToi(); } });
  $('hl').onclick = () => { if (history.length > 1) history.back(); else location.hash = '#/'; };
  $('hn').onclick = () => history.forward();
  if (DEMO) document.body.insertAdjacentHTML('afterbegin', '<div class="demo-bar">' + (window.PTN_DEMO_LIEN_THONG ? 'CHẠY THỬ – dữ liệu lưu trong trình duyệt, <b>dùng chung với trang quản lý</b>. ' +
    '<a href="quan-ly/chay-thu.html" target="_blank" rel="noopener">Mở trang quản lý ↗</a> · <a href="#" id="demo-lam-lai">Làm lại dữ liệu mẫu</a>' : 'CHẠY THỬ – dữ liệu giả lập, mất khi tải lại trang') + '</div>');
  if ($('demo-lam-lai')) $('demo-lam-lai').onclick = (e) => { e.preventDefault(); if (confirm('Xóa mọi dữ liệu đã nhập thử và tạo lại dữ liệu mẫu (cả trang quản lý)?')) { window.PTN_DEMO_LAM_LAI(); location.reload(); } };
  dieuHuong();
})();
