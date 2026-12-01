/* Trang quản lý – "Thủ tục hành chánh" (#/hanh-chinh): văn bản làm việc với các phòng ban của Trường.
   · Tờ trình = "Phiếu đề nghị giải quyết công việc" (TCHC – mẫu số 23): soạn trên web, nhân bản tờ trình cũ, xem / in, tải Word dựng từ khung
     mau/to-trinh-mau-23.docx (các ô {{...}}); nhập file Word cũ → tự đọc các ô (giữ file gốc).
   · Biên bản, Văn bản khác: tải lên tệp bất kỳ, xem trước (PDF, ảnh, Word), thay bản mới (giữ bản cũ).
   · Trạng thái Nháp → Đã gửi → Đã duyệt / Không duyệt; đính kèm bản scan đã ký. Nhập cả thư mục (thư mục con = nhóm).
   Máy chủ: apps-script/29_HanhChinh.gs. Thư viện ngoài (tải khi cần): JSZip, docx-preview. */
(function () {
  'use strict';
  const Q = window.PTN_QL;
  const { $, api, chay, trang, moHop, dongHop, o, esc, toast, ngayVN, homNay, coQuyen, dieuHuong, docB64 } = Q;
  const xl = () => coQuyen('hanh-chinh', 'xu_ly');
  const TOI_DA = 15 * 1024 * 1024;
  const JSZIP = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
  const DOCX_PREVIEW = 'https://cdn.jsdelivr.net/npm/docx-preview@0.3.3/dist/docx-preview.min.js';
  const MAU_TT = 'mau/to-trinh-mau-23.docx';
  const TAB = [['Tờ trình', '📝 Tờ trình'], ['Biên bản', '📋 Biên bản'], ['Văn bản khác', '📁 Văn bản khác']];
  const MAU_TAG = { 'Nháp': 't-gray', 'Đã gửi': 't-info', 'Đã duyệt': 't-ok', 'Không duyệt': 't-bad' };
  const BO_QUA = /^(~\$|~WRL|\.)|\.tmp$|^Thumbs\.db$|^desktop\.ini$/i;
  let R = null; // dữ liệu lần tải gần nhất (hc_ds)
  const L = { tab: 'Tờ trình', q: '', nhom: '', nam: '', tt: '' }; // bộ lọc đang chọn (giữ khi quay lại trang)

  const kb = (n) => (n = +n || 0) >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const napJs = (src, ten) => window[ten] ? Promise.resolve(window[ten]) : new Promise((ok, loi) => {
    const s = document.createElement('script'); s.src = src; s.onload = () => ok(window[ten]); s.onerror = () => loi(new Error('Không tải được thư viện (cần mạng)')); document.head.appendChild(s);
  });
  const napZip = () => napJs(JSZIP, 'JSZip');
  const tenTep = (s) => String(s || 'van-ban').replace(/[\\/:*?"<>|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'van-ban';
  const ngayChu = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? 'ngày ' + m[3] + ' tháng ' + m[2] + ' năm ' + m[1] : ''; };
  function luuBlob(blob, ten) {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const b64Blob = (f) => { const bin = atob(f.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Blob([u8], { type: f.mime || 'application/octet-stream' }); };
  async function layTep(id) { const f = await api('hc_tep', { id }); return { ten: f.ten, mime: f.mime, blob: b64Blob(f) }; }
  async function docTep(file) {
    if (file.size > TOI_DA) throw new Error('Tệp "' + file.name + '" lớn hơn 15 MB');
    return { ten: file.name, mime: file.type || 'application/octet-stream', b64: await docB64(file) };
  }
  // nội dung tờ trình: mỗi dòng một đoạn; **chữ đậm**
  const dongND = (s) => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  const doanDam = (s) => String(s).split('**').map((t, i) => ({ t, b: i % 2 === 1 })).filter(x => x.t);
  const htmlDam = (s) => doanDam(s).map(x => x.b ? '<b>' + esc(x.t) + '</b>' : esc(x.t)).join('');
  // ô để trống (VD tờ trình cũ không có ô 3) → lấy giá trị mặc định của đơn vị
  const nd = (vb) => { const o = Object.assign({}, R ? R.mac_dinh : {}), x = (vb && vb.noi_dung) || {}; Object.keys(x).forEach(k => { if (x[k] !== '' && x[k] != null) o[k] = x[k]; }); return o; };
  const dongNgay = (n, ngay) => ngay ? (n.noi_lap || 'TP.HCM') + ', ' + ngayChu(ngay) : '……………, ngày…… tháng…… năm……….';

  // ---------- Danh sách ----------
  async function manHanhChinh() {
    const trangNd = trang('Thủ tục hành chánh', xl() ? '<button class="btn sm" id="b-soan-tt">+ Soạn tờ trình</button><button class="btn o sm" id="b-tai-vb">+ Tải văn bản lên</button><button class="btn o sm" id="b-nhap-hc">⇪ Nhập file / thư mục</button>' : '');
    R = await api('hc_ds', {});
    const nam = Array.from(new Set(R.ds.map(d => String(d.ngay || d.tao || '').slice(0, 4)).filter(Boolean))).sort().reverse();
    trangNd.innerHTML = '<p class="note">Văn bản làm việc với các phòng ban (tờ trình, biên bản…). <b>Tờ trình</b> soạn trên web theo mẫu "Phiếu đề nghị giải quyết công việc" (TCHC – mẫu số 23): in thẳng hoặc tải Word đúng mẫu; ' +
      'muốn làm tờ trình mới giống tờ trình cũ thì bấm <b>Nhân bản</b>. Văn bản khác: tải lên, xem, thay bản mới (giữ bản cũ). Gửi xong thì cập nhật trạng thái và đính kèm bản scan đã ký.</p>' +
      '<div class="btns" id="hc-tab" style="margin:6px 0 10px">' + TAB.map(([k, t]) => '<button class="btn sm' + (L.tab === k ? '' : ' o') + '" data-tab="' + esc(k) + '">' + t + ' <span class="note">' + R.ds.filter(d => d.loai === k).length + '</span></button>').join('') + '</div>' +
      '<div class="tools"><input type="search" id="hc-q" placeholder="Tìm tên, nội dung, số văn bản…" value="' + esc(L.q) + '">' +
      '<select id="hc-nhom"><option value="">Mọi nhóm</option>' + R.nhom.map(x => '<option' + (x === L.nhom ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>' +
      '<select id="hc-nam"><option value="">Mọi năm</option>' + nam.map(x => '<option' + (x === L.nam ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
      '<select id="hc-tt"><option value="">Mọi trạng thái</option>' + R.trang_thai.map(x => '<option' + (x === L.tt ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div><div id="hc-kq"></div>';
    trangNd.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { L.tab = b.dataset.tab; manHanhChinh(); }; });
    const doc = () => { L.q = $('hc-q').value.trim(); L.nhom = $('hc-nhom').value; L.nam = $('hc-nam').value; L.tt = $('hc-tt').value; veBang(); };
    $('hc-q').oninput = doc; ['hc-nhom', 'hc-nam', 'hc-tt'].forEach(id => { $(id).onchange = doc; });
    veBang();
    if ($('b-soan-tt')) $('b-soan-tt').onclick = () => hopToTrinh(null);
    if ($('b-tai-vb')) $('b-tai-vb').onclick = () => hopVanBan(null);
    if ($('b-nhap-hc')) $('b-nhap-hc').onclick = hopNhap;
  }
  function loc() {
    const q = L.q.toLowerCase();
    return R.ds.filter(d => d.loai === L.tab && (!L.nhom || d.nhom === L.nhom) && (!L.tt || d.trang_thai === L.tt) && (!L.nam || String(d.ngay || d.tao || '').slice(0, 4) === L.nam) &&
      (!q || [d.id, d.ten, d.nhom, d.so, d.ket_qua, d.tep && d.tep.ten, d.noi_dung && d.noi_dung.tom_tat, d.noi_dung && d.noi_dung.kem_theo].join(' ').toLowerCase().indexOf(q) >= 0));
  }
  function veBang() {
    const ds = loc(), tt = L.tab === 'Tờ trình', nut = (t, nhan, k) => t ? '<button class="btn o sm" data-' + k + '="' + esc(t.id) + '" title="' + esc(t.ten) + ' (' + kb(t.kich_thuoc) + ')">' + nhan + '</button>' : '';
    $('hc-kq').innerHTML = !ds.length ? '<div class="card empty">' + (R.ds.some(d => d.loai === L.tab) ? 'Không có văn bản khớp bộ lọc.' : 'Chưa có ' + L.tab.toLowerCase() + '.' + (xl() ? (tt ? ' Bấm "+ Soạn tờ trình" hoặc "⇪ Nhập file / thư mục" để đưa các tờ trình Word cũ lên.' : ' Bấm "+ Tải văn bản lên".') : '')) + '</div>'
      : '<div class="tbl-wrap"><table><thead><tr><th>Ngày</th><th>' + (tt ? 'Vấn đề trình' : 'Văn bản') + '</th><th>Trạng thái</th><th>Xem – tải</th><th></th></tr></thead><tbody>' + ds.map(d =>
        '<tr><td style="white-space:nowrap">' + (d.ngay ? ngayVN(d.ngay) : '<span class="note">' + ngayVN(d.tao) + '</span>') + '</td>' +
        '<td><b>' + esc(d.ten) + '</b>' + (d.nhom ? ' <span class="tag t-gray">' + esc(d.nhom) + '</span>' : '') + (d.so ? ' <span class="note">Số ' + esc(d.so) + '</span>' : '') +
        (tt && d.noi_dung && d.noi_dung.tom_tat ? '<div class="note" style="max-width:520px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(dongND(d.noi_dung.tom_tat).join(' · ').replace(/\*\*/g, '')) + '</div>' : '') +
        '<div class="note">' + esc(d.id) + ' · ' + esc(d.nguoi || '') + (d.lich_su.length ? ' · ' + d.lich_su.length + ' bản cũ' : '') + '</div></td>' +
        '<td><span class="tag ' + (MAU_TAG[d.trang_thai] || 't-gray') + '">' + esc(d.trang_thai) + '</span>' + (d.ngay_gui ? '<div class="note">gửi ' + ngayVN(d.ngay_gui) + (d.cach_gui ? ' · ' + esc(d.cach_gui) : '') + '</div>' : '') + (d.ket_qua ? '<div class="note">' + esc(d.ket_qua) + '</div>' : '') + '</td>' +
        '<td class="btns">' + (tt ? '<button class="btn o sm" data-xem-tt="' + esc(d.id) + '">👁 Xem / In</button><button class="btn o sm" data-word="' + esc(d.id) + '">⬇ Word</button>' + nut(d.tep, '📝 File gốc', 'tai')
          : nut(d.tep, '👁 Xem', 'xem') + nut(d.tep, '⬇ Tải', 'tai')) + nut(d.scan, '🖊 Bản đã ký', 'xem') + '</td>' +
        '<td class="btns">' + (xl() ? '<button class="btn o sm" data-sua="' + esc(d.id) + '">' + (tt ? 'Sửa' : 'Sửa / thay bản mới') + '</button>' + (tt ? '<button class="btn o sm" data-nb="' + esc(d.id) + '" title="Tạo tờ trình mới từ tờ trình này">📄 Nhân bản</button>' : '') +
          '<button class="btn red o sm" data-xoa="' + esc(d.id) + '">Xóa</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
    const tim = (id) => R.ds.find(d => d.id === id), k = $('hc-kq');
    k.querySelectorAll('[data-xem-tt]').forEach(b => { b.onclick = () => xemToTrinh(tim(b.dataset.xemTt)); });
    k.querySelectorAll('[data-word]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => taiWord(tim(b.dataset.word))); });
    k.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, async () => { const f = await layTep(b.dataset.tai); luuBlob(f.blob, f.ten); }); });
    k.querySelectorAll('[data-xem]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => xemTep(b.dataset.xem)); });
    k.querySelectorAll('[data-sua]').forEach(b => { b.onclick = () => { const d = tim(b.dataset.sua); d.loai === 'Tờ trình' ? hopToTrinh(d) : hopVanBan(d); }; });
    k.querySelectorAll('[data-nb]').forEach(b => { b.onclick = () => { const d = tim(b.dataset.nb);
      hopToTrinh(Object.assign({}, d, { id: '', so: '', ngay: homNay(), trang_thai: 'Nháp', ngay_gui: '', cach_gui: '', ket_qua: '', tep: null, scan: null, lich_su: [] }), true); }; });
    k.querySelectorAll('[data-xoa]').forEach(b => { b.onclick = async (e) => { const d = tim(b.dataset.xoa);
      if (!confirm('Xóa ' + d.loai.toLowerCase() + ' "' + d.ten + '" (kèm mọi tệp, bản scan và bản cũ)?')) return;
      await chay(e.target, () => api('hc_xoa', { id: d.id })); toast('Đã xóa'); manHanhChinh(); }; });
  }

  // ---------- Phần chung của hộp sửa: trạng thái, gửi, kết quả, scan ----------
  function oTrangThai(d) {
    return '<div class="form-grid">' + o('trang_thai', 'Trạng thái', { select: R.trang_thai, v: d ? d.trang_thai : 'Nháp' }) + o('ngay_gui', 'Ngày gửi', { type: 'date', v: d ? d.ngay_gui : '' }) +
      o('cach_gui', 'Cách gửi', { select: [['', '—']].concat(R.cach_gui.map(x => [x, x])), v: d ? d.cach_gui : '' }) + o('ket_qua', 'Kết quả / ghi chú', { v: d ? d.ket_qua : '', ph: 'VD: BGH đã duyệt ngày …; P.QT đang thực hiện' }) + '</div>' +
      '<label class="f"><span>Bản scan đã ký (PDF / ảnh)' + (d && d.scan ? ' – đang có: ' + esc(d.scan.ten) : '') + '</span><input type="file" name="scan" accept=".pdf,image/*"></label>' +
      (d && d.scan ? '<label class="check"><input type="checkbox" name="bo_scan"> Bỏ bản scan đang có</label>' : '');
  }
  const datList = (id) => '<datalist id="' + id + '">' + R.nhom.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>';
  const vbChung = (f, d, loai) => ({ id: d && d.id ? d.id : '', loai, nhom: f.nhom.value.trim(), ten: f.ten.value.trim(), so: f.so.value.trim(), ngay: f.ngay.value,
    trang_thai: f.trang_thai.value, ngay_gui: f.ngay_gui.value, cach_gui: f.cach_gui.value, ket_qua: f.ket_qua.value.trim() });

  // ---------- Hộp soạn / sửa tờ trình ----------
  function hopToTrinh(d, nhanBan) {
    const n = nd(d), o3Co = R.o3.indexOf(n.o3) >= 0;
    moHop('<h2>' + (nhanBan ? 'Tờ trình mới (nhân bản từ ' + esc(d.ten) + ')' : d ? 'Sửa tờ trình – ' + esc(d.id) : 'Soạn tờ trình') + '</h2><form id="f-tt">' +
      '<p class="note" style="margin-top:-6px">Mẫu "Phiếu đề nghị giải quyết công việc" (TCHC – mẫu số 23). Bấm <b>👁 Xem / In</b> để xem đúng trang in trước khi lưu.</p><div class="form-grid">' +
      o('ten', 'Vấn đề trình', { v: d ? d.ten : '', req: 1, full: 1, ph: 'VD: Thay mới máy lạnh phòng F05.01' }) +
      o('nhom', 'Nhóm', { v: d ? d.nhom : '', ph: 'VD: Máy lạnh, Sửa chữa…', extra: ' list="dl-nhom-hc"' }) + o('ngay', 'Ngày tờ trình', { type: 'date', v: d ? d.ngay : homNay(), help: 'Để trống: in "……, ngày…… tháng……" để ghi tay' }) +
      o('kinh_gui', 'Kính gửi', { v: n.kinh_gui }) + o('don_vi', 'Đơn vị đề nghị', { v: n.don_vi }) +
      o('kem_theo', 'Các văn bản kèm theo', { v: n.kem_theo, full: 1, ph: '(nếu có) VD: Báo giá, danh mục thiết bị' }) + '</div>' +
      '<label class="f"><span>Tóm tắt nội dung và đề nghị <em>*</em></span><textarea name="tom_tat" rows="12" style="font-family:\'Times New Roman\',serif;font-size:15px;line-height:1.45">' + esc(n.tom_tat || '') + '</textarea>' +
      '<span class="note">Mỗi dòng là một đoạn (tự thụt đầu dòng). Chữ đậm: đặt giữa hai cặp dấu sao, VD <b>**Kính gửi: Thầy Hiệu trưởng**</b>.</span></label><div class="form-grid">' +
      o('nguoi_de_nghi', 'Người đề nghị', { v: n.nguoi_de_nghi }) + o('truong_don_vi', 'Trưởng đơn vị', { v: n.truong_don_vi }) +
      o('o3_chon', 'Ô 3 – ý kiến', { select: R.o3.map(x => [x, x]).concat([['__khac', 'Khác (tự ghi)…']]), v: o3Co ? n.o3 : '__khac' }) +
      o('o3_khac', 'Ô 3 – tự ghi', { v: o3Co ? '' : n.o3, ph: 'VD: Ý kiến của Phòng Quản trị' }) + o('o3_ten', 'Ô 3 – tên người ký (nếu biết)', { v: n.o3_ten }) +
      o('o4', 'Ô 4', { v: n.o4 || R.o4 }) + o('o4_ten', 'Ô 4 – tên người ký (nếu biết)', { v: n.o4_ten, ph: 'VD: PGS.TS. Phan Hồng Hải' }) + o('so', 'Số văn bản (nếu có)', { v: d ? d.so : '' }) + '</div>' +
      '<h3 style="margin:14px 0 4px">Theo dõi</h3>' + oTrangThai(d && d.id ? d : null) +
      (d && d.tep && !nhanBan ? '<p class="note">File Word gốc (đã nhập): <b>' + esc(d.tep.ten) + '</b> – <label class="check" style="display:inline"><input type="checkbox" name="bo_tep"> bỏ file gốc</label></p>' : '') +
      datList('dl-nhom-hc') + '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button type="button" class="btn o" id="b-xem-tt">👁 Xem / In</button><button class="btn">Lưu</button></div></form>',
    (h) => { h.parentNode.style.maxWidth = '900px'; });
    const f = $('f-tt'), o3 = () => { f.o3_khac.closest('label').style.display = f.o3_chon.value === '__khac' ? '' : 'none'; };
    f.o3_chon.onchange = o3; o3();
    const docForm = () => ({ vb: Object.assign(vbChung(f, nhanBan ? null : d, 'Tờ trình'), { noi_dung: {
      kinh_gui: f.kinh_gui.value.trim(), don_vi: f.don_vi.value.trim(), kem_theo: f.kem_theo.value.trim(), tom_tat: f.tom_tat.value.replace(/\s+$/, ''),
      nguoi_de_nghi: f.nguoi_de_nghi.value.trim(), truong_don_vi: f.truong_don_vi.value.trim(), o3: f.o3_chon.value === '__khac' ? f.o3_khac.value.trim() : f.o3_chon.value,
      o3_ten: f.o3_ten.value.trim(), o4: f.o4.value.trim(), o4_ten: f.o4_ten.value.trim(), noi_lap: n.noi_lap || '' } }) });
    $('b-xem-tt').onclick = () => { const x = docForm().vb; xemToTrinh(x); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = docForm(); if (!dongND(b.vb.noi_dung.tom_tat).length) return toast('Nhập tóm tắt nội dung và đề nghị', true);
      const sc = f.scan.files[0];
      const r = await chay(e.submitter, async () => api('hc_luu', Object.assign(b, { scan: sc ? await docTep(sc) : null, bo_scan: !!(f.bo_scan && f.bo_scan.checked), bo_tep: !!(f.bo_tep && f.bo_tep.checked) })));
      dongHop(); toast('Đã lưu ' + r.id); L.tab = 'Tờ trình'; manHanhChinh();
    };
  }

  // ---------- Hộp tải / sửa biên bản, văn bản khác ----------
  function hopVanBan(d) {
    const loai = d ? d.loai : (L.tab === 'Tờ trình' ? 'Biên bản' : L.tab);
    moHop('<h2>' + (d ? 'Sửa – ' + esc(d.ten) : 'Tải văn bản lên') + '</h2><form id="f-vb"><div class="form-grid">' +
      o('ten', 'Tên văn bản', { v: d ? d.ten : '', req: 1, full: 1, ph: 'Để trống: lấy theo tên tệp' }) +
      o('loai', 'Mục', { select: R.loai.filter(x => x !== 'Tờ trình').map(x => [x, x]), v: loai }) + o('nhom', 'Nhóm', { v: d ? d.nhom : '', extra: ' list="dl-nhom-hc"' }) +
      o('ngay', 'Ngày văn bản', { type: 'date', v: d ? d.ngay : homNay() }) + o('so', 'Số văn bản (nếu có)', { v: d ? d.so : '' }) + '</div>' +
      '<label class="f"><span>' + (d ? 'Thay bằng bản mới (để trống nếu giữ bản hiện tại: ' + esc(d.tep ? d.tep.ten : '') + ')' : 'Tệp văn bản <em>*</em>') + '</span><input type="file" name="tep"' + (d ? '' : ' required') + '>' +
      '<span class="note">Word, Excel, PDF, ảnh… ≤ 15 MB. Sửa nội dung: tải về, sửa bằng Word rồi tải lên lại ở đây – bản cũ vẫn giữ để xem lại.</span></label>' +
      '<h3 style="margin:14px 0 4px">Theo dõi</h3>' + oTrangThai(d) +
      (d && d.lich_su.length ? '<div class="card" style="margin-top:8px"><b>Bản cũ (' + d.lich_su.length + ')</b>' + d.lich_su.map(x => '<div class="btns" style="justify-content:space-between"><span class="note">' + ngayVN(x.tg) + ' · ' + esc(x.nguoi || '') + '</span>' +
        (x.tep ? '<button type="button" class="btn o sm" data-tai-cu="' + esc(x.tep.id) + '">⬇ ' + esc(x.tep.ten) + '</button>' : '<span class="note">tệp đã xóa</span>') + '</div>').join('') + '</div>' : '') +
      datList('dl-nhom-hc') + '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">' + (d ? 'Lưu' : 'Tải lên') + '</button></div></form>');
    const f = $('f-vb');
    if (!d) { f.ten.required = false; f.tep.onchange = () => { if (!f.ten.value.trim() && f.tep.files[0]) f.ten.value = f.tep.files[0].name.replace(/\.[^.]+$/, ''); }; }
    f.querySelectorAll('[data-tai-cu]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, async () => { const t = await layTep(b.dataset.taiCu); luuBlob(t.blob, t.ten); }); });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const t = f.tep.files[0], sc = f.scan.files[0], vb = vbChung(f, d, f.loai.value);
      if (!vb.ten && t) vb.ten = t.name.replace(/\.[^.]+$/, '');
      const r = await chay(e.submitter, async () => api('hc_luu', { vb, tep: t ? await docTep(t) : null, scan: sc ? await docTep(sc) : null, bo_scan: !!(f.bo_scan && f.bo_scan.checked) }));
      dongHop(); toast('Đã lưu ' + r.id); L.tab = r.loai; manHanhChinh();
    };
  }

  // ---------- Xem / in tờ trình (trang Letter như bản Word) ----------
  function htmlToTrinh(vb) {
    const n = nd(vb), doan = dongND(n.tom_tat).map(l => '<p class="nd">' + htmlDam(l) + '</p>').join('');
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(tenTep(vb.ten)) + '</title><style>' +
      '@page{size:letter;margin:12mm 15mm 8mm 25mm}*{box-sizing:border-box}html{background:#E7EAF1}body{font-family:"Times New Roman",Times,serif;font-size:14pt;color:#000;margin:0}' +
      '.trang{background:#fff;width:216mm;min-height:279mm;margin:16px auto;padding:12mm 15mm 8mm 25mm;box-shadow:0 4px 18px rgba(0,0,0,.18);position:relative}' +
      '@media print{html{background:#fff}.trang{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}' +
      '.dau{display:flex;justify-content:space-between;text-align:center;font-weight:bold;font-size:13pt;line-height:1.25}.dau>div:first-child{width:45%}.dau>div:last-child{width:55%}' +
      '.gach{width:38%;margin:2px auto 0;border-top:1px solid #000}.mau{position:absolute;right:15mm;top:4mm;font-weight:bold;font-size:12pt}@media print{.mau{right:0;top:-8mm}}' +
      '.ngay{text-align:right;font-style:italic;font-size:13pt;margin:14px 0 18px;padding-right:8mm}h1{text-align:center;font-size:14pt;margin:10px 0 10px}' +
      '.kg{text-align:center;font-weight:bold;margin:0 0 12px}ul{margin:0 0 6px 30px;padding:0;line-height:1.5}' +
      'table{width:100%;border-collapse:collapse}td{border:1px solid #000;vertical-align:top;padding:4px 8px}td.k{text-align:center;font-weight:bold}' +
      '.nd{margin:3px 4px;text-indent:1cm;text-align:justify;line-height:1.3;font-size:13pt}.gc{font-style:italic;font-size:12pt;margin-top:6px;line-height:1.4}' +
      '</style></head><body><div class="trang"><div class="mau">TCHC – mẫu số 23</div>' +
      '<div class="dau"><div>BỘ CÔNG THƯƠNG<br>TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP<br>THÀNH PHỐ HỒ CHÍ MINH<div class="gach"></div></div><div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>Độc lập - Tự do - Hạnh phúc<div class="gach" style="width:52%"></div></div></div>' +
      '<div class="ngay">' + esc(dongNgay(n, vb.ngay)) + '</div><h1>PHIẾU ĐỀ NGHỊ GIẢI QUYẾT CÔNG VIỆC</h1><div class="kg">Kính gửi: ' + esc(n.kinh_gui || '') + '</div>' +
      '<ul><li>Đơn vị đề nghị: ' + esc(n.don_vi || '') + '</li><li>Vấn đề trình: ' + esc(vb.ten || '') + '</li><li>Các văn bản kèm theo: ' + esc(n.kem_theo || '(nếu có)') + '</li></ul>' +
      '<table><tr><td colspan="2"><b>1. Tóm tắt nội dung và đề nghị:</b><div style="height:6px"></div>' + doan + '<div style="height:14px"></div></td></tr>' +
      '<tr><td colspan="2" style="border-bottom:0"><b>2. Họ tên và chữ ký:</b></td></tr>' +
      '<tr><td class="k" style="border-top:0;border-right:0;width:47.5%">Người đề nghị<div style="height:88px"></div>' + esc(n.nguoi_de_nghi || '') + '<div style="height:8px"></div></td>' +
      '<td class="k" style="border-top:0;border-left:0">Trưởng đơn vị<div style="height:88px"></div>' + esc(n.truong_don_vi || '') + '<div style="height:8px"></div></td></tr>' +
      '<tr><td class="k" style="height:150px">3. ' + esc(n.o3 || '') + '<div style="height:96px"></div>' + esc(n.o3_ten || '') + '</td><td class="k">4. ' + esc(n.o4 || '') + '<div style="height:96px"></div>' + esc(n.o4_ten || '') + '</td></tr></table>' +
      '<div class="gc"><u>Ghi chú</u>: - Văn bản gửi trực tiếp đến:………………………ngày …..tháng….năm………<br><span style="padding-left:62px">- Văn bản gửi qua văn thư:…………………… …ngày ….tháng…..năm………</span></div></div></body></html>';
  }
  function khungXem(tieuDe, nut) {
    const cu = document.getElementById('xem-in'); if (cu) cu.remove();
    const d = document.createElement('div'); d.id = 'xem-in';
    d.innerHTML = '<div class="xem-in-thanh"><b>' + esc(tieuDe) + '</b><span style="flex:1"></span>' + nut + '<button class="btn o sm" data-x="dong">Đóng</button></div><iframe title="Xem trước"></iframe>';
    document.body.appendChild(d);
    const dong = () => { d.remove(); document.removeEventListener('keydown', phim); }, phim = (e) => { if (e.key === 'Escape') dong(); };
    d.querySelector('[data-x=dong]').onclick = dong; document.addEventListener('keydown', phim);
    return d;
  }
  function xemToTrinh(vb) {
    const d = khungXem('Tờ trình – ' + (vb.ten || ''), '<button class="btn sm" data-x="in">🖨 In</button><button class="btn o sm" data-x="word">⬇ Tải Word</button>'), f = d.querySelector('iframe');
    f.srcdoc = htmlToTrinh(vb);
    d.querySelector('[data-x=in]').onclick = () => f.contentWindow.print();
    d.querySelector('[data-x=word]').onclick = (e) => chay(e.currentTarget, () => taiWord(vb));
  }

  // ---------- Tải Word: điền khung mẫu 23 ----------
  const xe = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  async function dungWord(vb) {
    const JSZip = await napZip(), res = await fetch(MAU_TT, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Không tải được khung mẫu tờ trình');
    const zip = await JSZip.loadAsync(await res.arrayBuffer()), n = nd(vb);
    let x = await zip.file('word/document.xml').async('string');
    const gt = { NGAY: dongNgay(n, vb.ngay), KINH_GUI: n.kinh_gui, DON_VI: n.don_vi, VAN_DE: vb.ten, KEM_THEO: n.kem_theo || '(nếu có)', NGUOI_DN: n.nguoi_de_nghi, TRUONG_DV: n.truong_don_vi,
      O3: n.o3, O3_TEN: n.o3_ten, O4: n.o4, O4_TEN: n.o4_ten };
    Object.keys(gt).forEach(k => { x = x.split('{{' + k + '}}').join(xe(gt[k])); });
    const m = /<w:p[ >](?:(?!<w:p[ >])[\s\S])*?\{\{NOI_DUNG\}\}[\s\S]*?<\/w:p>/.exec(x);
    if (!m) throw new Error('Khung mẫu tờ trình thiếu ô nội dung');
    const p = m[0], i = p.indexOf('<w:r>'), dau = p.slice(0, i), rPr = /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(p.slice(i))[0], rPrDam = rPr.replace('</w:rPr>', '<w:b/><w:bCs/></w:rPr>');
    const doan = dongND(n.tom_tat).map(l => dau + doanDam(l).map(s => '<w:r>' + (s.b ? rPrDam : rPr) + '<w:t xml:space="preserve">' + xe(s.t) + '</w:t></w:r>').join('') + '</w:p>').join('');
    x = x.slice(0, m.index) + (doan || dau + '</w:p>') + x.slice(m.index + p.length);
    zip.file('word/document.xml', x);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  async function taiWord(vb) { luuBlob(await dungWord(vb), tenTep(vb.ten) + '.docx'); }

  // ---------- Xem tệp: PDF, ảnh (khung), Word (docx-preview); loại khác tải về ----------
  async function xemTep(id) {
    const t = await layTep(id), ext = (/\.([a-z0-9]+)$/i.exec(t.ten) || [])[1] || '';
    if (/^(pdf|png|jpe?g|gif|webp)$/i.test(ext) || /^(application\/pdf|image\/)/.test(t.mime)) {
      const blob = /pdf/i.test(ext) ? new Blob([t.blob], { type: 'application/pdf' }) : t.blob, url = URL.createObjectURL(blob);
      const d = khungXem(t.ten, '<a class="btn sm" href="' + url + '" target="_blank" rel="noopener">↗ Mở tab mới để in</a><button class="btn o sm" data-x="tai">⬇ Tải về</button>');
      d.querySelector('iframe').src = url; d.querySelector('[data-x=tai]').onclick = () => luuBlob(t.blob, t.ten);
      return;
    }
    if (/^docx$/i.test(ext)) {
      await napZip(); const docx = await napJs(DOCX_PREVIEW, 'docx');
      const d = khungXem(t.ten, '<button class="btn sm" data-x="in">🖨 In</button><button class="btn o sm" data-x="tai">⬇ Tải về</button>'), f = d.querySelector('iframe');
      f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#E7EAF1}@media print{body{background:#fff}.docx-wrapper{background:#fff!important;padding:0!important}.docx-wrapper>section.docx{box-shadow:none!important;margin:0!important}}</style></head><body></body></html>';
      await new Promise(ok => { f.onload = ok; });
      await docx.renderAsync(t.blob, f.contentDocument.body, f.contentDocument.head, { inWrapper: true, ignoreLastRenderedPageBreak: true, breakPages: true });
      d.querySelector('[data-x=in]').onclick = () => f.contentWindow.print(); d.querySelector('[data-x=tai]').onclick = () => luuBlob(t.blob, t.ten);
      return;
    }
    luuBlob(t.blob, t.ten); toast('Loại tệp này không xem trước được trên web – đã tải về máy');
  }

  // ---------- Đọc file Word mẫu 23 (nhập tờ trình cũ) ----------
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const conW = (el, ten) => Array.from(el.childNodes).filter(c => c.namespaceURI === W && c.localName === ten);
  function chuDoan(p, md) { // chữ của một đoạn; md: **đậm**
    let s = '';
    Array.from(p.getElementsByTagNameNS(W, 'r')).forEach(r => {
      let t = ''; Array.from(r.childNodes).forEach(c => { if (c.namespaceURI !== W) return; if (c.localName === 't') t += c.textContent; else if (c.localName === 'tab') t += '\t'; else if (c.localName === 'br') t += ' '; });
      if (!t) return;
      const rp = conW(r, 'rPr')[0], b = rp && conW(rp, 'b')[0], dam = !!b && !/^(0|false)$/.test(b.getAttributeNS(W, 'val') || '');
      s += md && dam && t.trim() ? t.replace(/^(\s*)(.*?)(\s*)$/, '$1**$2**$3') : t;
    });
    return md ? s.replace(/\*\*(\s*)\*\*/g, '$1') : s;
  }
  function ancestor(el, ten) { for (let x = el.parentNode; x; x = x.parentNode) if (x.namespaceURI === W && x.localName === ten) return x; return null; }
  async function docToTrinh(buf) {
    const JSZip = await napZip(), zip = await JSZip.loadAsync(buf), f = zip.file('word/document.xml'); if (!f) return null;
    const xml = new DOMParser().parseFromString(await f.async('string'), 'application/xml');
    const ps = Array.from(xml.getElementsByTagNameNS(W, 'p')).filter(p => !ancestor(p, 'txbxContent')).map((p, i) => ({ i, p, t: chuDoan(p).replace(/\s+/g, ' ').trim(), tc: ancestor(p, 'tc') }));
    const iTD = ps.findIndex(x => /PHIẾU ĐỀ NGHỊ GIẢI QUYẾT CÔNG VIỆC/i.test(x.t)); if (iTD < 0) return null;
    const sau = (re, tu) => { for (let i = tu || iTD; i < ps.length; i++) { const m = re.exec(ps[i].t); if (m) return { i, v: m[1].trim() }; } return null; };
    const n = {}, kg = sau(/^Kính gửi\s*:\s*(.*)$/i), dv = sau(/Đơn vị đề nghị\s*:\s*(.*)$/i), vd = sau(/Vấn đề trình\s*:\s*(.*)$/i), kt = sau(/Các văn bản kèm theo\s*:\s*(.*)$/i);
    n.kinh_gui = kg ? kg.v : ''; n.don_vi = dv ? dv.v : ''; n.kem_theo = kt ? kt.v.replace(/^\(?nếu có\)?\s*:?\s*/i, '') : '';
    const tom = sau(/Tóm tắt nội dung(.*)/i), ky = tom && sau(/^2\.?\s*Họ tên(.*)/i, tom.i + 1);
    if (tom) n.tom_tat = ps.slice(tom.i + 1, ky ? ky.i : ps.length).map(x => chuDoan(x.p, true).replace(/\s+/g, ' ').trim()).filter(x => x && x !== '****').join('\n');
    const cuoi = (tc, tu) => { const l = ps.filter((x, i) => i > tu && x.tc === tc && x.t); return l.length ? l[l.length - 1] : null; };
    const tach = (p) => chuDoan(p).trim().split(/\t+|\s{3,}/).map(s => s.trim()).filter(Boolean);
    const dn = sau(/(Người đề nghị.*)/i, ky ? ky.i : iTD);
    if (dn) { const c = cuoi(ps[dn.i].tc, dn.i); const t = c && c.i !== dn.i ? tach(c.p) : []; n.nguoi_de_nghi = t[0] || ''; n.truong_don_vi = t[1] || ''; }
    const o3 = sau(/^3\.\s*(.*)$/, dn ? dn.i + 1 : iTD), o4 = sau(/4\.\s*(.*)$/, o3 ? o3.i : iTD);
    if (o3) { const hai = o3.v.split(/\s{3,}4\.\s*/); n.o3 = hai[0].trim(); if (hai[1]) n.o4 = hai[1].trim(); }
    if (o4 && !n.o4) n.o4 = o4.v.replace(/^4\.\s*/, '').trim();
    if (o3) {
      const tc3 = ps[o3.i].tc, tc4 = o4 ? ps[o4.i].tc : null;
      if (tc4 && tc4 !== tc3) { const a = cuoi(tc3, o3.i), b = cuoi(tc4, o4.i); n.o3_ten = a && a.i !== o3.i ? a.t : ''; n.o4_ten = b && b.i !== o4.i ? b.t : ''; }
      else { const a = cuoi(tc3, o3.i); if (a && a.i !== o3.i) { const raw = chuDoan(a.p), t = tach(a.p); if (t.length > 1) { n.o3_ten = t[0]; n.o4_ten = t[1]; } else if (/^\s{15,}/.test(raw)) n.o4_ten = t[0] || ''; else n.o3_ten = t[0] || ''; } }
    }
    let ngay = '';
    for (let i = 0; i < iTD; i++) { const m = /ngày\s*(\d{1,2})\D{0,12}tháng\s*(\d{1,2})\D{0,12}năm\s*(\d{4})/i.exec(ps[i].t); if (m) { ngay = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); break; } }
    Object.keys(n).forEach(k => { if (typeof n[k] === 'string') n[k] = n[k].replace(/^[.…\s]+$/, ''); });
    return { van_de: vd ? vd.v : '', ngay, noi_dung: n };
  }
  async function laBienBan(buf) {
    try { const JSZip = await napZip(), zip = await JSZip.loadAsync(buf), f = zip.file('word/document.xml'); if (!f) return false;
      return /BIÊN BẢN/i.test((await f.async('string')).replace(/<[^>]+>/g, '').slice(0, 3000)); } catch (e) { return false; }
  }

  // ---------- Nhập nhiều file / cả thư mục ----------
  function hopNhap() {
    moHop('<h2>Nhập file / thư mục văn bản</h2><form id="f-nhap-hc">' +
      '<p class="note" style="margin-top:-6px">Chọn nhiều file hoặc cả thư mục (VD thư mục TO TRINH). File Word theo mẫu "Phiếu đề nghị giải quyết công việc" → <b>Tờ trình</b> (web tự đọc các ô, giữ file gốc); ' +
      'file có chữ "BIÊN BẢN" → <b>Biên bản</b>; còn lại → <b>Văn bản khác</b>. Thư mục con thành <b>nhóm</b>. Bỏ qua file tạm của Word (~$…, .tmp) và file đã có (trùng tên trong cùng nhóm).</p>' +
      '<div class="btns" style="margin:8px 0"><label class="btn o sm" style="cursor:pointer">📄 Chọn file<input type="file" id="nh-file" multiple hidden></label>' +
      '<label class="btn o sm" style="cursor:pointer">📁 Chọn cả thư mục<input type="file" id="nh-tm" webkitdirectory multiple hidden></label></div><div class="form-grid">' +
      o('nhom', 'Nhóm cho file nằm ngoài thư mục con', { v: '', extra: ' list="dl-nhom-hc"', ph: 'Để trống = không nhóm' }) +
      o('trang_thai', 'Trạng thái gán cho văn bản nhập', { select: R.trang_thai, v: 'Đã gửi' }) + '</div>' +
      '<div id="nh-ds" class="note">Chưa chọn file.</div>' + datList('dl-nhom-hc') +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Đóng</button><button class="btn" id="nh-ok" disabled>Tải lên</button></div></form>', (h) => { h.parentNode.style.maxWidth = '900px'; });
    const f = $('f-nhap-hc'); let ds = [];
    const daCo = new Set(R.ds.filter(d => d.tep).map(d => (d.nhom || '') + '|' + d.tep.ten));
    async function chon(files) {
      $('nh-ds').innerHTML = 'Đang đọc ' + files.length + ' file…'; ds = [];
      for (const file of files) {
        const duong = (file.webkitRelativePath || file.name).split('/'), ten = duong[duong.length - 1];
        const nhomTM = duong.length > 2 ? duong.slice(1, -1).join(' / ') : '';
        const x = { file, ten, nhomTM, loai: '', ly_do: '' };
        if (BO_QUA.test(ten)) continue;
        if (file.size > TOI_DA) x.ly_do = 'lớn hơn 15 MB';
        else if (/\.docx$/i.test(ten)) {
          try { const buf = await file.arrayBuffer(), tt = await docToTrinh(buf); if (tt) { x.loai = 'Tờ trình'; x.tt = tt; } else x.loai = await laBienBan(buf) ? 'Biên bản' : 'Văn bản khác'; }
          catch (e) { x.loai = 'Văn bản khác'; }
        } else x.loai = /BIÊN BẢN|BIEN BAN|biên bản/i.test(ten) ? 'Biên bản' : 'Văn bản khác';
        ds.push(x);
      }
      ve();
    }
    const nhomCua = (x) => x.nhomTM || f.nhom.value.trim();
    function ve() {
      ds.forEach(x => { if (!x.ly_do || x.ly_do === 'đã có') x.ly_do = daCo.has(nhomCua(x) + '|' + x.ten) ? 'đã có' : ''; });
      const tai = ds.filter(x => !x.ly_do), dem = (l) => tai.filter(x => x.loai === l).length;
      $('nh-ds').innerHTML = !ds.length ? 'Không có file phù hợp.' : '<p><b>' + tai.length + '</b> file sẽ tải lên: ' + R.loai.map(l => l + ' ' + dem(l)).join(' · ') + (ds.length > tai.length ? ' · bỏ qua ' + (ds.length - tai.length) : '') + '</p>' +
        '<div class="tbl-wrap" style="max-height:340px;overflow:auto"><table><thead><tr><th>File</th><th>Nhóm</th><th>Mục</th><th>Đọc được</th></tr></thead><tbody>' + ds.map(x => '<tr' + (x.ly_do ? ' style="opacity:.5"' : '') + '><td>' + esc(x.ten) + '</td><td>' + esc(nhomCua(x)) + '</td><td>' +
          (x.ly_do ? 'Bỏ qua – ' + esc(x.ly_do) : esc(x.loai)) + '</td><td class="note">' + (x.tt ? esc((x.tt.van_de || '(không có "Vấn đề trình" – lấy tên file)') + (x.tt.ngay ? ' · ' + ngayVN(x.tt.ngay) : '')) : '') + '</td></tr>').join('') + '</tbody></table></div>';
      $('nh-ok').disabled = !tai.length;
    }
    $('nh-file').onchange = (e) => chon(Array.from(e.target.files));
    $('nh-tm').onchange = (e) => chon(Array.from(e.target.files));
    f.nhom.oninput = () => { if (ds.length) ve(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const tai = ds.filter(x => !x.ly_do), nut = $('nh-ok'), loi = []; let xong = 0;
      nut.disabled = true;
      for (const x of tai) {
        nut.textContent = 'Đang tải ' + (xong + loi.length + 1) + ' / ' + tai.length + '…';
        const ngayFile = new Date(x.file.lastModified || Date.now()), ngayF = ngayFile.getFullYear() + '-' + ('0' + (ngayFile.getMonth() + 1)).slice(-2) + '-' + ('0' + ngayFile.getDate()).slice(-2);
        const vb = { loai: x.loai, nhom: nhomCua(x), ten: (x.tt && x.tt.van_de) || x.ten.replace(/\.[^.]+$/, ''), ngay: (x.tt && x.tt.ngay) || ngayF, trang_thai: f.trang_thai.value, noi_dung: x.tt ? x.tt.noi_dung : null };
        try { await api('hc_luu', { vb, tep: await docTep(x.file) }); xong++; daCo.add(vb.nhom + '|' + x.ten); } catch (err) { loi.push(x.ten + ': ' + err.message); }
      }
      nut.textContent = 'Tải lên';
      dongHop(); toast('Đã nhập ' + xong + ' văn bản' + (loi.length ? ' – lỗi ' + loi.length + ': ' + loi.slice(0, 3).join('; ') : ''), !!loi.length);
      manHanhChinh();
    };
  }

  Q.HANH_CHINH = { docToTrinh, dungWord, htmlToTrinh }; // dùng cho kiểm thử
  Object.assign(Q.TUYEN, { 'hanh-chinh': manHanhChinh });
})();
