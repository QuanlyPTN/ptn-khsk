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
  const TT = 'to-trinh'; // mã mục con Tờ trình (kiểu soạn mẫu 23); mục con khác: kiểu lưu tệp
  const mucDs = () => R.muc.filter(m => !m.an), tenMuc = (id) => (R.muc.find(m => m.id === id) || {}).ten || 'Văn bản', laTT = (d) => d.loai === TT;
  const mucTep = () => mucDs().filter(m => m.kieu !== 'to_trinh');
  const MAU_TAG = { 'Nháp': 't-gray', 'Đã gửi': 't-info', 'Đã duyệt': 't-ok', 'Không duyệt': 't-bad' };
  const BO_QUA = /^(~\$|~WRL|\.)|\.tmp$|^Thumbs\.db$|^desktop\.ini$/i;
  let R = null; const CHON = new Set(); // văn bản đang chọn (xóa / đổi nhóm nhiều) // dữ liệu lần tải gần nhất (hc_ds)
  const L = { tab: TT, q: '', nhom: '', nam: '', tt: '' }; // bộ lọc đang chọn (giữ khi quay lại trang)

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
  async function manHanhChinh(p) {
    const trangNd = trang('Thủ tục hành chánh', xl() ? '<button class="btn sm" id="b-soan-tt">+ Soạn tờ trình</button><button class="btn sm" id="b-tai-vb">+ Tải văn bản lên</button><button class="btn o sm" id="b-nhap-hc">⇪ Nhập file / thư mục</button>' +
      '<button class="btn o sm" id="b-mau-tt">⚙ Mẫu tờ trình</button><button class="btn o sm" id="b-muc-hc">⚙ Mục con</button>' : '');
    R = await api('hc_ds', {});
    if (p && p[1] && R.muc.some(m => m.id === decodeURIComponent(p[1]))) { const t = decodeURIComponent(p[1]); if (t !== L.tab) L.nhom = ''; L.tab = t; }
    if (!mucDs().some(m => m.id === L.tab)) L.tab = TT;
    const tt = L.tab === TT;
    const nam = Array.from(new Set(R.ds.map(d => String(d.ngay || d.tao || '').slice(0, 4)).filter(Boolean))).sort().reverse();
    trangNd.innerHTML = '<div class="btns" id="hc-tab" style="margin:0 0 8px">' + mucDs().map(m => '<button class="btn sm' + (L.tab === m.id ? '' : ' o') + '" data-tab="' + esc(m.id) + '">' + (m.kieu === 'to_trinh' ? '📝 ' : '📁 ') + esc(m.ten) +
        ' <span class="note">' + R.ds.filter(d => d.loai === m.id).length + '</span></button>').join('') + '</div>' +
      '<p class="note">' + (tt ? '<b>Tờ trình</b> soạn trên web theo mẫu "Phiếu đề nghị giải quyết công việc" (TCHC – mẫu số 23): chọn <b>loại tờ trình</b> rồi chỉ điền các ô cần thiết; in thẳng hoặc tải Word đúng mẫu; tờ trình mới giống tờ trình cũ thì bấm <b>Nhân bản</b> và đặt tên mới.'
        : '<b>' + esc(tenMuc(L.tab)) + '</b>: tải lên, xem, thay bản mới (giữ bản cũ).') + ' Trình ký xong bấm <b>🖊 Bản đã ký</b> để lưu ảnh / PDF. Thêm mục con (công văn, giấy đề nghị…) ở <b>⚙ Mục con</b>.</p>' +
      '<div class="tools"><input type="search" id="hc-q" placeholder="Tìm tên, nội dung, số văn bản…" value="' + esc(L.q) + '">' +
      '<select id="hc-nam"><option value="">Mọi năm</option>' + nam.map(x => '<option' + (x === L.nam ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
      '<select id="hc-tt"><option value="">Mọi trạng thái</option>' + R.trang_thai.map(x => '<option' + (x === L.tt ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div><div class="btns" id="hc-nhom" style="margin:8px 0 10px;flex-wrap:wrap"></div><div id="hc-kq"></div>';
    trangNd.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { L.nhom = ''; location.hash = '#/hanh-chinh/' + encodeURIComponent(b.dataset.tab); }; });
    const doc = () => { L.q = $('hc-q').value.trim(); L.nam = $('hc-nam').value; L.tt = $('hc-tt').value; veBang(); };
    $('hc-q').oninput = doc; ['hc-nam', 'hc-tt'].forEach(id => { $(id).onchange = doc; });
    veBang();
    if ($('b-soan-tt')) $('b-soan-tt').onclick = () => hopToTrinh(null);
    if ($('b-tai-vb')) $('b-tai-vb').onclick = () => hopVanBan(null);
    if ($('b-nhap-hc')) $('b-nhap-hc').onclick = hopNhap;
    if ($('b-mau-tt')) $('b-mau-tt').onclick = hopMau;
    if ($('b-muc-hc')) $('b-muc-hc').onclick = hopMucCon;
    ['b-soan-tt', 'b-mau-tt'].forEach(id => { if ($(id)) $(id).style.display = tt ? '' : 'none'; });
    if ($('b-tai-vb')) { $('b-tai-vb').style.display = tt ? 'none' : ''; $('b-tai-vb').textContent = '+ Tải lên – ' + tenMuc(L.tab); }
  }
  // chuyển tới mục con (giữ trang nếu đang ở đó)
  function denMuc(id) { const h = '#/hanh-chinh/' + encodeURIComponent(id); if (location.hash === h) manHanhChinh(['hanh-chinh', id]); else location.hash = h; }
  function loc() {
    const q = L.q.toLowerCase();
    return R.ds.filter(d => d.loai === L.tab && (!L.nhom || (L.nhom === '__trong' ? !d.nhom : d.nhom === L.nhom)) && (!L.tt || d.trang_thai === L.tt) && (!L.nam || String(d.ngay || d.tao || '').slice(0, 4) === L.nam) &&
      (!q || [d.id, d.ten, d.nhom, d.so, d.ket_qua, d.tep && d.tep.ten, d.noi_dung && d.noi_dung.tom_tat, d.noi_dung && d.noi_dung.kem_theo].join(' ').toLowerCase().indexOf(q) >= 0));
  }
  // mục con theo nhóm (nhóm chuẩn trước, rồi nhóm riêng); chỉ hiện nhóm có văn bản của mục đang xem
  function veNhom() {
    const ds = R.ds.filter(d => d.loai === L.tab), dem = (g) => ds.filter(d => (d.nhom || '') === g).length;
    const nh = R.nhom.filter(g => dem(g)).concat(dem('') ? [''] : []);
    if (L.nhom && nh.indexOf(L.nhom) < 0) L.nhom = '';
    $('hc-nhom').innerHTML = nh.length > 1 || L.nhom ? '<button class="btn sm' + (L.nhom ? ' o' : '') + '" data-nhom="__tat_ca">Tất cả <span class="note">' + ds.length + '</span></button>' +
      nh.map(g => '<button class="btn sm' + (L.nhom === (g || '__trong') ? '' : ' o') + '" data-nhom="' + esc(g || '__trong') + '">' + esc(g || 'Chưa phân nhóm') + ' <span class="note">' + dem(g) + '</span></button>').join('') : '';
    $('hc-nhom').querySelectorAll('[data-nhom]').forEach(b => { b.onclick = () => { L.nhom = b.dataset.nhom === '__tat_ca' ? '' : b.dataset.nhom; veBang(); }; });
  }
  function veBang() {
    veNhom();
    const ds = loc(), tt = L.tab === TT, nut = (t, nhan, k) => t ? '<button class="btn o sm" data-' + k + '="' + esc(t.id) + '" title="' + esc(t.ten) + ' (' + kb(t.kich_thuoc) + ')">' + nhan + '</button>' : '';
    const nutKy = (d) => d.dinh_kem.length || xl() ? '<button class="btn o sm" data-dk="' + esc(d.id) + '" title="Ảnh / PDF bản đã trình ký">🖊 Bản đã ký' + (d.dinh_kem.length ? ' (' + d.dinh_kem.length + ')' : '') + '</button>' : '';
    $('hc-kq').innerHTML = !ds.length ? '<div class="card empty">' + (R.ds.some(d => d.loai === L.tab) ? 'Không có văn bản khớp bộ lọc.' : 'Chưa có văn bản trong mục "' + esc(tenMuc(L.tab)) + '".' + (xl() ? (tt ? ' Bấm "+ Soạn tờ trình" hoặc "⇪ Nhập file / thư mục" để đưa các tờ trình Word cũ lên.' : ' Bấm "+ Tải văn bản lên".') : '')) + '</div>'
      : (xl() ? '<div id="hc-chon" class="card" style="display:none;margin:0 0 8px;padding:8px 12px"></div>' : '') + '<div class="tbl-wrap"><table><thead><tr>' + (xl() ? '<th style="width:28px"><input type="checkbox" id="hc-chon-het" title="Chọn tất cả văn bản đang hiện"></th>' : '') + '<th>Ngày</th><th>' + (tt ? 'Vấn đề trình' : 'Văn bản') + '</th><th>Trạng thái</th><th>Xem – tải</th><th></th></tr></thead><tbody>' + ds.map(d =>
        '<tr>' + (xl() ? '<td><input type="checkbox" data-chon="' + esc(d.id) + '"' + (CHON.has(d.id) ? ' checked' : '') + '></td>' : '') + '<td style="white-space:nowrap">' + (d.ngay ? ngayVN(d.ngay) : '<span class="note">' + ngayVN(d.tao) + '</span>') + '</td>' +
        '<td><b>' + esc(d.ten) + '</b>' + (d.nhom ? ' <span class="tag t-gray">' + esc(d.nhom) + '</span>' : '') + (d.so ? ' <span class="note">Số ' + esc(d.so) + '</span>' : '') +
        (tt && d.noi_dung && d.noi_dung.tom_tat ? '<div class="note" style="max-width:520px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(dongND(d.noi_dung.tom_tat).join(' · ').replace(/\*\*/g, '')) + '</div>' : '') +
        '<div class="note">' + esc(d.id) + ' · ' + esc(d.nguoi || '') + (tt && d.noi_dung && d.noi_dung.cach === 'muc' ? ' · ' + esc(tenMau(d.noi_dung.mau)) : '') + (d.lich_su.length ? ' · ' + d.lich_su.length + ' bản cũ' : '') + '</div></td>' +
        '<td><span class="tag ' + (MAU_TAG[d.trang_thai] || 't-gray') + '">' + esc(d.trang_thai) + '</span>' + (d.ngay_gui ? '<div class="note">gửi ' + ngayVN(d.ngay_gui) + (d.cach_gui ? ' · ' + esc(d.cach_gui) : '') + '</div>' : '') + (d.ket_qua ? '<div class="note">' + esc(d.ket_qua) + '</div>' : '') + '</td>' +
        '<td class="btns">' + (tt ? '<button class="btn o sm" data-xem-tt="' + esc(d.id) + '">👁 Xem / In</button><button class="btn o sm" data-word="' + esc(d.id) + '">⬇ Word</button>' + nut(d.tep, '📝 File gốc', 'tai')
          : nut(d.tep, '👁 Xem', 'xem') + nut(d.tep, '⬇ Tải', 'tai')) + nutKy(d) + '</td>' +
        '<td class="btns">' + (xl() ? '<button class="btn o sm" data-sua="' + esc(d.id) + '">' + (tt ? 'Sửa' : 'Sửa / thay bản mới') + '</button>' + (tt ? '<button class="btn o sm" data-nb="' + esc(d.id) + '" title="Copy thành tờ trình mới, đặt tên khác">📄 Nhân bản</button>' : '') +
          '<button class="btn red o sm" data-xoa="' + esc(d.id) + '">Xóa</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
    const tim = (id) => R.ds.find(d => d.id === id), k = $('hc-kq');
    ganChon(ds);
    k.querySelectorAll('[data-xem-tt]').forEach(b => { b.onclick = () => xemToTrinh(tim(b.dataset.xemTt)); });
    k.querySelectorAll('[data-word]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => taiWord(tim(b.dataset.word))); });
    k.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, async () => { const f = await layTep(b.dataset.tai); luuBlob(f.blob, f.ten); }); });
    k.querySelectorAll('[data-xem]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => xemTep(b.dataset.xem)); });
    k.querySelectorAll('[data-dk]').forEach(b => { b.onclick = () => hopDinhKem(tim(b.dataset.dk)); });
    k.querySelectorAll('[data-sua]').forEach(b => { b.onclick = () => { const d = tim(b.dataset.sua); laTT(d) ? hopToTrinh(d) : hopVanBan(d); }; });
    k.querySelectorAll('[data-nb]').forEach(b => { b.onclick = () => hopNhanBan(tim(b.dataset.nb)); });
    k.querySelectorAll('[data-xoa]').forEach(b => { b.onclick = async (e) => { const d = tim(b.dataset.xoa);
      if (!confirm('Xóa ' + tenMuc(d.loai).toLowerCase() + ' "' + d.ten + '" (kèm mọi tệp, bản đã ký và bản cũ)?')) return;
      await chay(e.target, () => api('hc_xoa', { id: d.id })); toast('Đã xóa'); manHanhChinh(); }; });
  }

  // ---------- Chọn nhiều: xóa hết / đổi nhóm ----------
  function ganChon(ds) {
    const k = $('hc-kq'), het = $('hc-chon-het'); if (!het) return;
    [...CHON].forEach(id => { if (!R.ds.some(d => d.id === id && d.loai === L.tab)) CHON.delete(id); });
    const thanh = () => {
      const n = CHON.size, b = $('hc-chon'); het.checked = ds.length > 0 && ds.every(d => CHON.has(d.id)); het.indeterminate = n > 0 && !het.checked;
      b.style.display = n ? '' : 'none';
      b.innerHTML = '<div class="btns" style="align-items:center"><b>Đã chọn ' + n + ' văn bản</b><span style="flex:1"></span><button class="btn o sm" id="hc-doi-nhom">Đổi nhóm…</button>' +
        '<button class="btn red sm" id="hc-xoa-chon">🗑 Xóa đã chọn</button><button class="btn o sm" id="hc-bo-chon">Bỏ chọn</button></div>';
      if (!n) return;
      $('hc-bo-chon').onclick = () => { CHON.clear(); veBang(); };
      $('hc-xoa-chon').onclick = async (e) => {
        if (!confirm('Xóa ' + n + ' văn bản đã chọn (kèm mọi tệp, bản đã ký, bản cũ)?\nKhông khôi phục được.')) return;
        if (n >= 20 && prompt('Gõ số ' + n + ' để xác nhận xóa ' + n + ' văn bản:') !== String(n)) return toast('Chưa xóa – số xác nhận không đúng', true);
        const r = await chay(e.currentTarget, () => api('hc_xoa_nhieu', { ids: [...CHON] })); CHON.clear(); toast('Đã xóa ' + r.xoa + ' văn bản'); manHanhChinh(['hanh-chinh', L.tab]); };
      $('hc-doi-nhom').onclick = () => {
        moHop('<h2>Đổi nhóm ' + n + ' văn bản</h2><form id="f-doi-nhom"><div class="form-grid">' + o('nhom', 'Nhóm mới', { v: '', full: 1, extra: ' list="dl-nhom-hc"', ph: 'Chọn hoặc gõ tên nhóm; để trống = không nhóm' }) + '</div>' + datList('dl-nhom-hc') +
          '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Đổi nhóm</button></div></form>');
        $('f-doi-nhom').onsubmit = async (e) => { e.preventDefault(); const nhom = e.target.nhom.value.trim();
          const r = await chay(e.submitter, () => api('hc_doi_nhom', { ids: [...CHON], nhom })); dongHop(); CHON.clear(); toast('Đã chuyển ' + r.doi + ' văn bản sang nhóm "' + (nhom || 'không nhóm') + '"'); manHanhChinh(['hanh-chinh', L.tab]); };
      };
    };
    k.querySelectorAll('[data-chon]').forEach(c => { c.onchange = () => { c.checked ? CHON.add(c.dataset.chon) : CHON.delete(c.dataset.chon); thanh(); }; });
    het.onchange = () => { ds.forEach(d => { het.checked ? CHON.add(d.id) : CHON.delete(d.id); }); k.querySelectorAll('[data-chon]').forEach(c => { c.checked = het.checked; }); thanh(); };
    thanh();
  }

  // ---------- Phần chung của hộp sửa: trạng thái, gửi, kết quả ----------
  function oTrangThai(d) {
    return '<div class="form-grid">' + o('trang_thai', 'Trạng thái', { select: R.trang_thai, v: d ? d.trang_thai : 'Nháp' }) + o('ngay_gui', 'Ngày gửi', { type: 'date', v: d ? d.ngay_gui : '' }) +
      o('cach_gui', 'Cách gửi', { select: [['', '—']].concat(R.cach_gui.map(x => [x, x])), v: d ? d.cach_gui : '' }) + o('ket_qua', 'Kết quả / ghi chú', { v: d ? d.ket_qua : '', ph: 'VD: BGH đã duyệt ngày …; P.QT đang thực hiện' }) + '</div>' +
      '<p class="note">Bản đã trình ký (ảnh / PDF, nhiều tệp): dùng nút <b>🖊 Bản đã ký</b> ở danh sách' + (d && d.dinh_kem && d.dinh_kem.length ? ' – đang có ' + d.dinh_kem.length + ' tệp' : '') + '.</p>';
  }
  const datList = (id) => '<datalist id="' + id + '">' + R.nhom.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>';
  const vbChung = (f, d, loai) => ({ id: d && d.id ? d.id : '', loai, nhom: f.nhom.value.trim(), ten: f.ten.value.trim(), so: f.so.value.trim(), ngay: f.ngay.value,
    trang_thai: f.trang_thai.value, ngay_gui: f.ngay_gui.value, cach_gui: f.cach_gui.value, ket_qua: f.ket_qua.value.trim() });

  // ---------- Soạn theo mục: mẫu theo loại tờ trình, chỗ trống {tên} / {tên|mặc định} ----------
  const MUC = [['dau', 'Dòng mở đầu in đậm', 'VD: Kính gửi: Thầy Hiệu trưởng (để trống nếu không cần)'], ['mo_dau', 'Câu dẫn', 'VD: Để đảm bảo an toàn cho các lớp học thực hành'],
    ['de_nghi', 'Câu đề nghị', '{đơn vị} kính trình Ban Giám hiệu phê duyệt chủ trương cho …'], ['chi_tiet', 'Nội dung chi tiết (mỗi dòng một ý, in thành gạch đầu dòng)', 'VD: Sửa chữa hoặc thay mới các quạt bị hỏng'],
    ['ly_do', 'Lý do', 'Tự thêm "Lý do:" ở đầu'], ['ket', 'Câu kết', ''], ['cam_on', 'Lời cảm ơn', '']];
  const RE_CHO = /\{([^{}|]+)(?:\|([^{}]*))?\}/g;
  const tenMau = (id) => { const m = R && R.mau.find(x => x.id === id); return m ? m.ten : 'Soạn theo mục'; };
  function choTrong(ds) { // các chỗ trống trong câu mẫu (trừ {đơn vị})
    const o = [];
    ds.forEach(t => String(t || '').replace(RE_CHO, (m, k, md) => { k = k.trim(); if (k === 'đơn vị') return m; const x = o.find(y => y.k === k); if (!x) o.push({ k, md: md || '' }); else if (!x.md && md) x.md = md; return m; }));
    return o;
  }
  const dien = (t, gt, dv, trong) => String(t || '').replace(RE_CHO, (m, k, md) => { k = k.trim(); if (k === 'đơn vị') return dv || ''; const v = gt[k]; return v != null && String(v).trim() ? String(v).trim() : (md || (trong ? '' : '…')); });
  // ghép các mục thành "Tóm tắt nội dung" (mỗi dòng một đoạn; **đậm**)
  function ghepTomTat(muc, gt, dv) {
    const d = (k) => dien(muc[k], gt, dv).replace(/[ \t]+/g, ' ').trim(), rong = (s) => !s || /^[…\s.]*$/.test(s), out = [];
    if (!rong(d('dau'))) out.push('**' + d('dau').replace(/\*\*/g, '') + '**');
    const ct = dien(muc.chi_tiet, gt, dv).split('\n').map(x => x.trim().replace(/^[-–•+]\s*/, '')).filter(x => !rong(x));
    let p = d('de_nghi').replace(/[\s.;:]+$/, ''); const md = d('mo_dau').replace(/[\s,.;:]+$/, '');
    if (!rong(md)) p = md + (p ? ', ' + p : '');
    if (!rong(p)) out.push(p + (ct.length ? ' với nội dung sau:' : '.'));
    ct.forEach(x => out.push('- ' + x));
    let ly = d('ly_do'); if (!rong(ly)) { if (!/^lý do/i.test(ly)) ly = 'Lý do: ' + ly; if (!/[.!?]$/.test(ly)) ly += '.'; out.push(ly); }
    if (!rong(d('ket'))) out.push(d('ket')); if (!rong(d('cam_on'))) out.push(d('cam_on'));
    return out.join('\n');
  }
  const mucMau = (m) => { const x = {}; MUC.forEach(([k]) => { x[k] = (m && m.muc && m.muc[k]) || ''; }); if (!x.ket) x.ket = R.mac_dinh.ket || ''; if (!x.cam_on) x.cam_on = R.mac_dinh.cam_on || ''; return x; };

  // ---------- Hộp soạn / sửa tờ trình ----------
  function hopToTrinh(d) {
    const n = nd(d), o3Co = R.o3.indexOf(n.o3) >= 0, mauDs = R.mau.filter(m => !m.an || (d && d.noi_dung && d.noi_dung.mau === m.id));
    const cach0 = d ? (d.noi_dung && d.noi_dung.cach === 'muc' ? 'muc' : 'tu_soan') : 'muc';
    const mau0 = cach0 === 'muc' ? ((d && d.noi_dung && d.noi_dung.mau) || (mauDs.find(m => m.id === 'chung') || mauDs[0] || {}).id || '') : '__tu_soan';
    moHop('<h2>' + (d && d.id ? 'Sửa tờ trình – ' + esc(d.id) : 'Soạn tờ trình') + '</h2><form id="f-tt">' +
      '<p class="note" style="margin-top:-6px">Mẫu "Phiếu đề nghị giải quyết công việc" (TCHC – mẫu số 23). Chọn <b>loại tờ trình</b> → điền các ô cần thiết; câu chữ từng mục để mặc định nếu không chỉnh. Bấm <b>👁 Xem / In</b> để xem đúng trang in.</p>' +
      '<div class="form-grid">' + o('mau', 'Loại tờ trình', { select: mauDs.map(m => [m.id, m.ten]).concat([['__tu_soan', '✍ Tự soạn toàn văn (không theo mục)']]), v: mau0, full: 1 }) +
      o('ten', 'Vấn đề trình', { v: d ? d.ten : '', req: 1, full: 1, ph: 'Tự điền theo loại tờ trình – sửa được' }) +
      o('nhom', 'Nhóm', { v: d ? d.nhom : '', ph: 'VD: Máy lạnh, Sửa chữa…', extra: ' list="dl-nhom-hc"' }) + o('ngay', 'Ngày tờ trình', { type: 'date', v: d ? d.ngay : homNay(), help: 'Để trống: in "……, ngày…… tháng……" để ghi tay' }) + '</div>' +
      '<div id="tt-muc"><div class="card" style="margin:8px 0;padding:12px 14px"><b>Thông tin cần điền</b><div class="form-grid" id="tt-cho" style="margin-top:6px"></div>' +
      '<label class="f"><span>' + MUC[3][1] + '</span><textarea name="mu_chi_tiet" rows="3" placeholder="' + esc(MUC[3][2]) + '"></textarea></label></div>' +
      '<details id="tt-cau"><summary style="cursor:pointer;font-weight:600">Câu chữ từng mục <span class="note">(để mặc định nếu không chỉnh; {tên} là chỗ cần điền)</span></summary><div class="form-grid" style="margin-top:6px">' +
      MUC.filter(([k]) => k !== 'chi_tiet').map(([k, nhan, ph]) => '<label class="f full"><span>' + nhan + '</span><textarea name="mu_' + k + '" rows="' + (k === 'de_nghi' || k === 'ly_do' ? 3 : 1) + '" placeholder="' + esc(ph) + '"></textarea></label>').join('') + '</div></details>' +
      '<div class="note" style="margin-top:8px">Nội dung sẽ in:</div><div id="tt-xem" style="white-space:pre-wrap;font-family:\'Times New Roman\',serif;font-size:15px;line-height:1.45;border:1px dashed var(--line);border-radius:8px;padding:8px 12px;background:#fafbfd"></div></div>' +
      '<div id="tt-tu"><label class="f"><span>Tóm tắt nội dung và đề nghị <em>*</em></span><textarea name="tom_tat" rows="12" style="font-family:\'Times New Roman\',serif;font-size:15px;line-height:1.45">' + esc(n.tom_tat || '') + '</textarea>' +
      '<span class="note">Mỗi dòng là một đoạn (tự thụt đầu dòng). Chữ đậm: đặt giữa hai cặp dấu sao, VD <b>**Kính gửi: Thầy Hiệu trưởng**</b>.</span></label></div>' +
      '<details style="margin-top:10px"' + (d ? '' : '') + '><summary style="cursor:pointer;font-weight:600">Kính gửi, đơn vị, văn bản kèm theo, người ký <span class="note">(mặc định theo đơn vị)</span></summary><div class="form-grid" style="margin-top:6px">' +
      o('kinh_gui', 'Kính gửi', { v: n.kinh_gui }) + o('don_vi', 'Đơn vị đề nghị', { v: n.don_vi }) +
      o('kem_theo', 'Các văn bản kèm theo', { v: n.kem_theo, full: 1, ph: '(nếu có) VD: Báo giá, danh mục thiết bị' }) +
      o('nguoi_de_nghi', 'Người đề nghị', { v: n.nguoi_de_nghi }) + o('truong_don_vi', 'Trưởng đơn vị', { v: n.truong_don_vi }) +
      o('o3_chon', 'Ô 3 – ý kiến', { select: R.o3.map(x => [x, x]).concat([['__khac', 'Khác (tự ghi)…']]), v: o3Co ? n.o3 : '__khac' }) +
      o('o3_khac', 'Ô 3 – tự ghi', { v: o3Co ? '' : n.o3, ph: 'VD: Ý kiến của Phòng Quản trị' }) + o('o3_ten', 'Ô 3 – tên người ký (nếu biết)', { v: n.o3_ten }) +
      o('o4', 'Ô 4', { v: n.o4 || R.o4 }) + o('o4_ten', 'Ô 4 – tên người ký (nếu biết)', { v: n.o4_ten, ph: 'VD: PGS.TS. Phan Hồng Hải' }) + o('so', 'Số văn bản (nếu có)', { v: d ? d.so : '' }) + '</div></details>' +
      '<h3 style="margin:14px 0 4px">Theo dõi</h3>' + oTrangThai(d && d.id ? d : null) +
      (d && d.id && d.tep ? '<p class="note">File Word gốc (đã nhập): <b>' + esc(d.tep.ten) + '</b> – <label class="check" style="display:inline"><input type="checkbox" name="bo_tep"> bỏ file gốc</label></p>' : '') +
      datList('dl-nhom-hc') + '<datalist id="dl-phong-th">' + (R.phong_th || []).map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button type="button" class="btn o" id="b-xem-tt">👁 Xem / In</button><button class="btn">Lưu</button></div></form>',
    (h) => { h.parentNode.style.maxWidth = '900px'; });
    const f = $('f-tt'), o3 = () => { f.o3_khac.closest('label').style.display = f.o3_chon.value === '__khac' ? '' : 'none'; };
    f.o3_chon.onchange = o3; o3();
    let gt = Object.assign({}, (d && d.noi_dung && d.noi_dung.gt) || {}), tenTuDong = !d || !d.ten;
    const mauHien = () => R.mau.find(m => m.id === f.mau.value);
    const mucForm = () => { const x = {}; MUC.forEach(([k]) => { x[k] = f['mu_' + k].value; }); return x; };
    const datMuc = (x) => MUC.forEach(([k]) => { f['mu_' + k].value = x[k] || ''; });
    function veCho() { // ô nhập cho từng chỗ trống (giữ giá trị đã nhập)
      const m = mauHien(), ds = choTrong([m ? m.van_de : ''].concat(MUC.map(([k]) => f['mu_' + k].value)));
      $('tt-cho').innerHTML = ds.length ? ds.map(c => '<label class="f"><span>' + esc(c.k.charAt(0).toUpperCase() + c.k.slice(1)) + '</span><input data-cho="' + esc(c.k) + '" value="' + esc(gt[c.k] || '') + '" placeholder="' + esc(c.md || '') + '"' +
        (/phòng thực hiện/i.test(c.k) ? ' list="dl-phong-th"' : '') + '></label>').join('') : '<span class="note">Mẫu này không có chỗ cần điền.</span>';
      $('tt-cho').querySelectorAll('[data-cho]').forEach(i => { i.oninput = () => { gt[i.dataset.cho] = i.value; capNhat(); }; });
    }
    function capNhat() {
      if (f.mau.value === '__tu_soan') return;
      const dv = f.don_vi.value.trim(), m = mauHien();
      $('tt-xem').innerHTML = htmlDam(ghepTomTat(mucForm(), gt, dv)).replace(/\n/g, '<br>') || '<span class="note">(chưa có nội dung)</span>';
      if (tenTuDong && m && m.van_de) f.ten.value = dien(m.van_de, gt, dv, true).replace(/\s+/g, ' ').trim();
    }
    function chonMau(dauTien) {
      const tu = f.mau.value === '__tu_soan';
      $('tt-muc').style.display = tu ? 'none' : ''; $('tt-tu').style.display = tu ? '' : 'none';
      if (tu) { if (!f.tom_tat.value.trim() && !dauTien) f.tom_tat.value = ghepTomTat(mucForm(), gt, f.don_vi.value.trim()); return; }
      const m = mauHien();
      if (dauTien && d && d.noi_dung && d.noi_dung.cach === 'muc' && d.noi_dung.muc) datMuc(d.noi_dung.muc);
      else { datMuc(mucMau(m)); if (m) { if (!f.nhom.value.trim() && m.nhom) f.nhom.value = m.nhom; if (m.kem_theo && !f.kem_theo.value.trim()) f.kem_theo.value = m.kem_theo;
        if (m.o3) { if (R.o3.indexOf(m.o3) >= 0) f.o3_chon.value = m.o3; else { f.o3_chon.value = '__khac'; f.o3_khac.value = m.o3; } o3(); } } }
      veCho(); capNhat();
    }
    f.mau.onchange = () => chonMau(false);
    f.ten.oninput = () => { tenTuDong = !f.ten.value.trim(); };
    f.don_vi.oninput = capNhat;
    MUC.forEach(([k]) => { f['mu_' + k].oninput = () => { if (k !== 'chi_tiet') veCho(); capNhat(); }; });
    chonMau(true);
    const docForm = () => {
      const muc = f.mau.value !== '__tu_soan', mu = mucForm(), dv = f.don_vi.value.trim(), giu = {};
      if (muc) choTrong([(mauHien() || {}).van_de].concat(MUC.map(([k]) => mu[k]))).forEach(c => { if (gt[c.k]) giu[c.k] = gt[c.k]; });
      return { vb: Object.assign(vbChung(f, d, TT), { noi_dung: {
        kinh_gui: f.kinh_gui.value.trim(), don_vi: dv, kem_theo: f.kem_theo.value.trim(), tom_tat: muc ? ghepTomTat(mu, gt, dv) : f.tom_tat.value.replace(/\s+$/, ''),
        cach: muc ? 'muc' : 'tu_soan', mau: muc ? f.mau.value : '', gt: muc ? giu : {}, muc: muc ? mu : {},
        nguoi_de_nghi: f.nguoi_de_nghi.value.trim(), truong_don_vi: f.truong_don_vi.value.trim(), o3: f.o3_chon.value === '__khac' ? f.o3_khac.value.trim() : f.o3_chon.value,
        o3_ten: f.o3_ten.value.trim(), o4: f.o4.value.trim(), o4_ten: f.o4_ten.value.trim(), noi_lap: n.noi_lap || '' } }) };
    };
    $('b-xem-tt').onclick = () => xemToTrinh(docForm().vb);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = docForm(); if (!dongND(b.vb.noi_dung.tom_tat).length) return toast('Nhập nội dung tờ trình', true);
      if (b.vb.noi_dung.cach === 'muc' && /…/.test(b.vb.noi_dung.tom_tat) && !confirm('Nội dung còn chỗ "…" chưa điền. Vẫn lưu?')) return;
      const r = await chay(e.submitter, () => api('hc_luu', Object.assign(b, { bo_tep: !!(f.bo_tep && f.bo_tep.checked) })));
      dongHop(); toast('Đã lưu ' + r.id); denMuc(TT);
    };
  }

  // ---------- Nhân bản: copy tờ trình, đặt tên khác ----------
  function hopNhanBan(d) {
    moHop('<h2>Nhân bản tờ trình</h2><form id="f-nb"><p class="note" style="margin-top:-6px">Copy toàn bộ nội dung, người ký của "<b>' + esc(d.ten) + '</b>" thành tờ trình mới (trạng thái Nháp, không kèm bản đã ký).</p><div class="form-grid">' +
      o('ten', 'Tên mới (vấn đề trình)', { v: d.ten, req: 1, full: 1 }) + o('ngay', 'Ngày tờ trình', { type: 'date', v: homNay() }) + o('nhom', 'Nhóm', { v: d.nhom, extra: ' list="dl-nhom-hc"' }) + '</div>' +
      '<label class="check"><input type="checkbox" name="mo" checked> Mở tờ trình mới để sửa nội dung</label>' + datList('dl-nhom-hc') +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Tạo bản copy</button></div></form>');
    const f = $('f-nb'); f.ten.select();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const ten = f.ten.value.trim(); if (!ten) return toast('Nhập tên mới', true);
      const r = await chay(e.submitter, () => api('hc_luu', { vb: { loai: TT, nhom: f.nhom.value.trim(), ten, so: '', ngay: f.ngay.value, trang_thai: 'Nháp', ngay_gui: '', cach_gui: '', ket_qua: '', noi_dung: d.noi_dung } }));
      const mo = f.mo.checked; dongHop(); toast('Đã tạo ' + r.id + ' – ' + r.ten);
      await manHanhChinh(); if (mo) hopToTrinh(R.ds.find(x => x.id === r.id) || r);
    };
  }

  // ---------- Bản đã ký: nhiều ảnh / PDF ----------
  function hopDinhKem(d) {
    const ve = (d) => {
      moHop('<h2>Bản đã ký – ' + esc(d.ten) + '</h2><p class="note" style="margin-top:-6px">Ảnh chụp / PDF bản tờ trình, biên bản đã trình ký (nhiều tệp, mỗi tệp ≤ 15 MB). ' + (d.trang_thai === 'Nháp' && xl() ? 'Đính kèm xong, trạng thái tự chuyển <b>Đã gửi</b>.' : 'Trạng thái: <b>' + esc(d.trang_thai) + '</b>.') + '</p>' +
        (d.dinh_kem.length ? '<div class="tbl-wrap"><table><tbody>' + d.dinh_kem.map((t, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(t.ten) + ' <span class="note">' + kb(t.kich_thuoc) + '</span></td><td class="btns">' +
          '<button class="btn o sm" data-xem="' + esc(t.id) + '">👁 Xem</button><button class="btn o sm" data-tai="' + esc(t.id) + '">⬇ Tải</button>' + (xl() ? '<button class="btn red o sm" data-bo="' + esc(t.id) + '">Bỏ</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
          : '<div class="card empty">Chưa có tệp đính kèm.</div>') +
        (xl() ? '<form id="f-dk" style="margin-top:10px"><label class="f"><span>Thêm ảnh / PDF</span><input type="file" name="tep" accept="image/*,.pdf" multiple required></label>' +
          '<div class="modal-foot"><button type="button" class="btn o" data-dong>Đóng</button><button class="btn">Tải lên</button></div></form>' : '<div class="modal-foot"><button type="button" class="btn o" data-dong>Đóng</button></div>'));
      const h = $('modal-body');
      h.querySelectorAll('[data-xem]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => xemTep(b.dataset.xem)); });
      h.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, async () => { const t = await layTep(b.dataset.tai); luuBlob(t.blob, t.ten); }); });
      h.querySelectorAll('[data-bo]').forEach(b => { b.onclick = async (e) => { if (!confirm('Bỏ tệp này khỏi bản đã ký?')) return; const r = await chay(e.currentTarget, () => api('hc_dk', { id: d.id, bo: [b.dataset.bo] })); xong(r, 'Đã bỏ tệp'); }; });
      const f = $('f-dk');
      if (f) f.onsubmit = async (e) => { e.preventDefault(); const ds = Array.from(f.tep.files); if (!ds.length) return;
        const r = await chay(e.submitter, async () => api('hc_dk', { id: d.id, tep: await Promise.all(ds.map(docTep)) })); xong(r, 'Đã đính kèm ' + ds.length + ' tệp'); };
    };
    const xong = (r, tb) => { toast(tb); const i = R.ds.findIndex(x => x.id === r.id); if (i >= 0) R.ds[i] = r; veBang(); ve(r); };
    ve(d);
  }

  // ---------- Quản lý mẫu tờ trình ----------
  function hopMau() {
    moHop('<h2>Mẫu tờ trình theo loại</h2><p class="note" style="margin-top:-6px">Mỗi loại có sẵn câu chữ từng mục; khi soạn chỉ điền các chỗ trống <b>{tên}</b> (hoặc <b>{tên|giá trị mặc định}</b>). <b>{đơn vị}</b> tự lấy theo đơn vị đề nghị. Sửa mẫu mặc định → "Khôi phục" để trở lại như ban đầu.</p>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Loại tờ trình</th><th>Nhóm</th><th></th></tr></thead><tbody>' + R.mau.map(m => '<tr' + (m.an ? ' style="opacity:.55"' : '') + '><td><b>' + esc(m.ten) + '</b>' +
        (m.an ? ' <span class="tag t-gray">Ẩn</span>' : '') + (m.mac_dinh ? (m.da_sua ? ' <span class="tag t-warn">Đã sửa</span>' : ' <span class="tag t-gray">Mặc định</span>') : ' <span class="tag t-info">Tự thêm</span>') +
        '<div class="note">' + esc(m.van_de || '') + '</div></td><td>' + esc(m.nhom || '') + '</td><td class="btns"><button class="btn o sm" data-sua-mau="' + esc(m.id) + '">Sửa</button>' +
        (m.da_sua ? '<button class="btn o sm' + (m.mac_dinh ? '' : ' red') + '" data-xoa-mau="' + esc(m.id) + '">' + (m.mac_dinh ? 'Khôi phục' : 'Xóa') + '</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Đóng</button><button type="button" class="btn" id="b-them-mau">+ Thêm loại tờ trình</button></div>', (h) => { h.parentNode.style.maxWidth = '860px'; });
    const h = $('modal-body');
    h.querySelectorAll('[data-sua-mau]').forEach(b => { b.onclick = () => hopSuaMau(R.mau.find(m => m.id === b.dataset.suaMau)); });
    h.querySelectorAll('[data-xoa-mau]').forEach(b => { b.onclick = async (e) => { const m = R.mau.find(x => x.id === b.dataset.xoaMau);
      if (!confirm(m.mac_dinh ? 'Khôi phục mẫu "' + m.ten + '" như ban đầu?' : 'Xóa mẫu "' + m.ten + '"? (Tờ trình đã soạn không bị ảnh hưởng)')) return;
      R.mau = await chay(e.currentTarget, () => api('hc_mau_xoa', { id: m.id })); toast('Đã cập nhật mẫu'); hopMau(); }; });
    $('b-them-mau').onclick = () => hopSuaMau(null);
  }
  function hopSuaMau(m) {
    const mu = mucMau(m);
    moHop('<h2>' + (m ? 'Sửa mẫu – ' + esc(m.ten) : 'Thêm loại tờ trình') + '</h2><form id="f-mau"><div class="form-grid">' +
      o('ten', 'Tên loại tờ trình', { v: m ? m.ten : '', req: 1, full: 1, ph: 'VD: Đề nghị thanh toán sửa chữa' }) + o('nhom', 'Nhóm (gợi ý khi soạn)', { v: m ? m.nhom : '', extra: ' list="dl-nhom-hc"' }) +
      o('thu_tu', 'Thứ tự', { type: 'number', v: m ? m.thu_tu : 99 }) + o('van_de', 'Vấn đề trình (tự điền)', { v: m ? m.van_de : '', full: 1, ph: 'VD: Thay mới máy lạnh phòng {phòng}' }) +
      o('kem_theo', 'Văn bản kèm theo (nếu có)', { v: m ? m.kem_theo : '' }) + o('o3', 'Ô 3 (để trống = mặc định)', { v: m ? m.o3 : '', ph: R.o3.join(' / ') }) +
      MUC.map(([k, nhan, ph]) => '<label class="f full"><span>' + nhan + '</span><textarea name="mu_' + k + '" rows="' + (k === 'de_nghi' || k === 'ly_do' || k === 'chi_tiet' ? 3 : 1) + '" placeholder="' + esc(ph) + '">' + esc(mu[k]) + '</textarea></label>').join('') + '</div>' +
      '<label class="check"><input type="checkbox" name="an"' + (m && m.an ? ' checked' : '') + '> Ẩn loại này khi soạn tờ trình</label>' +
      '<div class="note" style="margin-top:8px">Xem thử (chỗ trống chưa điền hiện "…"):</div><div id="mau-xem" style="white-space:pre-wrap;font-family:\'Times New Roman\',serif;font-size:15px;line-height:1.45;border:1px dashed var(--line);border-radius:8px;padding:8px 12px"></div>' +
      datList('dl-nhom-hc') + '<div class="modal-foot"><button type="button" class="btn o" id="b-mau-lai">‹ Danh sách mẫu</button><button class="btn">Lưu mẫu</button></div></form>', (h) => { h.parentNode.style.maxWidth = '860px'; });
    const f = $('f-mau'), muc = () => { const x = {}; MUC.forEach(([k]) => { x[k] = f['mu_' + k].value; }); return x; };
    const xem = () => { $('mau-xem').innerHTML = htmlDam(ghepTomTat(muc(), {}, R.mac_dinh.don_vi)).replace(/\n/g, '<br>'); };
    MUC.forEach(([k]) => { f['mu_' + k].oninput = xem; }); xem();
    $('b-mau-lai').onclick = hopMau;
    f.onsubmit = async (e) => {
      e.preventDefault();
      R.mau = await chay(e.submitter, () => api('hc_mau_luu', { mau: { id: m ? m.id : '', ten: f.ten.value.trim(), thu_tu: f.thu_tu.value, an: f.an.checked, nhom: f.nhom.value.trim(), van_de: f.van_de.value.trim(), kem_theo: f.kem_theo.value.trim(), o3: f.o3.value.trim(), muc: muc() } }));
      toast('Đã lưu mẫu'); hopMau();
    };
  }

  // ---------- Hộp tải / sửa biên bản, văn bản khác ----------
  function hopVanBan(d) {
    const loai = d ? d.loai : (L.tab === TT ? ((mucTep()[0] || {}).id || 'khac') : L.tab), dsMuc = mucTep().concat(d && !mucTep().some(m => m.id === d.loai) ? R.muc.filter(m => m.id === d.loai) : []);
    moHop('<h2>' + (d ? 'Sửa – ' + esc(d.ten) : 'Tải văn bản lên') + '</h2><form id="f-vb"><div class="form-grid">' +
      o('ten', 'Tên văn bản', { v: d ? d.ten : '', req: 1, full: 1, ph: 'Để trống: lấy theo tên tệp' }) +
      o('loai', 'Mục con', { select: dsMuc.map(m => [m.id, m.ten]), v: loai }) + o('nhom', 'Nhóm', { v: d ? d.nhom : '', extra: ' list="dl-nhom-hc"' }) +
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
      const t = f.tep.files[0], vb = vbChung(f, d, f.loai.value);
      if (!vb.ten && t) vb.ten = t.name.replace(/\.[^.]+$/, '');
      const r = await chay(e.submitter, async () => api('hc_luu', { vb, tep: t ? await docTep(t) : null }));
      dongHop(); toast('Đã lưu ' + r.id); denMuc(r.loai);
    };
  }

  // ---------- Xem / in tờ trình (trang Letter như bản Word) ----------
  function htmlToTrinh(vb) {
    const n = nd(vb), doan = dongND(n.tom_tat).map(l => '<p class="nd">' + htmlDam(l) + '</p>').join('');
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(tenTep(vb.ten)) + '</title><style>' +
      '@page{size:letter;margin:12mm 15mm 8mm 25mm;@top-left{content:""}@top-center{content:""}@top-right{content:""}@bottom-left{content:""}@bottom-center{content:""}@bottom-right{content:""}}*{box-sizing:border-box}html{background:#E7EAF1}body{font-family:"Times New Roman",Times,serif;font-size:14pt;color:#000;margin:0}' +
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
      f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>@page{@top-left{content:""}@top-center{content:""}@top-right{content:""}@bottom-left{content:""}@bottom-center{content:""}@bottom-right{content:""}}body{margin:0;background:#E7EAF1}@media print{body{background:#fff}.docx-wrapper{background:#fff!important;padding:0!important}.docx-wrapper>section.docx{box-shadow:none!important;margin:0!important}}</style></head><body></body></html>';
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
  // tên văn bản từ tên file: bỏ "- Copy", "(1)", "GDN_", gạch dưới; chữ IN HOA → chữ thường (giữ mã phòng, chữ viết tắt, tên người sau thầy / cô…)
  const VIET_TAT = /^(KHĐT|BGH|CK|LAN|MAC|TB|GV|SV|BM|BMCNTP|VFA|HP|QT|PTN|CNSH|TP|VS|HL|KLTN|ELISA|PT|SH|HT|CB|BS|VSHTP|CNTP|QLCL|TCHC|IUH|UV|PCCC|HC|DC|CCDC|CN|TT|VP|NV)$/;
  function lamGonTen(s) {
    s = String(s || '').replace(/\.[^.]+$/, '').replace(/\s*-\s*copy\b/gi, '').replace(/\s*\((\d+|autorecovered|version \d+)\)/gi, '').replace(/^GDN_/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    const chu = s.replace(/[^A-Za-zÀ-ỹĐđ]/g, ''), hoa = chu.replace(/[^A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠ-Ỹ]/g, '');
    if (!chu || hoa.length / chu.length < 0.5) return s; // không phải chữ in hoa toàn bộ → giữ nguyên
    let hoaTiep = 0;
    const tu = s.split(' ').map((w, i) => {
      const lo = w.toLocaleLowerCase('vi');
      const goc = w.replace(/[^A-Za-zÀ-ỹĐđ]/g, '');
      if (goc.length > 1 && VIET_TAT.test(goc)) { hoaTiep = 0; return w; }
      if (/\d/.test(w)) { hoaTiep = 0; return goc.length >= 3 && goc === goc.toLocaleUpperCase('vi') && !VIET_TAT.test(goc) ? w.toLocaleLowerCase('vi') : w; } // BẾP2025 → bếp2025; giữ F04.03, T03.10
      if (/^[a-z]$/i.test(w)) return w.toUpperCase();
      if (w !== w.toLocaleUpperCase('vi')) return w; // từ đã viết thường / hoa đầu → giữ
      if (hoaTiep > 0) { hoaTiep--; return lo.charAt(0).toLocaleUpperCase('vi') + lo.slice(1); }
      if (/^(thầy|cô|chị|anh|ông|bà)$/.test(lo)) hoaTiep = 3;
      if (/^(trường|viện)$/.test(lo) && i > 0) return lo.charAt(0).toLocaleUpperCase('vi') + lo.slice(1);
      return lo;
    });
    const t = tu.join(' ');
    return t.charAt(0).toLocaleUpperCase('vi') + t.slice(1);
  }
  function hopNhap() {
    moHop('<h2>Nhập file / thư mục văn bản</h2><form id="f-nhap-hc">' +
      '<p class="note" style="margin-top:-6px">Chọn nhiều file hoặc cả thư mục (VD "TO TRINH - DA PHAN LOAI"). Thư mục con thành <b>nhóm</b> (bỏ số thứ tự đầu, VD "01 Máy lạnh" → Máy lạnh); thư mục bắt đầu bằng <b>00</b> (bản sao, mẫu trống) tự bỏ qua. ' +
      'File Word mẫu "Phiếu đề nghị giải quyết công việc" → <b>Tờ trình</b> (giữ file gốc); có chữ "BIÊN BẢN" → <b>Biên bản</b>; còn lại → <b>Văn bản khác</b>. <b>Tên trên web</b> lấy theo tên file (đã làm gọn) – sửa được ngay trong bảng; bỏ chọn file không muốn tải.</p>' +
      '<div class="btns" style="margin:8px 0"><label class="btn o sm" style="cursor:pointer">📄 Chọn file<input type="file" id="nh-file" multiple hidden></label>' +
      '<label class="btn o sm" style="cursor:pointer">📁 Chọn cả thư mục<input type="file" id="nh-tm" webkitdirectory multiple hidden></label></div><div class="form-grid">' +
      o('nhom', 'Nhóm cho file nằm ngoài thư mục con', { v: '', extra: ' list="dl-nhom-hc"', ph: 'Để trống = không nhóm' }) +
      o('trang_thai', 'Trạng thái gán cho văn bản nhập', { select: R.trang_thai, v: 'Đã gửi' }) + '</div>' +
      '<div id="nh-ds" class="note">Chưa chọn file.</div>' + datList('dl-nhom-hc') +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Đóng</button><button class="btn" id="nh-ok" disabled>Tải lên</button></div></form>', (h) => { h.parentNode.style.maxWidth = '1100px'; });
    const f = $('f-nhap-hc'); let ds = [];
    const daCo = new Set(R.ds.filter(d => d.tep).map(d => (d.nhom || '') + '|' + d.tep.ten));
    const boSo = (s) => s.replace(/^\d+[\s._-]+/, '').trim();
    const coMuc = (id) => mucTep().some(m => m.id === id), mucMd = () => L.tab !== TT && coMuc(L.tab) ? L.tab : (coMuc('khac') ? 'khac' : (mucTep()[0] || {}).id || 'khac'), mucBB = () => coMuc('bien-ban') ? 'bien-ban' : mucMd();
    async function chon(files) {
      $('nh-ds').innerHTML = 'Đang đọc ' + files.length + ' file…'; ds = [];
      for (const file of files) {
        const duong = (file.webkitRelativePath || file.name).split('/'), ten = duong[duong.length - 1], tm = duong.slice(1, -1);
        if (BO_QUA.test(ten) || /\.txt$/i.test(ten) || tm.some(t => /^00\b/.test(t))) continue;
        const x = { file, ten, nhomTM: tm.map(boSo).join(' / '), loai: '', ly_do: '', tieu_de: lamGonTen(ten), chon: true };
        if (file.size > TOI_DA) x.ly_do = 'lớn hơn 15 MB';
        else if (/\.docx$/i.test(ten)) {
          try { const buf = await file.arrayBuffer(), tt = await docToTrinh(buf); if (tt) { x.loai = TT; x.tt = tt; } else x.loai = await laBienBan(buf) ? mucBB() : mucMd(); }
          catch (e) { x.loai = mucMd(); }
        } else x.loai = /BIÊN BẢN|BIEN BAN|biên bản/i.test(ten) ? mucBB() : mucMd();
        ds.push(x);
      }
      ve();
    }
    const nhomCua = (x) => x.nhomTM || f.nhom.value.trim();
    const demTai = () => { const tai = ds.filter(x => !x.ly_do && x.chon), dem = (l) => tai.filter(x => x.loai === l).length;
      $('nh-dem').innerHTML = '<b>' + tai.length + '</b> file sẽ tải lên: ' + mucDs().filter(m => dem(m.id)).map(m => m.ten + ' ' + dem(m.id)).join(' · ') + (ds.length > tai.length ? ' · bỏ qua ' + (ds.length - tai.length) : '');
      $('nh-ok').disabled = !tai.length; };
    function ve() {
      ds.forEach(x => { if (!x.ly_do || x.ly_do === 'đã có') x.ly_do = daCo.has(nhomCua(x) + '|' + x.ten) ? 'đã có' : ''; });
      $('nh-ds').innerHTML = !ds.length ? 'Không có file phù hợp.' : '<p id="nh-dem"></p>' +
        '<div class="tbl-wrap" style="max-height:380px;overflow:auto"><table><thead><tr><th><input type="checkbox" id="nh-tat-ca" checked title="Chọn / bỏ tất cả"></th><th>Tên trên web</th><th>Nhóm</th><th>Mục</th><th>File · gợi ý từ nội dung</th></tr></thead><tbody>' +
        ds.map((x, i) => '<tr' + (x.ly_do ? ' style="opacity:.5"' : '') + '><td><input type="checkbox" data-chon="' + i + '"' + (x.chon && !x.ly_do ? ' checked' : '') + (x.ly_do ? ' disabled' : '') + '></td>' +
          '<td><input data-td="' + i + '" value="' + esc(x.tieu_de) + '" style="min-width:240px;width:100%"' + (x.ly_do ? ' disabled' : '') + '></td><td>' + esc(nhomCua(x)) + '</td><td>' + (x.ly_do ? 'Bỏ qua – ' + esc(x.ly_do) : '<select data-muc="' + i + '">' + (x.tt ? [{ id: TT, ten: tenMuc(TT) }] : []).concat(mucTep()).map(m => '<option value="' + esc(m.id) + '"' + (m.id === x.loai ? ' selected' : '') + '>' + esc(m.ten) + '</option>').join('') + '</select>') + '</td>' +
          '<td class="note">' + esc(x.ten) + (x.tt && x.tt.van_de ? '<br><a href="#" data-goi-y="' + i + '" title="Dùng làm tên">↑ ' + esc(x.tt.van_de) + '</a>' : '') + (x.tt && x.tt.ngay ? ' · ' + ngayVN(x.tt.ngay) : '') + '</td></tr>').join('') + '</tbody></table></div>';
      const h = $('nh-ds');
      h.querySelectorAll('[data-chon]').forEach(c => { c.onchange = () => { ds[+c.dataset.chon].chon = c.checked; demTai(); }; });
      h.querySelectorAll('[data-td]').forEach(c => { c.oninput = () => { ds[+c.dataset.td].tieu_de = c.value; }; });
      h.querySelectorAll('[data-muc]').forEach(c => { c.onchange = () => { ds[+c.dataset.muc].loai = c.value; demTai(); }; });
      h.querySelectorAll('[data-goi-y]').forEach(a => { a.onclick = (e) => { e.preventDefault(); const x = ds[+a.dataset.goiY]; x.tieu_de = x.tt.van_de.replace(/[.\s]+$/, ''); h.querySelector('[data-td="' + a.dataset.goiY + '"]').value = x.tieu_de; }; });
      if ($('nh-tat-ca')) $('nh-tat-ca').onchange = (e) => { ds.forEach(x => { x.chon = e.target.checked; }); h.querySelectorAll('[data-chon]:not([disabled])').forEach(c => { c.checked = e.target.checked; }); demTai(); };
      if (ds.length) demTai(); else $('nh-ok').disabled = true;
    }
    $('nh-file').onchange = (e) => chon(Array.from(e.target.files));
    $('nh-tm').onchange = (e) => chon(Array.from(e.target.files));
    f.nhom.oninput = () => { if (ds.length) ve(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const tai = ds.filter(x => !x.ly_do && x.chon), nut = $('nh-ok'), loi = []; let xong = 0;
      nut.disabled = true;
      for (const x of tai) {
        nut.textContent = 'Đang tải ' + (xong + loi.length + 1) + ' / ' + tai.length + '…';
        const ngayFile = new Date(x.file.lastModified || Date.now()), ngayF = ngayFile.getFullYear() + '-' + ('0' + (ngayFile.getMonth() + 1)).slice(-2) + '-' + ('0' + ngayFile.getDate()).slice(-2);
        const vb = { loai: x.loai, nhom: nhomCua(x), ten: x.tieu_de.trim() || lamGonTen(x.ten), ngay: (x.tt && x.tt.ngay) || ngayF, trang_thai: f.trang_thai.value, noi_dung: x.tt && x.loai === TT ? x.tt.noi_dung : null };
        try { await api('hc_luu', { vb, tep: await docTep(x.file) }); xong++; daCo.add(vb.nhom + '|' + x.ten); } catch (err) { loi.push(x.ten + ': ' + err.message); }
      }
      nut.textContent = 'Tải lên';
      dongHop(); toast('Đã nhập ' + xong + ' văn bản' + (loi.length ? ' – lỗi ' + loi.length + ': ' + loi.slice(0, 3).join('; ') : ''), !!loi.length);
      manHanhChinh();
    };
  }

  // ---------- Mục con của Thủ tục hành chánh ----------
  function hopMucCon() {
    moHop('<h2>Mục con – Thủ tục hành chánh</h2><p class="note" style="margin-top:-6px"><b>Tờ trình</b>: soạn theo mẫu 23 trên web. Mục con khác (biên bản, công văn, giấy đề nghị…): tải lên, xem, thay bản mới, bản đã ký – định dạng soạn riêng cho từng mục sẽ làm sau. ' +
      'Mục có sẵn đổi tên / ẩn được; mục tự thêm xóa được khi không còn văn bản.</p>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Mục con</th><th>Kiểu</th><th>Văn bản</th><th></th></tr></thead><tbody>' + R.muc.map(m => '<tr' + (m.an ? ' style="opacity:.55"' : '') + '><td><b>' + esc(m.ten) + '</b>' + (m.an ? ' <span class="tag t-gray">Ẩn</span>' : '') +
        (m.mac_dinh ? ' <span class="tag t-gray">Có sẵn</span>' : '') + '</td><td>' + (m.kieu === 'to_trinh' ? 'Soạn mẫu 23' : 'Lưu tệp') + '</td><td>' + m.so + '</td><td class="btns"><button class="btn o sm" data-sua-muc="' + esc(m.id) + '">Sửa</button>' +
        (!m.mac_dinh ? '<button class="btn red o sm" data-xoa-muc="' + esc(m.id) + '">Xóa</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' +
      '<form id="f-muc-moi" class="btns" style="margin-top:10px;align-items:flex-end"><label class="f" style="flex:1;margin:0"><span>Thêm mục con</span><input name="ten" placeholder="VD: Công văn, Giấy đề nghị thanh toán, Kế hoạch…" required></label><button class="btn">+ Thêm</button></form>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Đóng</button></div>', (h) => { h.parentNode.style.maxWidth = '760px'; });
    const h = $('modal-body'), xong = (ds, tb) => { R.muc = ds; toast(tb); manHanhChinh(['hanh-chinh', L.tab]).then(hopMucCon); };
    h.querySelectorAll('[data-sua-muc]').forEach(b => { b.onclick = () => { const m = R.muc.find(x => x.id === b.dataset.suaMuc);
      moHop('<h2>Sửa mục con – ' + esc(m.ten) + '</h2><form id="f-muc"><div class="form-grid">' + o('ten', 'Tên mục con', { v: m.ten, req: 1, full: 1 }) + o('thu_tu', 'Thứ tự', { type: 'number', v: m.thu_tu }) + '</div>' +
        (m.id !== TT ? '<label class="check"><input type="checkbox" name="an"' + (m.an ? ' checked' : '') + '> Ẩn mục này (văn bản vẫn giữ)</label>' : '') +
        '<div class="modal-foot"><button type="button" class="btn o" id="b-muc-lai">‹ Danh sách mục</button><button class="btn">Lưu</button></div></form>');
      $('b-muc-lai').onclick = hopMucCon;
      $('f-muc').onsubmit = async (e) => { e.preventDefault(); const f = e.target;
        xong(await chay(e.submitter, () => api('hc_muc_luu', { muc: { id: m.id, ten: f.ten.value.trim(), thu_tu: f.thu_tu.value, an: !!(f.an && f.an.checked) } })), 'Đã lưu mục con'); }; }; });
    h.querySelectorAll('[data-xoa-muc]').forEach(b => { b.onclick = async (e) => { const m = R.muc.find(x => x.id === b.dataset.xoaMuc);
      if (!confirm('Xóa mục con "' + m.ten + '"?')) return; xong(await chay(e.currentTarget, () => api('hc_muc_xoa', { id: m.id })), 'Đã xóa mục con'); }; });
    $('f-muc-moi').onsubmit = async (e) => { e.preventDefault(); const ten = e.target.ten.value.trim();
      xong(await chay(e.submitter, () => api('hc_muc_luu', { muc: { ten, thu_tu: Math.max(0, ...R.muc.map(m => m.thu_tu)) + 1 } })), 'Đã thêm mục con "' + ten + '"'); };
  }

  Q.HANH_CHINH = { docToTrinh, dungWord, htmlToTrinh, ghepTomTat, lamGonTen }; // dùng cho kiểm thử
  Object.assign(Q.TUYEN, { 'hanh-chinh': manHanhChinh });
})();
