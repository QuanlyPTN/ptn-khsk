/* Trang quản lý – "Nội quy – quy định" (#/noi-quy[/<mã tài liệu>]): PTN tải tài liệu (quy định PTN, nội quy phòng, an toàn – PCCC, slide an toàn…)
   cho SV, GV xem / tải ở trang dùng chung (trang chủ › Nội quy – quy định). Tài liệu "bắt buộc": người dùng đúng đối tượng tích "đã đọc và cam kết thực hiện"
   trước khi gửi đơn QR / hồ sơ QR7; bản mới có thể yêu cầu xác nhận lại. #/noi-quy/<mã>: ai đã / chưa xác nhận, in / Excel. Máy chủ: apps-script/28_NoiQuy.gs. */
(function () {
  'use strict';
  const Q = window.PTN_QL;
  const { $, api, chay, trang, moHop, dongHop, o, esc, toast, ngayVN, homNay, coQuyen, dieuHuong, docB64 } = Q;
  const xl = () => coQuyen('noi-quy', 'xu_ly');
  const kb = (n) => (n = +n || 0) >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const TOI_DA = 15 * 1024 * 1024;
  async function taiTep(id) {
    const f = await api('nq_tep', { id }), bin = atob(f.b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u8], { type: f.mime })), a = document.createElement('a');
    a.href = url; a.download = f.ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  async function docTep(file) {
    if (file.size > TOI_DA) throw new Error('Tệp "' + file.name + '" lớn hơn 15 MB – nén hoặc xuất PDF nhỏ hơn');
    return { ten: file.name, mime: file.type || 'application/octet-stream', b64: await docB64(file) };
  }
  const nutTep = (t, nhan) => t ? '<button class="btn o sm" data-tai="' + esc(t.id) + '" title="' + esc(t.ten) + '">' + nhan + ' <span class="note">' + kb(t.kich_thuoc) + '</span></button>' : '';

  async function manNoiQuy(p) {
    if (p[1]) return manXacNhan(decodeURIComponent(p[1]));
    const nd = trang('Nội quy – quy định', xl() ? '<button class="btn sm" id="b-them-nq">+ Thêm tài liệu</button>' : '');
    const r = await api('nq_ds', {});
    nd.innerHTML = '<p class="note">Tài liệu ở đây hiện ở <b>trang dùng chung › Nội quy – quy định</b> cho đúng đối tượng (SV, GV). Nên tải bản <b>PDF</b> (xem được trên điện thoại); kèm bản Word / PowerPoint gốc nếu muốn cho tải. ' +
      'Tài liệu <b>bắt buộc</b>: người dùng phải bấm "Tôi đã đọc và cam kết thực hiện" trước khi gửi đơn đầu tiên; bấm số ở cột "Đã xác nhận" để xem ai đã / chưa xác nhận.</p>' +
      (r.ds.length ? r.nhom.filter(g => r.ds.some(d => d.nhom === g)).map(g => '<div class="card"><h2>' + esc(g) + '</h2><div class="tbl-wrap"><table><thead><tr><th>Tài liệu</th><th>Đối tượng</th><th>Hiệu lực</th><th>Tệp</th><th>Đã xác nhận</th><th></th></tr></thead><tbody>' +
        r.ds.filter(d => d.nhom === g).map(d => '<tr' + (d.an ? ' style="opacity:.55"' : '') + '><td><b>' + esc(d.ten) + '</b>' + (d.bat_buoc ? ' <span class="tag t-bad">Bắt buộc</span>' : '') + (d.an ? ' <span class="tag t-gray">Đang ẩn</span>' : '') +
          (d.mo_ta ? '<div class="note">' + esc(d.mo_ta) + '</div>' : '') + '<div class="note">Phiên bản ' + d.phien_ban + ' · cập nhật ' + ngayVN(d.cap_nhat || d.tao) + ' · ' + esc(d.nguoi || '') + (d.lich_su.length ? ' · ' + d.lich_su.length + ' bản cũ' : '') + '</div></td>' +
          '<td>' + esc(d.doi_tuong) + '</td><td style="white-space:nowrap">' + (d.hieu_luc ? ngayVN(d.hieu_luc) : '') + '</td><td class="btns">' + nutTep(d.tep, '📄 Tải') + nutTep(d.tep_goc, '📝 Bản gốc') + '</td>' +
          '<td>' + (d.bat_buoc ? '<a href="#/noi-quy/' + esc(d.id) + '"><b>' + d.so_xn + '</b> / ' + d.so_nguoi + ' người</a>' : '<span class="note">Không bắt buộc</span>') + '</td>' +
          '<td class="btns">' + (xl() ? '<button class="btn o sm" data-sua="' + esc(d.id) + '">Sửa / thay bản mới</button><button class="btn red o sm" data-xoa="' + esc(d.id) + '">Xóa</button>' : '') + '</td></tr>').join('') + '</tbody></table></div></div>').join('')
        : '<div class="card empty">Chưa có tài liệu.' + (xl() ? ' Bấm "+ Thêm tài liệu" để tải quy định PTN, an toàn – PCCC, slide hướng dẫn an toàn…' : '') + '</div>');
    nd.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => taiTep(b.dataset.tai)); });
    nd.querySelectorAll('[data-sua]').forEach(b => { b.onclick = () => hopTaiLieu(r, r.ds.find(d => d.id === b.dataset.sua)); });
    nd.querySelectorAll('[data-xoa]').forEach(b => { b.onclick = async (e) => { const d = r.ds.find(x => x.id === b.dataset.xoa);
      if (!confirm('Xóa tài liệu "' + d.ten + '" (kèm mọi tệp, bản cũ và danh sách xác nhận đã đọc)?\nMuốn tạm không cho xem thì dùng "Sửa" → Ẩn.')) return;
      await chay(e.target, () => api('nq_xoa', { id: d.id })); toast('Đã xóa'); dieuHuong(); }; });
    if ($('b-them-nq')) $('b-them-nq').onclick = () => hopTaiLieu(r, null);
  }

  function hopTaiLieu(r, d) {
    const chk = (ten, nhan, co, ghi) => '<label class="check" style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="checkbox" name="' + ten + '"' + (co ? ' checked' : '') + '><span>' + nhan + (ghi ? '<br><span class="note">' + ghi + '</span>' : '') + '</span></label>';
    moHop('<h2>' + (d ? 'Sửa tài liệu – ' + esc(d.ten) : 'Thêm tài liệu nội quy – quy định') + '</h2><form id="f-nq"><div class="form-grid">' +
      o('ten', 'Tên tài liệu', { v: d ? d.ten : '', req: 1, full: 1, ph: 'VD: Quy định quản lý, sử dụng PTN 2026' }) +
      o('nhom', 'Nhóm', { select: r.nhom.map(x => [x, x]), v: d ? d.nhom : r.nhom[0] }) + o('doi_tuong', 'Ai được xem', { select: r.doi_tuong.map(x => [x, x]), v: d ? d.doi_tuong : 'Tất cả' }) +
      o('hieu_luc', 'Hiệu lực từ ngày', { type: 'date', v: d ? d.hieu_luc : '' }) + o('thu_tu', 'Thứ tự trong nhóm', { type: 'number', v: d ? d.thu_tu : 0 }) +
      o('mo_ta', 'Mô tả ngắn', { v: d ? d.mo_ta : '', full: 1, ph: 'VD: Ban hành kèm Quyết định số …; áp dụng cho mọi SV vào PTN' }) + '</div>' +
      '<label class="f"><span>' + (d ? 'Thay bằng bản mới (để trống nếu giữ bản hiện tại: ' + esc(d.tep ? d.tep.ten : '') + ')' : 'Tệp tài liệu (nên dùng PDF) <em>*</em>') + '</span><input type="file" name="tep" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*"' + (d ? '' : ' required') + '></label>' +
      '<label class="f"><span>Bản gốc Word / PowerPoint để tải (không bắt buộc)' + (d && d.tep_goc ? ' – đang có: ' + esc(d.tep_goc.ten) : '') + '</span><input type="file" name="tep_goc" accept=".doc,.docx,.ppt,.pptx,.xls,.xlsx,.pdf"></label>' +
      (d && d.tep_goc ? chk('bo_tep_goc', 'Bỏ bản gốc đang có') : '') +
      chk('bat_buoc', '<b>Bắt buộc đọc và xác nhận</b>', d ? d.bat_buoc : false, 'Người dùng đúng đối tượng phải bấm "Tôi đã đọc và cam kết thực hiện" trước khi gửi đơn QR / hồ sơ QR7.') +
      (d ? chk('doc_lai', 'Khi thay bản mới: yêu cầu mọi người đọc và xác nhận lại', true, 'Bỏ chọn nếu chỉ sửa lỗi nhỏ (giữ các xác nhận cũ).') : '') +
      chk('an', 'Ẩn khỏi trang dùng chung', d ? d.an : false) +
      chk('thong_bao', 'Gửi thông báo đến trang dùng chung', !d, 'Tài liệu bắt buộc: thông báo hiện khung nổi "quan trọng".') +
      (d && d.lich_su.length ? '<div class="card" style="margin-top:8px"><b>Bản cũ (' + d.lich_su.length + ')</b>' + d.lich_su.map(x => '<div class="btns" style="justify-content:space-between"><span class="note">Phiên bản ' + x.phien_ban + ' · ' + ngayVN(x.tg) + ' · ' + esc(x.nguoi || '') + '</span>' + nutTep(x.tep, '📄 ' + esc(x.tep ? x.tep.ten : 'tệp đã xóa')) + '</div>').join('') + '</div>' : '') +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">' + (d ? 'Lưu' : 'Tải lên') + '</button></div></form>');
    const f = $('f-nq');
    f.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, () => taiTep(b.dataset.tai)); });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const c = (n) => !!(f.elements[n] && f.elements[n].checked), v = (n) => (f.elements[n].value || '').trim(), t1 = f.tep.files[0], t2 = f.tep_goc.files[0];
      await chay(e.submitter, async () => api('nq_luu', { nq: { id: d ? d.id : '', ten: v('ten'), nhom: v('nhom'), doi_tuong: v('doi_tuong'), hieu_luc: v('hieu_luc'), thu_tu: v('thu_tu'), mo_ta: v('mo_ta'), bat_buoc: c('bat_buoc'), an: c('an') },
        tep: t1 ? await docTep(t1) : null, tep_goc: t2 ? await docTep(t2) : null, bo_tep_goc: c('bo_tep_goc'), doc_lai: c('doc_lai'), thong_bao: c('thong_bao') }));
      dongHop(); toast(d ? 'Đã lưu' : 'Đã tải lên – SV, GV xem ở trang dùng chung › Nội quy – quy định'); dieuHuong();
    };
  }

  // ai đã / chưa xác nhận đọc (phiên bản hiện hành)
  async function manXacNhan(id) {
    const nd = trang('Xác nhận đã đọc', '<button class="btn o sm" id="b-in-xn">🖨 In / tải Excel</button>', '<a href="#/noi-quy">Nội quy – quy định</a> ›');
    const r = await api('nq_xn', { id }), d = r.tai_lieu, da = r.ds.filter(x => x.tg).length;
    nd.innerHTML = '<div class="card"><h2 style="margin:0">' + esc(d.ten) + ' <span class="note">– phiên bản ' + d.phien_ban + ' · ' + esc(d.doi_tuong) + '</span></h2>' +
      '<p>Đã xác nhận <b style="color:var(--ok)">' + da + '</b> / ' + r.ds.length + ' người dùng đã đăng ký trang dùng chung · chưa xác nhận <b style="color:var(--bad)">' + (r.ds.length - da) + '</b>.</p>' +
      '<p class="note">Người chưa xác nhận sẽ được hỏi khi gửi đơn tiếp theo. Bản mới (có "yêu cầu xác nhận lại") thì đếm lại từ đầu.</p></div>' +
      '<div class="tools"><input type="search" id="q-xn" placeholder="Tìm tên, mã, lớp…"><select id="f-xn"><option value="">Tất cả (' + r.ds.length + ')</option><option value="da">Đã xác nhận (' + da + ')</option><option value="chua">Chưa xác nhận (' + (r.ds.length - da) + ')</option></select></div><div id="kq-xn"></div>';
    const loc = () => { const q = $('q-xn').value.trim().toLowerCase(), k = $('f-xn').value;
      return r.ds.filter(x => (!k || (k === 'da') === !!x.tg) && (!q || [x.ho_ten, x.ma_so, x.lop, x.bo_mon].join(' ').toLowerCase().indexOf(q) >= 0)); };
    const ve = () => { const l = loc(); $('kq-xn').innerHTML = '<div class="tbl-wrap"><table><thead><tr><th>STT</th><th>Họ tên</th><th>MSSV / mã</th><th>Đối tượng</th><th>Lớp / bộ môn</th><th>Xác nhận lúc</th></tr></thead><tbody>' +
      l.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(x.ho_ten) + '</td><td class="mono">' + esc(x.ma_so) + '</td><td>' + esc(x.doi_tuong) + '</td><td>' + esc(x.lop || x.bo_mon || '') + '</td><td>' + (x.tg ? ngayVN(x.tg) : '<span class="tag t-bad">Chưa</span>') + '</td></tr>').join('') + '</tbody></table></div>'; };
    $('q-xn').oninput = ve; $('f-xn').onchange = ve; ve();
    $('b-in-xn').onclick = () => { const l = loc(), k = $('f-xn').value;
      window.PTN_IN.xemTruoc({ ten: 'Xac nhan doc ' + d.id + ' ' + homNay(), trang: [window.PTN_IN.bang({ ten: 'Xac nhan', huong: 'doc',
        tieuDe: 'DANH SÁCH XÁC NHẬN ĐÃ ĐỌC TÀI LIỆU', phuDe: d.ten + ' – phiên bản ' + d.phien_ban + ' · ' + (k === 'da' ? 'đã xác nhận' : k === 'chua' ? 'chưa xác nhận' : 'tất cả') + ' · ' + l.length + ' người · xuất ngày ' + ngayVN(homNay()),
        cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'HỌ TÊN', rong: 26 }, { ten: 'MSSV / MÃ', rong: 13 }, { ten: 'ĐỐI TƯỢNG', rong: 12 }, { ten: 'LỚP / BỘ MÔN', rong: 16 }, { ten: 'XÁC NHẬN LÚC', rong: 17 }],
        dong: l.map((x, i) => [i + 1, x.ho_ten, x.ma_so, x.doi_tuong, x.lop || x.bo_mon || '', x.tg ? ngayVN(x.tg) : 'Chưa xác nhận']) })] }); };
  }

  Object.assign(Q.TUYEN, { 'noi-quy': manNoiQuy });
})();
