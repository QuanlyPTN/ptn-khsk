/* Trang quản lý – giai đoạn 2 – 6: Hôm nay, đơn QR1 – QR8, hồ sơ đề tài, lịch phòng, kho hóa chất, báo cáo, sổ theo dõi – in ấn, cài đặt. */
(function () {
  'use strict';
  const Q = window.PTN_QL;
  const { S, $, api, chay, trang, moHop, dongHop, o, giaTri, esc, toast, ngayVN, homNay, boDau, tien, fmt, tag, hanTag, laAdmin, coQuyen, dieuHuong, napXlsx, napQR, guiTep, taiVe, dsPhongChon, lienKet, trangCongKhai, ganGoiYVT } = Q;
  const QR_TEN = { QR1: 'Mượn phòng, TB – DC trong ngày', QR2: 'GV mượn TB dài ngày', QR3: 'Cấp hóa chất bổ sung', QR4: 'Mượn chìa khóa (Bảo vệ)',
    QR5: 'Nhật ký sử dụng', QR6: 'Đăng ký tủ', QR7: 'Hồ sơ đề tài', QR8: 'Mượn thêm dụng cụ' };
  const MAU = { 'Chờ duyệt': 't-info', 'Đã duyệt': 't-info', 'Đang mượn': 't-warn', 'Đang dùng': 't-warn', 'Đã trả – hoàn tất': 't-ok', 'Đã cấp phát': 't-ok', 'Từ chối': 't-gray',
    'Chờ nộp bản ký': 't-info', 'Đã nhận đơn ký': 't-info', 'Đã duyệt – đang thực hiện': 't-warn', 'Gia hạn': 't-warn', 'Chờ trả đồ': 't-warn', 'Đã đóng': 't-ok' };
  const tagTT = (t, qh) => '<span class="tag ' + (qh ? 't-bad' : MAU[t] || 't-gray') + '">' + esc(qh ? t + ' · quá hạn' : t) + '</span>';
  const ganLink = (root) => root.querySelectorAll('[data-href]').forEach(el => { el.onclick = () => { location.hash = el.dataset.href; }; });
  // khối ký báo cáo xuất từ trang quản lý: họ tên tự điền theo Cài đặt (người lập biểu = quản lý PTN)
  const KY_BC = [['NGƯỜI LẬP BIỂU', '(Ký, ghi rõ họ tên)'], ['TRƯỞNG KHOA', '(Ký, ghi rõ họ tên)']];
  const st = (n, l, cls, href) => '<div class="stat ' + (cls || '') + (href ? ' link" data-href="' + href : '') + '"><div class="n">' + n + '</div><div class="l">' + l + '</div></div>';
  const xem = (html) => { const w = window.open('', '_blank'); if (!w) { toast('Trình duyệt chặn cửa sổ in – cho phép cửa sổ bật lên', true); return; } w.document.write(html); w.document.close(); setTimeout(() => w.print(), 500); };
  const CSS_IN = '@page{size:A4;margin:14mm}body{font:12.5px/1.4 "Times New Roman",serif;color:#000;margin:0}h1{text-align:center;font-size:16px;margin:10px 0 4px}.c{text-align:center}.r{text-align:right}' +
    'table.ds{width:100%;border-collapse:collapse;margin:6px 0}table.ds th,table.ds td{border:1px solid #000;padding:3px 5px}table.ds th{background:#eee}table.ky{width:100%;margin-top:16px;text-align:center}table.ky td{padding-bottom:64px;vertical-align:top}';
  const dauTrang = '<table style="width:100%"><tr><td class="c">ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH<br><b>KHOA KHOA HỌC SỨC KHỎE</b><br>———</td><td class="c"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập – Tự do – Hạnh phúc</b><br>———</td></tr></table>';
  // khối chữ ký trang in HTML: [chức danh, họ tên] – họ tên in đậm dưới khoảng ký
  const oKy = (ds) => '<table class="ky"><tr>' + ds.map(x => '<td><b>' + esc(x[0]) + '</b><br><i>(Ký, ghi rõ họ tên)</i><div style="margin-top:62px"><b>' + esc(x[1] || '') + '</b></div></td>').join('') + '</tr></table>';
  async function svgQR(text, cell, logo) { try { const QR = await napQR(), q = QR(0, logo ? 'H' : 'M'); q.addData(text); q.make(); const svg = q.createSvgTag({ cellSize: cell || 2, margin: 0 });
    if (!logo) return svg; // logo giữa mã (mức sửa lỗi H chịu được ~30% bị che): nền trắng ~22% cạnh mã
    const n = q.getModuleCount() * (cell || 2), w = n * 0.22, x = (n - w) / 2;
    return svg.replace('</svg>', '<rect x="' + x + '" y="' + x + '" width="' + w + '" height="' + w + '" rx="' + w * 0.12 + '" fill="#fff"/><image href="' + logo + '" x="' + (x + w * 0.14) + '" y="' + (x + w * 0.1) + '" width="' + w * 0.72 + '" height="' + w * 0.8 + '" preserveAspectRatio="xMidYMid meet"/></svg>'); } catch (e) { return ''; } }
  function napScript(url, ten) {
    if (window[ten]) return Promise.resolve(window[ten]);
    return new Promise((ok, loi) => { const s = document.createElement('script'); s.src = url; s.onload = () => ok(window[ten]); s.onerror = () => loi(new Error('Không tải được thư viện (cần mạng)')); document.head.appendChild(s); });
  }
  function tomTat(d) {
    return [d.nd.nhanh && d.qr === 'QR8' && '[' + d.nd.nhanh + ']', d.phong && 'Phòng ' + d.phong, d.tu && 'Tủ ' + d.tu, d.qr !== 'QR1' && d.ten_tb && d.ten_tb.length && d.ten_tb.join(', '), d.qr === 'QR1' && dsMuonThem(d).join('; '), d.lop_hp && 'LHP ' + d.lop_hp, !d.lop_hp && d.nd.ten_mon, d.hs && 'Đề tài ' + d.hs,
      (d.nd.dong || []).length && d.nd.dong.map(x => x.ten + ' ' + fmt(x.sl) + (x.dvt ? ' ' + x.dvt : '')).join('; '), d.nd.noi_dung, d.nd.muc_dich].filter(Boolean).join(' · ');
  }
  const thoiGian = (d) => d.qr === 'QR5' ? ngayVN(d.tu_ngay) + (d.den_ngay ? ' → ' + d.den_ngay.slice(11) : ' → đang dùng') : [d.tu_ngay && ngayVN(d.tu_ngay), d.den_ngay && 'hạn ' + ngayVN(d.den_ngay)].filter(Boolean).join(' · ');

  // ---------------- Hôm nay ----------------
  async function manHomNay() {
    const nd = trang('Hôm nay · ' + ngayVN(homNay()), '<a class="btn o sm" href="#/ts-tong-quan">Tổng quan tài sản – phòng</a>');
    const [h, t] = await Promise.all([api('hom_nay'), api('tong_quan')]);
    const tt = t.theo_tinh_trang, cho = h.cho_xu_ly;
    let x = '<h2>Đơn chờ xử lý</h2><div class="grid g4 o-qr" style="margin-bottom:14px">' + Object.keys(QR_TEN).map(q => st(cho[q] || 0, '<b>' + q + '</b> – ' + QR_TEN[q], cho[q] ? 'warn' : 'ok', q === 'QR7' ? '#/de-tai' : '#/don/' + q)).join('') +
      (h.gv && coQuyen('giang-vien', 'xem') ? st(h.gv.cho, '<b>GV</b> – Phiếu giảng viên chờ duyệt' + (h.gv.dang ? ' · ' + h.gv.dang + ' đang xử lý' : ''), h.gv.cho ? 'warn' : 'ok', '#/giang-vien') : '') + '</div>';
    const canh = [];
    h.qua_han.forEach(d => canh.push('⚠ <b>' + d.qr + '</b> <a href="#/don/' + d.qr + '/' + esc(d.id) + '">' + esc(d.id) + '</a> – ' + esc(d.ho_ten) + ' quá hạn ' + esc(ngayVN(d.den_ngay)) + ' – ' + esc(tomTat(d)).slice(0, 120)));
    h.hs_qua_han.forEach(x2 => canh.push('⚠ Hồ sơ <a href="#/de-tai/' + esc(x2.id) + '">' + esc(x2.id) + '</a> quá hạn ' + ngayVN(x2.den_ngay) + ' – ' + esc(x2.ten)));
    t.qua_han_tra.forEach(x2 => canh.push('⚠ <a href="#/tai-san/' + esc(x2.id) + '">' + esc(x2.ten) + '</a> – ' + esc(x2.nguoi_muon) + ' quá hạn trả ' + hanTag(x2.han_tra)));
    (t.tu_chua_thu || []).forEach(x2 => canh.push('⚠ Tủ <a href="#/bien-ban/' + esc(x2.bb) + '">' + esc(x2.phong) + ' – ' + esc(x2.so) + '</a> giao kèm biên bản ' + esc(x2.bb) + ' đã xong – chưa thu tủ'));
    t.tu_qua_han.forEach(x2 => canh.push('⚠ Tủ <a href="#/phong/' + esc(x2.phong) + '">' + esc(x2.phong) + ' – ' + esc(x2.so) + '</a> – ' + esc(x2.nguoi) + ' quá hạn ' + hanTag(x2.han)));
    // GV báo biên bản bàn giao thiết bị sai / thiếu; GV quản lý phòng gửi phiếu kiểm kê (22_BanGiaoTB.gs)
    (t.bg_bao || []).forEach(x2 => canh.push('⚠ GV ' + esc(x2.ben_nhan) + ' báo biên bản bàn giao <a href="#/ban-giao-tb/' + esc(x2.id) + '">' + esc(x2.id) + '</a> (phòng ' + esc(x2.phong) + ') sai / thiếu: ' + esc(x2.noi_dung)));
    (t.kk_moi || []).forEach(x2 => canh.push((x2.so_hong || x2.so_khong ? '⚠' : '•') + ' GV ' + esc(x2.ho_ten) + ' gửi phiếu kiểm kê phòng ' + esc(x2.phong) + ' <a href="#/kiem-ke-phong/' + esc(x2.id) + '">' + esc(x2.id) + '</a>: ' +
      (x2.so_hong || x2.so_khong ? x2.so_hong + ' hỏng, ' + x2.so_khong + ' không thấy' : 'đủ, tốt') + ' – chờ PTN xem'));
    if (t.kiem_dinh.qua_han) canh.push('⚠ <a href="#/kiem-dinh">' + t.kiem_dinh.qua_han + ' thiết bị quá hạn kiểm định</a>');
    if (t.kiem_dinh.trong_30) canh.push('• <a href="#/kiem-dinh">' + t.kiem_dinh.trong_30 + ' thiết bị kiểm định trong 30 ngày</a>');
    const hong = (tt['Hỏng – chờ sửa'] || 0) + (tt['Đang sửa'] || 0); if (hong) canh.push('⚠ <a href="#/tai-san?tt=hong">' + hong + ' thiết bị hỏng / đang sửa</a>');
    [['HC', 'kho', 'Kho hóa chất'], ['DL', 'kho-dl', 'Kho dược liệu']].forEach(([m, d, t]) => { const k = h.kho[m]; if (k.het || k.sap_het) canh.push('⚗ <a href="#/' + d + '">' + t + ': ' + [k.het && k.het + ' hết hàng', k.sap_het && k.sap_het + ' sắp hết'].filter(Boolean).join(', ') + '</a>'); });
    if (h.ngoai_dm) canh.push('• ' + h.ngoai_dm + ' dòng hóa chất / dụng cụ ngoài định mức từ QR3, QR8 (xem trong <a href="#/bien-ban">biên bản</a>)');
    if (h.nghi) canh.push('⚠ <a href="#/nguoi-dung/trung">' + h.nghi + ' máy gửi đơn cho nhiều người – chọn thông tin đúng của máy</a>');
    if (h.nd_cho) canh.push('⚠ <a href="#/nguoi-dung">' + h.nd_cho + ' đề nghị sửa thông tin / chuyển máy của người dùng chờ duyệt</a>');
    h.so.forEach(s => canh.push('⚠ <a href="#/so/' + s.loai + '">' + esc(s.ten) + ': ' + s.qua_han + ' mục quá hạn</a>'));
    (h.cua || []).forEach(c => canh.push((c.muc === 'nang' ? '⚠' : '•') + ' 🔑 <a href="#/chia-khoa">Phòng ' + esc(c.phong) + '</a>: ' + esc(c.nd)));
    if (h.hs_cho_nop || h.hs_da_nhan) canh.push('• Hồ sơ đề tài: <a href="#/de-tai">' + h.hs_cho_nop + ' chờ nộp bản ký, ' + h.hs_da_nhan + ' đã nhận đơn – chờ duyệt</a>');
    x += '<div class="card"><h2>Cần chú ý (' + canh.length + ')</h2>' + (canh.length ? canh.map(c => '<div class="chu-y ' + (/^⚠/.test(c) ? 'nang' : /^⚗/.test(c) ? 'kho' : '') + '">' + c.replace(/^(⚠|•|⚗)\s*/, '') + '</div>').join('') : '<div class="note">Không có việc quá hạn.</div>') + '</div>';
    if (h.qr1_chua_tra.length) x += '<div class="card" style="border-color:#E7B4B0"><h2 style="color:var(--bad)">QR1 – mượn trong ngày, đã qua ngày chưa báo trả (' + h.qr1_chua_tra.length + ')</h2><div class="tbl-wrap"><table><thead><tr><th>Đơn</th><th>Người mượn</th><th>Phòng / thiết bị</th><th>Ngày mượn</th><th>Đã đòi</th><th></th></tr></thead><tbody>' +
      h.qr1_chua_tra.map(d => '<tr><td class="mono"><a href="#/don/QR1/' + esc(d.id) + '">' + esc(d.id) + '</a></td><td><b>' + esc(d.ho_ten) + '</b><div class="note">' + esc(d.ma_so + ' · ' + d.sdt) + '</div></td><td>' + esc(tomTat(d)).slice(0, 140) + '</td><td>' + ngayVN(d.tu_ngay) + ' → ' + esc((d.den_ngay || '').slice(11)) + '</td>' +
        '<td>' + (d.nd.so_lan_doi ? d.nd.so_lan_doi + ' lần<div class="note">' + ngayVN(d.nd.doi_luc) + '</div>' : '—') + '</td><td class="btns"><button class="btn sm" data-q1="' + esc(d.id) + ':tra">Xác nhận đã trả</button><button class="btn o sm" data-q1="' + esc(d.id) + ':doi">Đã đòi</button></td></tr>').join('') + '</tbody></table></div></div>';
    x += '<div class="card"><h2>Đang sử dụng – đang mượn (' + h.dang_dung.length + ')</h2>' + (h.dang_dung.length ? '<div class="tbl-wrap"><table><thead><tr><th>Đơn</th><th>Người</th><th>Nội dung</th><th>Thời gian</th><th></th></tr></thead><tbody>' +
      h.dang_dung.map(d => '<tr><td><b>' + d.qr + '</b> <span class="mono">' + esc(d.id) + '</span></td><td>' + esc(d.ho_ten) + '<div class="note">' + esc(d.ma_so) + ' · ' + esc(d.sdt) + '</div></td><td>' + esc(tomTat(d)).slice(0, 160) + '</td><td>' + thoiGian(d) +
        (d.qua_han ? ' <span class="tag t-bad">quá hạn</span>' : '') + '</td><td><button class="btn o sm" data-mo="' + esc(d.id) + '">' + (d.qr === 'QR5' ? 'Kết thúc' : 'Nhận trả') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="note">Không có.</div>') + '</div>';
    x += '<h2>Phòng thí nghiệm</h2><div class="grid g3">' + t.phong.map(p => '<div class="card room" data-href="#/phong/' + esc(p.ma) + '"><div class="code">' + esc(p.ma) + '</div><div>' + esc(p.ten) + '</div>' +
      '<div class="meta"><span>⚙ ' + p.tb + ' thiết bị</span><span>▣ Tủ: ' + p.tu_dung + ' đang dùng · ' + p.tu_trong + ' trống</span>' +
      '<span>' + h.dang_dung.filter(d => d.phong === p.ma && (d.qr === 'QR5' || d.qr === 'QR1')).length + ' đang sử dụng</span></div></div>').join('') + '</div>' +
      '<p class="note">Hôm nay có ' + h.hom_nay + ' đơn mới.</p>';
    nd.innerHTML = x; ganLink(nd);
    if (window.PTN_LICH_VIEC) window.PTN_LICH_VIEC.khungHomNay(nd); // lịch hẹn, việc tới hạn / quá hạn của tài khoản đang đăng nhập
    if (window.PTN_LICH_TH && coQuyen('phong', 'xem')) window.PTN_LICH_TH.dangHoc().then(l => { const c = document.createElement('div'); c.className = 'card'; c.id = 'hn-lich-th';
      c.innerHTML = '<h2>Phòng đang học thực hành lúc này (' + new Set(l.dang.map(b => b.phong)).size + ')</h2>' + (l.dang.length ? '<div class="lpt-luoi">' + l.dang.map(b => '<div><b>' + esc(b.phong) + '</b>' + window.PTN_LICH_TH.theBuoi(b) + '</div>').join('') + '</div>' : '<div class="note">Không có phòng nào đang học thực hành.</div>') +
        '<p class="note">Hôm nay ' + l.tat.length + ' buổi thực hành' + (l.sap.length ? ', còn ' + l.sap.length + ' buổi sắp tới' : '') + ' · <a href="#/lich-phong-th">Xem lịch phòng thực hành ›</a></p>';
      const cu = nd.querySelector('.card'); if (cu) nd.insertBefore(c, cu); else nd.appendChild(c); }).catch(() => { /* chưa có thời khóa biểu / không có quyền */ });
    nd.querySelectorAll('[data-mo]').forEach(b => { b.onclick = () => hopDon(b.dataset.mo); });
    nd.querySelectorAll('[data-q1]').forEach(b => { b.onclick = async (e) => {
      const [id, hd] = b.dataset.q1.split(':');
      if (hd === 'tra' && !confirm('Xác nhận đã nhận lại phòng / thiết bị của đơn ' + id + '?')) return;
      await chay(e.target, () => api('don_xu_ly', { id, hd, tinh_trang: hd === 'tra' ? 'Bình thường' : undefined })); toast(hd === 'tra' ? 'Đã ghi nhận trả' : 'Đã ghi nhận đòi'); dieuHuong();
    }; });
  }

  // ---------------- Đơn QR1 – QR8 ----------------
  // QR1: tách Nội dung thành Phòng (mỗi phòng một dòng) và Thiết bị – dụng cụ MƯỢN THÊM (mỗi thứ một dòng);
  // thiết bị chọn trong phòng không hiện ở đây – khi giao đơn chúng vào nhật ký sử dụng QR5;
  // riêng thiết bị của kho D11.01 (mang đi phòng khác dùng) hiện cả ở đây để biết đã cho mượn gì (vẫn vào QR5)
  const PHONG_KHO_TB = 'D11.01';
  const dsPhongDon = (d) => String(d.phong || '').split(/\s*,\s*/).filter(Boolean);
  const duoiKho = ' – phòng ' + PHONG_KHO_TB;
  const dsMuonThem = (d) => (d.khung_txt ? ['⏱ Khung giờ – ' + d.khung_txt] : []).concat((d.ten_tb || []).filter(x => x.endsWith(duoiKho)).map(x => x.slice(0, -duoiKho.length) + ' – SL 1 (thiết bị kho ' + PHONG_KHO_TB + ')'))
    .concat((d.nd.dung_cu_ds || []).map(x => x.ten + ' – SL ' + fmt(x.sl) + (x.ghi_chu ? ' (' + x.ghi_chu + ')' : '')))
    .concat(!d.nd.dung_cu_ds && d.nd.dung_cu ? String(d.nd.dung_cu).split(/\s*;\s*/).filter(Boolean) : []);
  const mucDichQR1 = (d) => [d.nd.noi_dung, d.nd.muc_dich].filter(Boolean).join(' · ');
  // các tháng có đơn (mới nhất trước) – lọc / xuất theo tháng
  const thangDon = (ds) => ds.map(d => String(d.tg || '').slice(0, 7)).filter((t, i, a) => /^\d{4}-\d{2}$/.test(t) && a.indexOf(t) === i).sort().reverse();
  const duocXoa = () => laAdmin() || coQuyen('xoa-don', 'xu_ly'); // xóa dữ liệu QR: admin hoặc cán bộ được cấp quyền riêng
  // Chìa khóa – cửa phòng (#/chia-khoa[/ngày]): GV, SV không giữ chìa – nhóm đầu của khối mượn chìa mở cửa rồi trả ngay, nhóm về sau cùng mượn chìa khóa cửa rồi trả (07_DonTrucTuyen.gs dsCua, xlCua, tatCua)
  // 23/12/2026: cửa đã mở sẵn không qua PTN (GV dạy TH mượn chìa Bảo vệ…) – gán GV, GV nhận thông báo; gợi ý GV theo TKB; ghi chú từng đơn; đếm vắng; sổ chìa khóa (ghiChuCua, ckCuaXn, soCua)
  const MO_SAN_AI = [['gv_th', 'GV dạy thực hành (mượn chìa ở Bảo vệ)'], ['gv_ptn', 'GV mượn chìa tại PTN, không quét mã'], ['bao_ve', 'Bảo vệ mở'], ['khac', 'Khác']];
  const MO_SAN_CHIA = [['ptn', 'Chìa đã trả về PTN'], ['gv', 'GV đang giữ chìa'], ['bao_ve', 'Chìa ở Bảo vệ']];
  const MO_SAN_KHOA = [['sv', 'Nhóm SV về sau cùng khóa cửa'], ['gv', 'GV tự khóa cửa'], ['ptn', 'PTN khóa cửa'], ['bao_ve', 'Bảo vệ khóa cửa']];
  const tenMS = (ds, k) => (ds.find(x => x[0] === k) || ['', ''])[1];
  async function manChiaKhoa(p) {
    const ngay = /^\d{4}-\d{2}-\d{2}$/.test(p[1] || '') ? p[1] : homNay();
    const nd = trang('Chìa khóa – cửa phòng · ' + ngayVN(ngay), '<input type="date" id="ck-ngay" value="' + ngay + '"><button class="btn o sm" id="ck-ms-khac">🚪 Ghi phòng đã mở sẵn</button><button class="btn o sm" id="ck-so">📒 Sổ chìa khóa</button><a class="btn o sm" href="#/don/QR1">Đơn QR1</a>');
    const CUA = { dong: ['⬜ Chưa mở', 't-gray'], mo: ['🚪 Đang mở', 't-info'], khoa: ['🔒 Đã khóa', 't-ok'] };
    const hm = ngay === homNay() ? new Date().toTimeString().slice(0, 5) : ngay < homNay() ? '23:59' : '00:00';
    let R = null;
    const vaiTag = (x, k, id) => {
      if (k.ms) { const ms = x.mo_san, laCuoi = id === k.cuoi;
        return '<span class="note">🚪 phòng đã mở sẵn – không lấy chìa</span>' + (laCuoi ? (ms.khoa === 'sv' ? ' <span class="tag t-warn">🔒 khóa cửa</span>' : ' <span class="note">· khóa: ' + esc(tenMS(MO_SAN_KHOA, ms.khoa)) + '</span>') : ''); }
      return id === k.dau && id === k.cuoi ? '<span class="tag t-warn">🔑 mở + 🔒 khóa cửa</span>' : id === k.dau ? '<span class="tag t-warn">🔑 mở cửa</span>' : id === k.cuoi ? '<span class="tag t-warn">🔒 khóa cửa</span>' : '<span class="note">phòng đã mở – không lấy chìa</span>'; };
    const gcTxt = (g) => !g ? '' : '<div class="note" style="margin-top:2px">📝 ' + (g.nhanh || []).map(t => '<span class="tag ' + (t === 'Không đến' ? 't-bad' : t === 'Đến trễ' || t === 'Về sớm' ? 't-warn' : 't-gray') + '">' + esc(t) + '</span>').join(' ') + (g.nd ? ' ' + esc(g.nd) : '') +
      ' <span class="note">· ' + (g.sv ? 'SV thấy' : 'nội bộ') + ' · ' + esc(g.nguoi || '') + '</span></div>';
    const msTxt = (x) => { const ms = x.mo_san; if (!ms) return '';
      return '<div class="pre" style="margin-top:6px;background:#EEF6FF;border-color:#B9D4F2">🚪 <b>Cửa đã mở sẵn</b> lúc ' + esc(ms.gio) + (ms.den ? ' (dự kiến đến ' + esc(ms.den) + ')' : '') + ' – ' + esc(tenMS(MO_SAN_AI, ms.ai)) + ': <b>' + esc(ms.ten) + '</b>' +
        (ms.ma_so ? (ms.xn === 'Đã biết' ? ' <span class="tag t-ok">✓ GV đã xác nhận</span>' : ms.xn ? ' <span class="tag t-bad">✗ GV báo không phải mình</span>' : ' <span class="tag t-gray">⏳ đã báo GV, chưa xác nhận</span>') : ' <span class="note">(chưa có tài khoản – không gửi thông báo)</span>') +
        '<br>' + esc(tenMS(MO_SAN_CHIA, ms.chia)) + ' · ' + esc(tenMS(MO_SAN_KHOA, ms.khoa)) + (ms.da_khoa ? ' · <b>đã khóa lúc ' + esc(String(ms.da_khoa).slice(11, 16)) + '</b>' : '') + (ms.nd ? '<br>Ghi chú: ' + esc(ms.nd) : '') + '</div>'; };
    const thTxt = (x, xl) => !(x.th || []).length ? '' : '<div class="note" style="margin-top:6px">📚 <b>TKB hôm nay:</b> ' + x.th.map((l, i) => esc(l.tu + '–' + l.den + ' · ' + l.mon + (l.lop ? ' – ' + l.lop : '') + (l.nhom ? ' (nhóm ' + l.nhom + ')' : '') + ' · GV ' + (l.gv || '?')) +
      (l.gv_dk.length ? ' ✓' : ' <span title="GV chưa đăng ký trang dùng chung">⚠</span>') + (xl && x.cua !== 'khoa' && !x.chia && !(x.mo_san && x.mo_san.ma_so && l.gv_dk.some(g => g.ma_so === x.mo_san.ma_so)) ? ' <button class="lnk" data-ck-goi-y="' + esc(x.phong) + '|' + i + '">→ GV này đã mở cửa</button>' : '')).join('<br>') + '</div>';
    const ve = (r) => {
      R = r; const xl = coQuyen('don', 'xu_ly');
      nd.innerHTML = '<p class="note">GV, SV không giữ chìa khóa. Nhóm đầu của mỗi khối mượn chìa tại ' + esc(r.noi_chia) + ', mở cửa rồi trả chìa ngay; các nhóm sau (phòng đã mở) chỉ đăng ký QR1 và báo PTN; nhóm về sau cùng mượn chìa khóa cửa rồi trả. Khối = các đơn nối nhau, cách nhau dưới ' + r.khoang_trong + ' phút. Chìa mượn quá ' + r.chia_phut + ' phút chưa trả, hoặc hết giờ mà phòng chưa khóa → hiện cảnh báo. Người dùng báo đã làm xong → bấm <b>✓ Xong – trả phòng</b> ở dòng đơn tại chỗ. ' +
        'Phòng đã được GV / Bảo vệ mở trước (không qua PTN) → bấm <b>🚪 Cửa đã mở sẵn…</b>, gán GV: GV nhận thông báo, nhóm SV đầu không cần mượn chìa. Ghi chú từng sinh viên ở nút <b>✎</b> cuối dòng; ghi "Không đến" từ ' + r.nguong_vang + ' lần (6 tháng) → cảnh báo, báo GVHD.</p>' +
        (r.phong.length ? r.phong.map(x => {
          const ds = [].concat(...x.khoi.map(k => k.ds)), kMo = x.khoi.find(k => k.kt > hm) || x.khoi[x.khoi.length - 1], kKhoa = x.khoi.filter(k => k.bd <= hm).pop() || x.khoi[0];
          const chon = (mac) => ds.length ? '<select data-ck-don title="Người mượn chìa">' + ds.map(d => '<option value="' + esc(d.id) + '"' + (d.id === mac ? ' selected' : '') + '>' + esc(d.tu + '–' + d.den + ' · ' + d.ho_ten) + '</option>').join('') + '</select>' : '';
          const msNut = x.mo_san ? '<button class="btn o sm" data-ck-ms="sua">✎ Sửa ghi nhận mở sẵn</button>' + (x.cua === 'mo' ? '<button class="btn o sm" data-ck="gv_khoa">🔒 ' + (x.mo_san.khoa === 'gv' ? 'GV' : x.mo_san.khoa === 'bao_ve' ? 'Bảo vệ' : 'Đã') + ' khóa cửa' + (x.mo_san.chia === 'gv' ? ', trả chìa' : '') + '</button>' : '') + '<button class="lnk" data-ck="mo_san_xoa">Bỏ ghi nhận</button>'
            : '<button class="btn o sm" data-ck-ms="moi">🚪 Cửa đã mở sẵn…</button>';
          const nut = !xl ? '' : x.chia ? '<button class="btn sm" data-ck="tra">✓ Đã nhận lại chìa – cửa ' + (x.chia.viec === 'mo' ? 'đã mở' : 'đã khóa') + '</button>'
            : (x.cua !== 'mo' ? (ds.length ? chon(kMo.dau) + '<button class="btn sm" data-ck="giao_mo">🔑 Giao chìa mở cửa</button>' : '') + '<button class="btn o sm" data-ck="ptn_mo">PTN tự mở</button>'
              : (ds.length ? chon(kKhoa.cuoi) + '<button class="btn sm" data-ck="giao_khoa">🔒 Giao chìa khóa cửa</button>' : '') + '<button class="btn o sm" data-ck="ptn_khoa">PTN tự khóa</button>') + msNut;
          return '<div class="card"' + (x.canh.some(c => c.muc === 'nang') ? ' style="border-color:#E7B4B0"' : '') + '><div class="btns" style="justify-content:space-between;align-items:center"><h2 style="margin:0">' + esc(x.phong) + (x.ten ? ' – ' + esc(x.ten) : '') + '</h2><span><span class="tag ' + CUA[x.cua][1] + '">' + CUA[x.cua][0] + '</span> ' +
            (x.chia ? '<span class="tag t-warn">🔑 ' + esc(x.chia.ho_ten) + ' mượn chìa để ' + (x.chia.viec === 'mo' ? 'mở' : 'khóa') + ' cửa – từ ' + esc(x.chia.tg.slice(11, 16)) + (x.chia.sdt ? ' – ' + esc(x.chia.sdt) : '') + '</span>' : x.mo_san && x.mo_san.chia !== 'ptn' && x.cua === 'mo' ? '<span class="tag t-warn">🔑 ' + esc(tenMS(MO_SAN_CHIA, x.mo_san.chia)) + '</span>' : '<span class="note">chìa ở PTN</span>') + '</span></div>' +
            x.canh.map(c => '<div class="' + (c.muc === 'nang' ? 'err' : 'note') + '">⚠ ' + esc(c.nd) + '</div>').join('') + msTxt(x) + thTxt(x, xl) +
            x.khoi.map((k, i) => '<div style="margin-top:8px"><b>Khối ' + (i + 1) + ': ' + esc(k.bd) + ' – ' + esc(k.kt) + '</b> <span class="note">· ' + k.ds.length + ' đơn' + (k.ms ? ' · trong thời gian cửa mở sẵn' : '') + '</span></div><div class="tbl-wrap"><table><tbody>' +
              k.ds.map(d => '<tr><td style="white-space:nowrap">' + esc(d.tu + ' – ' + d.den) + '</td><td class="mono"><a href="#/don/QR1/' + esc(d.id) + '">' + esc(d.id) + '</a></td><td><b>' + esc(d.ho_ten) + '</b>' + (d.vang ? ' <span class="tag ' + (d.vang >= r.nguong_vang ? 't-bad' : 't-warn') + '" title="Số lần ghi Không đến trong 6 tháng">vắng ' + d.vang + ' lần</span>' : '') + '<div class="note">' + esc(d.ma_so + (d.sdt ? ' · ' + d.sdt : '')) + '</div>' + (d.md ? '<div class="note" style="color:#1F4E8C">' + esc(d.md) + '</div>' : '') + gcTxt(d.gc) + '</td><td>' + vaiTag(x, k, d.id) + '</td><td>' + tagTT(d.trang_thai) +
                (xl && d.tc && d.trang_thai === 'Đang dùng' ? ' <button class="btn g sm" data-ck-xong="' + esc(d.id) + '" title="Người dùng báo đã làm xong – PTN xác nhận trả phòng (tình trạng bình thường)">✓ Xong – trả phòng</button>' : '') + '</td><td>' + (xl ? '<button class="btn o sm" data-ck-gc="' + esc(d.id) + '" title="Ghi chú sinh viên / đơn">✎</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>').join('') +
            (nut ? '<div class="btns" style="margin-top:8px" data-ck-p="' + esc(x.phong) + '">' + nut + '</div>' : '') +
            (x.ls.length ? '<details style="margin-top:6px"><summary class="note">Lịch sử giao – nhận chìa (' + x.ls.length + ')</summary>' + x.ls.slice().reverse().map(l => '<div class="note">' + esc(String(l.tg).slice(11, 16)) + ' · ' + esc(l.hd) + (l.ho_ten ? ' – ' + esc(l.ho_ten) : '') + ' · ' + esc(l.nguoi) + '</div>').join('') + '</details>' : '') +
            (xl ? '<div style="margin-top:6px"><button class="lnk" data-ck-tat="' + esc(x.phong) + '">Không quản lý chìa phòng này</button></div>' : '') + '</div>';
        }).join('') : '<div class="card empty">Không có phòng nào có đơn QR1 hoặc ghi nhận cửa trong ngày.</div>') +
        (r.tat.length ? '<div class="card"><h2>Phòng không quản lý chìa (' + r.tat.length + ')</h2>' + r.tat.map(t => '<div>' + esc(t.phong) + (t.ten ? ' – ' + esc(t.ten) : '') + (xl ? ' <button class="lnk" data-ck-bat="' + esc(t.phong) + '">Quản lý lại</button>' : '') + '</div>').join('') +
          '<p class="note">Phòng luôn mở hoặc chìa do GV quản lý phòng giữ. Phòng dùng chung do cán bộ PTN quản lý không tính.</p></div>' : '');
      nd.querySelectorAll('[data-ck]').forEach(b => { b.onclick = async (e) => { const box = b.closest('[data-ck-p]'), s = box.querySelector('[data-ck-don]');
        if (b.dataset.ck === 'mo_san_xoa' && !confirm('Bỏ ghi nhận cửa đã mở sẵn phòng ' + box.dataset.ckP + '?')) return;
        const r2 = await chay(e.target, () => api('cua_xl', { phong: box.dataset.ckP, ngay, hd: b.dataset.ck, don: s ? s.value : '' })); toast('Đã ghi: ' + b.textContent); ve(r2); }; });
      nd.querySelectorAll('[data-ck-ms]').forEach(b => { b.onclick = () => hopMoSan(b.closest('[data-ck-p]').dataset.ckP); });
      nd.querySelectorAll('[data-ck-goi-y]').forEach(b => { b.onclick = () => { const [ph, i] = b.dataset.ckGoiY.split('|'); hopMoSan(ph, R.phong.find(x => x.phong === ph).th[+i]); }; });
      nd.querySelectorAll('[data-ck-gc]').forEach(b => { b.onclick = () => hopGhiChu(b.dataset.ckGc); });
      nd.querySelectorAll('[data-ck-xong]').forEach(b => { b.onclick = async (e) => { const id = b.dataset.ckXong;
        if (!confirm('Xác nhận đơn ' + id + ' đã làm xong, trả phòng – tình trạng bình thường?\nCó hư hỏng / thiếu: mở đơn để ghi tình trạng.')) return;
        const r = await chay(e.target, () => api('don_xu_ly', { id, hd: 'xong_tc' })); toast('Đã xong – trả phòng: ' + id); ve(await api('cua_ds', { ngay }));
        const k = (r.cua_sau || []).filter(x => x.khoa); if (k.length) alert(k.map(x => '🔒 Phòng ' + x.phong + ' không còn ai đăng ký – giao chìa cho ' + r.ho_ten + ' khóa cửa rồi trả chìa, hoặc PTN tự khóa.').join('\n')); }; });
      nd.querySelectorAll('[data-ck-tat],[data-ck-bat]').forEach(b => { b.onclick = async (e) => { const ph = b.dataset.ckTat || b.dataset.ckBat;
        if (b.dataset.ckTat && !confirm('Không quản lý chìa phòng ' + ph + '? (phòng luôn mở, hoặc chìa do GV quản lý phòng giữ)')) return;
        ve(await chay(e.target, () => api('cua_tat', { phong: ph, tat: b.dataset.ckTat ? 1 : 0, ngay }))); }; });
    };
    // hộp "Cửa đã mở sẵn": ph = phòng ('' = chọn phòng), goiY = dòng TKB được chọn (điền sẵn GV dạy TH, giờ)
    const hopMoSan = (ph, goiY) => {
      const x = ph ? R.phong.find(y => y.phong === ph) || { phong: ph, th: (R.th_ngay || {})[ph.toUpperCase().replace(/^([A-Z]+)0+(?=\d)/, '$1')] || [] } : null, ms = (x && x.mo_san) || {};
      const gv = goiY ? (goiY.gv_dk[0] || {}).ma_so || '' : ms.ma_so || '', bayGio = ngay === homNay() ? new Date().toTimeString().slice(0, 5) : '07:00';
      const thDs = x ? x.th || [] : [];
      moHop('<h2>🚪 Cửa đã mở sẵn' + (x ? ' – phòng ' + esc(x.phong) : '') + '</h2><p class="note" style="margin-top:0">Phòng được mở trước, không qua PTN (GV dạy thực hành mượn chìa ở Bảo vệ, GV mượn chìa tại PTN không quét mã…). Lưu xong: phòng chuyển "Đang mở", nhóm SV đầu không cần mượn chìa; GV được gán nhận thông báo và xác nhận ở "Đơn của tôi".</p>' +
        (thDs.length ? '<div class="pre" style="margin-bottom:8px">📚 Gợi ý theo TKB ' + ngayVN(ngay) + ':<br>' + thDs.map((l, i) => '<button type="button" class="btn o sm" style="margin:2px 0" data-ms-th="' + i + '">' + esc(l.tu + '–' + l.den + ' · GV ' + (l.gv || '?') + ' · ' + l.mon) + (l.gv_dk.length ? '' : ' ⚠') + '</button>').join('<br>') + '<div class="note">⚠ = GV chưa đăng ký trang dùng chung: ghi tên ở ô "Tên người mở", không gửi được thông báo.</div></div>' : '') +
        '<form id="f-ms" class="form-grid">' +
        (x ? '' : o('phong', 'Phòng', { select: [['', '— Chọn phòng —']].concat((R.phong_ds || []).map(y => [y.ma, y.ma + (y.ten ? ' – ' + y.ten : '')])), req: 1, full: 1 })) +
        o('ai', 'Ai đã mở cửa', { select: MO_SAN_AI, v: goiY ? 'gv_th' : ms.ai || 'gv_th', full: 1 }) +
        o('ma_so', 'Giảng viên (đã đăng ký trang dùng chung – nhận thông báo)', { select: [['', '— Không chọn / GV chưa đăng ký —']].concat((R.gv_dk || []).map(g => [g.ma_so, g.ho_ten + (g.bo_mon ? ' – ' + g.bo_mon : '')])), v: gv, full: 1 }) +
        o('ten', 'Tên người mở (khi không chọn GV ở trên)', { v: goiY && !gv ? goiY.gv : !ms.ma_so ? ms.ten || '' : '', full: 1, ph: 'VD: ThS. Nguyễn Văn A, Bảo vệ ca sáng…' }) +
        o('gio', 'Mở cửa lúc', { type: 'time', v: goiY ? goiY.tu : ms.gio || bayGio }) + o('den', 'Dự kiến xong lúc', { type: 'time', v: goiY ? goiY.den : ms.den || '' }) +
        o('chia', 'Chìa khóa hiện ở đâu', { select: MO_SAN_CHIA, v: ms.chia || (goiY ? 'bao_ve' : 'ptn') }) + o('khoa', 'Ai khóa cửa', { select: MO_SAN_KHOA, v: ms.khoa || 'sv' }) +
        o('nd', 'Ghi chú', { v: ms.nd || '', full: 1, ph: 'VD: GV mượn chìa lúc 6:45 tại Bảo vệ, dạy lớp DHDS20A…' }) +
        '<div class="full btns"><button class="btn">Lưu – báo GV</button><button type="button" class="btn o" id="ms-huy">Hủy</button></div></form>', (h) => {
        h.querySelector('#ms-huy').onclick = dongHop;
        h.querySelectorAll('[data-ms-th]').forEach(b => { b.onclick = () => { const l = thDs[+b.dataset.msTh], f = h.querySelector('#f-ms');
          f.ai.value = 'gv_th'; f.ma_so.value = (l.gv_dk[0] || {}).ma_so || ''; f.ten.value = l.gv_dk.length ? '' : l.gv; f.gio.value = l.tu; f.den.value = l.den; if (f.chia.value === 'ptn') f.chia.value = 'bao_ve'; }; });
        h.querySelector('#f-ms').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target), phong = x ? x.phong : v.phong;
          if (!phong) return toast('Chọn phòng', true);
          if (!v.ma_so && !v.ten) return toast('Chọn GV hoặc ghi tên người mở cửa', true);
          const r2 = await chay(e.submitter, () => api('cua_xl', Object.assign(v, { phong, ngay, hd: 'mo_san' })));
          dongHop(); toast('Đã ghi cửa mở sẵn phòng ' + phong + (v.ma_so ? ' – đã báo GV' : '')); ve(r2); };
      });
    };
    // hộp ghi chú một đơn QR1: nút chọn nhanh + ghi tự do; SV thấy hay nội bộ
    const hopGhiChu = (id) => {
      const d = [].concat(...R.phong.map(x => [].concat(...x.khoi.map(k => k.ds)))).find(y => y.id === id) || {}, g = d.gc || {};
      moHop('<h2>✎ Ghi chú – ' + esc(id) + '</h2><p style="margin-top:0"><b>' + esc(d.ho_ten || '') + '</b> – ' + esc(d.ma_so || '') + ' · ' + esc((d.tu || '') + '–' + (d.den || '')) + (d.vang ? ' · <span class="tag t-warn">đã vắng ' + d.vang + ' lần</span>' : '') + '</p><form id="f-gc">' +
        '<div class="btns" style="flex-wrap:wrap">' + R.gc_nhanh.map(t => '<label class="chip" style="cursor:pointer"><input type="checkbox" name="nh" value="' + esc(t) + '"' + ((g.nhanh || []).indexOf(t) >= 0 ? ' checked' : '') + '> ' + esc(t) + '</label>').join('') + '</div>' +
        '<div class="form-grid" style="margin-top:8px">' + o('nd', 'Ghi thêm', { v: g.nd || '', full: 1, ph: 'VD: vào cùng ThS. A lúc 7:30; đến trễ 40 phút…' }) +
        o('sv', 'Ai thấy ghi chú', { select: [['0', 'Chỉ PTN (nội bộ)'], ['1', 'Cả sinh viên (hiện ở Đơn của tôi)']], v: g.sv ? '1' : '0', full: 1 }) + '</div>' +
        '<p class="note">"Không đến" từ ' + R.nguong_vang + ' lần trong 6 tháng: hiện cảnh báo ở đây, đơn thuộc hồ sơ đề tài thì báo GVHD. Bỏ chọn hết và xóa chữ → xóa ghi chú.</p>' +
        '<div class="btns"><button class="btn">Lưu ghi chú</button><button type="button" class="btn o" id="gc-huy">Hủy</button></div></form>', (h) => {
        h.querySelector('#gc-huy').onclick = dongHop;
        h.querySelector('#f-gc').onsubmit = async (e) => { e.preventDefault(); const f = e.target, nhanh = [...f.querySelectorAll('[name=nh]:checked')].map(c => c.value);
          const r2 = await chay(e.submitter, () => api('cua_gc', { id, ngay, nhanh, nd: f.querySelector('[name=nd]').value, sv: f.querySelector('[name=sv]').value === '1' ? 1 : 0 }));
          dongHop(); toast('Đã lưu ghi chú ' + id + (r2.bao ? ' – ' + r2.bao : r2.so_vang >= R.nguong_vang ? ' – ' + d.ho_ten + ' đã vắng ' + r2.so_vang + ' lần' : '')); ve(r2); };
      });
    };
    // sổ theo dõi chìa khóa – cửa phòng: chọn khoảng ngày → xem trước, in, tải Excel
    const hopSo = () => {
      const dau = ngay.slice(0, 8) + '01';
      moHop('<h2>📒 Sổ theo dõi chìa khóa – cửa phòng</h2><p class="note" style="margin-top:0">Giao – nhận chìa, mở / khóa cửa, cửa đã mở sẵn, GV xác nhận, ghi chú từng đơn. Dùng làm minh chứng (cũng có ở menu Hồ sơ kiểm định).</p><form id="f-so" class="form-grid">' +
        o('tu', 'Từ ngày', { type: 'date', v: dau }) + o('den', 'Đến ngày', { type: 'date', v: ngay }) + '<div class="full btns"><button class="btn">Xem – in – tải Excel</button></div></form>', (h) => {
        h.querySelector('#f-so').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target), s = await chay(e.submitter, () => api('cua_so', v)); dongHop();
          window.PTN_IN.xemTruoc({ ten: 'So chia khoa ' + s.tu + ' ' + s.den, trang: [bangSoCua(s)] }); };
      });
    };
    ve(await api('cua_ds', { ngay }));
    $('ck-ngay').onchange = (e) => { if (e.target.value) location.hash = '#/chia-khoa/' + e.target.value; };
    $('ck-ms-khac').onclick = () => hopMoSan('');
    $('ck-so').onclick = hopSo;
  }
  const bangSoCua = (s) => window.PTN_IN.bang({ ten: 'So chia khoa', huong: 'ngang', ky: KY_BC, tieuDe: 'SỔ THEO DÕI CHÌA KHÓA – CỬA PHÒNG THÍ NGHIỆM', phuDe: 'Từ ngày ' + ngayVN(s.tu) + ' đến ngày ' + ngayVN(s.den) + ' · ' + s.dong.length + ' dòng',
    cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'NGÀY', rong: 11 }, { ten: 'GIỜ', rong: 7, can: 'c' }, { ten: 'PHÒNG', rong: 10 }, { ten: 'NỘI DUNG', rong: 48 }, { ten: 'NGƯỜI MƯỢN / LIÊN QUAN', rong: 24 }, { ten: 'MÃ ĐƠN', rong: 12 }, { ten: 'NGƯỜI GHI', rong: 16 }],
    dong: s.dong.length ? s.dong.map((x, i) => [i + 1, ngayVN(x.ngay), x.gio, x.phong, x.viec, x.nguoi, x.don, x.ghi]) : [['', '', '', '', 'Chưa có dữ liệu', '', '', '']] });
  window.PTN_SO_CUA = bangSoCua; // dùng ở Hồ sơ kiểm định
  async function manDon(p) {
    const qr = /^QR[1-8]$/.test(p[1] || '') ? p[1] : 'QR1';
    const tabs = Object.keys(QR_TEN).map(k => '<a class="btn sm ' + (k === qr ? 'chon' : 'o') + '" href="' + (k === 'QR7' ? '#/de-tai' : '#/don/' + k) + '" title="' + esc(QR_TEN[k]) + '">' + k + '</a>').join('');
    const nd = trang(qr === 'QR7' ? '🌙 Thí nghiệm ngoài giờ (QR7) · đơn đăng ký đợt' : 'Đơn ' + qr + ' · ' + esc(QR_TEN[qr]), (qr === 'QR7' ? '<a class="btn o sm" href="#/de-tai">🎓 Hồ sơ đề tài</a>' : '') + (qr === 'QR1' ? '<a class="btn o sm" href="#/chia-khoa">🔑 Chìa khóa – cửa phòng</a>' : '') + '<button class="btn o sm" id="b-xuat" title="Theo tháng đang chọn (hoặc tất cả)">Xuất Excel / in</button>', '<span class="btns">' + tabs + '</span>');
    const ds = await api('don_ds', { qr }); S.cache.don = ds;
    const laNG = (d) => d.nd && (d.nd.muc === 'ngoai_gio' || d.nd.muc === 'ngd'), locNG = () => !!($('f-ng') && $('f-ng').checked);
    const dem = (f) => ds.filter(f).length, mo = (d) => ['Đã trả – hoàn tất', 'Đã cấp phát', 'Từ chối'].indexOf(d.trang_thai) < 0;
    nd.innerHTML = '<div class="tools"><input type="search" id="q" placeholder="Tìm tên, MSSV, mã đơn, phòng, nội dung…"><select id="f-tt">' +
      [['chua', 'Chưa xong (' + dem(mo) + ')'], ['Chờ duyệt', 'Chờ duyệt (' + dem(d => d.trang_thai === 'Chờ duyệt') + ')'], ['Đã duyệt', 'Đã duyệt (' + dem(d => d.trang_thai === 'Đã duyệt') + ')'],
        ['dang', 'Đang mượn / đang dùng (' + dem(d => d.trang_thai === 'Đang mượn' || d.trang_thai === 'Đang dùng') + ')'],
        ...(qr === 'QR1' ? [['mang', '📦 Mang đi – chưa thu lại (' + dem(d => d.mang_di && d.trang_thai === 'Đang mượn') + ')'], ['tc', '📍 Tại chỗ (' + dem(d => d.nd.tai_cho) + ')']] : []), ['qh', 'Quá hạn (' + dem(d => d.qua_han) + ')'],
        qr === 'QR3' ? ['Đã cấp phát', 'Đã cấp phát (' + dem(d => d.trang_thai === 'Đã cấp phát') + ')'] : ['Đã trả – hoàn tất', 'Hoàn tất (' + dem(d => d.trang_thai === 'Đã trả – hoàn tất') + ')'], ['Từ chối', 'Từ chối (' + dem(d => d.trang_thai === 'Từ chối') + ')'], ['', 'Tất cả (' + ds.length + ')']]
        .map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '</select>' +
      // tháng gửi đơn: xem, xuất Excel / in theo tháng hoặc tất cả
      '<select id="f-th" title="Tháng gửi đơn"><option value="">Tất cả các tháng (' + ds.length + ')</option>' + thangDon(ds).map(t => '<option value="' + t + '">Tháng ' + t.slice(5) + '/' + t.slice(0, 4) + ' (' + ds.filter(d => String(d.tg).slice(0, 7) === t).length + ')</option>').join('') + '</select>' +
      (qr === 'QR1' ? '<label class="check" style="margin:0"><input type="checkbox" id="f-ng"> Thí nghiệm ngoài giờ (' + dem(laNG) + ')</label>' : '') + '<label class="check" style="margin:0"><input type="checkbox" id="f-nghi"> Nghi đăng ký thay</label>' + (duocXoa() ? '<button class="btn red o sm" id="b-xoa-chon" disabled>🗑 Xóa đơn đã chọn</button>' : '') + '</div><div id="kq"></div>';
    const ve = () => {
      const q = boDau($('q').value), tt = $('f-tt').value, nghi = $('f-nghi').checked, th = $('f-th').value;
      const l = ds.filter(d => (!th || String(d.tg).slice(0, 7) === th) && (!q || boDau([d.id, d.ho_ten, d.ma_so, d.sdt, tomTat(d)].join(' ')).indexOf(q) >= 0) && (!nghi || d.nghi) && (!locNG() || laNG(d)) &&
        (tt === '' || (tt === 'chua' ? mo(d) : tt === 'mang' ? d.mang_di && d.trang_thai === 'Đang mượn' : tt === 'tc' ? !!d.nd.tai_cho : tt === 'dang' ? (d.trang_thai === 'Đang mượn' || d.trang_thai === 'Đang dùng') : tt === 'qh' ? d.qua_han : d.trang_thai === tt)));
      $('kq').innerHTML = !l.length ? '<div class="card empty">Không có đơn nào.</div>' : '<div class="tbl-wrap"><table><thead><tr>' + (duocXoa() ? '<th style="width:28px"><input type="checkbox" id="chon-het-don" title="Chọn tất cả đơn đang hiện"></th>' : '') + '<th>Mã đơn</th><th>Gửi lúc</th><th>Người đăng ký</th>' + ((qr === 'QR1' || qr === 'QR7') ? '<th>Phòng</th><th>Thiết bị – dụng cụ mượn thêm</th>' : '<th>Nội dung</th>') + '<th>Thời gian</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
        l.slice(0, 500).map(d => '<tr class="click' + (d.mang_di && mo(d) && d.trang_thai !== 'Từ chối' ? (d.qua_han ? ' don-qh' : ' don-mang') : '') + '" data-id="' + esc(d.id) + '">' + (duocXoa() ? '<td><input type="checkbox" data-chon-don="' + esc(d.id) + '"></td>' : '') + '<td class="mono">' + esc(d.id) + '</td><td style="white-space:nowrap">' + ngayVN(d.tg) + '</td><td><b>' + esc(d.ho_ten) + '</b><div class="note">' + esc(d.ma_so + ' · ' + d.doi_tuong) + '</div>' +
          (d.nghi ? '<span class="tag t-bad" title="Một máy gửi cho nhiều người, hoặc một người gửi từ nhiều máy">⚠ nghi đăng ký thay</span>' : '') + (d.nd.dang_ky_thay ? ' <span class="tag t-gray">SV đăng ký thay GV</span>' : '') + (laNG(d) ? ' <span class="tag t-warn" title="' + esc(d.nd.xn_txt || '') + '">🌙 ' + (d.nd.muc === 'ngd' ? 'buổi ngoài giờ – đợt ' + esc(d.nd.ngd) : 'đợt ngoài giờ') + '</span>' : '') + '</td>' + (qr === 'QR1'
            ? '<td style="white-space:nowrap">' + dsPhongDon(d).map(x => '<div><b>' + esc(x) + '</b></div>').join('') + (d.mang_di ? (mo(d) ? '<div><span class="tag t-warn">📦 Mang đi – phải thu lại</span></div>' : '<div class="note">📦 mang đi</div>') : d.nd.tai_cho ? '<div class="note">📍 tại chỗ</div>' : '') +
              (d.nd.su_co && d.trang_thai === 'Đang dùng' ? '<div><span class="tag t-bad">⚠ báo sự cố</span></div>' : '') + (d.nd.ly_cho && d.trang_thai === 'Chờ duyệt' ? '<div class="note" style="white-space:normal;max-width:220px">⏳ ' + esc(d.nd.ly_cho) + '</div>' : '') + '</td><td>' +
              (dsMuonThem(d).length ? dsMuonThem(d).map(x => '<div>• ' + esc(x) + '</div>').join('') : '<div class="note">—</div>') +
              (mucDichQR1(d) ? '<div class="note" style="margin-top:4px">' + esc(mucDichQR1(d)) + '</div>' : '') + '</td>'
            : '<td>' + esc(tomTat(d)).slice(0, 200) + '</td>') + '<td>' + thoiGian(d) + '</td><td>' + tagTT(d.trang_thai, d.qua_han) + '</td><td class="btns">' + nutNhanh(d) + '</td></tr>').join('') +
        '</tbody></table></div>' + (l.length > 500 ? '<p class="note">Hiện 500 / ' + l.length + ' đơn – lọc thêm để xem.</p>' : '');
      S.cache.donIds = l.slice(0, 500).map(d => d.id);
      $('kq').querySelectorAll('tr[data-id]').forEach(tr => { tr.onclick = (e) => { if (e.target.closest('button') || e.target.closest('input')) return; hopDon(tr.dataset.id); }; });
      if (duocXoa()) {
        const capNhatXoa = () => { const n = $('kq').querySelectorAll('[data-chon-don]:checked').length; $('b-xoa-chon').disabled = !n; $('b-xoa-chon').textContent = '🗑 Xóa đơn đã chọn' + (n ? ' (' + n + ')' : ''); };
        $('kq').querySelectorAll('[data-chon-don]').forEach(c => { c.onchange = capNhatXoa; });
        if ($('chon-het-don')) $('chon-het-don').onchange = (e) => { $('kq').querySelectorAll('[data-chon-don]').forEach(c => { c.checked = e.target.checked; }); capNhatXoa(); };
        capNhatXoa();
      }
      $('kq').querySelectorAll('[data-nhanh]').forEach(b => { b.onclick = async (e) => {
        const [id, hd] = b.dataset.nhanh.split(':'), d = ds.find(x => x.id === id);
        if (hd === 'mo') return hopDon(id);
        if (hd === 'xong_tc' && !confirm('Xác nhận ' + (d ? d.ho_ten + ' ' : '') + '(' + id + ') đã làm xong, trả phòng – tình trạng bình thường?\nCó hư hỏng / thiếu: mở đơn để ghi tình trạng.')) return;
        const r = await chay(e.target, () => api('don_xu_ly', { id, hd })); toast(b.textContent + ': ' + id); baoCuaSau(r); dieuHuong();
      }; });
    };
    ['q', 'f-tt', 'f-nghi', 'f-th', 'f-ng'].forEach(id => { if (!$(id)) return; $(id).oninput = ve; $(id).onchange = ve; });
    ve();
    if ($('b-xoa-chon')) $('b-xoa-chon').onclick = async (e) => {
      const ids = [...$('kq').querySelectorAll('[data-chon-don]:checked')].map(c => c.dataset.chonDon); if (!ids.length) return;
      if (!confirm('Xóa ' + ids.length + ' đơn: ' + ids.join(', ') + '?\nĐơn biến mất khỏi danh sách, thống kê, Đơn của tôi; thu hồi được ở Lịch sử tải file.')) return;
      const r = await chay(e.target, () => api('don_xoa', { ids })); toast('Đã xóa ' + r.so_don + ' đơn'); dieuHuong(); };
    // xuất Excel / in: theo tháng đang chọn (hoặc tất cả)
    $('b-xuat').onclick = () => { const th = $('f-th').value, ng = locNG(), dsX = ds.filter(d => (!th || String(d.tg).slice(0, 7) === th) && (!ng || laNG(d))), nhanTh = th ? 'tháng ' + th.slice(5) + '/' + th.slice(0, 4) : 'tất cả các tháng';
      window.PTN_IN.xemTruoc({ ten: 'Don ' + qr + ' ' + (th || homNay()), trang: [window.PTN_IN.bang({ ten: 'Don ' + qr, huong: 'ngang', ky: KY_BC, tieuDe: (qr === 'QR7' ? 'DANH SÁCH ĐĂNG KÝ THÍ NGHIỆM NGOÀI GIỜ (QR7)' : ng ? 'DANH SÁCH BUỔI THÍ NGHIỆM NGOÀI GIỜ (ĐƠN QR1)' : 'DANH SÁCH ĐƠN ' + qr + ' – ' + QR_TEN[qr].toUpperCase()) + (th ? ' – THÁNG ' + th.slice(5) + '/' + th.slice(0, 4) : ''),
      phuDe: 'Xuất ngày ' + ngayVN(homNay()) + ' · ' + nhanTh + ' · ' + dsX.length + ' đơn', cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'MÃ ĐƠN', rong: 10 }, { ten: 'GỬI LÚC', rong: 15 }, { ten: 'HỌ TÊN', rong: 20 }, { ten: 'MSSV / MÃ VC', rong: 12 }, { ten: 'ĐIỆN THOẠI', rong: 12 },
        ...((qr === 'QR1' || qr === 'QR7') ? [{ ten: 'PHÒNG', rong: 14 }, { ten: 'THIẾT BỊ – DỤNG CỤ MƯỢN THÊM', rong: 30 }, { ten: 'NỘI DUNG – MỤC ĐÍCH', rong: 20 }] : [{ ten: 'NỘI DUNG', rong: 42 }]),
        { ten: 'THỜI GIAN', rong: 22 }, { ten: 'TRẠNG THÁI', rong: 15 }, { ten: 'NGƯỜI XỬ LÝ', rong: 15 }],
      dong: dsX.map((d, i) => [i + 1, d.id, ngayVN(d.tg), d.ho_ten, d.ma_so, d.sdt].concat((qr === 'QR1' || qr === 'QR7') ? [dsPhongDon(d).join('\n'), dsMuonThem(d).join('\n'), mucDichQR1(d)] : [tomTat(d)],
        [thoiGian(d), d.trang_thai + (d.qua_han ? ' (quá hạn)' : ''), d.nguoi_xu_ly])) })] }); };
    if (p[2]) hopDon(decodeURIComponent(p[2]));
  }
  function nutNhanh(d) {
    const b = (hd, t, cls) => '<button class="btn ' + (cls || 'o') + ' sm" data-nhanh="' + esc(d.id) + ':' + hd + '">' + t + '</button>';
    const coBang = d.qr === 'QR3' || d.qr === 'QR8';
    if (d.qr === 'QR1' && d.nd.tai_cho && d.trang_thai !== 'Đang mượn') return d.trang_thai === 'Chờ duyệt' ? b('duyet', 'Duyệt') : d.trang_thai === 'Đang dùng' && d.nd.su_co ? b('mo', 'Xử lý sự cố', 'red o') : d.trang_thai === 'Đang dùng' ? b('xong_tc', '✓ Xong – trả phòng', 'g') : ''; // tại chỗ: tự chạy (đơn cũ đã giao tay: nhận trả như thường)
    if (d.trang_thai === 'Chờ duyệt') return (coBang ? b('mo', 'Xem – cấp') : b('duyet', 'Duyệt') + b('giao', { QR4: 'Giao chìa', QR6: 'Giao tủ' }[d.qr] || 'Giao', ''));
    if (d.trang_thai === 'Đã duyệt') return coBang ? b('mo', 'Cấp / giao', '') : b('giao', { QR4: 'Giao chìa', QR6: 'Giao tủ' }[d.qr] || 'Giao', '');
    if (d.trang_thai === 'Đang mượn' || d.trang_thai === 'Đang dùng') return b('mo', d.qr === 'QR5' ? 'Kết thúc' : 'Nhận trả');
    return '';
  }
  const TINH_TRANG_TRA = { QR1: ['Bình thường', 'Hư hỏng', 'Thiếu'], QR2: ['Bình thường', 'Hỏng – chờ sửa', 'Thiếu phụ kiện'], QR4: ['Bình thường', 'Chưa vệ sinh', 'Hư hỏng'], QR5: ['Bình thường', 'Bất thường – hư hỏng'] };
  const ND_TEN = { noi_dung: 'Nội dung', muc_dich: 'Mục đích', gvhd: 'GVHD / GV dạy', dung_cu: 'Thiết bị, dụng cụ mượn thêm', so_nguoi: 'Số người', tinh_trang_truoc: 'Tình trạng trước', tinh_trang_sau: 'Tình trạng sau',
    ten_mon: 'Môn thực hành', khong_bb: 'Không ghi vào biên bản', de_tai: 'Đề tài', dung_cho: 'Dùng cho',
    ghi_chu_sau: 'Mô tả sau sử dụng', do_dung: 'Đồ dùng trong tủ', bai: 'Bài thực hành', ly_do: 'Lý do cấp bổ sung', noi_su_dung: 'Nơi sử dụng', hoc_phan: 'Học phần / lớp', ghi_chu: 'Ghi chú', dang_ky_thay: 'Lưu ý', so_lan_doi: 'Số lần đã đòi trả', nhanh: 'Mượn cho', ten_mon: 'Môn thực hành', ten_hs: 'Đề tài', lop_th: 'Lớp – nhóm', nhom_txt: 'Nhóm sinh viên (ngoài giờ)', xn_txt: 'Xác nhận GV (ngoài giờ)', ngd: 'Theo đợt ngoài giờ' };
  const DUNG_CHO = { lop: 'Lớp thực hành', hs: 'Đồ án / đề tài của sinh viên', ca_nhan: 'Đề tài cá nhân' }; // QR2
  async function hopDon(id) {
    const d = await api('don_ct', { id }), dsId = S.cache.donIds || [], vt = dsId.indexOf(id);
    const tt = d.trang_thai, dangMo = tt === 'Đang mượn' || tt === 'Đang dùng', coBang = d.qr === 'QR3' || d.qr === 'QR8', choGiao = tt === 'Chờ duyệt' || tt === 'Đã duyệt';
    const kv = [['Người đăng ký', d.ho_ten + ' – ' + d.ma_so + ' (' + d.doi_tuong + ')'], ['Lớp / bộ môn', [d.lop, d.bo_mon].filter(Boolean).join(' · ')], ['Liên hệ', [d.sdt, d.email].filter(Boolean).join(' · ')],
      ['Phòng', d.qr === 'QR1' ? dsPhongDon(d).join('\n') : d.phong], ['Tủ', d.tu], ['Thiết bị', d.qr === 'QR1' ? '' : d.ten_tb.join('; ')],
      ['Thiết bị, dụng cụ mượn thêm', d.qr === 'QR1' || d.qr === 'QR7' ? dsMuonThem(d).join('\n') : ''], ['Lớp học phần', d.lop_hp], ['Từ', ngayVN(d.tu_ngay)], ['Đến / hạn', ngayVN(d.den_ngay)]]
      .concat(Object.keys(ND_TEN).filter(k => d.nd[k] && !((d.qr === 'QR1' || d.qr === 'QR7') && k === 'dung_cu')).map(k => [ND_TEN[k], k === 'dung_cho' ? DUNG_CHO[d.nd[k]] || d.nd[k] : String(d.nd[k])])).filter(x => x[1]);
    let h = (vt >= 0 ? '<div class="nav-ds" style="float:right"><button class="btn o sm" data-nav="' + esc(dsId[vt - 1] || '') + '"' + (vt ? '' : ' disabled') + '>‹ Trước</button><span class="note">' + (vt + 1) + ' / ' + dsId.length + '</span><button class="btn o sm" data-nav="' + esc(dsId[vt + 1] || '') + '"' + (vt < dsId.length - 1 ? '' : ' disabled') + '>Tiếp ›</button></div>' : '') +
      '<h2>' + d.qr + ' · ' + esc(d.id) + ' ' + tagTT(tt, d.qua_han) + '</h2><p class="note">' + esc(QR_TEN[d.qr]) + ' · gửi ' + ngayVN(d.tg) + ' · mã máy ' + esc(d.ma_may) + '</p>' +
      (window.PTN_DON_QR && window.PTN_DON_QR.coMau(d.qr) ? '<div class="btns" style="margin-bottom:8px"><button class="btn o sm" id="b-in-don">🖨 ' + esc(window.PTN_DON_QR.TEN[d.qr]) + ' – xem trước, in / Word</button>' + (window.PTN_DON_QR.coBienBan(d) ? '<button class="btn o sm" id="b-in-bb8">🖨 Biên bản bàn giao dụng cụ</button>' : '') + '</div>' : '') +
      (d.cung_may.length ? '<p class="err">⚠ Máy này cũng gửi đơn cho: ' + esc(d.cung_may.join('; ')) + ' – kiểm tra thẻ SV / CCCD khi giao đồ.</p>' : '') +
      (d.ly_do ? '<p class="err">Lý do từ chối: ' + esc(d.ly_do) + '</p>' : '') +
      '<dl class="kv">' + kv.map(x => '<dt>' + esc(x[0]) + '</dt><dd style="white-space:pre-line">' + esc(x[1]) + '</dd>').join('') +
      (d.hs ? '<dt>Hồ sơ đề tài</dt><dd><a href="#/de-tai/' + esc(d.hs) + '">' + esc(d.hs) + '</a></dd>' : '') + (d.bb ? '<dt>Biên bản</dt><dd><a href="#/bien-ban/' + encodeURIComponent(d.bb) + '">' + esc(d.bb) + '</a> ' + esc(d.ten_bb || '') + '</dd>' : '') + '</dl>';
    if (coBang) h += '<h2 style="margin-top:12px">' + (d.qr === 'QR3' ? 'Hóa chất – vật tư đề nghị' : 'Dụng cụ mượn thêm') + '</h2><div class="tbl-wrap"><table><thead><tr><th>Tên</th><th>ĐVT</th><th class="num">Đề nghị</th>' + (choGiao ? '<th style="width:110px">Thực ' + (d.qr === 'QR3' ? 'cấp' : 'giao') + '</th>' : '') + '</tr></thead><tbody>' +
      d.nd.dong.map((x, i) => '<tr><td>' + esc(x.ten) + (x.dong ? '' : ' <span class="tag t-warn">ngoài biên bản</span>') + '</td><td>' + esc(x.dvt) + '</td><td class="num">' + fmt(x.sl) + '</td>' + (choGiao ? '<td><input type="number" step="any" min="0" data-i="' + i + '" value="' + esc(x.sl) + '"></td>' : '') + '</tr>').join('') + '</tbody></table></div>';
    if (choGiao && d.qr === 'QR3' && !d.bb) h += '<div id="chon-bb"></div>';
    // đơn đợt ngoài giờ: từng dòng xác nhận (GV dạy TH, GV quản lý phòng) – chưa khớp tài khoản thì PTN chọn GV đã đăng ký
    if (d.nd.muc === 'ngoai_gio' && (d.nd.xn || []).length) h += '<h2 style="margin-top:12px">Xác nhận của giảng viên</h2><div class="tbl-wrap"><table><thead><tr><th>Vai trò</th><th>Giảng viên</th><th>Tình trạng</th>' + (tt === 'Chờ duyệt' ? '<th>Chỉ định GV (đã đăng ký trang dùng chung)</th>' : '') + '</tr></thead><tbody>' +
      d.nd.xn.map((x, i) => '<tr><td>' + (x.vai === 'th' ? 'GV dạy thực hành' : 'GV quản lý phòng ' + esc(x.phong)) + '</td><td>' + esc(x.ten || '—') + (x.ten_tkb !== undefined && x.ten_tkb !== x.ten ? '<div class="note">theo dữ liệu: ' + esc(x.ten_tkb || '—') + '</div>' : '') + '</td><td>' +
        (x.tt === 'Đồng ý' ? '<span class="tag t-ok">✓ Đồng ý</span>' : x.tt ? '<span class="tag t-bad">✗ ' + esc(x.tt) + '</span>' : (x.ma_so || []).length ? '<span class="tag t-gray">⏳ chờ xác nhận' + (x.gan ? ' (PTN chỉ định)' : '') + '</span>' : '<span class="tag t-warn">⚠ chưa khớp tài khoản</span>') + '</td>' +
        (tt === 'Chờ duyệt' ? '<td>' + (x.tt ? '' : '<div class="btns" style="flex-wrap:nowrap"><select data-gv-xn="' + i + '" style="min-width:180px"><option value="">— Chọn GV —</option>' + (d.gv_dk || []).map(g => '<option value="' + esc(g.ma_so) + '"' + ((x.ma_so || []).length === 1 && x.ma_so[0] === g.ma_so ? ' selected' : '') + '>' + esc(g.ho_ten + (g.bo_mon ? ' – ' + g.bo_mon : '')) + '</option>').join('') + '</select><button class="btn o sm" data-gan-xn="' + i + '">Gán</button></div>') + '</td>' : '') + '</tr>').join('') +
      '</tbody></table></div><p class="note">Hệ thống tự tìm GV theo tên (bỏ ThS., TS.…). Tên lệch hoặc GV đăng ký sau khi SV gửi đơn → chọn đúng GV rồi bấm <b>Gán</b>: GV nhận thông báo và xác nhận ở "Đơn của tôi".</p>';
    h += '<h2 style="margin-top:12px">Xử lý</h2><div id="xl">';
    if (d.nd.muc === 'ngoai_gio' && ['Đã duyệt', 'Đang mượn', 'Đang dùng'].indexOf(tt) >= 0) h += '<div class="btns"><button class="btn red o" data-hd="ket_thuc_ng">🌙 Kết thúc đợt ngoài giờ</button></div><p class="note">Đợt đang hiệu lực: thành viên nhóm đăng ký từng buổi bằng QR1. Kết thúc đợt thì nhóm không đăng ký buổi mới được nữa.</p>';
    const tc = d.qr === 'QR1' && d.nd.tai_cho;
    if (tc) h += '<div class="pre" style="margin-bottom:8px">📍 <b>Đơn sử dụng tại chỗ</b> – chỉ mượn phòng / thiết bị đặt tại phòng, không có đồ mang đi. ' + (tt === 'Chờ duyệt' ? 'Chờ duyệt vì: <b>' + esc(d.nd.ly_cho || '—') + '</b>. Duyệt xong hệ thống tự chạy (không cần giao, nhận trả).' : 'Tự bắt đầu lúc ' + ngayVN(d.tu_ngay) + ', tự kết thúc lúc ' + ngayVN(d.den_ngay) + ' – PTN không cần giao, nhận trả.') +
      (d.nd.su_co ? '<br>⚠ <b>Người dùng báo sự cố</b> (' + ngayVN(d.nd.su_co.tg) + '): ' + esc(d.nd.su_co.mo_ta) + ' – kiểm tra rồi chọn tình trạng, bấm <b>✓ Đã xong – trả phòng</b>.' : '') + (tt === 'Đang dùng' ? '<br>Người dùng báo PTN đã làm xong → chọn tình trạng phòng, thiết bị rồi bấm <b>✓ Đã xong – trả phòng</b>.' : '') + '</div>' +
      (tt === 'Chờ duyệt' ? '<div class="btns"><button class="btn" data-hd="duyet">Duyệt</button></div><div class="form-grid" style="margin-top:8px">' + o('ly_do', 'Lý do từ chối', { full: 1 }) + '</div><button class="btn red sm" data-hd="tu_choi">Từ chối</button>'
        : tt === 'Đã duyệt' || tt === 'Đang dùng' ? '<div class="form-grid" style="margin-top:8px">' + o('ly_do', 'Lý do hủy (người mượn nhận thông báo)', { full: 1 }) + '</div><button class="btn red o sm" data-hd="huy_tc">Hủy đơn</button>' : '');
    if (choGiao && !tc) h += '<div class="btns">' + (tt === 'Chờ duyệt' && !coBang ? '<button class="btn o" data-hd="duyet">Duyệt</button>' : '') + (tt === 'Chờ duyệt' && coBang ? '<button class="btn o" data-hd="duyet">Duyệt (chưa cấp)</button>' : '') +
      '<button class="btn" data-hd="giao">' + ({ QR3: 'Ghi đã cấp → cộng vào biên bản', QR4: 'Giao chìa khóa', QR6: 'Giao chìa tủ', QR8: 'Ghi đã giao → biên bản dụng cụ' }[d.qr] || 'Đã giao') + '</button></div>' +
      '<div class="form-grid" style="margin-top:8px">' + o('ly_do', 'Lý do từ chối', { full: 1 }) + '</div><button class="btn red sm" data-hd="tu_choi">Từ chối</button>';
    if (tc && tt === 'Đang dùng') h += '<div class="form-grid" style="margin-top:8px">' + o('tinh_trang', 'Tình trạng phòng, thiết bị khi trả', { select: TINH_TRANG_TRA.QR1 }) + o('ghi_chu_tra', 'Mô tả hư hỏng / thiếu (nếu có)', {}) + '</div>' +
      '<div class="btns"><button class="btn g" data-hd="xong_tc">✓ Đã xong – trả phòng</button></div>';
    else if (dangMo) h += '<div class="form-grid">' + (TINH_TRANG_TRA[d.qr] ? o('tinh_trang', 'Tình trạng khi trả', { select: TINH_TRANG_TRA[d.qr] }) : '') + o('ghi_chu_tra', 'Ghi chú', {}) + '</div>' +
      '<div class="btns"><button class="btn" data-hd="tra">' + (d.qr === 'QR5' ? 'Kết thúc sử dụng' : { QR4: 'Nhận lại chìa khóa', QR6: 'Trả tủ', QR8: 'Nhận trả dụng cụ' }[d.qr] || 'Nhận trả') + '</button>' +
      (tt === 'Đang mượn' && d.qua_han ? '<button class="btn o" data-hd="doi">Ghi nhận đã đòi / nhắc trả' + (d.nd.so_lan_doi ? ' (đã ' + d.nd.so_lan_doi + ' lần)' : '') + '</button>' : '') + '</div>';
    h += '<div class="btns" style="margin-top:10px"><input type="text" id="gc" placeholder="Thêm ghi chú…" style="flex:1"><button class="btn o sm" data-hd="ghi_chu">Ghi chú</button><label class="btn o sm">Đính kèm tệp<input type="file" id="tep-don" hidden></label></div></div>' +
      (d.tep.length ? '<ul class="files">' + d.tep.map(f => '<li><span>📄 ' + esc(f.ten) + '</span><button class="btn o sm" data-tai="' + esc(f.id) + '">Tải về</button></li>').join('') + '</ul>' : '') +
      '<h2 style="margin-top:12px">Lịch sử xử lý</h2><ul class="timeline">' + d.xu_ly.slice().reverse().map(x => '<li><div class="when">' + ngayVN(x.tg) + ' · ' + esc(x.nguoi) + '</div><div class="what">' + esc(x.hd) + '</div>' + (x.nd ? '<div class="note">' + esc(x.nd) + '</div>' : '') + '</li>').join('') + '</ul>' +
      (d.lich_su.length ? '<p class="note">Đơn khác của người này: ' + d.lich_su.map(x => x.qr + ' ' + x.id + ' (' + x.trang_thai + ')').join(' · ') + '</p>' : '') +
      '<div class="modal-foot">' + (duocXoa() ? '<button class="btn red o" id="b-xoa-don" style="margin-right:auto">🗑 Xóa đơn</button>' : '') +
      (coQuyen('thong-bao', 'xu_ly') && d.ma_so && Q.soanThongBao ? '<button class="btn o" id="b-nhan-tb" title="Gửi thông báo tới trang dùng chung của người đăng ký">✉ Nhắn người này</button>' : '') + '<button class="btn o" data-dong>Đóng</button></div>';
    moHop(h);
    const body = $('modal-body');
    if ($('b-nhan-tb')) $('b-nhan-tb').onclick = () => Q.soanThongBao({ nguoi: [d.ma_so], tieu_de: 'Về đơn ' + d.qr + ' ' + d.id });
    if ($('b-xoa-don')) $('b-xoa-don').onclick = async (e) => {
      if (!confirm('Xóa đơn ' + d.id + ' (' + d.ho_ten + ')?\nĐơn biến mất khỏi danh sách, thống kê, Đơn của tôi; thu hồi được ở Lịch sử tải file.')) return;
      await chay(e.target, () => api('don_xoa', { ids: [d.id] })); toast('Đã xóa đơn ' + d.id); dongHop(); dieuHuong(); };
    body.querySelectorAll('[data-nav]').forEach(b => { b.onclick = () => { if (b.dataset.nav) hopDon(b.dataset.nav); }; });
    if ($('b-in-don')) $('b-in-don').onclick = (e) => chay(e.target, async () => window.PTN_DON_QR.xemTruoc(d, ((await anhQR(lienKet('don/' + d.qr + '/' + d.id))) || {}).dataUrl));
    if ($('b-in-bb8')) $('b-in-bb8').onclick = (e) => chay(e.target, async () => window.PTN_DON_QR.xemTruoc(d, ((await anhQR(lienKet('don/' + d.qr + '/' + d.id))) || {}).dataUrl, 1));
    if ($('chon-bb')) { const bb = (await api('bb_ds', { hk: (S.dm.hoc_ky || [])[0] })).filter(b => b.loai === 'HC'); $('chon-bb').innerHTML = o('bb', 'Ghi vào biên bản hóa chất', { select: [['', '— Chọn —']].concat(bb.map(b => [b.id, b.ten_mon + ' (' + b.id + ')']), [['khong', 'Không ghi vào biên bản (môn ngoài thời khóa biểu)']]), v: d.nd.mon_tu_nhap ? 'khong' : '' }); }
    body.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.target, () => taiVe(b.dataset.tai)); });
    $('tep-don').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; await chay(null, () => guiTep(d.id, f, 'Đính kèm đơn ' + d.id)); toast('Đã tải lên'); hopDon(id); };
    body.querySelectorAll('[data-gan-xn]').forEach(b => { b.onclick = async (e) => { const i = b.dataset.ganXn, ma = body.querySelector('[data-gv-xn="' + i + '"]').value;
      if (!ma) return toast('Chọn giảng viên', true);
      await chay(e.target, () => api('don_xu_ly', { id, hd: 'gan_gv_xn', i: +i, ma_so: ma })); toast('Đã chỉ định – GV nhận thông báo'); hopDon(id); }; });
    body.querySelectorAll('[data-hd]').forEach(b => { b.onclick = async (e) => {
      const hd = b.dataset.hd, x = { id, hd };
      if (hd === 'tu_choi' || hd === 'huy_tc') { x.ly_do = body.querySelector('[name=ly_do]').value.trim(); if (!x.ly_do) return toast(hd === 'huy_tc' ? 'Nhập lý do hủy' : 'Nhập lý do từ chối', true); }
      if (hd === 'huy_tc' && !confirm('Hủy đơn ' + id + '? Người mượn nhận thông báo kèm lý do.')) return;
      if (hd === 'ghi_chu') { x.ghi_chu = $('gc').value.trim(); if (!x.ghi_chu) return toast('Nhập ghi chú', true); }
      if (hd === 'ket_thuc_ng' && !confirm('Kết thúc đợt thí nghiệm ngoài giờ ' + id + '?\nNhóm sinh viên sẽ không đăng ký buổi mới bằng QR1 được nữa.')) return;
      if (hd === 'xong_tc') { x.tinh_trang = body.querySelector('[name=tinh_trang]').value; x.ghi_chu = body.querySelector('[name=ghi_chu_tra]').value.trim(); if (x.tinh_trang !== 'Bình thường' && !x.ghi_chu) return toast('Mô tả hư hỏng / thiếu', true); }
      if (hd === 'tra') { const t2 = body.querySelector('[name=tinh_trang]'); x.tinh_trang = t2 ? t2.value : ''; x.ghi_chu = body.querySelector('[name=ghi_chu_tra]').value.trim(); }
      if (hd === 'giao' && coBang) { x.dong = [...body.querySelectorAll('[data-i]')].map(i => ({ i: +i.dataset.i, sl: +i.value || 0 })); const bb = body.querySelector('[name=bb]'); if (bb) x.bb = bb.value; }
      const r = await chay(e.target, () => api('don_xu_ly', x)); toast('Đã ghi: ' + b.textContent); dongHop(); baoCuaSau(r); dieuHuong();
    }; });
  }
  // sau khi PTN xác nhận đơn tại chỗ đã xong: phòng không còn ai → nhắc khóa cửa; còn người → báo nhóm khóa cửa (việc khóa cửa chuyển theo giờ về thật)
  function baoCuaSau(r) {
    const ds = (r && r.cua_sau) || []; if (!ds.length) return;
    const k = ds.filter(x => x.khoa);
    if (k.length) { if (confirm(k.map(x => '🔒 Phòng ' + x.phong + ' không còn ai đăng ký – giao chìa cho ' + r.ho_ten + ' khóa cửa rồi trả chìa, hoặc PTN tự khóa.').join('\n') + '\n\nMở trang Chìa khóa – cửa phòng?')) location.hash = '#/chia-khoa'; }
    else toast(ds.map(x => 'Phòng ' + x.phong + ' còn ' + x.con + ' đơn' + (x.cuoi ? ' – nhóm khóa cửa: ' + x.cuoi : '')).join(' · '));
  }

  // ---------------- Người dùng trang dùng chung: một người – một máy; đề nghị sửa thông tin / chuyển máy ----------------
  // nhóm đối tượng để lọc: Giảng viên · Sinh viên · Học viên · Khác (gồm "Khác – …")
  const loaiDT = (n) => ['Giảng viên', 'Sinh viên', 'Học viên'].indexOf(n.doi_tuong) >= 0 ? n.doi_tuong : 'Khác';
  const TEN_TT = { ho_ten: 'Họ tên', doi_tuong: 'Đối tượng', ma_so: 'MSSV / mã', lop: 'Lớp', bo_mon: 'Bộ môn', sdt: 'Điện thoại', email: 'Email' };
  async function manNguoiDung(p) {
    const tab = ['yeu-cau', 'nguoi', 'trung'].indexOf(p[1]) >= 0 ? p[1] : 'yeu-cau', xl = coQuyen('nguoi-dung', 'xu_ly');
    const nd = trang('Người dùng trang dùng chung');
    const r = await api('nd_ds'), cho = r.yeu_cau.filter(y => y.trang_thai === 'Chờ duyệt');
    const the = (k, t, n, canh) => '<a class="btn sm ' + (k === tab ? 'chon' : 'o') + '" href="#/nguoi-dung/' + k + '">' + t + ' (' + n + ')' + (canh && n ? ' <span class="tag t-warn">cần xử lý</span>' : '') + '</a>';
    let h = '<p class="note">Mỗi MSSV / mã viên chức gắn với một thiết bị. Người dùng sửa thông tin hoặc đổi máy phải gửi đề nghị kèm lý do – duyệt ở đây; mọi thay đổi ghi lịch sử.' + (xl ? '' : ' <b>Tài khoản chỉ có quyền xem.</b>') + '</p>' +
      '<div class="btns" style="margin-bottom:12px">' + the('yeu-cau', 'Đề nghị chờ duyệt', cho.length, 1) + the('nguoi', 'Người dùng đã đăng ký', r.nguoi.length) + the('trung', 'Một máy – nhiều người (dữ liệu cũ)', r.trung.length, 1) + '</div>';
    if (tab === 'yeu-cau') {
      const ds = cho.concat(r.yeu_cau.filter(y => y.trang_thai !== 'Chờ duyệt').slice(0, 30));
      h += !ds.length ? '<div class="card empty">Chưa có đề nghị nào.</div>' : ds.map(y => {
        const ht = y.hien_tai || {}, doi = Object.keys(TEN_TT).filter(k => String(y.du_lieu[k] || '') !== String(ht[k] || ''));
        return '<div class="card"><div class="btns" style="justify-content:space-between"><b>' + (y.loai === 'chuyen_may' ? '📱 Chuyển sang máy ' + esc(y.ma_may) : '✎ Sửa thông tin') + ' – ' + esc(y.ho_ten) + ' (' + esc(y.ma_so) + ')</b>' +
          '<span class="tag ' + (y.trang_thai === 'Chờ duyệt' ? 't-warn' : y.trang_thai === 'Đã duyệt' ? 't-ok' : 't-gray') + '">' + esc(y.trang_thai) + '</span></div>' +
          '<p class="note">Gửi ' + ngayVN(y.tg) + ' từ máy ' + esc(y.ma_may) + ' · Lý do: <b>' + esc(y.ly_do) + '</b>' + (y.nguoi_duyet ? ' · ' + esc(y.nguoi_duyet) + ' ' + ngayVN(y.duyet_luc) + (y.ghi_chu ? ': ' + esc(y.ghi_chu) : '') : '') + '</p>' +
          (doi.length ? '<div class="tbl-wrap"><table><thead><tr><th>Thông tin</th><th>Hiện tại</th><th>Đề nghị đổi thành</th></tr></thead><tbody>' + doi.map(k => '<tr><td>' + TEN_TT[k] + '</td><td>' + esc(ht[k] || '—') + '</td><td><b>' + esc(y.du_lieu[k] || '—') + '</b></td></tr>').join('') + '</tbody></table></div>' : '<p class="note">Thông tin không đổi.</p>') +
          (y.trang_thai === 'Chờ duyệt' && xl ? '<div class="btns" style="margin-top:8px"><button class="btn sm" data-duyet="' + esc(y.id) + '">✓ Duyệt</button><button class="btn red o sm" data-khong="' + esc(y.id) + '">Không duyệt</button></div>' : '') + '</div>';
      }).join('');
    } else if (tab === 'nguoi') {
      h += '<div class="tools"><input type="search" id="q" placeholder="Tìm tên, MSSV, SĐT, mã máy…"><select id="f-dt" title="Đối tượng">' +
        [['', 'Tất cả đối tượng'], ['Giảng viên', 'Giảng viên'], ['Sinh viên', 'Sinh viên'], ['Học viên', 'Học viên'], ['Khác', 'Khác']].map(x => '<option value="' + x[0] + '">' + x[1] + ' (' + r.nguoi.filter(n => !x[0] || loaiDT(n) === x[0]).length + ')</option>').join('') +
        '</select><button class="btn o sm" id="b-in-nd" title="Theo đối tượng và ô tìm đang chọn">In / xuất Excel</button></div><div id="kq"></div>';
    } else {
      h += '<p class="note">Trước khi khóa "một người – một máy", có máy đã gửi đơn cho nhiều người. Chọn người đúng của máy (có thể là lần quét sau); tùy chọn xóa đơn của những người còn lại gửi từ máy đó (thu hồi được ở Lịch sử tải file).</p>' +
        (!r.trung.length ? '<div class="card empty">Không có máy nào gửi đơn cho nhiều người.</div>' : r.trung.map(m => '<div class="card"><b>Máy ' + esc(m.ma_may) + '</b>' + (m.dang_ky ? ' – đang đăng ký cho <b>' + esc(m.dang_ky) + '</b>' : ' – <span class="tag t-warn">chưa chọn</span>') +
          '<div class="tbl-wrap"><table><thead><tr><th>Họ tên</th><th>MSSV / mã</th><th>Lớp</th><th>Điện thoại</th><th class="num">Số đơn</th><th>Quét đầu – cuối</th><th></th></tr></thead><tbody>' +
          m.nguoi.map((x, i) => '<tr><td>' + esc(x.ho_ten) + (i === 0 ? ' <span class="note">(lần đầu)</span>' : '') + '</td><td class="mono">' + esc(x.ma_so) + '</td><td>' + esc(x.lop) + '</td><td>' + esc(x.sdt) + '</td><td class="num">' + x.so_don + '</td><td>' + ngayVN(x.dau) + ' – ' + ngayVN(x.cuoi) + '</td><td>' +
            (xl && m.dang_ky !== x.ma_so ? '<button class="btn o sm" data-chon="' + esc(m.khoa_id) + '|' + esc(x.ma_so) + '">Chọn người này đúng</button>' : m.dang_ky === x.ma_so ? '<span class="tag t-ok">✓ đúng</span>' : '') + '</td></tr>').join('') + '</tbody></table></div></div>').join(''));
    }
    nd.innerHTML = h;
    if (tab === 'nguoi') {
      const loc = () => { const q = boDau($('q').value), dt = $('f-dt').value; return r.nguoi.filter(n => (!dt || loaiDT(n) === dt) && (!q || boDau([n.ho_ten, n.ma_so, n.sdt, n.ma_may, n.lop].join(' ')).indexOf(q) >= 0)); };
      const ve = () => {
        const l = loc();
        $('kq').innerHTML = !l.length ? '<div class="card empty">Chưa có người dùng.</div>' : '<div class="tbl-wrap"><table><thead><tr><th>Họ tên</th><th>MSSV / mã</th><th>Đối tượng – lớp</th><th>Điện thoại</th><th>Máy</th><th>Đăng ký</th><th class="num">Số đơn</th><th></th></tr></thead><tbody>' +
          l.slice(0, 500).map(n => '<tr><td><b>' + esc(n.ho_ten) + '</b>' + (n.email ? '<div class="note">' + esc(n.email) + '</div>' : '') + '</td><td class="mono">' + esc(n.ma_so) + '</td><td>' + esc([n.doi_tuong, n.lop, n.bo_mon].filter(Boolean).join(' · ')) + '</td><td>' + esc(n.sdt) + '</td><td class="mono">' + esc(n.ma_may) + '</td><td>' + ngayVN(n.tg) + '</td><td class="num">' + n.so_don + '</td><td class="btns">' +
            '<button class="btn o sm" data-ls="' + esc(n.ma_so) + '">Lịch sử</button>' + (coQuyen('thong-bao', 'xu_ly') && Q.soanThongBao ? '<button class="btn o sm" data-nhan-tb="' + esc(n.ma_so) + '" title="Gửi thông báo tới người này">✉ Nhắn</button>' : '') + (xl ? '<button class="btn o sm" data-sua="' + esc(n.ma_so) + '">Sửa</button><button class="btn red o sm" data-bo="' + esc(n.ma_so) + '" title="Bỏ đăng ký: máy / người này đăng ký lại từ đầu">Bỏ đăng ký</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
        $('kq').querySelectorAll('[data-nhan-tb]').forEach(b => { b.onclick = () => Q.soanThongBao({ nguoi: [b.dataset.nhanTb] }); });
        $('kq').querySelectorAll('[data-ls]').forEach(b => { b.onclick = () => { const n = r.nguoi.find(x => x.ma_so === b.dataset.ls);
          moHop('<h2>Lịch sử – ' + esc(n.ho_ten) + '</h2><ul class="timeline">' + n.lich_su.slice().reverse().map(l => '<li><div class="when">' + ngayVN(l.tg) + ' · ' + esc(l.nguoi) + '</div><div class="what">' + esc(l.hd) + '</div>' + (l.nd ? '<div class="note">' + esc(l.nd) + '</div>' : '') + '</li>').join('') + '</ul><div class="modal-foot"><button class="btn o" data-dong>Đóng</button></div>'); }; });
        $('kq').querySelectorAll('[data-sua]').forEach(b => { b.onclick = () => { const n = r.nguoi.find(x => x.ma_so === b.dataset.sua);
          moHop('<h2>Sửa thông tin – ' + esc(n.ma_so) + '</h2><form id="f-nd"><div class="form-grid">' + ['ho_ten', 'doi_tuong', 'lop', 'bo_mon', 'sdt', 'email'].map(k => o(k, TEN_TT[k], { v: n[k], full: k === 'ho_ten' ? 1 : 0 })).join('') + o('ly_do', 'Lý do sửa', { full: 1 }) +
            '</div><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
          $('f-nd').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target), ly = v.ly_do; delete v.ly_do;
            await chay(e.target.querySelector('button.btn:not(.o)'), () => api('nd_sua', { ma_so: n.ma_so, ng: v, ly_do: ly })); toast('Đã lưu – ghi lịch sử'); dongHop(); dieuHuong(); }; }; });
        $('kq').querySelectorAll('[data-bo]').forEach(b => { b.onclick = async (e) => {
          if (!confirm('Bỏ đăng ký ' + b.dataset.bo + '? Máy của người này phải nhập lại thông tin; thu hồi được ở Lịch sử tải file.')) return;
          await chay(e.target, () => api('nd_xoa', { ma_so: b.dataset.bo })); toast('Đã bỏ đăng ký'); dieuHuong(); }; });
      };
      $('q').oninput = ve; $('f-dt').onchange = ve; ve();
      // in / xuất Excel: đúng đối tượng đang chọn (Giảng viên → bảng chỉ có giảng viên…)
      $('b-in-nd').onclick = () => { const dt = $('f-dt').value, l = loc(), gv = dt === 'Giảng viên';
        window.PTN_IN.xemTruoc({ ten: 'Nguoi dung ' + (dt || 'tat ca') + ' ' + homNay(), trang: [window.PTN_IN.bang({ ten: (dt || 'Tất cả').slice(0, 31), huong: 'ngang',
          ky: KY_BC, tieuDe: 'DANH SÁCH ' + (dt ? dt.toUpperCase() : 'NGƯỜI DÙNG') + ' ĐĂNG KÝ TRANG DÙNG CHUNG PTN', phuDe: 'Xuất ngày ' + ngayVN(homNay()) + ' · ' + (dt || 'tất cả đối tượng') + ' · ' + l.length + ' người',
          cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'HỌ TÊN', rong: 24 }, { ten: gv ? 'MÃ VIÊN CHỨC' : 'MSSV / MÃ', rong: 13 }].concat(dt ? [] : [{ ten: 'ĐỐI TƯỢNG', rong: 14 }], gv ? [] : [{ ten: 'LỚP', rong: 12 }],
            [{ ten: 'BỘ MÔN / NGÀNH', rong: 18 }, { ten: 'ĐIỆN THOẠI', rong: 12 }, { ten: 'EMAIL', rong: 24 }, { ten: 'NGÀY ĐĂNG KÝ', rong: 12 }, { ten: 'SỐ ĐƠN', rong: 8, can: 'c' }]),
          dong: l.map((n, i) => [i + 1, n.ho_ten, n.ma_so].concat(dt ? [] : [n.doi_tuong], gv ? [] : [n.lop], [n.bo_mon, n.sdt, n.email, ngayVN(n.tg), n.so_don])) })] }); };
    }
    nd.querySelectorAll('[data-duyet]').forEach(b => { b.onclick = async (e) => { if (!confirm('Duyệt đề nghị này? Thông tin / máy của người dùng được cập nhật ngay.')) return;
      await chay(e.target, () => api('nd_duyet', { id: b.dataset.duyet, dong_y: true })); toast('Đã duyệt'); dieuHuong(); }; });
    nd.querySelectorAll('[data-khong]').forEach(b => { b.onclick = async (e) => { const ly = prompt('Lý do không duyệt (người dùng thấy trên trang Thông tin):'); if (!ly) return;
      await chay(e.target, () => api('nd_duyet', { id: b.dataset.khong, dong_y: false, ghi_chu: ly })); toast('Đã trả lời'); dieuHuong(); }; });
    nd.querySelectorAll('[data-chon]').forEach(b => { b.onclick = async (e) => {
      const [k, ma] = b.dataset.chon.split('|'), xoa = confirm('Chọn ' + ma + ' là người đúng của máy này.\n\nBấm OK: XÓA luôn đơn của những người còn lại gửi từ máy này (thu hồi được).\nBấm Hủy: chỉ chọn người đúng, giữ đơn.');
      const r2 = await chay(e.target, () => api('nd_chon', { khoa_id: k, ma_so: ma, xoa_don: xoa })); toast('Đã chọn ' + ma + (r2.xoa_don ? ' – xóa ' + r2.xoa_don + ' đơn' : '')); dieuHuong(); }; });
  }

  // ---------------- Hồ sơ đề tài ----------------
  async function manDeTai(p) {
    if (p[1] === 'thong-ke') return manTKHS();
    if (p[1]) return manHoSo(decodeURIComponent(p[1]));
    const nd = trang('Hồ sơ đề tài KLTN – NCKH (QR7)', '<a class="btn o sm" href="#/de-tai/thong-ke">📊 Thống kê theo GVHD – bộ môn</a><a class="btn o sm" href="#/don/QR7">🌙 Thí nghiệm ngoài giờ (đơn đăng ký đợt)</a>');
    const ds = await api('hs_ds');
    nd.innerHTML = '<div class="tools"><input type="search" id="q" placeholder="Tìm mã, tên đề tài, GVHD, MSSV…"><select id="f-tt"><option value="chua">Chưa đóng</option>' + S.dm.trang_thai_hs.map(t => '<option>' + esc(t) + '</option>').join('') + '<option value="">Tất cả</option></select>' +
      '<select id="f-th" title="Tháng tạo hồ sơ"><option value="">Tất cả các tháng (' + ds.length + ')</option>' + thangDon(ds).map(t => '<option value="' + t + '">Tháng ' + t.slice(5) + '/' + t.slice(0, 4) + ' (' + ds.filter(x => String(x.tg).slice(0, 7) === t).length + ')</option>').join('') + '</select>' +
      '<select id="f-gv" title="GVHD đã nối với tài khoản GV chưa"><option value="">Mọi GVHD</option><option value="chua">GVHD chưa khớp tài khoản (' + ds.filter(x => !x.gv_khop.length).length + ')</option><option value="khop">Đã khớp / đã gán</option></select>' +
      '<select id="f-ky" title="Đơn giấy đã ký"><option value="">Mọi bản ký</option><option value="chua">Chưa nhận bản ký (' + ds.filter(x => !x.ban_ky && ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0).length + ' chưa đóng)</option><option value="co">Đã nhận bản ký</option></select>' +
      '<button class="btn o sm" id="b-xuat-hs" title="Theo bộ lọc đang chọn">Xuất Excel / in</button>' + (coQuyen('thong-bao', 'xu_ly') && Q.soanThongBao ? '<button class="btn o sm" id="b-tb-hs" title="Gửi thông báo tới mọi thành viên các nhóm: hồ sơ đã chọn, hoặc mọi hồ sơ chưa đóng đang hiển thị">📢 Thông báo nhóm đồ án</button>' : '') + (coQuyen('de-tai', 'xu_ly') ? '<button class="btn sm" id="b-gan-nhieu" disabled>Gán GVHD cho hồ sơ đã chọn</button>' : '') + '</div><div id="kq"></div>' +
      '<p class="note">Sinh viên tạo hồ sơ ở QR7 trên trang công khai. Đơn giấy có mã QR ở góc – quét bằng điện thoại để mở đúng hồ sơ.</p>';
    const loc = () => {
      const q = boDau($('q').value), tt = $('f-tt').value, th = $('f-th').value, gvl = $('f-gv').value, ky = $('f-ky').value;
      return ds.filter(x => (!ky || (ky === 'co') === !!x.ban_ky && x.trang_thai !== 'Từ chối') && (!gvl || (gvl === 'chua') === !x.gv_khop.length) && (!th || String(x.tg).slice(0, 7) === th) && (!q || boDau([x.id, x.ten, x.gvhd, x.nhom.map(m => m.ho_ten + ' ' + m.ma_so).join(' ')].join(' ')).indexOf(q) >= 0) && (tt === '' || (tt === 'chua' ? ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0 : x.trang_thai === tt)));
    };
    const ve = () => {
      const l = loc();
      $('kq').innerHTML = !l.length ? '<div class="card empty">Không có hồ sơ.</div>' : '<div class="tbl-wrap"><table><thead><tr>' + (coQuyen('de-tai', 'xu_ly') ? '<th><input type="checkbox" id="chon-hs-tat" title="Chọn tất cả đang hiển thị"></th>' : '') + '<th>Mã</th><th>Đề tài</th><th>Trưởng nhóm</th><th>GVHD</th><th>Phòng – thời gian</th><th>Trạng thái</th></tr></thead><tbody>' +
        l.map(x => '<tr class="click" data-href="#/de-tai/' + esc(x.id) + '">' + (coQuyen('de-tai', 'xu_ly') ? '<td><input type="checkbox" data-chon-hs="' + esc(x.id) + '"></td>' : '') + '<td class="mono">' + esc(x.id) + '</td><td><b>' + esc(x.ten) + '</b><div class="note">' + esc(x.ten_loai + ' · ' + x.nhom.length + ' thành viên') + '</div></td><td>' + esc((x.nhom[0] || {}).ho_ten) + '<div class="note">' + esc((x.nhom[0] || {}).ma_so) + '</div></td><td>' + esc(x.gvhd) + (x.gv_khop.length ? '' : '<div><span class="tag t-warn">chưa khớp tài khoản GV</span></div>') + (x.gv_xn ? '<div class="note" style="color:var(--ok)">✓ GVHD đã xác nhận</div>' : '') +
          (x.gv_dn ? '<div><span class="tag t-warn">GVHD đề nghị ' + (x.gv_dn.loai === 'gia_han' ? 'gia hạn' : 'kết thúc') + '</span></div>' : '') + '</td><td>' + esc(x.phong) + (x.den_ngay ? '<div class="note">' + ngayVN(x.tu_ngay) + ' → ' + ngayVN(x.den_ngay) + '</div>' : '') + '</td><td>' + tagTT(x.trang_thai) + (!x.ban_ky && ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0 ? '<div><span class="tag t-warn">chưa nhận bản ký</span></div>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
      ganLink($('kq')); Q.ganDieuHuong(l.map(x => '#/de-tai/' + x.id), 'hồ sơ');
      const nutG = $('b-gan-nhieu'), dem = () => { const n = $('kq').querySelectorAll('[data-chon-hs]:checked').length; if (nutG) { nutG.disabled = !n; nutG.textContent = 'Gán GVHD cho ' + (n || '') + ' hồ sơ đã chọn'; }
        if ($('b-tb-hs')) $('b-tb-hs').textContent = '📢 Thông báo ' + (n ? n + ' nhóm đã chọn' : 'các nhóm đang hiển thị (' + loc().filter(x => ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0).length + ')'); };
      $('kq').querySelectorAll('[data-chon-hs]').forEach(c => { c.onclick = (e) => { e.stopPropagation(); dem(); }; c.closest('td').onclick = (e) => e.stopPropagation(); });
      if ($('chon-hs-tat')) { $('chon-hs-tat').onclick = (e) => { e.stopPropagation(); $('kq').querySelectorAll('[data-chon-hs]').forEach(c => { c.checked = e.target.checked; }); dem(); }; $('chon-hs-tat').closest('th').onclick = (e) => e.stopPropagation(); }
      dem();
    };
    // nhớ bộ lọc trong phiên (gán GVHD, quay lại danh sách không mất lọc)
    try { const o = JSON.parse(sessionStorage.getItem('hs_loc') || '{}'); $('q').value = o.q || ''; [['f-tt', o.tt], ['f-th', o.th], ['f-gv', o.gv], ['f-ky', o.ky]].forEach(([k, v]) => { if (v != null && [...$(k).options].some(x => x.value === v)) $(k).value = v; }); } catch (e) { /* trình duyệt chặn lưu */ }
    const nho = () => { try { sessionStorage.setItem('hs_loc', JSON.stringify({ q: $('q').value, tt: $('f-tt').value, th: $('f-th').value, gv: $('f-gv').value, ky: $('f-ky').value })); } catch (e) { /* trình duyệt chặn lưu */ } ve(); };
    $('q').oninput = nho; $('f-tt').onchange = nho; $('f-th').onchange = nho; $('f-gv').onchange = nho; $('f-ky').onchange = nho; ve();
    if ($('b-gan-nhieu')) $('b-gan-nhieu').onclick = (e) => chay(e.target, () => hopGanGV(null, [...$('kq').querySelectorAll('[data-chon-hs]:checked')].map(c => c.dataset.chonHs)));
    // thông báo chung cho các nhóm đồ án: hồ sơ đã chọn, chưa chọn thì mọi hồ sơ chưa đóng đang hiển thị theo bộ lọc
    if ($('b-tb-hs')) $('b-tb-hs').onclick = () => { const chon = [...$('kq').querySelectorAll('[data-chon-hs]:checked')].map(c => c.dataset.chonHs);
      const ids = chon.length ? chon : loc().filter(x => ['Đã đóng', 'Từ chối'].indexOf(x.trang_thai) < 0).map(x => x.id);
      if (!ids.length) return toast('Không có hồ sơ chưa đóng trong danh sách đang hiển thị', true);
      Q.soanThongBao({ nhan: { loai: 'ho_so', ds: ids }, xong: () => toast('Đã gửi thông báo tới ' + ids.length + ' nhóm đồ án') }); };
    $('b-xuat-hs').onclick = () => { const th = $('f-th').value, l = loc();
      window.PTN_IN.xemTruoc({ ten: 'Ho so de tai ' + (th || homNay()), trang: [window.PTN_IN.bang({ ten: 'Ho so de tai', huong: 'ngang', ky: KY_BC, tieuDe: 'DANH SÁCH HỒ SƠ ĐỀ TÀI KLTN – NCKH (QR7)' + (th ? ' – THÁNG ' + th.slice(5) + '/' + th.slice(0, 4) : ''),
        phuDe: 'Xuất ngày ' + ngayVN(homNay()) + ' · ' + (th ? 'tháng ' + th.slice(5) + '/' + th.slice(0, 4) : 'tất cả các tháng') + ' · ' + $('f-tt').selectedOptions[0].textContent.toLowerCase() + ' · ' + l.length + ' hồ sơ',
        cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'MÃ HỒ SƠ', rong: 12 }, { ten: 'NGÀY TẠO', rong: 11 }, { ten: 'ĐỀ TÀI', rong: 34 }, { ten: 'LOẠI', rong: 14 }, { ten: 'NHÓM (HỌ TÊN – MSSV)', rong: 30 }, { ten: 'GVHD', rong: 18 }, { ten: 'PHÒNG – THỜI GIAN', rong: 22 }, { ten: 'TRẠNG THÁI', rong: 16 }],
        dong: l.map((x, i) => [i + 1, x.id, ngayVN(x.tg), x.ten, x.ten_loai, x.nhom.map(m => m.ho_ten + ' – ' + m.ma_so).join('\n'), x.gvhd, [x.phong, x.den_ngay ? ngayVN(x.tu_ngay) + ' → ' + ngayVN(x.den_ngay) : ''].filter(Boolean).join('\n'), x.trang_thai]) })] }); };
  }
  // Thống kê nhóm đồ án theo GVHD / bộ môn (mốc tiến độ, nhật ký, lịch hẹn – 31_NhomDoAn.gs hsThongKe); bảng in / Excel bằng nút chung của trang
  async function manTKHS() {
    const nd = trang('Thống kê nhóm đồ án theo GVHD – bộ môn', '', '<a href="#/de-tai">Hồ sơ đề tài</a> ›');
    const r = await api('hs_tk'), pt = (a, b) => b ? Math.round(a * 100 / b) + '%' : '–';
    const tong = r.gv.reduce((a, g) => ({ nhom: a.nhom + g.nhom, dang: a.dang + g.dang, can: a.can + g.can_chu_y }), { nhom: 0, dang: 0, can: 0 });
    nd.innerHTML = '<div class="grid g4"><div class="stat"><div class="n">' + r.tong_hs + '</div><div class="l">Hồ sơ (trừ từ chối)</div></div><div class="stat"><div class="n">' + r.gv.length + '</div><div class="l">GVHD có tài khoản</div></div>' +
      '<div class="stat"><div class="n">' + tong.dang + '</div><div class="l">Nhóm đang thực hiện</div></div><div class="stat' + (tong.can ? ' bad' : '') + '"><div class="n">' + tong.can + '</div><div class="l">Nhóm cần chú ý</div></div></div>' +
      '<p class="note">Nhóm cần chú ý: đang thực hiện mà có mốc quá hạn chưa đạt, đã quá ngày kết thúc, hoặc 14 ngày không ghi nhật ký. Tỷ lệ đạt = mốc đạt / tổng số mốc GVHD đã đặt.</p>' +
      '<div class="card"><h2>Theo bộ môn</h2><div class="tbl-wrap"><table><thead><tr><th>Bộ môn</th><th>GVHD</th><th>Nhóm</th><th>Đang thực hiện</th><th>Sinh viên</th><th>Mốc đạt / tổng</th><th>Tỷ lệ đạt</th><th>Mốc quá hạn</th><th>Lần ghi nhật ký</th><th>Nhóm cần chú ý</th></tr></thead><tbody>' +
      r.bo_mon.map(b => '<tr><td>' + esc(b.bo_mon) + '</td><td class="num">' + b.gv + '</td><td class="num">' + b.nhom + '</td><td class="num">' + b.dang + '</td><td class="num">' + b.sv + '</td><td>' + b.moc_dat + ' / ' + b.moc + '</td><td>' + pt(b.moc_dat, b.moc) + '</td><td class="num">' + b.moc_qua_han + '</td><td class="num">' + b.nk + '</td><td class="num">' + b.can_chu_y + '</td></tr>').join('') + '</tbody></table></div></div>' +
      '<div class="card"><h2>Theo giảng viên hướng dẫn</h2><div class="tbl-wrap"><table><thead><tr><th>GVHD</th><th>Bộ môn</th><th>Nhóm</th><th>Đang thực hiện</th><th>Đã đóng</th><th>Sinh viên</th><th>Mốc đạt / tổng</th><th>Mốc quá hạn</th><th>Nhật ký</th><th>Chưa nhận xét</th><th>Lịch hẹn</th><th>Nhật ký gần nhất</th><th>Cần chú ý</th></tr></thead><tbody>' +
      (r.gv.length ? r.gv.map(g => '<tr><td>' + esc(g.ho_ten) + '<div class="note">' + esc(g.ma_so) + '</div></td><td>' + esc(g.bo_mon) + '</td><td class="num">' + g.nhom + '</td><td class="num">' + g.dang + '</td><td class="num">' + g.dong + '</td><td class="num">' + g.sv + '</td><td>' + g.moc_dat + ' / ' + g.moc + '</td><td class="num">' + g.moc_qua_han + '</td><td class="num">' + g.nk + '</td><td class="num">' + g.nk_chua_nx + '</td><td class="num">' + g.hen + '</td><td>' + (g.nk_cuoi ? ngayVN(g.nk_cuoi) : '') + '</td><td>' + (g.can_chu_y ? '<span class="tag t-bad">' + g.can_chu_y + '</span>' : '') + '</td></tr>').join('') : '<tr><td colspan="13" class="note">Chưa có hồ sơ nào khớp tài khoản GV.</td></tr>') + '</tbody></table></div></div>' +
      (r.chua_khop.length ? '<div class="card"><h2>Hồ sơ chưa khớp tài khoản GV (' + r.chua_khop.length + ')</h2><p class="note">Không tính vào thống kê. Vào Hồ sơ đề tài, lọc "GVHD chưa khớp tài khoản" để gán GVHD hàng loạt.</p><div class="tbl-wrap"><table><thead><tr><th>Mã</th><th>Đề tài</th><th>GVHD ghi trong hồ sơ</th></tr></thead><tbody>' +
        r.chua_khop.map(h => '<tr class="click" data-href="#/de-tai/' + esc(h.id) + '"><td class="mono">' + esc(h.id) + '</td><td>' + esc(h.ten) + '</td><td>' + esc(h.gvhd) + '</td></tr>').join('') + '</tbody></table></div></div>' : '');
    ganLink(nd);
  }
  // thẻ "Thông báo cho nhóm" ở trang hồ sơ: thông báo đã gửi (riêng nhóm hoặc chung nhiều nhóm) + số thành viên đã đọc; nút gửi thông báo cho nhóm (24/12/2026)
  async function veTBHoSo(x, the) {
    if (!the) return;
    const gui = coQuyen('thong-bao', 'xu_ly') && Q.soanThongBao, ve = async () => {
      let r; try { r = await api('thbao_hs', { id: x.id }); } catch (e) { the.remove(); return; }
      the.innerHTML = '<h2 style="margin:0 0 6px">📢 Thông báo cho nhóm (' + r.ds.length + ')</h2>' +
        (gui ? '<div class="btns" style="flex-wrap:wrap;margin-bottom:4px"><button class="btn sm" id="b-tb-nhom">✉ Gửi cho nhóm</button>' + ((x.gv_khop || []).length ? '<button class="btn o sm" id="b-tb-gv" title="Gửi riêng GVHD (tài khoản trang dùng chung)">✉ Nhắn GVHD</button>' : '') + '</div>' : '') +
        '<p class="note">Nhóm xem ở hộp 🔔 trang dùng chung (' + r.so_dk + ' / ' + r.so_tv + ' thành viên đã đăng ký). Gửi chung nhiều nhóm: danh sách Hồ sơ đề tài → "📢 Thông báo nhóm đồ án".</p>' +
        (r.ds.length ? r.ds.map(t => '<div style="padding:6px 0;border-top:1px solid #eee"><b>' + esc(t.tieu_de) + '</b>' + (t.muc === 'quan_trong' ? ' <span class="tag t-warn">quan trọng</span>' : '') + (t.so_nhom > 1 ? ' <span class="tag t-gray">chung ' + t.so_nhom + ' nhóm</span>' : '') +
          (!t.dang_hien ? ' <span class="tag t-gray">' + (t.trang_thai === 'Đã gỡ' ? 'đã gỡ' : 'hết hạn') + '</span>' : '') + '<div class="note">' + ngayVN(t.tg) + ' · ' + esc(t.nguoi || '') + ' · ' + t.da_doc + ' / ' + r.so_dk + ' đã đọc</div>' +
          (t.noi_dung ? '<div style="white-space:pre-wrap">' + esc(t.noi_dung) + '</div>' : '') + '</div>').join('') : '<p class="note">Chưa gửi thông báo nào cho nhóm.</p>');
      if ($('b-tb-nhom')) $('b-tb-nhom').onclick = () => Q.soanThongBao({ nhan: { loai: 'ho_so', ds: [x.id] }, xong: ve });
      if ($('b-tb-gv')) $('b-tb-gv').onclick = () => Q.soanThongBao({ nguoi: x.gv_khop.map(g => g.ma_so), tieu_de: 'Nhóm ' + x.id + ': ', xong: ve });
    };
    ve();
  }
  async function manHoSo(id) {
    const nd = trang('Hồ sơ ' + esc(id), '', '<a href="#/de-tai">Hồ sơ đề tài</a> ›');
    const x = await api('hs_ct', { id }), tt = x.trang_thai, dang = ['Đã duyệt – đang thực hiện', 'Gia hạn', 'Chờ trả đồ'].indexOf(tt) >= 0;
    $('main').querySelector('h1').innerHTML = esc(x.id) + ' ' + tagTT(tt);
    const nut = (hd, t, cls) => '<button class="btn ' + (cls || 'o') + ' sm" data-hd="' + hd + '">' + t + '</button>';
    const dsDon = window.PTN_PHU_LUC.danhSach(x);
    let h = '<div class="btns" style="margin-bottom:12px"><button class="btn sm" data-in="' + dsDon.map(d => d.ma).join(',') + '">🖨 Xem trước – in / tải Word ' + (dsDon.length > 1 ? 'tất cả ' + dsDon.length + ' đơn' : 'đơn') + '</button>' +
      (dsDon.length > 1 ? dsDon.map(d => '<button class="btn o sm" data-in="' + d.ma + '" title="' + esc(d.ten) + '">' + esc(d.ten.split(' – ')[0]) + '</button>').join('') : '') +
      (tt === 'Đã đóng' ? '<button class="btn o sm" id="b-in-xn">🖨 Giấy xác nhận hoàn thành</button>' : x.bb ? '<button class="btn o sm" id="b-in-bb-hs">🖨 Biên bản dụng cụ</button>' : '') +
      (tt !== 'Đã đóng' && tt !== 'Từ chối' && coQuyen('de-tai', 'xu_ly') ? '<button class="btn o sm" id="b-sua-hs" title="Sửa phòng, thời gian, thiết bị, thành viên nhóm – lưu lịch sử">✎ Sửa phòng, thiết bị, nhóm</button>' : '') +
      (tt === 'Đã đóng' ? nut('mo_lai', '↺ Mở lại hồ sơ') : '') +
      (!x.ban_ky && tt !== 'Từ chối' ? nut('nhan_don', '✓ Đã nhận bản ký', '') : '') + (tt === 'Chờ nộp bản ký' || tt === 'Đã nhận đơn ký' ? nut('duyet', 'Duyệt', '') + nut('tu_choi', 'Từ chối', 'red') : '') +
      (dang ? nut('gia_han', 'Gia hạn') + (tt !== 'Chờ trả đồ' ? nut('cho_tra', 'Chuyển chờ trả đồ') : '') : '') + (dang || tt === 'Đã nhận đơn ký' ? nut('dong', 'Đóng hồ sơ', '') : '') +
      (x.pl === 3 ? nut('thu_phi', 'Ghi đã thu phí') : '') + nut('ghi_chu', 'Ghi chú') + '<label class="btn o sm">Đính kèm (bản ký, minh chứng)<input type="file" id="tep-hs" hidden></label>' +
      (duocXoa() ? '<button class="btn red o sm" id="b-xoa-hs" title="Xóa hồ sơ (thu hồi được ở Lịch sử tải file)">🗑 Xóa hồ sơ</button>' : '') + '</div>';
    h += '<div class="grid g2"><div><div class="card"><h2>' + esc(x.ten) + '</h2><dl class="kv"><dt>Loại</dt><dd>' + esc(x.ten_loai) + '</dd><dt>GVHD</dt><dd>' + esc(x.gvhd) + '<div class="note">' + (x.gv_khop.length ? 'Tài khoản GV: ' + x.gv_khop.map(g => esc(g.ho_ten) + ' (' + esc(g.ma_so) + ')').join(', ') + (x.gv_gan ? ' – PTN đã gán' : ' – khớp theo tên') : '<span class="tag t-warn">Chưa khớp GV đã đăng ký – GVHD chưa thấy nhóm này</span>') +
        (coQuyen('de-tai', 'xu_ly') ? ' <button class="btn o sm" id="b-gan-gv">Gán GVHD</button>' : '') + '</div></dd><dt>GVHD xác nhận</dt><dd>' + (x.gv_xn ? '✓ ' + esc(x.gv_xn.ho_ten) + ' xác nhận trực tuyến ' + ngayVN(x.gv_xn.tg) + (x.gv_xn.ghi_chu ? ' – ' + esc(x.gv_xn.ghi_chu) : '') : '<span class="note">' + (tt === 'Chờ nộp bản ký' || tt === 'Đã nhận đơn ký' ? 'Chưa xác nhận trên web' : 'Không (duyệt theo đơn giấy)') + '</span>') + '</dd><dt>Bản ký</dt><dd>' + (x.ban_ky ? '<span class="tag t-ok">✓ Đã nhận</span> ' + ngayVN(x.ban_ky.tg) + ' · ' + esc(x.ban_ky.nguoi) + (x.tep.some(f => /đã ký|bản ký/i.test(f.mo_ta || '')) ? ' · có tệp đính kèm' : '') : tt === 'Từ chối' ? '<span class="note">—</span>' : '<span class="tag t-warn">Chưa nhận</span><div class="note">Nhóm nộp đơn giấy đã ký → bấm "✓ Đã nhận bản ký" (đính kèm bản scan nếu có).</div>') + '</dd>' + (x.bo_mon ? '<dt>Bộ môn – khoa</dt><dd>' + esc(x.bo_mon) + '</dd>' : '') +
      '<dt>Đơn</dt><dd>' + esc(window.PTN_PHU_LUC.danhSach(x).map(d => d.ten).join('; ')) + '</dd>' + (x.phong ? '<dt>Phòng</dt><dd>' + String(x.phong).split(/\s*,\s*/).map(p => '<a href="#/phong/' + esc(p) + '">' + esc(p) + '</a>').join(', ') + (x.ngoai_gio === 'Có' ? ' · có làm ngoài giờ' : '') + '</dd><dt>Thời gian</dt><dd>' + ngayVN(x.tu_ngay) + ' → ' + hanTag(x.den_ngay) + '</dd>' : '') +
      (x.muc_dich ? '<dt>Mục đích</dt><dd>' + esc(x.muc_dich) + '</dd>' : '') + (x.pl === 3 ? '<dt>Lệ phí</dt><dd>' + esc(x.le_phi || '—') + (x.thu_phi ? ' · <b>đã thu ' + tien(x.thu_phi.so_tien) + '</b> (' + ngayVN(x.thu_phi.ngay) + ', ' + esc(x.thu_phi.nguoi) + ')' : ' · <span class="tag t-warn">chưa thu</span>') + '</dd>' : '') +
      (x.ghi_chu ? '<dt>Ghi chú</dt><dd>' + esc(x.ghi_chu) + '</dd>' : '') + '<dt>Tạo lúc</dt><dd>' + ngayVN(x.tg) + ' · mã máy ' + esc(x.ma_may) + '</dd></dl></div>' +
      '<div class="card"><h2>Nhóm (' + x.nhom.length + ')</h2><div class="tbl-wrap"><table><thead><tr><th>Họ tên</th><th>MSSV</th><th>Lớp</th><th>Điện thoại</th><th>Email</th></tr></thead><tbody>' +
      x.nhom.map(m => '<tr><td>' + esc(m.ho_ten) + (m.truong_nhom ? ' <span class="tag t-info">trưởng nhóm</span>' : '') + '</td><td class="mono">' + esc(m.ma_so) + '</td><td>' + esc(m.lop) + '</td><td>' + esc(m.sdt) + '</td><td>' + esc(m.email) + '</td></tr>').join('') + '</tbody></table></div></div>' +
      (x.ten_tb.length ? '<div class="card"><h2>Thiết bị đăng ký</h2>' + x.thiet_bi.split(',').map((t, i) => '<div>• <a href="#/tai-san/' + esc(t) + '">' + esc(x.ten_tb[i]) + '</a></div>').join('') + '</div>' : '') + '</div><div>' +
      (x.gv_dn ? '<div class="card" style="border-color:#9DB7F0"><h2>Đề nghị của GVHD</h2><div><b>' + (x.gv_dn.loai === 'gia_han' ? 'Gia hạn đến ' + ngayVN(x.gv_dn.den_ngay) : 'Kết thúc đề tài') + '</b> – ' + esc(x.gv_dn.ho_ten) + ', ' + ngayVN(x.gv_dn.tg) + '</div>' +
        (x.gv_dn.ghi_chu ? '<div class="note">' + esc(x.gv_dn.ghi_chu) + '</div>' : '') + (dang && x.gv_dn.loai === 'gia_han' && coQuyen('de-tai', 'xu_ly') ? '<div class="btns" style="margin-top:8px"><button class="btn sm" id="b-gh-dn">Gia hạn theo đề nghị</button></div>' : '') +
        '<p class="note">Gia hạn, chuyển chờ trả đồ hoặc đóng hồ sơ thì đề nghị tự được bỏ.</p></div>' : '') +
      (x.con_no.length ? '<div class="card" style="border-color:#E7B4B0"><h2 style="color:var(--bad)">Còn nợ – chưa đóng được hồ sơ</h2>' + x.con_no.map(c => '<div>• ' + esc(c) + '</div>').join('') + '</div>' : (dang ? '<div class="card"><span class="tag t-ok">✓ Không còn nợ đồ – có thể đóng hồ sơ</span></div>' : '')) +
      (x.dung_cu.length || x.bb_ct ? '<div class="card" id="the-dc"></div>' : '') +
      ((x.moc || []).length || (x.nk || []).length || (x.hen || []).length || (x.bc || []).length ? '<div class="card"><h2>Tiến độ – nhật ký (GVHD, SV cập nhật ở trang dùng chung)</h2>' +
        ((x.moc || []).length ? '<div class="note">Mốc đạt ' + x.moc.filter(m => m.trang_thai === 'Đạt').length + ' / ' + x.moc.length + '</div>' + x.moc.map((m, i) => '<div>' + (i + 1) + '. ' + esc(m.ten) + (m.han ? ' <span class="note">· hạn ' + ngayVN(m.han) + '</span>' : '') + ' – <b>' + esc(m.trang_thai || 'Chưa nộp') + '</b>' + (m.nhan_xet ? '<div class="note">' + esc(m.nhan_xet) + '</div>' : '') + '</div>').join('') : '<div class="note">GVHD chưa đặt mốc.</div>') +
        ((x.bc || []).length ? '<div style="margin-top:8px;font-weight:600">Báo cáo của nhóm (' + x.bc.length + ')</div>' + x.bc.slice(0, 8).map(b => '<div class="note">' + ngayVN(b.tao) + ' · ' + esc(b.ho_ten) + ' · ' + (b.loai === 'moc' ? 'mốc "' + esc(((x.moc || []).find(m => m.id === b.moc) || {}).ten || '') + '" lần ' + esc(b.lan) : 'báo cáo tuần') + ' – <b>' + esc(b.trang_thai) + '</b>' + (b.link || b.ten_tep ? ' 📎' : '') + (b.phan_hoi ? ' <i>– GVHD: ' + esc(b.phan_hoi) + '</i>' : '') + '</div>').join('') : '') +
        ((x.hen || []).length ? '<div style="margin-top:8px;font-weight:600">Lịch hẹn GVHD (' + x.hen.length + ')</div>' + x.hen.slice(0, 5).map(k => '<div class="note">' + ngayVN(k.ngay) + (k.gio ? ' ' + esc(k.gio) : '') + ' · ' + esc(k.dia_diem) + ' – <b>' + esc(k.trang_thai) + '</b>' + (k.ket_qua ? ': ' + esc(k.ket_qua) : '') + '</div>').join('') : '') +
        '<div style="margin-top:8px;font-weight:600">Nhật ký thí nghiệm (' + (x.nk || []).length + ')</div>' + (x.nk || []).slice(0, 10).map(k => '<div class="note">' + ngayVN(k.ngay) + ' · ' + esc(k.ho_ten) + ': ' + esc(String(k.noi_dung).slice(0, 160)) + (k.anh ? ' 🖼' : '') + (k.nhan_xet ? ' <i>– GVHD: ' + esc(k.nhan_xet) + '</i>' : '') + '</div>').join('') + '</div>' : '') +
      '<div class="card" id="the-tb-hs"></div>' +
      '<div class="card"><h2>Tệp (' + x.tep.length + ')</h2>' + (x.tep.length ? '<ul class="files">' + x.tep.map(f => '<li><span>📄 ' + esc(f.ten) + '<br><span class="note">' + esc((f.mo_ta || '') + ' · ' + ngayVN(f.tao)) + '</span></span><button class="btn o sm" data-tai="' + esc(f.id) + '">Tải về</button></li>').join('') + '</ul>' : '<div class="note">Chưa có. Có thể đính kèm ảnh / scan đơn đã ký, minh chứng đề tài.</div>') + '</div>' +
      '<div class="card"><h2>Đơn liên quan của nhóm (' + x.don_lien_quan.length + ')</h2>' + (x.so_qr5 ? '<p class="note">' + x.so_qr5 + ' lượt nhật ký sử dụng QR5 của nhóm (xem ở Dashboard thiết bị).</p>' : '') + (x.don_lien_quan.length ? x.don_lien_quan.map(d => '<div><a href="#/don/' + d.qr + '/' + esc(d.id) + '">' + d.qr + ' ' + esc(d.id) + '</a> · ' + esc(d.ho_ten) + ' · ' + ngayVN(d.tg) + ' ' + tagTT(d.trang_thai) + '</div>').join('') : '<div class="note">Không có.</div>') + '</div>' +
      '<div class="card"><h2>Lịch sử</h2><ul class="timeline">' + x.xu_ly.slice().reverse().map(l => '<li><div class="when">' + ngayVN(l.tg) + ' · ' + esc(l.nguoi) + '</div><div class="what">' + esc(l.hd) + '</div>' + (l.nd ? '<div class="note">' + esc(l.nd) + '</div>' : '') + '</li>').join('') + '</ul></div></div></div>';
    nd.innerHTML = h;
    veTBHoSo(x, $('the-tb-hs'));
    if ($('the-dc')) veDungCuHS(x, $('the-dc'), dang || tt === 'Chờ nộp bản ký' || tt === 'Đã nhận đơn ký');
    nd.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.target, () => taiVe(b.dataset.tai)); });
    nd.querySelectorAll('[data-in]').forEach(b => { b.onclick = (e) => chay(e.target, async () => window.PTN_PHU_LUC.xemTruoc(b.dataset.in.split(','), x, ((await anhQR(lienKet('de-tai/' + x.id))) || {}).dataUrl)); });
    if ($('b-in-bb-hs')) $('b-in-bb-hs').onclick = (e) => chay(e.target, () => moInBB([x.bb]));
    if ($('b-in-xn')) $('b-in-xn').onclick = (e) => chay(e.target, async () => window.PTN_IN.xemTruoc({ ten: 'Giay xac nhan ' + x.id, trang: [window.PTN_MAU.giayXacNhan(x, await anhQR(lienKet('de-tai/' + x.id)))] }));
    if ($('b-sua-hs')) $('b-sua-hs').onclick = (e) => chay(e.target, () => hopSuaHoSo(x));
    if ($('b-gh-dn')) $('b-gh-dn').onclick = async (e) => { if (!confirm('Gia hạn hồ sơ ' + x.id + ' đến ' + ngayVN(x.gv_dn.den_ngay) + ' theo đề nghị của GVHD?')) return;
      await chay(e.target, () => api('hs_xu_ly', { id: x.id, hd: 'gia_han', den_ngay: x.gv_dn.den_ngay })); toast('Đã gia hạn'); dieuHuong(); };
    if ($('b-gan-gv')) $('b-gan-gv').onclick = (e) => chay(e.target, () => hopGanGV(x));
    if ($('b-xoa-hs')) $('b-xoa-hs').onclick = async (e) => {
      if (!confirm('Xóa hồ sơ ' + x.id + ' – ' + x.ten + '?\nXóa cả biên bản dụng cụ của hồ sơ (nếu chưa giao đồ); thu hồi được ở Lịch sử tải file.')) return;
      try { await chay(e.target, () => api('hs_xoa', { id: x.id })); }
      catch (err) { // hồ sơ đã có bàn giao dụng cụ: admin xóa hẳn (hồ sơ thử) sau khi gõ XOA
        if (!/đã có bàn giao/.test(err.message) || !laAdmin()) return;
        if (prompt('Hồ sơ ' + x.id + ' đã có bàn giao / trả dụng cụ trên biên bản.\nXóa HẲN hồ sơ cùng biên bản và số liệu bàn giao (dùng cho hồ sơ thử, thu hồi được ở Lịch sử tải file)?\nGõ XOA để xác nhận:') !== 'XOA') return;
        await chay(e.target, () => api('hs_xoa', { id: x.id, ca_ban_giao: 1 })); }
      toast('Đã xóa hồ sơ ' + x.id); location.hash = '#/de-tai'; };
    $('tep-hs').onchange = (e) => { // đính kèm: chưa ghi nhận bản ký thì đánh dấu sẵn "đây là bản ký"
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const hoi = !x.ban_ky && tt !== 'Từ chối';
      moHop('<h2>Đính kèm tệp – ' + esc(x.id) + '</h2><form id="f-tep-hs"><p>📄 ' + esc(f.name) + '</p>' + (hoi ? '<label class="check"><input type="checkbox" id="tep-ky" checked> Đây là bản đơn đã ký – ghi nhận <b>Đã nhận bản ký</b></label>' : '') +
        '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Tải lên</button></div></form>');
      $('f-tep-hs').onsubmit = async (ev) => {
        ev.preventDefault(); const ky = hoi && $('tep-ky').checked;
        await chay(ev.submitter, async () => { await guiTep(x.id, f, ky || (x.ban_ky && tt === 'Đã nhận đơn ký') ? 'Đơn đã ký' : 'Tệp hồ sơ'); if (ky) await api('hs_xu_ly', { id: x.id, hd: 'nhan_don' }); });
        dongHop(); toast(ky ? 'Đã tải lên – đã ghi nhận bản ký' : 'Đã tải lên'); dieuHuong();
      };
    };
    nd.querySelectorAll('[data-hd]').forEach(b => { b.onclick = async (e) => {
      const hd = b.dataset.hd, v = { id: x.id, hd };
      if (hd === 'tu_choi' || hd === 'ghi_chu') { v.ghi_chu = prompt(hd === 'tu_choi' ? 'Lý do từ chối:' : 'Ghi chú:'); if (!v.ghi_chu) return; }
      if (hd === 'gia_han') { v.den_ngay = prompt('Gia hạn đến ngày (yyyy-mm-dd):', x.den_ngay); if (!v.den_ngay) return; }
      if (hd === 'thu_phi') { v.so_tien = prompt('Số tiền đã thu (đ):'); if (!v.so_tien) return; v.ngay = homNay(); }
      if (hd === 'mo_lai') { v.ghi_chu = prompt('Lý do mở lại hồ sơ ' + x.id + ' (ghi vào lịch sử):'); if (!v.ghi_chu) return; }
      if (hd === 'duyet' && !x.ban_ky && !confirm('Hồ sơ ' + x.id + ' chưa ghi nhận bản ký' + (x.gv_xn ? ' (GVHD đã xác nhận trực tuyến)' : '') + '. Vẫn duyệt?\nNhận đơn giấy sau thì bấm "✓ Đã nhận bản ký" để ghi bổ sung.')) return;
      if (hd === 'dong' && !confirm('Đóng hồ sơ ' + x.id + '? (Hệ thống kiểm tra đã trả đủ dụng cụ, thiết bị, tủ, chìa khóa.)')) return;
      await chay(e.target, () => api('hs_xu_ly', v)); toast('Đã ghi: ' + b.textContent); dieuHuong();
    }; });
  }

  // PTN gán GVHD cho hồ sơ (tên ghi trong hồ sơ không khớp GV đã đăng ký trang dùng chung) → GV thấy nhóm ở "Nhóm đồ án của tôi"
  async function hopGanGV(x, ids) {
    const nhieu = !x, dsId = nhieu ? ids : [x.id], gui = (gv) => api('hs_gan_gv', nhieu ? { ids: dsId, gv } : { id: x.id, gv });
    const gv = (await api('bgtb_dm').catch(() => ({ gv: [] }))).gv || [], chon = !nhieu && x.gv_gan ? x.gv_khop.map(g => g.ma_so) : [];
    if (!gv.length) { const v = prompt('Mã viên chức GVHD (nhiều GV cách nhau dấu phẩy; để trống = bỏ gán):', chon.join(', ')); if (v === null) return;
      await gui(v.split(',').map(t => t.trim()).filter(Boolean)); toast('Đã gán GVHD'); return dieuHuong(); }
    moHop('<h2>Gán GVHD – ' + (nhieu ? dsId.length + ' hồ sơ' : 'hồ sơ ' + esc(x.id)) + '</h2><p class="note">' + (nhieu ? 'Hồ sơ: ' + dsId.map(esc).join(', ') + '. Các hồ sơ này sẽ cùng GVHD được chọn' : 'Trong hồ sơ ghi: <b>' + esc(x.gvhd) + '</b>') + '. Chọn tài khoản GV (đã đăng ký trang dùng chung); bỏ chọn hết = so theo tên như cũ. GVHD thấy nhóm ở trang dùng chung › Nhóm đồ án của tôi.</p>' +
      '<input type="search" id="gg-q" placeholder="Tìm tên, mã, bộ môn…" style="width:100%;margin-bottom:8px"><div id="gg-ds" style="max-height:50vh;overflow:auto">' + gv.map(g => '<label class="check" data-t="' + esc(boDau(g.ho_ten + ' ' + g.ma_so + ' ' + (g.bo_mon || ''))) + '" style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" value="' + esc(g.ma_so) + '"' + (chon.indexOf(g.ma_so) >= 0 ? ' checked' : '') + '><span>' + esc(g.ho_ten) + ' <span class="note">' + esc(g.ma_so + (g.bo_mon ? ' · ' + g.bo_mon : '')) + '</span></span></label>').join('') + '</div>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button type="button" class="btn" id="gg-luu">Lưu</button></div>', (m) => {
      m.querySelector('#gg-q').oninput = (e) => { const q = boDau(e.target.value); m.querySelectorAll('[data-t]').forEach(l => { l.style.display = !q || l.dataset.t.indexOf(q) >= 0 ? '' : 'none'; }); };
      m.querySelector('#gg-luu').onclick = (e) => chay(e.target, async () => { await gui([...m.querySelectorAll('#gg-ds input:checked')].map(i => i.value)); dongHop(); toast('Đã gán GVHD' + (nhieu ? ' cho ' + dsId.length + ' hồ sơ' : '')); dieuHuong(); }); });
  }
  // PTN sửa hồ sơ: phòng, thời gian, thiết bị, thành viên nhóm (khớp đơn đã ký; GV quản lý phòng không cho mượn → bỏ bớt)
  async function hopSuaHoSo(x) {
    const tbAll = (await api('tb_ds')).filter(t => t.tinh_trang !== 'Đã thanh lý' && t.tinh_trang !== 'Ngưng sử dụng');
    let tb = String(x.thiet_bi || '').split(',').filter(Boolean), nhom = x.nhom.map(m => Object.assign({}, m));
    const phongCo = String(x.phong || '').split(/\s*,\s*/).filter(Boolean);
    moHop('<h2>Sửa hồ sơ ' + esc(x.id) + '</h2><p class="note">Mọi thay đổi ghi vào lịch sử hồ sơ (người sửa, nội dung cũ → mới). Người tạo không sửa được sau khi PTN duyệt.</p><form id="f-sua-hs">' +
      '<h3 style="margin:14px 0 6px">Phòng – thời gian</h3><div class="btns" style="flex-wrap:wrap">' + (S.dm.phong || []).map(p => '<label class="check" style="margin:0 10px 0 0"><input type="checkbox" name="ph" value="' + esc(p.ma) + '"' + (phongCo.indexOf(p.ma) >= 0 ? ' checked' : '') + '> ' + esc(p.ma) + '</label>').join('') + '</div>' +
      '<div class="form-grid">' + o('tu_ngay', 'Từ ngày', { type: 'date', v: x.tu_ngay }) + o('den_ngay', 'Đến ngày', { type: 'date', v: x.den_ngay }) + '</div><label class="check"><input type="checkbox" name="ngoai_gio"' + (x.ngoai_gio === 'Có' ? ' checked' : '') + '> Có làm ngoài giờ</label>' +
      '<h3 style="margin:14px 0 6px">Thiết bị</h3><div id="ds-tb"></div><div class="btns"><select id="them-tb" style="flex:1"></select><button type="button" class="btn o sm" id="b-them-tb">+ Thêm</button></div>' +
      '<h3 style="margin:14px 0 6px">Thành viên nhóm</h3><div id="ds-tv"></div><button type="button" class="btn o sm" id="b-them-tv">+ Thêm thành viên</button>' +
      '<label class="f" style="margin-top:10px"><span>Lý do sửa (ghi vào lịch sử)</span><input type="text" name="ly_do" placeholder="VD: GV quản lý phòng D11.02 không giải quyết cho mượn"></label>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu thay đổi</button></div></form>');
    const f = $('f-sua-hs'), phongChon = () => [...f.querySelectorAll('[name=ph]:checked')].map(c => c.value);
    const veTB = () => {
      $('ds-tb').innerHTML = tb.length ? tb.map(id => { const t = tbAll.find(z => z.id === id) || { ten: id }; return '<div class="btns" style="justify-content:space-between"><span>• ' + esc(t.ten) + ' <span class="note">' + esc([t.ma_ts, t.phong].filter(Boolean).join(' · ')) + '</span></span><button type="button" class="btn red o sm" data-bo-tb="' + esc(id) + '">Bỏ</button></div>'; }).join('') : '<div class="note">Không mượn thiết bị.</div>';
      $('ds-tb').querySelectorAll('[data-bo-tb]').forEach(b => { b.onclick = () => { tb = tb.filter(id => id !== b.dataset.boTb); veTB(); }; });
      const ph = phongChon();
      $('them-tb').innerHTML = '<option value="">— Thêm thiết bị (theo phòng đã chọn) —</option>' + tbAll.filter(t => tb.indexOf(t.id) < 0 && (!ph.length || ph.indexOf(t.phong) >= 0)).map(t => '<option value="' + esc(t.id) + '">' + esc(t.ten + (t.ma_ts ? ' – ' + t.ma_ts : '') + ' (' + (t.phong || '—') + ')') + '</option>').join('');
    };
    const docTV = () => { $('ds-tv').querySelectorAll('[data-tv]').forEach(r => { const i = +r.dataset.tv; ['ho_ten', 'ma_so', 'lop', 'sdt', 'email'].forEach(k => { nhom[i][k] = r.querySelector('[data-k=' + k + ']').value.trim(); }); nhom[i].truong_nhom = r.querySelector('[name=tn]').checked ? 1 : 0; }); };
    const veTV = () => {
      $('ds-tv').innerHTML = '<div class="tbl-wrap"><table><thead><tr><th>Trưởng nhóm</th><th>Họ tên</th><th>MSSV</th><th>Lớp</th><th>Điện thoại</th><th>Email</th><th></th></tr></thead><tbody>' +
        nhom.map((m, i) => '<tr data-tv="' + i + '"><td style="text-align:center"><input type="radio" name="tn"' + (m.truong_nhom ? ' checked' : '') + '></td>' + ['ho_ten', 'ma_so', 'lop', 'sdt', 'email'].map(k => '<td><input type="text" data-k="' + k + '" value="' + esc(m[k] || '') + '" style="min-width:' + (k === 'ho_ten' || k === 'email' ? 150 : 90) + 'px"></td>').join('') +
          '<td><button type="button" class="btn red o sm" data-bo-tv="' + i + '">Bỏ</button></td></tr>').join('') + '</tbody></table></div>';
      $('ds-tv').querySelectorAll('[data-bo-tv]').forEach(b => { b.onclick = () => { docTV(); nhom.splice(+b.dataset.boTv, 1); veTV(); }; });
    };
    veTB(); veTV();
    f.querySelectorAll('[name=ph]').forEach(c => { c.onchange = veTB; });
    $('b-them-tb').onclick = () => { const v = $('them-tb').value; if (v) { tb.push(v); veTB(); } };
    $('b-them-tv').onclick = () => { docTV(); nhom.push({ ho_ten: '', ma_so: '', lop: '', sdt: '', email: '' }); veTV(); };
    f.onsubmit = async (e) => {
      e.preventDefault(); docTV();
      const hs = { phong: phongChon(), tu_ngay: f.tu_ngay.value, den_ngay: f.den_ngay.value, ngoai_gio: f.ngoai_gio.checked, thiet_bi: tb, nhom: nhom.filter(m => m.ho_ten || m.ma_so) };
      if (hs.nhom.some(m => !m.ho_ten || !m.ma_so)) return toast('Thành viên phải có họ tên và MSSV', true);
      await chay(f.querySelector('button.btn:not(.o)'), () => api('hs_sua', { id: x.id, hs, ly_do: f.ly_do.value.trim() })); toast('Đã lưu – ghi vào lịch sử hồ sơ'); dongHop(); dieuHuong();
    };
  }

  // Đổi tên / quy cách / ĐVT một dòng dụng cụ (thay dụng cụ SV đăng ký không có hoặc sai quy cách); gui(v) gọi máy chủ
  function hopDoiTenDC(d, gui) {
    if (!d) return;
    moHop('<h2>Đổi tên dụng cụ</h2><p class="note">Đang ghi: <b>' + esc(d.ten) + '</b>' + ((d.nsx || d.quy_cach) ? ' – ' + esc(d.nsx || d.quy_cach) : '') + (d.dvt ? ' (' + esc(d.dvt) + ')' : '') +
      '. Dụng cụ không có hoặc không đúng quy cách thì ghi dụng cụ thay thế; số lượng giữ nguyên, thay đổi được lưu vết.</p><form id="f-dt"><div class="form-grid">' +
      o('ten', 'Tên dụng cụ', { v: d.ten, req: 1, full: 1 }) + o('nsx', 'Quy cách / NSX', { v: d.nsx != null ? d.nsx : d.quy_cach || '' }) + o('dvt', 'ĐVT', { v: d.dvt || '' }) + o('ly_do', 'Lý do (không bắt buộc)', { full: 1 }) +
      '</div><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
    $('f-dt').onsubmit = async (e) => { e.preventDefault(); await chay(e.submitter, () => gui(giaTri(e.target))); toast('Đã đổi tên – ghi vào lịch sử'); dongHop(); dieuHuong(); };
  }
  const nutDoiTen = (k) => ' <button type="button" class="btn o sm" data-doi-ten="' + esc(k) + '" title="Đổi tên / quy cách – thay dụng cụ khác">✎</button>';
  // Dụng cụ của hồ sơ: sửa SL đăng ký / đã mượn / mượn thêm / đã trả ngay trên bảng (lưu vết người sửa, số cũ → mới)
  function veDungCuHS(x, box, choSua) {
    const so = (v) => v === '' || v == null ? '' : Math.round(+v * 1000) / 1000, bb = x.bb_ct;
    const o2 = (id, k, v) => choSua ? '<input class="o-sua" type="number" step="any" min="0" inputmode="decimal" data-d="' + esc(id) + '" data-k="' + k + '" value="' + esc(so(v)) + '" data-goc="' + esc(so(v)) + '" style="width:80px">' : fmt(v);
    const lichSu = bb ? bb.cap_phat.filter(c => /^sua_|^ban_giao|^bo_sung|^tra|^doi_ten/.test(c.loai)) : x.xu_ly.filter(l => /SL đăng ký|Đổi tên dụng cụ/.test(l.hd));
    box.innerHTML = '<div class="btns" style="justify-content:space-between"><h2 style="margin:0">Dụng cụ' + (x.bb ? ' – biên bản <a href="#/bien-ban/' + encodeURIComponent(x.bb) + '">' + esc(x.bb) + '</a>' : ' đăng ký') + '</h2>' +
      (choSua ? '<span class="note">Sửa trực tiếp rồi bấm Lưu – mọi thay đổi được lưu vết.</span>' : '') + '</div><div class="tbl-wrap"><table class="bb-sua"><thead><tr><th>Tên</th><th>SL đăng ký</th>' + (bb ? '<th>Đã mượn</th><th>Mượn thêm (QR8)</th><th>Đã trả</th><th class="num">Còn nợ</th>' : '') + '</tr></thead><tbody>' +
      (bb ? bb.dong.map(d => { const no = (+d.ban_giao || 0) + (+d.bo_sung || 0) - (+d.tra || 0);
        return '<tr><td>' + esc(d.ten) + (d.nsx ? ' <span class="note">' + esc(d.nsx) + '</span>' : '') + ' <span class="note">' + esc(d.dvt) + '</span>' + (choSua ? nutDoiTen(d.id) : '') + '</td><td>' + o2(d.id, 'ke_hoach', d.ke_hoach) + '</td><td>' + o2(d.id, 'ban_giao', d.ban_giao) + '</td><td>' + o2(d.id, 'bo_sung', d.bo_sung) + '</td><td>' + o2(d.id, 'tra', d.tra) + '</td><td class="num">' + (no > 0 ? '<b style="color:var(--bad)">' + fmt(no) + '</b>' : '') + '</td></tr>'; }).join('')
        : x.dung_cu.map((d, i) => '<tr><td>' + esc(d.ten) + (d.quy_cach ? ' <span class="note">' + esc(d.quy_cach) + '</span>' : '') + ' <span class="note">' + esc(d.dvt || '') + '</span>' + (choSua ? nutDoiTen(i) : '') + '</td><td>' + o2(i, 'sl', d.sl) + '</td></tr>').join('')) + '</tbody></table></div>' +
      (choSua ? '<div class="btns hide" id="luu-dc" style="margin-top:8px"><span class="note" id="so-dc"></span><input type="text" id="ly-dc" placeholder="Lý do (không bắt buộc)" style="flex:1"><button class="btn sm" id="b-luu-dc">Lưu thay đổi</button><button class="btn o sm" id="b-bo-dc">Bỏ</button></div>' : '') +
      '<h2 style="margin-top:12px">Lịch sử chỉnh sửa (' + lichSu.length + ')</h2>' + (lichSu.length ? '<div style="max-height:200px;overflow:auto">' + lichSu.map(c => bb
        ? '<div class="note" style="padding:2px 0"><b>' + esc(TEN_CP[c.loai] || c.loai) + '</b> · ' + esc((bb.dong.find(y => y.id === c.dong) || {}).ten || '') + ' · ' + esc(c.ghi_chu || fmt(c.sl)) + '<br>' + esc(ngayVN(c.tao) + ' · ' + c.nguoi + ' · ' + c.nguon) + '</div>'
        : '<div class="note" style="padding:2px 0"><b>' + esc(c.hd) + '</b> · ' + esc(c.nd) + '<br>' + esc(ngayVN(c.tg) + ' · ' + c.nguoi) + '</div>').join('') + '</div>' : '<div class="note">Chưa có chỉnh sửa.</div>');
    if (!choSua) return;
    box.querySelectorAll('[data-doi-ten]').forEach(b => { const k = b.dataset.doiTen; b.onclick = () => hopDoiTenDC(bb ? bb.dong.find(d => d.id === k) : x.dung_cu[+k],
      (v) => bb ? api('bb_doi_ten', Object.assign({ id: x.bb, dong: k }, v)) : api('hs_xu_ly', { id: x.id, hd: 'doi_ten_dc', i: +k, ten: v.ten, quy_cach: v.nsx, dvt: v.dvt, ghi_chu: v.ly_do })); });
    const doi = () => [...box.querySelectorAll('.o-sua')].filter(i => i.value.trim() !== i.dataset.goc);
    box.addEventListener('input', () => { const n = doi().length; $('luu-dc').classList.toggle('hide', !n); $('so-dc').textContent = n + ' ô đã sửa'; box.querySelectorAll('.o-sua').forEach(i => i.classList.toggle('da-sua', i.value.trim() !== i.dataset.goc)); });
    $('b-bo-dc').onclick = () => dieuHuong();
    $('b-luu-dc').onclick = async (e) => {
      if (bb) { const g = {}; doi().forEach(i => { (g[i.dataset.d] = g[i.dataset.d] || { dong: i.dataset.d })[i.dataset.k] = i.value.trim(); });
        await chay(e.target, () => api('bb_sua_dong', { id: x.bb, ds: Object.keys(g).map(k => g[k]), ly_do: $('ly-dc').value.trim() })); }
      else await chay(e.target, () => api('hs_xu_ly', { id: x.id, hd: 'sua_dc', ds: doi().map(i => ({ i: +i.dataset.d, sl: i.value.trim() })), ghi_chu: $('ly-dc').value.trim() }));
      toast('Đã lưu và ghi lịch sử'); dieuHuong();
    };
  }

  // ---------------- Lịch phòng (gắn vào trang phòng) ----------------
  Q.lichPhong = async (ma, box) => {
    if (!box) return;
    const r = await api('phong_lich', { ma });
    box.innerHTML = '<div class="grid g2"><div class="card"><h2>Lịch thực hành ' + esc(r.hk) + ' (' + r.thuc_hanh.length + ' ca)</h2>' + (r.thuc_hanh.length ? '<div class="tbl-wrap" style="max-height:340px"><table><thead><tr><th>Thứ – tiết</th><th>Môn – lớp</th><th>Thời gian</th><th>GV</th></tr></thead><tbody>' +
      r.thuc_hanh.map(l => '<tr><td>T' + esc(l.thu) + ' · ' + esc(l.tiet) + '</td><td>' + esc(l.ten_mon) + '<div class="note">' + esc(l.lop + (l.nhom ? ' – nhóm ' + l.nhom : '')) + '</div></td><td style="white-space:nowrap">' + ngayVN(l.bat_dau) + ' → ' + ngayVN(l.ket_thuc) + '</td><td>' + esc(l.gv) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="note">Không có ca thực hành.</div>') +
      '<h2 style="margin-top:12px">Biên bản các lớp học tại phòng</h2>' + (r.bien_ban.length ? r.bien_ban.map(b => '<div><a href="#/bien-ban/' + encodeURIComponent(b.id) + '">' + esc(b.id) + '</a> · ' + esc(b.ten_mon) + ' <span class="tag t-gray">' + esc(b.trang_thai) + '</span></div>').join('') : '<div class="note">Không có.</div>') + '</div>' +
      '<div><div class="card"><h2>Nhóm đề tài đang làm tại phòng (' + r.de_tai.length + ')</h2>' + (r.de_tai.length ? r.de_tai.map(h => '<div style="padding:3px 0"><a href="#/de-tai/' + esc(h.id) + '">' + esc(h.id) + '</a> – ' + esc(h.ten) + '<div class="note">' + esc(h.gvhd + ' · ' + h.so_tv + ' SV · ' + ngayVN(h.tu_ngay) + ' → ' + ngayVN(h.den_ngay) + (h.ngoai_gio === 'Có' ? ' · ngoài giờ' : '')) + '</div></div>').join('') : '<div class="note">Không có.</div>') + '</div>' +
      '<div class="card"><h2>Sử dụng 60 ngày gần đây (' + r.su_dung.length + ')</h2>' + (r.su_dung.length ? '<div style="max-height:300px;overflow:auto">' + r.su_dung.map(d => '<div class="note"><b>' + d.qr + '</b> ' + ngayVN(d.tu_ngay || d.tg) + (d.den_ngay ? ' → ' + esc(d.den_ngay.slice(11) || ngayVN(d.den_ngay)) : '') + ' · ' + esc(d.ho_ten) + ' · ' + esc(d.trang_thai) + '</div>').join('') + '</div>' : '<div class="note">Chưa có lượt sử dụng.</div>') + '</div></div></div>';
  };

  // ---------------- Kho hóa chất D11.01 / Kho dược liệu D11 ----------------
  const KHO = { HC: { ten: 'Kho hóa chất D11.01', duong: 'kho', vat: 'hóa chất' }, DL: { ten: 'Kho dược liệu D11', duong: 'kho-dl', vat: 'dược liệu' } };
  const manKhoDL = (p) => manKho(p, 'DL');
  async function manKho(p, kho) {
    kho = kho === 'DL' ? 'DL' : 'HC'; const K = KHO[kho];
    if (p[1] === 'lo' && p[2]) return manLo(decodeURIComponent(p[2]));
    if (p[1] === 'so-ks' && kho === 'HC') return manSoKS();
    if (p[1] === 'so-do') return manSoDoKho(kho);
    if (p[1] === 'ke' && p[2]) return manKeKho(kho, decodeURIComponent(p[2]));
    const nd = trang(K.ten, '<a class="btn o sm" href="#/' + K.duong + '/so-do">▦ Sơ đồ kệ</a>' + (kho === 'HC' ? '<a class="btn o sm" href="#/kho/so-ks">Sổ hóa chất kiểm soát</a>' : '') + '<button class="btn o sm" id="b-xuat-x">Xem trước – in / Excel</button><button class="btn o sm" id="b-xuat">Xuất / hủy</button><button class="btn o sm" id="b-nhap">+ Nhập tay</button><button class="btn sm" id="b-file">⇪ Tải file lên</button>' + (laAdmin() ? '<button class="btn o sm" id="b-tep-kho" title="Tải về / xóa file danh mục đã tải lên">📁 File đã tải lên</button>' : ''));
    const [ds, kk] = await Promise.all([api('kho_ds', { kho }), api('kho_ke_ds', { kho })]); S.cache.kho = ds; const hc = kho === 'HC';
    let xemDa = 'vt'; try { xemDa = localStorage.getItem('kho_xem') || 'vt'; } catch (e) { /* trình duyệt chặn lưu */ }
    nd.innerHTML = '<div class="tools"><input type="search" id="q" placeholder="Tìm tên, ' + (kho === 'DL' ? 'tên khoa học' : 'công thức, mã VT') + ', số lô…"><select id="f-xem"><option value="vt">Xem theo vị trí (kệ – tầng)</option><option value="hc"' + (xemDa === 'hc' ? ' selected' : '') + '>Xem theo ' + K.vat + '</option></select><select id="f-cb"><option value="">Tất cả (' + ds.length + ')</option><option value="cb">Hết / sắp hết (' + ds.filter(g => g.canh_bao.length).length + ')</option>' +
      (kho === 'HC' ? '<option value="ks">Kiểm soát đặc biệt</option>' : '') + '</select><select id="f-tt"><option value="">Mọi trạng thái</option>' + TT_HC.map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '<option value="~">Chưa ghi trạng thái</option></select><select id="f-ke"><option value="">Mọi vị trí</option><option value="tu-mat">Trong tủ mát</option><option value="chua">Chưa xếp kệ</option>' +
      [...new Set([].concat(...ds.map(g => g.lo.map(x => x.ke))).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })).map(k => '<option value="ke:' + esc(k) + '">' + esc(tenKe(k)) + '</option>').join('') + '</select><button class="btn o sm" id="b-sua-vt" title="Sửa kệ, tầng, vị trí của nhiều hóa chất rồi lưu một lần">✎ Chỉnh vị trí</button></div><div id="kq"></div>' +
      '<p class="note">Tồn = nhập − xuất. Bấm số ở cột "Tối thiểu" để đặt mức cảnh báo sắp hết. ' + (kho === 'HC' ? 'Cấp phát theo biên bản hóa chất tự trừ kho (lô hạn dùng gần nhất trước); giảm số hoặc hoàn trả trên biên bản thì kho được cộng lại.' : 'Dược liệu có trong biên bản thực hành (cùng tên, ĐVT) cũng tự trừ khi cấp phát.') + '</p>';
    // Xem theo vị trí: mỗi dòng một lô còn hàng – kệ, tầng, vị trí, tên, công thức; bấm tiêu đề cột để sắp xếp
    let sx = ['ke', 1], sua = null, suaTT = {}; // suaTT: {khóa hóa chất: {t, gc}} khi đang chỉnh // sua: {mã lô: {ke, tang, o_so}} khi đang chỉnh vị trí
    const soKe = (x) => x.ke ? (/^TM/.test(x.ke) ? 'zz' : '') + x.ke : 'zzz';
    const giaTriSx = { ke: (x) => [soKe(x), x.tang || '~', x.o_so || '~'].join('|'), ten: (x) => x.g.ten, cong_thuc: (x) => x.cong_thuc || x.g.cong_thuc || '~', ton: (x) => +x.ton || 0, han_dung: (x) => x.han_dung || '9999' };
    const veViTri = (l, coCho) => {
      const dong = [].concat(...l.map(g => g.lo.filter(coCho).map(x => Object.assign({ g }, x)))), f = giaTriSx[sx[0]];
      // chỉnh vị trí: ô chọn Kệ → Tầng (theo số tầng của kệ), ô số Vị trí; dòng đã đổi tô màu
      const goc = {}; ds.forEach(g => g.lo.forEach(x => { goc[x.id] = x; }));
      const hien = (x) => (sua && sua[x.id]) || { ke: x.ke || '', tang: x.tang || '', o_so: x.o_so || '' };
      const daDoi = (id) => { const a = sua && sua[id], b = goc[id]; return !!a && ['ke', 'tang', 'o_so'].some(k => String(a[k] || '') !== String(b[k] || '')); };
      const oKe = (x) => { const v = hien(x).ke; return '<select data-sv="ke" data-id="' + esc(x.id) + '"><option value="">— Chưa xếp —</option>' + kk.ke.map(k => '<option value="' + esc(k.ma) + '"' + (k.ma === v ? ' selected' : '') + '>' + esc(tenKe(k.ma)) + '</option>').join('') +
        (v && !kk.ke.some(k => k.ma === v) ? '<option value="' + esc(v) + '" selected>' + esc(tenKe(v)) + '</option>' : '') + '</select>'; };
      const oTang = (x) => { const v = hien(x), k = kk.ke.find(z => z.ma === v.ke), n = k ? +k.so_tang : 0, ds2 = Array.from({ length: n }, (_, i) => String(i + 1));
        if (v.tang && ds2.indexOf(String(v.tang)) < 0) ds2.push(String(v.tang));
        return n ? '<select data-sv="tang" data-id="' + esc(x.id) + '"><option value=""></option>' + ds2.map(t => '<option' + (t === String(v.tang) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>'
          : '<input data-sv="tang" data-id="' + esc(x.id) + '" value="' + esc(v.tang) + '" style="width:52px">'; };
      const oViTri = (x) => '<input type="number" min="1" step="1" data-sv="o_so" data-id="' + esc(x.id) + '" value="' + esc(hien(x).o_so) + '" style="width:60px">';
      const ttHien = (g) => suaTT[g.khoa] || g.tinh_trang || {};
      const ttDoi = (k) => { const g = ds.find(z => z.khoa === k), a = suaTT[k], b = (g && g.tinh_trang) || {}; return !!a && (String(a.t || '') !== String(b.t || '') || String(a.gc || '') !== String(b.gc || '')); };
      const soDoi = () => Object.keys(sua || {}).filter(daDoi).length + Object.keys(suaTT).filter(ttDoi).length;
      const oTT = (x) => sua ? '<td><select data-stt="' + esc(x.g.khoa) + '"><option value="">—</option>' + TT_HC.map(z => '<option value="' + z[0] + '"' + (ttHien(x.g).t === z[0] ? ' selected' : '') + '>' + z[1] + '</option>').join('') + '</select></td>'
        : '<td>' + ttTag(x.g.tinh_trang) + ' <a href="#" data-tt="' + esc(x.g.khoa) + '" title="Ghi trạng thái, ghi chú">' + ((x.g.tinh_trang || {}).t || (x.g.tinh_trang || {}).gc ? '✎' : 'ghi') + '</a>' + ((x.g.tinh_trang || {}).gc ? '<div class="note">' + esc(x.g.tinh_trang.gc) + '</div>' : '') + '</td>';
      dong.sort((a, b) => { const u = f(a), v = f(b); return (typeof u === 'number' ? u - v : String(u).localeCompare(String(v), 'vi', { numeric: true })) * sx[1]; });
      const th = (k, t, c) => '<th' + (c ? ' class="' + c + '"' : '') + ' data-sx="' + k + '" style="cursor:pointer" title="Bấm để sắp xếp">' + t + (sx[0] === k ? (sx[1] > 0 ? ' ▲' : ' ▼') : '') + '</th>';
      $('kq').innerHTML = (sua ? '<div class="card" style="position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-color:#E6B85C;background:#FFF8E6"><b>Đang chỉnh vị trí</b><span class="note">Chọn kệ, tầng, ghi vị trí cho từng dòng (lọc "Chưa xếp kệ" để xếp hóa chất chưa có chỗ). Dòng đã đổi tô vàng.</span><span style="flex:1"></span><select id="tt-loat" title="Đặt cùng một trạng thái cho mọi hóa chất đang hiện trong bảng (theo ô tìm, bộ lọc)"><option value="">Đặt trạng thái cho mọi dòng đang hiện…</option>' + TT_HC.map(z => '<option value="' + z[0] + '">' + z[1] + '</option>').join('') + '</select><button class="btn sm" id="b-luu-vt">Lưu thay đổi (' + soDoi() + ')</button><button class="btn o sm" id="b-thoat-vt">Thoát</button></div>' : '') +
        (!dong.length ? '<div class="card empty">Không có lô nào khớp.</div>' : '<p class="note">' + dong.length + ' lô còn hàng. Bấm tiêu đề cột để sắp xếp.</p><div class="tbl-wrap"><table><thead><tr>') + (!dong.length ? '' : '' +
        th('ke', 'Kệ') + '<th>Tầng</th><th>Vị trí</th>' + th('ten', 'Tên ' + K.vat) + (hc ? th('cong_thuc', 'Công thức') + '<th>Mã VT</th>' : '') + th('ton', 'Tồn', 'num') + '<th>ĐVT</th>' + th('han_dung', 'Hạn dùng') + '<th>Trạng thái</th><th>Số lô</th></tr></thead><tbody>' +
        dong.map(x => '<tr data-dong="' + esc(x.id) + '"' + (daDoi(x.id) ? ' style="background:#FFF1C9"' : '') + '>' + (sua ? '<td>' + oKe(x) + '</td><td>' + oTang(x) + '</td><td>' + oViTri(x) + '</td>' :
          '<td><b>' + (x.ke ? esc(tenKe(x.ke)) : '<span class="note">' + esc(x.tu_mat ? 'Tủ mát' : x.vi_tri || 'Chưa xếp') + '</span>') + '</b>' + (x.xep_sai.length ? ' <span class="tag t-bad" title="' + esc(x.xep_sai.join('\n')) + '">⚠</span>' : '') + '</td><td>' + esc(x.tang || '—') + '</td><td>' + esc(x.o_so || '—') + '</td>') +
          '<td><a href="#/' + K.duong + '/lo/' + esc(x.id) + '"><b>' + esc(x.g.ten) + '</b></a>' + (x.g.ten_kh ? ' <i class="note">' + esc(x.g.ten_kh) + '</i>' : '') + (x.g.kiem_soat ? ' <span class="tag t-bad">kiểm soát</span>' : '') + '</td>' +
          (hc ? '<td class="mono">' + esc(x.cong_thuc || x.g.cong_thuc || '') + '</td><td class="mono">' + esc(x.g.ma_vt || '') + '</td>' : '') +
          '<td class="num"><b>' + (fmt(x.ton) || 0) + '</b></td><td>' + esc(x.g.dvt) + '</td><td>' + (x.han_dung ? ngayVN(x.han_dung) : '—') + '</td>' + oTT(x) + '<td>' + esc(x.so_lo || '') + '</td></tr>').join('') + '</tbody></table></div>');
      if (sua) {
        $('kq').querySelectorAll('[data-sv]').forEach(e => { e.onchange = () => {
          const id = e.dataset.id, x = goc[id], v = sua[id] = Object.assign({ ke: x.ke || '', tang: x.tang || '', o_so: x.o_so || '' }, sua[id]);
          v[e.dataset.sv] = e.value.trim();
          if (e.dataset.sv === 'ke') { v.tang = ''; v.o_so = ''; return ve(); } // đổi kệ → vẽ lại ô tầng theo số tầng của kệ mới
          e.closest('tr').style.background = daDoi(id) ? '#FFF1C9' : ''; $('b-luu-vt').textContent = 'Lưu thay đổi (' + soDoi() + ')';
        }; });
        $('kq').querySelectorAll('[data-stt]').forEach(e => { e.onchange = () => { const k = e.dataset.stt, g = ds.find(z => z.khoa === k);
          suaTT[k] = { t: e.value, gc: ((g && g.tinh_trang) || {}).gc || '' }; $('kq').querySelectorAll('[data-stt="' + k + '"]').forEach(s2 => { s2.value = e.value; });
          $('b-luu-vt').textContent = 'Lưu thay đổi (' + soDoi() + ')'; }; });
        $('tt-loat').onchange = (e) => { const v = e.target.value; if (!v) return; const ks = [...new Set(dong.map(x => x.g.khoa))];
          if (!confirm('Đặt "' + TT_HC.find(z => z[0] === v)[1] + '" cho ' + ks.length + ' hóa chất đang hiện?')) { e.target.value = ''; return; }
          ks.forEach(k => { const g = ds.find(z => z.khoa === k); suaTT[k] = { t: v, gc: ((g && g.tinh_trang) || {}).gc || '' }; }); ve(); };
        $('b-thoat-vt').onclick = () => { if (soDoi() && !confirm('Bỏ ' + soDoi() + ' thay đổi chưa lưu?')) return; sua = null; suaTT = {}; $('b-sua-vt').classList.remove('on'); ve(); };
        $('b-luu-vt').onclick = async (ev) => {
          const thay = Object.keys(sua).filter(daDoi).map(id => Object.assign({ id }, sua[id])), tt = Object.keys(suaTT).filter(ttDoi).map(k => Object.assign({ khoa: k }, suaTT[k]));
          if (!thay.length && !tt.length) return toast('Chưa có thay đổi nào', true);
          const [r, r2] = await chay(ev.target, () => Promise.all([thay.length ? api('kho_doi_cho', { kho, ds: thay }) : null, tt.length ? api('kho_tth_luu', { kho, ds: tt }) : null]));
          sua = null; suaTT = {};
          toast([r && 'Đã chuyển chỗ ' + r.doi + ' lô' + (r.ke_moi.length ? ' · ' + r.ke_moi.join('; ') : ''), r2 && 'Đã ghi trạng thái ' + tt.length + ' hóa chất'].filter(Boolean).join(' · ')); if (r) baoXep(r.canh_bao); dieuHuong();
        };
      }
      $('kq').querySelectorAll('[data-tt]').forEach(a => { a.onclick = (e) => { e.preventDefault(); hopTT(ds.find(z => z.khoa === a.dataset.tt)); }; });
      $('kq').querySelectorAll('[data-sx]').forEach(t => { t.onclick = () => { sx = [t.dataset.sx, sx[0] === t.dataset.sx ? -sx[1] : 1]; ve(); }; });
      Q.ganDieuHuong(dong.map(x => '#/' + K.duong + '/lo/' + x.id), 'lô');
    };
    // công thức so khớp không phân biệt hoa thường, chỉ số dưới (₂), dấu cách, dấu chấm, ngoặc: "h2so4" khớp "H₂SO₄"
    const ctChuan = (s) => boDau(String(s || '').replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 8320))).replace(/[^a-z0-9]/g, '');
    const ve = () => {
      const q = boDau($('q').value), qc = ctChuan($('q').value), f = $('f-cb').value, ttLoc = $('f-tt').value, ke = $('f-ke').value, xem = $('f-xem').value;
      try { localStorage.setItem('kho_xem', xem); } catch (e) { /* trình duyệt chặn lưu */ }
      const khop = (g) => !q || boDau([g.ten, g.ma_vt, g.ten_kh, g.cong_thuc, g.lo.map(x => x.so_lo + ' ' + x.cho + ' ' + (x.cong_thuc || '')).join(' ')].join(' ')).indexOf(q) >= 0 || (qc.length > 1 && [g.cong_thuc].concat(g.lo.map(x => x.cong_thuc)).some(c => c && ctChuan(c).indexOf(qc) >= 0));
      const coCho = (x) => !ke || (ke === 'chua' ? !x.ke : ke === 'tu-mat' ? !!x.tu_mat || /^TM/.test(x.ke || '') : 'ke:' + x.ke === ke);
      const l = ds.filter(g => khop(g) && (!ttLoc || (ttLoc === '~' ? !(g.tinh_trang || {}).t : (g.tinh_trang || {}).t === ttLoc)) && (!f || (f === 'cb' ? g.canh_bao.length : g.kiem_soat)) && (!ke || g.lo.some(coCho)));
      $('b-sua-vt').style.display = xem === 'vt' ? '' : 'none';
      if (xem === 'vt') return veViTri(l, coCho);
      $('kq').innerHTML = !l.length ? '<div class="card empty">Kho chưa có ' + K.vat + '. Bấm "+ Nhập kho".</div>' : '<div class="tbl-wrap"><table><thead><tr>' + (kho === 'HC' ? '<th>Mã VT</th>' : '') + '<th>Tên ' + K.vat + '</th>' + (hc ? '<th>Nhóm</th>' : '') + '<th>ĐVT</th><th class="num">Tồn</th><th class="num">Tối thiểu</th><th>Lô (số lô · hạn dùng · tồn)</th><th>Vị trí</th><th>Cảnh báo</th></tr></thead><tbody>' +
        l.map(g => '<tr>' + (kho === 'HC' ? '<td class="mono">' + esc(g.ma_vt || '—') + '</td>' : '') + '<td><b>' + esc(g.ten) + '</b>' + (g.cong_thuc ? ' <span class="mono note">' + esc(g.cong_thuc) + '</span>' : '') + (g.ten_kh ? ' <i class="note">' + esc(g.ten_kh) + '</i>' : '') + (g.kiem_soat ? ' <span class="tag t-bad">kiểm soát</span>' : '') + '</td>' + (hc ? '<td><a href="#" data-nnh="' + esc(g.khoa) + '" title="Đặt nhóm nguy hiểm">' + esc(kk.nhom[g.nhom_nh] || 'đặt') + '</a></td>' : '') + '<td>' + esc(g.dvt) + '</td><td class="num"><b>' + (fmt(g.ton) || 0) + '</b></td>' +
          '<td class="num"><a href="#" data-ttt="' + esc(g.khoa) + '" title="Đặt mức tồn tối thiểu">' + (fmt(g.ton_toi_thieu) || 'đặt') + '</a></td><td>' +
          g.lo.map(x => '<a href="#/' + K.duong + '/lo/' + esc(x.id) + '">' + esc(x.so_lo || x.id) + '</a> · ' + (x.han_dung ? ngayVN(x.han_dung) : '—') + ' · ' + fmt(x.ton)).join('<br>') + '</td><td class="vi-tri">' +
          g.lo.map(x => x.cho ? '<span class="cho' + (x.tu_mat ? ' lanh' : '') + (x.xep_sai.length ? ' sai' : '') + '"' + (x.xep_sai.length ? ' title="' + esc(x.xep_sai.join('\n')) + '"' : '') + '>' + (x.xep_sai.length ? '⚠ ' : x.tu_mat ? '❄ ' : '') + esc(x.cho) + '</span>' : '<span class="note">—</span>').join('<br>') + '</td><td>' +
          ttTag(g.tinh_trang) + ' ' + g.canh_bao.map(c => '<span class="tag ' + (c === 'Sắp hết' ? 't-warn' : 't-bad') + '"' + (c === 'Xếp sai nhóm' ? ' title="' + esc([].concat(...g.lo.map(x => x.xep_sai)).join('\n')) + '"' : '') + '>' + esc(c) + '</span>').join(' ') + '</td></tr>').join('') + '</tbody></table></div>';
      $('kq').querySelectorAll('[data-ttt]').forEach(a => { a.onclick = async (e) => { e.preventDefault(); const g = ds.find(x => x.khoa === a.dataset.ttt), v = prompt('Tồn tối thiểu của "' + g.ten + '" (' + g.dvt + '):', g.ton_toi_thieu || ''); if (v === null) return; await chay(null, () => api('kho_ttt', { khoa: g.khoa, gia_tri: v })); toast('Đã đặt mức tối thiểu'); dieuHuong(); }; });
      $('kq').querySelectorAll('[data-nnh]').forEach(a => { a.onclick = (e) => { e.preventDefault(); const g = ds.find(x => x.khoa === a.dataset.nnh);
        moHop('<h2>Nhóm nguy hiểm – ' + esc(g.ten) + '</h2><form id="f"><div class="form-grid">' + o('nhom', 'Nhóm', { select: [['', '— Chưa phân nhóm —']].concat(Object.keys(kk.nhom).map(n => [n, kk.nhom[n]])), v: g.nhom_nh, full: 1 }) +
          '</div><p class="note">Dùng để cảnh báo khi xếp hóa chất kỵ nhau cùng kệ (axit – bazơ, chất oxy hóa – chất dễ cháy, chất phản ứng với nước – axit / bazơ, chất độc – axit) hoặc để trên kệ dành cho nhóm khác.</p><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
        $('f').onsubmit = async (ev) => { ev.preventDefault(); const v = giaTri(ev.target); const r = await chay(ev.submitter, () => api('kho_nnh', { kho, khoa: g.khoa, nhom: v.nhom })); dongHop(); toast('Đã lưu nhóm');
          const cb = [].concat(...Object.values(r.canh_bao)); if (cb.length) baoXep(cb); dieuHuong(); };
      }; });
      Q.ganDieuHuong([].concat(...l.map(g => g.lo.map(x => '#/' + K.duong + '/lo/' + x.id))), 'lô');
    };
    $('q').oninput = ve; $('f-cb').onchange = ve; $('f-ke').onchange = ve; $('f-xem').onchange = ve; $('f-tt').onchange = ve; ve();
    // ghi trạng thái + ghi chú cho một hóa chất
    const hopTT = (g) => {
      const tt = g.tinh_trang || {};
      moHop('<h2>Trạng thái – ' + esc(g.ten) + '</h2><form id="f"><div class="form-grid">' + o('t', 'Trạng thái', { select: [['', '— Chưa ghi —']].concat(TT_HC.map(z => [z[0], z[1]])), v: tt.t || '', full: 1 }) +
        o('gc', 'Ghi chú', { v: tt.gc || '', full: 1, ph: 'VD: còn ½ chai, đã đề nghị mua đợt 2, chai bị vón cục…' }) + '</div>' + (tt.ngay ? '<p class="note">Ghi lần cuối: ' + esc(ngayVN(tt.ngay)) + ' – ' + esc(tt.nguoi || '') + '</p>' : '') +
        '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
      $('f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); await chay(e.submitter, () => api('kho_tth_luu', { kho, ds: [{ khoa: g.khoa, t: v.t, gc: v.gc }] })); dongHop(); toast('Đã lưu trạng thái'); dieuHuong(); };
    };
    $('b-sua-vt').onclick = () => { if (sua) return $('b-thoat-vt').click(); sua = {}; ve(); };
    $('b-nhap').onclick = () => hopNhapKho(kho);
    $('b-file').onclick = () => hopNhapKhoFile(kho);
    if ($('b-tep-kho')) $('b-tep-kho').onclick = () => hopTepKho(kho);
    $('b-xuat').onclick = () => hopXuatKho(null, ds);
    $('b-xuat-x').onclick = () => {
      const dong = []; ds.forEach((g, i) => (g.lo.length ? g.lo : [{}]).forEach((x, j) => dong.push([j ? '' : i + 1, j ? '' : (kho === 'HC' ? g.ma_vt || 'Chưa MVT' : g.ten_kh || ''), j ? '' : g.ten, j ? '' : g.dvt, x.so_lo || '', ngayVN(x.han_dung || ''), x.ton || 0, j ? '' : g.ton, x.cho || '', j ? '' : g.canh_bao.join(', ')])));
      window.PTN_IN.xemTruoc({ ten: (kho === 'HC' ? 'Ton kho hoa chat D11.01 ' : 'Ton kho duoc lieu D11 ') + homNay(), trang: [window.PTN_IN.bang({ ten: 'Ton kho', tieuDe: 'BẢNG TỒN KHO ' + K.ten.toUpperCase(), phuDe: 'Tính đến ngày ' + ngayVN(homNay()),
        cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: kho === 'HC' ? 'MÃ VT' : 'TÊN KHOA HỌC', rong: kho === 'HC' ? 9 : 20 }, { ten: 'TÊN ' + K.vat.toUpperCase(), rong: 34 }, { ten: 'ĐVT', rong: 7, can: 'c' }, { ten: 'SỐ LÔ', rong: 11 }, { ten: 'HẠN DÙNG', rong: 11, can: 'c' },
          { ten: 'TỒN LÔ', rong: 10 }, { ten: 'TỔNG TỒN', rong: 10 }, { ten: 'VỊ TRÍ', rong: 18 }, { ten: 'CẢNH BÁO', rong: 11 }], dong, huong: 'ngang', ky: [['NGƯỜI LẬP', '(Ký, ghi rõ họ tên)'], ['TRƯỞNG KHOA', '(Ký, ghi rõ họ tên)']] })] });
    };
  }
  // dat = {ke, tang, o_so}: nhập thẳng vào một tầng (nút "+" trên sơ đồ kệ)
  async function hopNhapKho(kho, dat) {
    const dl = kho === 'DL', kk = await api('kho_ke_ds', { kho });
    moHop('<h2>Nhập ' + KHO[kho].ten.toLowerCase() + ' (một lô)' + (dat ? ' → ' + esc(tenKe(dat.ke)) + (dat.tang ? ' · tầng ' + esc(dat.tang) : '') : '') + '</h2><form id="f"><div class="form-grid">' + (dl ? '' : o('tim', 'Tìm trong danh mục vật tư (mã VT hoặc tên)', { full: 1, ph: 'Gõ ít nhất 2 ký tự…' }) + '<div id="goi-y" class="full"></div>' + o('ma_vt', 'Mã VT')) +
      o('ten', dl ? 'Tên dược liệu' : 'Tên – quy cách', { req: 1 }) + (dl ? o('ten_kh', 'Tên khoa học') + o('bo_phan', 'Bộ phận dùng', { ph: 'Lá, rễ, thân, hoa…' }) + o('xuat_xu', 'Xuất xứ – nguồn gốc') : o('cong_thuc', 'Công thức', { ph: 'VD: H2SO4' }) + o('nsx', 'NSX')) +
      o('dvt', 'ĐVT', { req: 1, ph: dl ? 'kg, g' : '' }) + o('so_lo', 'Số lô') + o('han_dung', 'Hạn dùng', { type: 'date' }) +
      o('sl', 'Số lượng nhập', { type: 'number', req: 1, extra: ' step="any" min="0"' }) + o('ngay_nhap', 'Ngày nhập', { type: 'date', v: homNay() }) + o('nguon', 'Nguồn / chứng từ', { ph: 'Phiếu xuất kho P.KHĐT số …', full: 1 }) +
      oKeTang(kk.ke, dat) + o('tu_mat', 'Tủ mát', { ph: 'Để trống nếu không; ghi "Có" hoặc số tủ' }) + o('vi_tri', 'Vị trí khác') + (dl ? '' : oNhomNH(kk.nhom)) + o('ghi_chu', 'Ghi chú', { full: 1 }) + '</div><label class="f"><span>' + (dl ? 'Phiếu kiểm nghiệm / chứng từ' : 'COA / phiếu kiểm nghiệm') + ' (không bắt buộc)</span><input type="file" name="tep"></label>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Nhập kho</button></div></form>');
    const f = $('f'), tim = f.querySelector('[name=tim]');
    ganKeTang(f, kk.ke, dat);
    if (tim) tim.oninput = async () => {
      const q = tim.value.trim(); if (q.length < 2) { $('goi-y').innerHTML = ''; return; }
      const l = await api('vt_goi_y', { q }); if (tim.value.trim() !== q) return;
      $('goi-y').innerHTML = l.map(v => '<div class="click goi-y" data-ma="' + esc(v.ma_vt) + '"><span class="mono">' + esc(v.ma_vt) + '</span> ' + esc(v.ten) + ' <span class="note">' + esc(v.dvt + (v.nsx ? ' · ' + v.nsx : '')) + '</span></div>').join('') || '<div class="note">Không thấy – nhập tay bên dưới.</div>';
      $('goi-y').querySelectorAll('[data-ma]').forEach(el => { el.onclick = () => { const v = l.find(x => x.ma_vt === el.dataset.ma); ['ma_vt', 'ten', 'nsx', 'dvt'].forEach(k => { f.querySelector('[name=' + k + ']').value = v[k] || ''; }); $('goi-y').innerHTML = ''; tim.value = ''; }; });
    };
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = giaTri(f), file = f.querySelector('[name=tep]').files[0]; delete v.tep; delete v.tim; v.kho = kho; if (!v.nhom_nh) delete v.nhom_nh;
      const r = await chay(e.submitter, () => api('kho_nhap', { lo: v }));
      if (file) await guiTep(r.id, file, 'Chứng từ lô ' + (v.so_lo || r.id));
      dongHop(); toast('Đã nhập lô ' + r.id); baoXep(r.canh_bao_xep); dieuHuong();
    };
  }
  // Nhập kho từ file Excel: tự nhận cột theo tiêu đề, cho chọn lại, xem trước, báo dòng lỗi
  const COT_KHO = {
    HC: [['ma_vt', 'Mã VT', /^ma\s*vt|ma vat tu/], ['ten', 'Tên hóa chất – quy cách *', /^ten(?! khoa)|qu[iy] cach|danh muc|hoa chat/], ['cong_thuc', 'Công thức', /cong thuc|^cthh|^ctpt/], ['nsx', 'NSX', /^nsx|hang sx|nha san xuat/], ['dvt', 'ĐVT *', /^dv|don vi/],
      ['sl', 'Số lượng nhập *', /so luong|^slg?\b|ton kho|^ton$/], ['so_lo', 'Số lô', /so lo|^lot/], ['han_dung', 'Hạn dùng', /han (dung|su dung)|hsd|^exp/], ['ngay_nhap', 'Ngày nhập', /ngay nhap/],
      ['ke', 'Kệ số', /^ke\b|ke so/], ['tang', 'Tầng', /^tang/], ['o_so', 'Vị trí trên tầng', /vi tri tren tang|^vi tri( so)?$|^o so|^o$|vi tri tren ke/], ['tu_mat', 'Tủ mát', /tu mat|bao quan lanh|tu lanh/], ['vi_tri', 'Vị trí khác', /vi tri khac|ghi chu vi tri/], ['nguon', 'Nguồn / chứng từ', /nguon|chung tu|phieu/], ['ghi_chu', 'Ghi chú', /ghi chu/],
      ['nhom_nh', 'Nhóm nguy hiểm', /nhom nguy hiem|phan nhom|nhom hoa chat|^nhom$/], ['tinh_trang', 'Trạng thái', /trang thai|tinh trang/]],
    DL: [['ten', 'Tên dược liệu *', /^ten(?! khoa)|duoc lieu|ten vi thuoc/], ['ten_kh', 'Tên khoa học', /ten khoa hoc|ten latin|latin/], ['bo_phan', 'Bộ phận dùng', /bo phan/], ['xuat_xu', 'Xuất xứ', /xuat xu|nguon goc|noi thu hai/],
      ['dvt', 'ĐVT *', /^dv|don vi/], ['sl', 'Số lượng nhập *', /so luong|^slg?\b|ton kho|^ton$|khoi luong/], ['so_lo', 'Số lô', /so lo|^lot/], ['han_dung', 'Hạn dùng', /han (dung|su dung)|hsd|^exp/],
      ['ngay_nhap', 'Ngày nhập', /ngay nhap/], ['ke', 'Kệ số', /^ke\b|ke so/], ['tang', 'Tầng', /^tang/], ['o_so', 'Vị trí trên tầng', /vi tri tren tang|^vi tri( so)?$|^o so|^o$|vi tri tren ke/], ['tu_mat', 'Tủ mát', /tu mat|bao quan lanh|tu lanh/], ['vi_tri', 'Vị trí khác', /vi tri khac|ghi chu vi tri/], ['nguon', 'Nguồn / chứng từ', /nguon nhap|chung tu|phieu/], ['ghi_chu', 'Ghi chú', /ghi chu/], ['tinh_trang', 'Trạng thái', /trang thai|tinh trang/]]
  };
  const ngayIso = (v) => {
    if (v == null || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
    const t = String(v).trim(); let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t); if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    m = /^(\d{1,2})[/.-](\d{4})$/.exec(t); if (m) return m[2] + '-' + m[1].padStart(2, '0') + '-01'; // chỉ ghi tháng/năm
    return t;
  };
  // File mẫu nhập kho: 3 trang tính – "Nhap kho" (trang đầu, hệ thống đọc trang này; ô chọn Kệ / Tủ mát / Nhóm), "Huong dan" (từng cột + quy tắc), "Vi du"
  const NHOM_FILE = ['Axit', 'Bazơ', 'Chất oxy hóa', 'Dễ cháy', 'Độc', 'Phản ứng với nước', 'Ít nguy hiểm']; // máy chủ đọc được (chuanNhom_)
  // trạng thái hóa chất do cán bộ ghi (cùng mã với TT_HC ở 21_KeKho.gs)
  const TT_HC = [['chua_kk', 'Chưa kiểm kê', 't-gray'], ['du', 'Đủ dùng', 't-ok'], ['gan_het', 'Gần hết', 't-warn'], ['het', 'Đã hết', 't-bad'], ['can_mua', 'Cần mua', 't-info'],
    ['sap_hh', 'Sắp hết hạn', 't-warn'], ['het_han', 'Hết hạn', 't-bad'], ['hong', 'Hư / biến chất', 't-bad'], ['ngung', 'Ngưng dùng', 't-gray']];
  const ttTag = (tt) => { const x = tt && TT_HC.find(z => z[0] === tt.t); return x ? '<span class="tag ' + x[2] + '"' + (tt.gc ? ' title="' + esc(tt.gc) + '"' : '') + '>' + esc(x[1]) + '</span>' : ''; };
  const MO_TA_COT = {
    ma_vt: ['', 'Mã vật tư theo danh mục của Trường. Có mã thì tên, ĐVT bỏ trống được (lấy từ danh mục).'],
    ten: ['Có *', 'Tên và quy cách đóng gói, VD: Acid sulfuric 98% – chai 500 mL. (* bắt buộc nếu không có Mã VT)'],
    cong_thuc: ['', 'Công thức hóa học, VD: H2SO4, NaOH, C2H5OH. Dùng để tìm kiếm – gõ "h2so4" là ra.'],
    ten_kh: ['', 'Tên khoa học / tên thương mại.'], bo_phan: ['', 'Dạng – trạng thái: tươi, khô, bột, lỏng, đông lạnh…'], xuat_xu: ['', 'Xuất xứ – nguồn gốc.'],
    nsx: ['', 'Nhà sản xuất / hãng.'], dvt: ['Có', 'Đơn vị tính: Chai, Lọ, Lít, mL, g, kg, Ống…'], sl: ['Có', 'Số lượng nhập của lô (chỉ ghi số; số lẻ dùng dấu chấm hoặc phẩy).'],
    so_lo: ['', 'Số lô (Lot) trên nhãn.'], han_dung: ['', 'Ngày/tháng/năm (dd/mm/yyyy); chỉ có tháng/năm thì ghi mm/yyyy.'], ngay_nhap: ['', 'dd/mm/yyyy; bỏ trống = ngày tải file lên.'],
    ke: ['', 'Số kệ (1, 2, 3…) hoặc "Tủ mát". Kệ chưa có trên hệ thống được tự tạo khi tải file lên. Bỏ trống = hệ thống tự xếp.'],
    tang: ['', 'Tầng của kệ: 1 = tầng dưới cùng.'],
    o_so: ['', 'Vị trí trên tầng: số thứ tự ô tính từ trái sang phải (1 → sức chứa của tầng). Nhiều lô cùng một hóa chất ghi cùng vị trí.'],
    tu_mat: ['', 'Ghi "Có" nếu cần bảo quản lạnh – không ghi kệ thì hệ thống xếp vào tủ mát.'], vi_tri: ['', 'Vị trí ngoài kệ (VD: tủ an toàn, thùng dưới gầm kệ).'],
    nguon: ['', 'Nguồn nhập / chứng từ, VD: PXK P.KHĐT số 12/2026.'], ghi_chu: ['', 'Ghi chú khác.'],
    tinh_trang: ['', 'Chọn trong ô: ' + TT_HC.map(z => z[1]).join(' · ') + '. Ghi chú thêm sửa sau trên web (bấm "ghi" ở cột Trạng thái).'],
    nhom_nh: ['', 'Chọn trong ô: ' + NHOM_FILE.join(' · ') + '. Bỏ trống = hệ thống gợi ý theo tên (kiểm tra ở bảng xem trước).']
  };
  const VD_KHO = {
    HC: [{ ten: 'Acid sulfuric 98% – chai 500 mL', cong_thuc: 'H2SO4', nsx: 'Merck', dvt: 'Chai', sl: 2, so_lo: 'K51234', han_dung: '30/06/2028', ngay_nhap: '01/11/2026', ke: '1', tang: '1', o_so: '1', nguon: 'PXK P.KHĐT 12/2026', nhom_nh: 'Axit' },
      { ma_vt: '1053', ten: 'Cồn 96 độ', cong_thuc: 'C2H5OH', nsx: 'VN', dvt: 'Lít', sl: 20, so_lo: 'L2601', han_dung: '30/06/2028', ke: '3', tang: '2', o_so: '4', nhom_nh: 'Dễ cháy' },
      { ten: 'Natri hydroxid viên – lọ 500 g', cong_thuc: 'NaOH', nsx: 'Xilong', dvt: 'Lọ', sl: 3, han_dung: '12/2027', ke: '2', tang: '1', o_so: '3', nhom_nh: 'Bazơ' },
      { ten: 'Natri clorid – lọ 500 g', cong_thuc: 'NaCl', nsx: 'Xilong', dvt: 'Lọ', sl: 5, ke: '4', tang: '3', o_so: '2' },
      { ten: 'Taq DNA polymerase 500 U', nsx: 'Thermo', dvt: 'Ống', sl: 2, han_dung: '31/12/2026', ke: 'Tủ mát', tang: '1', o_so: '1', tu_mat: 'Có', ghi_chu: 'Bảo quản 2 – 8 °C' },
      { ten: 'Kali permanganat – lọ 500 g', cong_thuc: 'KMnO4', dvt: 'Lọ', sl: 1, ke: '5', tang: '2', o_so: '1', nhom_nh: 'Chất oxy hóa', tinh_trang: 'Gần hết' }],
    DL: [{ ten: 'Lá trà xanh', ten_kh: 'Camellia sinensis', bo_phan: 'Lá', xuat_xu: 'Lâm Đồng', dvt: 'kg', sl: 2, so_lo: 'DL-01', han_dung: '31/12/2027', ke: '1', tang: '2', o_so: '1' },
      { ten: 'Cam thảo', ten_kh: 'Glycyrrhiza uralensis', bo_phan: 'Rễ', xuat_xu: 'Trung Quốc', dvt: 'kg', sl: 1, han_dung: '06/2028', ke: '1', ghi_chu: 'Chỉ ghi kệ – hệ thống chọn tầng, vị trí' },
      { ten: 'Nghệ vàng', ten_kh: 'Curcuma longa', bo_phan: 'Bột', xuat_xu: 'Việt Nam', dvt: 'kg', sl: 1, ghi_chu: 'Không ghi kệ – hệ thống tự xếp' }]
  };
  async function taiMauKho(kho) {
    const C = COT_KHO[kho], hc = kho === 'HC', K = KHO[kho], N = 300, BAT = { ten: 1, dvt: 1, sl: 1 };
    let kk = null; try { kk = await api('kho_ke_ds', { kho }); } catch (e) { /* chưa có quyền xem kho: không kèm danh sách kệ */ }
    const keDs = kk ? kk.ke.map(k => k.tu_mat ? tenKe(k.ma) : k.ma) : [];
    const tieuDe = { cao: 32, o: C.map(c => ({ v: c[1].replace(' *', ''), b: 1, can: 'c', vien: 1, nen: BAT[c[0]] ? '#FCE4D6' : '#D9E2F3' })) };
    const chon = [];
    const ds = (k, gt) => { const i = C.findIndex(c => c[0] === k); if (i >= 0 && gt.length) chon.push({ cot: i, tu: 2, den: N + 1, ds: gt }); };
    ds('ke', keDs); ds('tu_mat', ['Có']); if (hc) ds('nhom_nh', NHOM_FILE); ds('tinh_trang', TT_HC.map(z => z[1]));
    const nhap = { ten: 'Nhap kho', huong: 'ngang', cot: C.map(c => Math.max(11, c[1].length + 2)), dongBang: 1, lapLai: [1, 1], chon,
      hang: [tieuDe].concat(Array.from({ length: N }, () => ({ cao: 18, o: C.map(() => ({ v: '', vien: 1 })) }))) };
    const dong = (v, x) => ({ cao: 20, o: [Object.assign({ v, cs: 3, can: 'l' }, x)] });
    const quyTac = ['Điền ở trang tính "Nhap kho" (trang đầu). Giữ nguyên dòng tiêu đề, không đổi tên / xóa cột. Mỗi dòng một lô (cùng ' + K.vat + ' khác số lô, hạn dùng → mỗi lô một dòng).',
      'Cột bắt buộc (tô cam): Tên, ĐVT, Số lượng nhập.' + (hc ? ' Có Mã VT thì tên được bỏ trống.' : ''),
      'Kệ – Tầng – Vị trí: mọi dòng ghi đủ cả 3 cột → tải lên là nhập thẳng đúng chỗ trong file, không qua bước xếp kệ; kệ chưa có trên hệ thống được tự tạo (số tầng theo file). Chỉ ghi Kệ (hoặc Kệ + Tầng) → hệ thống chọn tầng, vị trí còn trống; bỏ trống → hệ thống tự xếp' + (hc ? ' theo nhóm nguy hiểm (kệ dành cho nhóm, tránh nhóm kỵ nhau; axit, bazơ, chất độc, chất oxy hóa để tầng thấp)' : '') + ', hàng cần bảo quản lạnh vào tủ mát, theo sức chứa từng tầng.',
      'Vị trí đã có hóa chất khác hoặc vượt sức chứa tầng → hệ thống chuyển sang vị trí trống gần nhất và báo. Hai dòng cùng ghi một vị trí → dòng phía trên giữ vị trí.',
      'Tải lên: ' + K.ten + ' › "⇪ Tải file lên" → chọn file → kiểm tra cột → "Nhập … dòng theo vị trí trong file" (file ghi đủ vị trí) hoặc "Tiếp: xem xếp kệ" → sửa kệ, tầng, vị trí' + (hc ? ', nhóm' : '') + ' từng dòng nếu cần → "Nhập".',
      'Trang "Vi du" chỉ để tham khảo, hệ thống không đọc.'].concat(keDs.length ? ['Kệ đang khai báo (lúc tải mẫu): ' + kk.ke.map(k => tenKe(k.ma) + ' – ' + k.so_tang + ' tầng' + (k.ten_nhom ? ', ' + k.ten_nhom.toLowerCase() : '') + (k.cho.some(x => x) ? ', sức chứa ' + k.cho.join('/') + ' loại' : '')).join('; ') + '.'] : []);
    const hd = { ten: 'Huong dan', huong: 'doc', cot: [26, 9, 70], hang: [dong('HƯỚNG DẪN ĐIỀN FILE NHẬP ' + K.ten.toUpperCase(), { b: 1, co: 13 }), dong('')]
      .concat(quyTac.map((t, i) => ({ cao: Math.max(20, Math.ceil(t.length / 95) * 15 + 5), o: [{ v: (i + 1) + '. ' + t, cs: 3, can: 'l' }] })), [dong(''), dong('CÁC CỘT', { b: 1 })],
        [{ cao: 22, o: [{ v: 'Cột', b: 1, vien: 1, nen: '#D9E2F3', can: 'c' }, { v: 'Bắt buộc', b: 1, vien: 1, nen: '#D9E2F3', can: 'c' }, { v: 'Cách ghi', b: 1, vien: 1, nen: '#D9E2F3', can: 'c' }] }],
        C.map(c => { const m = MO_TA_COT[c[0]] || ['', '']; return { cao: Math.max(20, Math.ceil(m[1].length / 70) * 15 + 5), o: [{ v: c[1].replace(' *', ''), b: 1, vien: 1 }, { v: m[0], vien: 1, can: 'c' }, { v: m[1], vien: 1 }] }; })) };
    const vd = { ten: 'Vi du', huong: 'ngang', cot: nhap.cot, hang: [tieuDe].concat(VD_KHO[kho].map(x => ({ cao: 18, o: C.map(c => ({ v: x[c[0]] === undefined ? '' : x[c[0]], vien: 1, i: 1 })) }))) };
    return window.PTN_IN.taiExcel({ ten: '' + (kho === 'DL' ? 'Mau nhap kho duoc lieu D11' : 'Mau nhap kho hoa chat D11.01') + '', trang: [nhap, hd, vd] });
  }

  // admin: file danh mục đã tải lên kho – tải về file gốc, xóa (gỡ các lô nhập từ file, xóa file)
  async function hopTepKho(kho) {
    const ds = await chay(null, () => api('kho_tep_ds', { kho }));
    const kb = (n) => n ? (n / 1024 < 1024 ? Math.ceil(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB') : '';
    moHop('<h2>File đã tải lên – ' + esc(KHO[kho].ten) + '</h2><p class="note">Xóa = gỡ các lô đã nhập từ file đó khỏi kho rồi xóa file (chỉ được khi các lô chưa xuất, chưa sửa, chưa có lần tải sau đè lên). File tải lên trước 07/11/2026 không lưu file gốc nên không tải về được.</p>' +
      (ds.length ? '<div class="tbl-wrap" style="max-height:60vh"><table><thead><tr><th>Thời gian</th><th>Tên file</th><th>Người tải</th><th>Thay đổi</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
        ds.map(x => '<tr><td>' + esc(x.tg) + '</td><td><b>' + esc(x.tep || '(không rõ tên)') + '</b>' + (x.kich_thuoc ? ' <span class="note">' + kb(+x.kich_thuoc) + '</span>' : '') + '</td><td>' + esc(x.nguoi) + '</td><td class="note">' + esc(x.tom_tat) + '</td><td>' + esc(x.trang_thai) + '</td>' +
          '<td style="white-space:nowrap">' + (x.tep_id ? '<button class="btn o sm" data-tai="' + esc(x.tep_id) + '">⬇ Tải về</button> ' : '<span class="note">không có file gốc</span> ') + '<button class="btn red sm" data-xoa="' + esc(x.id) + '">🗑 Xóa</button></td></tr>').join('') + '</tbody></table></div>'
        : '<div class="card empty">Chưa có file nào tải lên ' + esc(KHO[kho].ten.toLowerCase()) + '.</div>') + '<div class="modal-foot"><button class="btn" data-dong>Đóng</button></div>');
    document.querySelectorAll('#modal [data-tai]').forEach(b => { b.onclick = () => chay(b, () => Q.taiVe(b.dataset.tai)); });
    document.querySelectorAll('#modal [data-xoa]').forEach(b => { b.onclick = async () => {
      const x = ds.find(y => y.id === b.dataset.xoa);
      if (!confirm('Xóa file "' + (x.tep || x.id) + '"?' + (x.trang_thai === 'Đã tải' ? '\nCác lô đã nhập từ file này sẽ được gỡ khỏi kho (' + x.tom_tat + ').' : ''))) return;
      await chay(b, () => api('kho_tep_xoa', { id: x.id })); toast('Đã xóa file' + (x.trang_thai === 'Đã tải' ? ' và gỡ các lô nhập từ file' : '')); dieuHuong(); setTimeout(() => hopTepKho(kho), 300);
    }; });
  }
  function hopNhapKhoFile(kho) {
    const C = COT_KHO[kho];
    moHop('<h2>Tải file lên – ' + esc(KHO[kho].ten) + '</h2><p class="note">Chọn file Excel danh mục ' + KHO[kho].vat + ' (mỗi dòng một lô). Hệ thống tự nhận cột theo tiêu đề – kiểm tra lại trước khi nhập. Dòng thiếu tên, ĐVT, số lượng hoặc sai ngày sẽ bị bỏ qua và báo lại. ' +
      '<a href="#" id="mau-kho">Tải file mẫu</a></p><label class="f"><span>File Excel (.xlsx, .xls, .csv)</span><input type="file" id="x-file" accept=".xlsx,.xls,.xlsm,.csv"></label><div id="x-kq"></div>');
    $('mau-kho').onclick = (e) => { e.preventDefault(); chay(null, () => taiMauKho(kho)); };
    $('x-file').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      $('x-kq').innerHTML = '<div class="loading"><div class="spin"></div></div>';
      try {
        const X = await napXlsx(), wb = X.read(await file.arrayBuffer(), { cellDates: true });
        const ve = (tenSheet) => {
          const rows = X.utils.sheet_to_json(wb.Sheets[tenSheet], { header: 1, raw: true, defval: '' }), bd = (v) => boDau(String(v).replace(/\s+/g, ' ').trim());
          let hd = rows.findIndex(r => r.filter(c => C.some(f => f[2].test(bd(c)))).length >= 2); if (hd < 0) hd = 0;
          const td = rows[hd].map(c => String(c).replace(/\s+/g, ' ').trim()), map = {};
          C.forEach(f => { const j = td.findIndex((c, j2) => c && f[2].test(bd(c)) && Object.values(map).indexOf(j2) < 0); if (j >= 0) map[f[0]] = j; });
          const du = rows.map((r, i) => ({ r, dong: i + 1 })).slice(hd + 1).filter(x => x.r.some(c => c !== '' && c != null));
          $('x-kq').innerHTML = (wb.SheetNames.length > 1 ? '<label class="f"><span>Trang tính</span><select id="x-sheet">' + wb.SheetNames.map(n => '<option' + (n === tenSheet ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>' : '') +
            '<p><b>' + du.length + '</b> dòng dữ liệu (tiêu đề ở dòng ' + (hd + 1) + ').</p><div class="tbl-wrap" style="max-height:240px"><table class="import-map"><thead><tr><th>Trường</th><th>Lấy từ cột</th></tr></thead><tbody>' +
            C.map(f => '<tr><td>' + esc(f[1]) + '</td><td><select data-k="' + f[0] + '"><option value="">— không có —</option>' + td.map((t, j) => t ? '<option value="' + j + '"' + (map[f[0]] === j ? ' selected' : '') + '>' + esc(t) + '</option>' : '').join('') + '</select></td></tr>').join('') +
            '</tbody></table></div><div id="x-xem"></div><div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="x-ok">Tiếp: xem xếp kệ (' + du.length + ' dòng)</button></div>';
          // mọi dòng hợp lệ ghi đủ Kệ – Tầng – Vị trí → nhập thẳng theo file, không qua bước xếp kệ
          const duViTri = (ds) => { const hl = ds.filter(x => (x.ten || x.ma_vt) && x.sl > 0); return hl.length > 0 && hl.every(x => String(x.ke || '').trim() && String(x.tang || '').trim() && String(x.o_so || '').trim()); };
          if ($('x-sheet')) $('x-sheet').onchange = (ev) => ve(ev.target.value);
          const docDs = () => {
            const m = {}; $('x-kq').querySelectorAll('[data-k]').forEach(s2 => { if (s2.value !== '') m[s2.dataset.k] = +s2.value; });
            return { m, ds: du.map(({ r, dong }) => { const x = { _dong: dong }; Object.keys(m).forEach(k => { const v = r[m[k]];
              x[k] = k === 'han_dung' || k === 'ngay_nhap' ? ngayIso(v) : k === 'sl' ? (+String(v).replace(/\s/g, '').replace(',', '.') || 0) : (v instanceof Date ? ngayIso(v) : String(v == null ? '' : v).trim()); }); return x; }) };
          };
          const xem = () => {
            const { ds } = docDs(), thieu = ds.filter(x => (!x.ten && !x.ma_vt) || !(x.sl > 0));
            $('x-xem').innerHTML = '<div class="tbl-wrap" style="max-height:200px;margin-top:8px"><table><thead><tr>' + C.slice(0, 7).map(f => '<th>' + esc(f[1].replace(' *', '')) + '</th>').join('') + '</tr></thead><tbody>' +
              ds.slice(0, 6).map(x => '<tr>' + C.slice(0, 7).map(f => '<td>' + esc(x[f[0]] === undefined ? '' : x[f[0]]) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
              (duViTri(ds) ? '<p class="note" style="color:#1E7B45">✓ Mọi dòng đã ghi đủ Kệ – Tầng – Vị trí: bấm nút dưới để nhập thẳng theo file. Kệ chưa có trên hệ thống sẽ được tự tạo.</p>' : '') +
              (thieu.length ? '<p class="err">⚠ ' + thieu.length + ' dòng thiếu tên hoặc số lượng sẽ bị bỏ qua (dòng ' + thieu.slice(0, 8).map(x => x._dong).join(', ') + (thieu.length > 8 ? '…' : '') + ').</p>' : '<p class="note">Xem trước 6 dòng đầu.</p>');
          };
          const nutOk = () => { const { ds } = docDs(), th = duViTri(ds); $('x-ok').textContent = th ? 'Nhập ' + ds.filter(x => (x.ten || x.ma_vt) && x.sl > 0).length + ' dòng theo vị trí trong file' : 'Tiếp: xem xếp kệ (' + du.length + ' dòng)'; };
          $('x-kq').querySelectorAll('[data-k]').forEach(s2 => { s2.onchange = () => { xem(); nutOk(); }; }); xem(); nutOk();
          $('x-ok').onclick = async (ev) => {
            const { m, ds } = docDs();
            if (m.sl === undefined || (m.ten === undefined && m.ma_vt === undefined)) return toast('Chọn cột số lượng và cột tên' + (kho === 'HC' ? ' hoặc mã VT' : ''), true);
            if (duViTri(ds)) return nhapFileXep(ev.target, ds);
            const [p, kk] = await chay(ev.target, () => Promise.all([api('kho_xep_thu', { kho, ds }), api('kho_ke_ds', { kho })]));
            $('x-kq').innerHTML = '<label class="check"><input type="checkbox" id="x-tu-xep" checked> Tự xếp kệ – tầng theo sức chứa (sửa được từng dòng trước khi nhập)</label><div id="x-bang-xep">' + bangXep(p.xep.map((x, i) => Object.assign(x, { ten: ds[i].ten || ds[i].ma_vt, sl: ds[i].sl, dvt: ds[i].dvt, dong: ds[i]._dong })), kk, kho === 'HC') + '</div>' +
              '<div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="x-ok2">Nhập ' + ds.length + ' dòng</button></div>';
            ganBangXep($('x-bang-xep'), kk);
            $('x-tu-xep').onchange = (e2) => { $('x-bang-xep').style.display = e2.target.checked ? '' : 'none'; };
            $('x-ok2').onclick = (e2) => nhapFileXep(e2.target, ds);
          };
          const nhapFileXep = async (nut, ds) => {
            if ($('x-tu-xep') && $('x-tu-xep').checked) docBangXep($('x-bang-xep')).forEach(x => Object.assign(ds[x.i], { ke: x.ke, tang: x.tang, o_so: x.o_so }, x.nhom_nh !== undefined ? { nhom_nh: x.nhom_nh } : {}));
            // gửi kèm file gốc (≤ 15 MB) để admin tải về / xóa sau ở "📁 File đã tải lên"
            const r = await chay(nut, async () => api('kho_nhap_ds', Object.assign({ kho, ds, tep: file.name }, file.size <= 15 * 1024 * 1024 ? { tep_mime: file.type || 'application/octet-stream', tep_b64: await Q.docB64(file) } : {})));
            $('x-kq').innerHTML = '<div class="card"><b>Đã nhập ' + r.them + ' lô vào ' + esc(KHO[kho].ten) + '.</b>' + (r.bo_qua.length ? '<p>Bỏ qua ' + r.bo_qua.length + ' dòng:</p><ul class="note">' + r.bo_qua.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '') + ((r.ke_moi || []).length ? '<p>Kệ cập nhật theo file: ' + r.ke_moi.map(esc).join('; ') + '.</p>' : '') +
              '</div><div class="modal-foot"><button class="btn" data-dong>Đóng</button></div>';
            setTimeout(dieuHuong, 200);
          };
        };
        ve(wb.SheetNames[0]);
      } catch (err) { $('x-kq').innerHTML = '<p class="err">' + esc(err.message) + '</p>'; }
    };
  }
  function hopXuatKho(lo, ds) {
    const chonVT = lo ? '<p><b>Lô ' + esc(lo.lo.so_lo || lo.lo.id) + '</b> – ' + esc(lo.lo.ten) + ' · tồn ' + fmt(lo.ton) + ' ' + esc(lo.lo.dvt) + '</p>'
      : o('khoa', 'Vật tư', { select: [['', '— Chọn —']].concat(ds.filter(g => g.ton > 0).map(g => [g.khoa, g.ten + ' (tồn ' + fmt(g.ton) + ' ' + g.dvt + ')'])), req: 1 });
    moHop('<h2>' + (lo ? 'Xuất từ lô' : 'Xuất kho') + '</h2><form id="f">' + chonVT + '<div class="form-grid">' + o('loai', 'Loại', { select: [['xuat', 'Xuất sử dụng'], ['huy', 'Hủy']] }) + o('sl', 'Số lượng', { type: 'number', req: 1, extra: ' step="any" min="0"' }) +
      o('ngay', 'Ngày', { type: 'date', v: homNay() }) + o('nguoi_nhan', 'Người nhận') + o('ly_do', 'Lý do / chứng từ', { full: 1, ph: 'VD: NCKH đề tài KL-2627-015; TH Hóa dược lớp …' }) + '</div>' +
      (lo ? '' : '<p class="note">Xuất theo hạn dùng gần nhất trước. Cấp cho lớp thực hành nên ghi ở biên bản – kho tự trừ.</p>') + '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Ghi</button></div></form>');
    $('f').onsubmit = async (e) => {
      e.preventDefault(); const v = giaTri(e.target), gd = { loai: v.loai, sl: v.sl, ngay: v.ngay, nguoi_nhan: v.nguoi_nhan, ly_do: v.ly_do };
      if (lo) gd.lo = lo.lo.id; else { if (!v.khoa) return toast('Chọn vật tư', true); gd.khoa = v.khoa; }
      const r = await chay(e.submitter, () => api('kho_xuat', { gd }));
      dongHop(); toast('Đã ghi ' + (r.xuat || []).map(x => x.lo + ': ' + fmt(x.sl)).join(', ')); dieuHuong();
    };
  }
  async function manLo(id) {
    const r = await api('kho_lo', { id }), l = r.lo, K = KHO[l.kho], kk = await api('kho_ke_ds', { kho: l.kho });
    const nd = trang('Lô ' + esc(id), '', '<a href="#/' + K.duong + '">' + K.ten + '</a> ›');
    $('main').querySelector('h1').innerHTML = esc(l.ten) + ' <span class="tag t-info">tồn ' + fmt(r.ton) + ' ' + esc(l.dvt) + '</span>';
    nd.innerHTML = '<div class="btns" style="margin-bottom:12px"><button class="btn sm" id="b-x">Xuất từ lô</button><button class="btn o sm" id="b-kk">Kiểm kê (điều chỉnh tồn)</button><button class="btn o sm" id="b-chuyen">Chuyển kệ</button><button class="btn o sm" id="b-sua">Sửa lô</button>' +
      '<label class="btn o sm">Đính kèm chứng từ<input type="file" id="tep-lo" hidden></label><button class="btn o sm" id="b-tem">In tem</button>' +
      (r.gd.every(g => g.loai === 'nhap' || g.loai === 'chuyen') ? '<button class="btn red sm" id="b-xoa-lo" title="Chỉ xóa được khi lô chưa xuất / chưa điều chỉnh">Xóa lô (nhập nhầm)</button>' : '') + '</div>' +
      '<div class="grid g2"><div class="card"><dl class="kv">' + [['Mã lô', l.id], ['Kho', K.ten], ['Mã VT', l.ma_vt], ['Công thức', l.cong_thuc], ['Tên khoa học', l.ten_kh], ['Bộ phận dùng', l.bo_phan], ['Xuất xứ', l.xuat_xu], ['NSX', l.nsx], ['Số lô', l.so_lo], ['Hạn dùng', ngayVN(l.han_dung)],
        ['Ngày nhập', ngayVN(l.ngay_nhap)], ['SL nhập', fmt(l.sl_nhap) + ' ' + l.dvt], ['Nguồn', l.nguon], ['Kệ số', l.ke], ['Tầng', l.tang], ['Vị trí trên tầng', l.o_so], ['Tủ mát', l.tu_mat], ['Vị trí khác', l.vi_tri], ['Ghi chú', l.ghi_chu]]
        .filter(x => x[1]).map(x => '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl></div>' +
      '<div class="card"><h2>Tệp (' + r.tep.length + ')</h2>' + (r.tep.length ? '<ul class="files">' + r.tep.map(f => '<li><span>📄 ' + esc(f.ten) + '</span><button class="btn o sm" data-tai="' + esc(f.id) + '">Tải về</button></li>').join('') + '</ul>' : '<div class="note">Chưa có.</div>') + '</div></div>' +
      '<div class="card"><h2>Nhập – xuất (' + r.gd.length + ')</h2><div class="tbl-wrap"><table><thead><tr><th>Ngày</th><th>Loại</th><th class="num">Số lượng</th><th>Biên bản / lý do</th><th>Người nhận</th><th>Người ghi</th></tr></thead><tbody>' +
      r.gd.map(g => '<tr><td>' + ngayVN(g.ngay) + '</td><td>' + esc(g.ten_loai) + '</td><td class="num" style="color:' + (+g.sl < 0 ? 'var(--bad)' : 'var(--ok)') + '">' + (+g.sl > 0 ? '+' : '') + fmt(g.sl) + '</td><td>' + (g.bb ? '<a href="#/bien-ban/' + encodeURIComponent(g.bb) + '">' + esc(g.bb) + '</a> ' : '') + esc(g.ly_do) + '</td><td>' + esc(g.nguoi_nhan) + '</td><td>' + esc(g.nguoi) + '</td></tr>').join('') + '</tbody></table></div></div>';
    nd.querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.target, () => taiVe(b.dataset.tai)); });
    $('b-x').onclick = () => hopXuatKho(r);
    $('b-tem').onclick = () => Q.inTem([l], 'lo');
    $('b-chuyen').onclick = () => hopChuyenKe(l.kho, l);
    if ($('b-xoa-lo')) $('b-xoa-lo').onclick = async (e) => {
      if (!confirm('Xóa lô ' + l.id + ' – ' + l.ten + ' (' + fmt(l.sl_nhap) + ' ' + l.dvt + ')? Lô chưa xuất nên xóa hẳn khỏi kho.\n(Thu hồi lại được ở Hệ thống › Lịch sử tải file.)')) return;
      await chay(e.target, () => api('kho_xoa_lo', { id: l.id })); toast('Đã xóa lô ' + l.id); location.hash = '#/' + K.duong;
    };
    $('tep-lo').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; await chay(null, () => guiTep(l.id, f, 'Chứng từ lô ' + (l.so_lo || l.id))); toast('Đã tải lên'); dieuHuong(); };
    $('b-kk').onclick = () => {
      moHop('<h2>Kiểm kê lô ' + esc(l.so_lo || l.id) + '</h2><form id="f"><p>Tồn trên hệ thống: <b>' + fmt(r.ton) + ' ' + esc(l.dvt) + '</b></p><div class="form-grid">' + o('ton_thuc', 'Tồn thực tế', { type: 'number', req: 1, extra: ' step="any" min="0"' }) +
        o('ngay', 'Ngày kiểm kê', { type: 'date', v: homNay() }) + o('ly_do', 'Lý do chênh lệch', { req: 1, full: 1 }) + '</div><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Ghi</button></div></form>');
      $('f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); const k = await chay(e.submitter, () => api('kho_xuat', { gd: { loai: 'dieu_chinh', lo: l.id, ton_thuc: v.ton_thuc, ngay: v.ngay, ly_do: v.ly_do } })); dongHop(); toast('Chênh lệch ' + (fmt(k.lech) || 0)); dieuHuong(); };
    };
    $('b-sua').onclick = () => {
      moHop('<h2>Sửa lô</h2><form id="f"><div class="form-grid">' + o('so_lo', 'Số lô', { v: l.so_lo }) + o('han_dung', 'Hạn dùng', { type: 'date', v: l.han_dung }) + oKeTang(kk.ke, l) +
        o('tu_mat', 'Tủ mát', { v: l.tu_mat, ph: 'Có / số tủ' }) + o('vi_tri', 'Vị trí khác', { v: l.vi_tri }) + o('nguon', 'Nguồn', { v: l.nguon }) + (l.kho === 'DL' ? '' : o('cong_thuc', 'Công thức', { v: l.cong_thuc })) +
        (l.kho === 'DL' ? o('ten_kh', 'Tên khoa học', { v: l.ten_kh }) + o('bo_phan', 'Bộ phận dùng', { v: l.bo_phan }) + o('xuat_xu', 'Xuất xứ', { v: l.xuat_xu }) : '') + o('ghi_chu', 'Ghi chú', { v: l.ghi_chu, full: 1 }) +
        '</div><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
      ganKeTang($('f'), kk.ke, l);
      $('f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); v.id = l.id; const k = await chay(e.submitter, () => api('kho_sua_lo', { lo: v })); dongHop(); toast('Đã lưu'); baoXep(k.canh_bao_xep); dieuHuong(); };
    };
  }
  async function manSoKS() {
    const q = new URLSearchParams((location.hash.split('?')[1]) || ''), tu = q.get('tu') || '', den = q.get('den') || '';
    const nd = trang('Sổ theo dõi hóa chất kiểm soát đặc biệt', '<button class="btn sm" id="b-in">Xem trước – in / Excel</button>', '<a href="#/kho">Kho hóa chất</a> ›');
    const r = await api('kho_so_ks', { tu, den });
    const bang = (s) => '<table><thead><tr><th>Ngày</th><th>Nội dung</th><th>Số lô</th><th class="num">Nhập</th><th class="num">Xuất</th><th class="num">Tồn</th><th>Chứng từ / biên bản</th><th>Người nhận</th><th>Người ghi</th></tr></thead><tbody>' +
      s.dong.map(d => '<tr><td>' + ngayVN(d.ngay) + '</td><td>' + esc(d.loai) + '</td><td>' + esc(d.so_lo) + '</td><td class="num">' + fmt(d.nhap) + '</td><td class="num">' + fmt(d.xuat) + '</td><td class="num"><b>' + fmt(d.ton) + '</b></td><td>' + esc(d.chung_tu) + '</td><td>' + esc(d.nguoi_nhan) + '</td><td>' + esc(d.nguoi) + '</td></tr>').join('') + '</tbody></table>';
    nd.innerHTML = '<div class="tools"><label>Từ <input type="date" id="tu" value="' + esc(tu) + '"></label><label>Đến <input type="date" id="den" value="' + esc(den) + '"></label><button class="btn o sm" id="b-loc">Xem</button></div>' +
      (r.chua_co_kho.length ? '<p class="err">⚠ Hóa chất kiểm soát đã cấp theo biên bản nhưng chưa có lô trong kho (sổ chưa đủ): ' + esc(r.chua_co_kho.join(', ')) + '</p>' : '') +
      (r.so.length ? r.so.map(s => '<div class="card"><h2>' + esc(s.ten) + ' <span class="note">(mã VT ' + esc(s.ma_vt) + ', ĐVT ' + esc(s.dvt) + ')</span></h2><div class="tbl-wrap">' + bang(s) + '</div></div>').join('') : '<div class="card empty">Chưa có nhập – xuất hóa chất kiểm soát. Đánh dấu "kiểm soát đặc biệt" ở Danh mục vật tư và nhập lô vào kho.</div>');
    $('b-loc').onclick = () => { location.hash = '#/kho/so-ks?tu=' + $('tu').value + '&den=' + $('den').value; };
    $('b-in').onclick = () => window.PTN_IN.xemTruoc({ ten: 'So hoa chat kiem soat ' + homNay(), trang: [window.PTN_IN.bang({ ten: 'So kiem soat', huong: 'ngang', tieuDe: 'SỔ THEO DÕI XUẤT – NHẬP HÓA CHẤT KIỂM SOÁT ĐẶC BIỆT',
      phuDe: 'Kho D11.01' + (tu || den ? ' · từ ' + ngayVN(tu) + ' đến ' + ngayVN(den) : ''), cot: [{ ten: 'NGÀY', rong: 11, can: 'c' }, { ten: 'NỘI DUNG', rong: 20 }, { ten: 'SỐ LÔ', rong: 11 }, { ten: 'NHẬP', rong: 10 }, { ten: 'XUẤT', rong: 10 }, { ten: 'TỒN', rong: 10 },
        { ten: 'CHỨNG TỪ / BIÊN BẢN', rong: 36 }, { ten: 'NGƯỜI NHẬN', rong: 18 }, { ten: 'NGƯỜI GHI', rong: 16 }],
      dong: [].concat(...r.so.map(s => [{ nhom: s.ten + ' (mã VT ' + s.ma_vt + ', ĐVT ' + s.dvt + ')' }].concat(s.dong.map(d => [ngayVN(d.ngay), d.loai, d.so_lo, d.nhap === '' ? '' : d.nhap, d.xuat === '' ? '' : d.xuat, { v: d.ton, b: 1 }, d.chung_tu, d.nguoi_nhan, d.nguoi])))),
      ky: [['NGƯỜI LẬP SỔ', '(Ký, ghi rõ họ tên)'], ['TRƯỞNG KHOA', '(Ký, ghi rõ họ tên)']] })] });
  }

  // ---------------- Kho theo kệ – tầng: sơ đồ kệ, khai báo kệ, kiểm kê theo kệ, nhãn QR kệ ----------------
  // mã kệ bắt đầu bằng TM = tủ mát
  const tenKe = (ma) => /^TM/.test(ma || '') ? 'Tủ mát' + (String(ma).slice(2) ? ' ' + String(ma).slice(2) : '') : 'Kệ ' + ma;
  // ô chọn Kệ → Tầng (số tầng theo kệ đã khai báo); lô ghi kệ chưa khai báo vẫn giữ giá trị cũ
  function oKeTang(ke, v) {
    v = v || {};
    const la = v.ke && !ke.some(k => k.ma === v.ke) ? [[v.ke, tenKe(v.ke) + ' (chưa khai báo)']] : [];
    return o('ke', 'Kệ / tủ mát', { select: [['', '— Không để trên kệ —']].concat(ke.map(k => [k.ma, tenKe(k.ma) + (k.ten_nhom ? ' – ' + k.ten_nhom : '')]), la), v: v.ke || '' }) + o('tang', 'Tầng', { select: [['', '—']] }) +
      o('o_so', 'Vị trí trên tầng (ô số)', { type: 'number', v: v.o_so || '', extra: ' min="1" step="1"', ph: 'VD: 3 – để trống nếu không đánh số' });
  }
  function ganKeTang(f, ke, v) {
    const sk = f.querySelector('[name=ke]'), sTang = f.querySelector('[name=tang]');
    const ve = (giu) => {
      const k = ke.find(x => x.ma === sk.value), n = k ? +k.so_tang : 0, cu = String(giu != null ? giu : sTang.value);
      sTang.innerHTML = '<option value="">—</option>' + Array.from({ length: n }, (_, i) => '<option' + (String(i + 1) === cu ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') +
        (cu && !(+cu >= 1 && +cu <= n && String(+cu) === cu) ? '<option selected>' + esc(cu) + '</option>' : '');
    };
    sk.onchange = () => ve(); ve((v || {}).tang || '');
  }
  const baoXep = (cb) => { if (cb && cb.length) alert('⚠ Lưu ý xếp hóa chất:\n• ' + cb.join('\n• ') + '\n\nLô vẫn được ghi – kiểm tra lại vị trí trên kệ.'); };
  const oNhomNH = (nhom, v) => o('nhom_nh', 'Nhóm nguy hiểm (để cảnh báo xếp kệ)', { select: [['', '— Giữ nguyên / chưa phân nhóm —']].concat(Object.keys(nhom).map(k => [k, nhom[k]])), v: v || '' });
  // vị trí (ô) trống nhỏ nhất của một tầng – '' nếu tầng đã đủ sức chứa
  function oTrong(k, t) {
    const da = new Set((k.tang[t] || []).map(l => l.o_so).filter(Boolean)), max = (k.cho[t] || {}).toi_da || 0;
    if (max && new Set((k.tang[t] || []).map(l => l.khoa)).size >= max) return '';
    for (let o = 1; !max || o <= max; o++) if (!da.has(String(o))) return String(o);
    return '';
  }
  const tatCaLo = (k) => [].concat(...Object.keys(k.tang).map(t => k.tang[t]), k.khac);
  function chipLo(K, nhom, l) {
    const tt = [l.ten, l.o_so ? 'Vị trí ' + l.o_so : '', 'Lô ' + (l.so_lo || l.id), l.han_dung ? 'HSD ' + ngayVN(l.han_dung) + (l.het_han ? ' (đã hết hạn)' : l.sap_het_han ? ' (sắp hết hạn)' : '') : '', 'Tồn ' + fmt(l.ton) + ' ' + l.dvt, l.nhom ? 'Nhóm: ' + nhom[l.nhom] : '', l.kiem_soat ? 'Kiểm soát đặc biệt' : ''].concat(l.xep_sai).filter(Boolean);
    return '<a class="hc' + (l.het_han ? ' het' : l.sap_het_han ? ' sap' : '') + (l.xep_sai.length ? ' sai' : '') + '" href="#/' + K.duong + '/lo/' + esc(l.id) + '" title="' + esc(tt.join('\n')) + '" data-tim="' + esc(boDau(l.ten + ' ' + (l.ma_vt || '') + ' ' + (l.so_lo || ''))) + '">' +
      (l.o_so ? '<i class="vt" title="Vị trí ' + esc(l.o_so) + '">' + esc(l.o_so) + '</i>' : '') + (l.xep_sai.length ? '⚠ ' : '') + (l.kiem_soat ? '<b class="ks">KS</b> ' : '') + esc(l.ten) + ' <span>' + fmt(l.ton) + ' ' + esc(l.dvt) + '</span></a>';
  }
  async function manSoDoKho(kho) {
    const K = KHO[kho], xl = coQuyen(K.duong, 'xu_ly');
    const nd = trang('Sơ đồ kệ – ' + K.ten, '<button class="btn o sm" id="b-kk-ls">Lịch sử kiểm kê</button><button class="btn o sm" id="b-nhan">In nhãn QR kệ</button>' + (xl ? '<button class="btn sm" id="b-khai">⚙ Khai báo kệ</button>' : ''), '<a href="#/' + K.duong + '">' + K.ten + '</a> ›');
    const r = await api('kho_so_do', { kho }), tren = [].concat(...r.ke.map(tatCaLo)), moi = tren.concat(r.chua_xep, r.ke_la);
    const theKe = (k) => '<div class="ke-the' + (k.canh_bao.length ? ' co-cb' : '') + (k.tu_mat ? ' lanh' : '') + '"><div class="ke-dau"><a href="#/' + K.duong + '/ke/' + encodeURIComponent(k.ma) + '"><b>' + (k.tu_mat ? '❄ ' : '') + esc(tenKe(k.ma)) + '</b></a>' +
      (k.ten_nhom ? '<span class="tag t-info">' + esc(k.ten_nhom) + '</span>' : '') + '<span class="note">' + k.so_tang + ' tầng · ' + k.so_lo + ' lô</span></div>' + (k.ghi_chu ? '<div class="note">' + esc(k.ghi_chu) + '</div>' : '') +
      k.canh_bao.map(c => '<div class="err">⚠ ' + esc(c) + '</div>').join('') +
      '<div class="ke-tang">' + Object.keys(k.tang).sort((a, b) => b - a).map(t => '<div class="tg"><span class="so' + (k.cho[t].toi_da && k.cho[t].dung >= k.cho[t].toi_da ? ' day' : '') + '">T' + t + (k.cho[t].toi_da ? '<small>' + k.cho[t].dung + '/' + k.cho[t].toi_da + '</small>' : '') + '</span><div>' + (k.tang[t].map(l => chipLo(K, r.nhom, l)).join('') || '<span class="note">trống</span>') + '</div>' +
        (xl ? '<button type="button" class="them-o" data-them="' + esc(k.ma) + '|' + t + '" title="Nhập vào ' + esc(tenKe(k.ma)) + ' tầng ' + t + (k.cho[t].toi_da && k.cho[t].dung >= k.cho[t].toi_da ? ' (tầng đã đủ ' + k.cho[t].toi_da + ' loại)' : '') + '">+</button>' : '') + '</div>').join('') +
      (k.khac.length ? '<div class="tg"><span class="so" title="Chưa ghi tầng / tầng không có trên kệ">?</span><div>' + k.khac.map(l => chipLo(K, r.nhom, l)).join('') + '</div></div>' : '') + '</div>' +
      '<div class="ke-chan"><span class="note">' + (k.kiem_ke ? 'Kiểm kê ' + ngayVN(k.kiem_ke.ngay) + ' · ' + (+k.kiem_ke.so_lech ? k.kiem_ke.so_lech + ' lô lệch' : 'khớp') : 'Chưa kiểm kê') + '</span>' +
      (xl && k.so_lo ? '<button class="btn o sm" data-kk="' + esc(k.ma) + '">Kiểm kê</button>' : '') + '</div></div>';
    nd.innerHTML = '<div class="grid g4" style="margin-bottom:12px">' + st(r.ke.length, 'Kệ đã khai báo') + st(tren.length, 'Lô trên kệ') + st(r.chua_xep.length + r.ke_la.length, 'Lô chưa xếp đúng kệ', r.chua_xep.length + r.ke_la.length ? 'warn' : 'ok') +
      st(moi.filter(l => l.xep_sai.length).length + ' / ' + moi.filter(l => l.het_han).length, 'Xếp sai nhóm / hết hạn', moi.some(l => l.xep_sai.length || l.het_han) ? 'bad' : 'ok') + '</div>' +
      '<div class="tools"><input type="search" id="q" placeholder="Tìm hóa chất trên sơ đồ (tên, mã VT, số lô)…"><span class="note">Màu: <a class="hc sap">sắp hết hạn (≤ ' + r.sap_het_han + ' ngày)</a> <a class="hc het">hết hạn</a> <a class="hc sai">⚠ xếp sai nhóm</a> <a class="hc"><b class="ks">KS</b> kiểm soát đặc biệt</a></span></div>' +
      (r.ke.length ? '<div class="ke-luoi">' + r.ke.map(theKe).join('') + '</div>' : '<div class="card empty">Chưa khai báo kệ. Bấm "⚙ Khai báo kệ".</div>') +
      (r.chua_xep.length ? '<div class="card" style="margin-top:14px"><h2>Lô chưa xếp kệ (' + r.chua_xep.length + ')</h2><div class="ds-hc">' + r.chua_xep.map(l => chipLo(K, r.nhom, l)).join('') + '</div><p class="note">Bấm vào lô → "Chuyển kệ" để ghi vị trí' + (xl ? ', hoặc <button class="btn sm" id="b-tu-xep">Tự xếp ' + r.chua_xep.length + ' lô theo sức chứa</button>' : '.') + '</p></div>' : '') +
      (r.ke_la.length ? '<div class="card"><h2>Lô ghi kệ chưa khai báo (' + r.ke_la.length + ')</h2><div class="ds-hc">' + r.ke_la.map(l => '<span class="note">' + esc(tenKe(l.ke)) + ':</span> ' + chipLo(K, r.nhom, l)).join(' ') + '</div><p class="note">Khai báo thêm kệ này hoặc chuyển lô sang kệ đã có.</p></div>' : '');
    $('q').oninput = () => { const q = boDau($('q').value.trim()); nd.querySelectorAll('a.hc[data-tim]').forEach(a => a.classList.toggle('mo', !!q && a.dataset.tim.indexOf(q) < 0)); };
    nd.querySelectorAll('[data-kk]').forEach(b => { b.onclick = () => hopKiemKe(kho, r.ke.find(k => k.ma === b.dataset.kk)); });
    nd.querySelectorAll('[data-them]').forEach(b => { b.onclick = () => { const [m, t] = b.dataset.them.split('|'), k = r.ke.find(x => x.ma === m); hopNhapKho(kho, { ke: m, tang: t, o_so: oTrong(k, t) }); }; });
    if ($('b-khai')) $('b-khai').onclick = () => hopKhaiKe(kho, r.ke, r.nhom);
    $('b-nhan').onclick = () => hopNhanKe(kho, r.ke);
    $('b-kk-ls').onclick = () => hopLichSuKK(kho);
    if ($('b-tu-xep')) $('b-tu-xep').onclick = (e) => hopTuXep(kho, e.target);
  }
  // bảng phương án xếp kệ (tải file / tự xếp lô chưa xếp): mỗi dòng chọn lại được nhóm, kệ, tầng
  function bangXep(xep, kk, hc) {
    const chonKe = (v) => '<select data-x="ke"><option value="">— Chưa xếp —</option>' + kk.ke.map(k => '<option value="' + esc(k.ma) + '"' + (k.ma === v ? ' selected' : '') + '>' + esc(tenKe(k.ma)) + '</option>').join('') +
      (v && !kk.ke.some(k => k.ma === v) ? '<option selected value="' + esc(v) + '">' + esc(tenKe(v)) + ' (chưa khai báo)</option>' : '') + '</select>';
    const chonNhom = (v) => '<select data-x="nhom_nh"><option value="">—</option>' + Object.keys(kk.nhom).map(n => '<option value="' + n + '"' + (n === v ? ' selected' : '') + '>' + esc(kk.nhom[n]) + '</option>').join('') + '</select>';
    const coCho = xep.filter(x => x.ke).length;
    return '<p><b>' + coCho + '/' + xep.length + '</b> dòng đã có chỗ' + (xep.length - coCho ? ' · <b style="color:var(--bad)">' + (xep.length - coCho) + '</b> dòng chưa xếp được (hết chỗ phù hợp)' : '') + '.</p>' +
      '<div class="tbl-wrap" style="max-height:46vh"><table class="bang-xep"><thead><tr><th>Tên (lý do xếp)</th><th class="num">SL</th>' + (hc ? '<th>Nhóm nguy hiểm</th>' : '') + '<th>Kệ</th><th>Tầng</th><th>Vị trí</th></tr></thead><tbody>' +
      xep.map((x, i) => '<tr data-i="' + i + '"' + (x.ke ? '' : ' class="chua"') + '><td>' + (x.dong ? '<span class="note">Dòng ' + esc(x.dong) + ' · </span>' : '') + '<b>' + esc(x.ten) + '</b>' + (x.so_lo ? ' <span class="note">lô ' + esc(x.so_lo) + '</span>' : '') +
        '<div class="note">' + esc(x.ly_do) + '</div>' + x.canh_bao.map(c => '<div class="err">⚠ ' + esc(c) + '</div>').join('') + '</td><td class="num">' + fmt(x.sl != null ? x.sl : x.ton) + ' ' + esc(x.dvt || '') + '</td>' +
        (hc ? '<td>' + chonNhom(x.nhom) + (x.nhom_goi_y ? ' <span class="tag t-info" title="Đoán theo tên – kiểm tra lại">gợi ý</span>' : '') + '</td>' : '') + '<td>' + chonKe(x.ke) + '</td><td><select data-x="tang" data-v="' + esc(x.tang) + '"></select></td><td><input type="number" min="1" step="1" data-x="o_so" value="' + esc(x.o_so || '') + '" style="width:64px"></td></tr>').join('') + '</tbody></table></div>';
  }
  function ganBangXep(el, kk) {
    el.querySelectorAll('tr[data-i]').forEach(tr => {
      const sk = tr.querySelector('[data-x=ke]'), sTang = tr.querySelector('[data-x=tang]');
      const ve = (cu) => { const k = kk.ke.find(x => x.ma === sk.value), n = k ? +k.so_tang : 0; cu = String(cu || '');
        sTang.innerHTML = '<option value="">—</option>' + Array.from({ length: n }, (_, i) => '<option' + (String(i + 1) === cu ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + (cu && !(+cu >= 1 && +cu <= n) ? '<option selected>' + esc(cu) + '</option>' : ''); };
      sk.onchange = () => { ve(''); tr.classList.toggle('chua', !sk.value); }; ve(sTang.dataset.v);
    });
  }
  const docBangXep = (el) => [...el.querySelectorAll('tr[data-i]')].map(tr => { const n = tr.querySelector('[data-x=nhom_nh]');
    return Object.assign({ i: +tr.dataset.i, ke: tr.querySelector('[data-x=ke]').value, tang: tr.querySelector('[data-x=tang]').value, o_so: tr.querySelector('[data-x=o_so]').value }, n ? { nhom_nh: n.value } : {}); });
  async function hopTuXep(kho, nut) {
    const [p, kk] = await chay(nut, () => Promise.all([api('kho_tu_xep', { kho }), api('kho_ke_ds', { kho })]));
    moHop('<h2>Tự xếp lô chưa xếp kệ – ' + esc(KHO[kho].ten) + '</h2><p class="note">Xếp theo sức chứa từng tầng: hóa chất đã có trong kho → cùng tầng; cần bảo quản lạnh → tủ mát; theo nhóm nguy hiểm → kệ dành cho nhóm, chưa có thì kệ dùng chung; axit, bazơ, chất độc, chất oxy hóa để tầng thấp trước. Sửa được từng dòng.</p>' +
      '<div id="x-bang-xep">' + bangXep(p.xep, kk, kho === 'HC') + '</div><div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="b-xep-ok">Xếp vào kệ</button></div>');
    ganBangXep($('x-bang-xep'), kk);
    $('b-xep-ok').onclick = async (e) => {
      const ghi = docBangXep($('x-bang-xep')).map(x => Object.assign({ lo: p.xep[x.i].lo }, x));
      const r = await chay(e.target, () => api('kho_tu_xep', { kho, ghi })); dongHop(); toast('Đã xếp ' + r.so_lo + ' lô vào kệ'); dieuHuong();
    };
  }

  // một kệ (mã QR dán trên kệ mở trang này; ?t= tầng được tô sáng)
  async function manKeKho(kho, ma) {
    const K = KHO[kho], xl = coQuyen(K.duong, 'xu_ly'), t = new URLSearchParams(location.hash.split('?')[1] || '').get('t') || '';
    const nd = trang(esc(tenKe(ma)) + (t ? ' – Tầng ' + esc(t) : ''), '', '<a href="#/' + K.duong + '">' + K.ten + '</a> › <a href="#/' + K.duong + '/so-do">Sơ đồ kệ</a> ›');
    const r = await api('kho_so_do', { kho }), k = r.ke.find(x => x.ma === ma);
    if (!k) { nd.innerHTML = '<div class="card empty">Không có kệ ' + esc(ma) + ' trong ' + esc(K.ten) + '.</div>'; return; }
    const ds = tatCaLo(k).sort((a, b) => (b.tang || '').localeCompare(a.tang || '', 'vi', { numeric: true }) || a.ten.localeCompare(b.ten, 'vi'));
    nd.innerHTML = '<div class="btns" style="margin-bottom:10px">' + (xl && ds.length ? '<button class="btn sm" id="b-kk">Kiểm kê</button>' : '') + (xl ? '<button class="btn o sm" id="b-nhap-ke">+ Nhập vào ' + esc(tenKe(ma).toLowerCase()) + (t ? ' tầng ' + esc(t) : '') + '</button>' : '') + '<button class="btn o sm" id="b-phieu">In phiếu kiểm kê</button><button class="btn o sm" id="b-nhan">In nhãn QR kệ này</button></div>' +
      '<div class="card"><p>' + (k.ten_nhom ? 'Dành cho: <span class="tag t-info">' + esc(k.ten_nhom) + '</span> · ' : '') + k.so_tang + ' tầng · ' + ds.length + ' lô' + (k.ghi_chu ? ' · ' + esc(k.ghi_chu) : '') + '</p>' + k.canh_bao.map(c => '<div class="err">⚠ ' + esc(c) + '</div>').join('') +
      (ds.length ? '<div class="tbl-wrap"><table><thead><tr><th>Tầng · vị trí</th><th>Tên</th><th>Số lô</th><th>Hạn dùng</th><th class="num">Tồn</th><th>Cảnh báo</th>' + (xl ? '<th></th>' : '') + '</tr></thead><tbody>' +
        ds.map(l => '<tr' + (t && l.tang === t ? ' class="nb"' : '') + '><td><b>' + esc(l.tang || '?') + '</b>' + (l.o_so ? ' · ' + esc(l.o_so) : '') + '</td><td><a href="#/' + K.duong + '/lo/' + esc(l.id) + '">' + esc(l.ten) + '</a>' + (l.kiem_soat ? ' <span class="tag t-bad">kiểm soát</span>' : '') + (l.nhom ? ' <span class="note">' + esc(r.nhom[l.nhom]) + '</span>' : '') + '</td><td>' + esc(l.so_lo || l.id) + '</td>' +
          '<td>' + (l.han_dung ? ngayVN(l.han_dung) : '—') + (l.het_han ? ' <span class="tag t-bad">hết hạn</span>' : l.sap_het_han ? ' <span class="tag t-warn">sắp hết hạn</span>' : '') + '</td><td class="num">' + fmt(l.ton) + ' ' + esc(l.dvt) + '</td><td>' + l.xep_sai.map(c => '<div class="err">⚠ ' + esc(c) + '</div>').join('') + '</td>' +
          (xl ? '<td><button class="btn o sm" data-chuyen="' + esc(l.id) + '">Chuyển</button></td>' : '') + '</tr>').join('') + '</tbody></table></div>' : '<div class="note">Kệ trống.</div>') + '</div>';
    const nb = nd.querySelector('tr.nb'); if (nb) nb.scrollIntoView({ block: 'center' });
    if ($('b-kk')) $('b-kk').onclick = () => hopKiemKe(kho, k);
    $('b-phieu').onclick = () => inPhieuKiemKe(kho, k);
    if ($('b-nhap-ke')) $('b-nhap-ke').onclick = () => hopNhapKho(kho, { ke: k.ma, tang: t, o_so: t ? oTrong(k, t) : '' });
    $('b-nhan').onclick = () => hopNhanKe(kho, [k]);
    nd.querySelectorAll('[data-chuyen]').forEach(b => { b.onclick = () => { const l = ds.find(x => x.id === b.dataset.chuyen); hopChuyenKe(kho, Object.assign({}, l, { ke: k.ma })); }; });
  }
  async function hopChuyenKe(kho, l) {
    const kk = await api('kho_ke_ds', { kho });
    moHop('<h2>Chuyển vị trí – ' + esc(l.ten) + '</h2><form id="f"><p class="note">Lô ' + esc(l.so_lo || l.id) + ' · hiện ở ' + esc(l.ke ? tenKe(l.ke) + (l.tang ? ' · Tầng ' + l.tang : '') : 'chưa xếp kệ') + '. Lần chuyển được ghi vào lịch sử lô.</p><div class="form-grid">' + oKeTang(kk.ke, l) +
      '</div><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Chuyển</button></div></form>');
    ganKeTang($('f'), kk.ke, l);
    $('f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); const r = await chay(e.submitter, () => api('kho_sua_lo', { lo: { id: l.id, ke: v.ke, tang: v.tang, o_so: v.o_so } })); dongHop(); toast('Đã chuyển'); baoXep(r.canh_bao_xep); dieuHuong(); };
  }
  function hopKiemKe(kho, k) {
    const ds = tatCaLo(k);
    moHop('<h2>Kiểm kê ' + esc(tenKe(k.ma).toLowerCase()) + '</h2><form id="f"><p class="note">Đếm thực tế từng lô và ghi vào cột "Thực tế". Lô để trống = chưa đếm (không ghi). Lô lệch được điều chỉnh tồn, ghi vào lịch sử lô và lịch sử kiểm kê.</p>' +
      '<div class="tbl-wrap" style="max-height:52vh"><table><thead><tr><th>Tầng · vị trí</th><th>Tên</th><th>Số lô</th><th>Hạn dùng</th><th class="num">Tồn sổ</th><th style="width:120px">Thực tế</th></tr></thead><tbody>' +
      ds.map(l => '<tr><td>' + esc(l.tang || '?') + (l.o_so ? ' · ' + esc(l.o_so) : '') + '</td><td>' + esc(l.ten) + '</td><td>' + esc(l.so_lo || l.id) + '</td><td>' + (l.han_dung ? ngayVN(l.han_dung) : '—') + '</td><td class="num">' + fmt(l.ton) + ' ' + esc(l.dvt) + '</td>' +
        '<td><input type="number" step="any" min="0" data-lo="' + esc(l.id) + '" data-ton="' + esc(l.ton) + '" style="width:100%"></td></tr>').join('') + '</tbody></table></div>' +
      '<div class="form-grid">' + o('ngay', 'Ngày kiểm kê', { type: 'date', v: homNay() }) + o('ghi_chu', 'Ghi chú', { ph: 'VD: kiểm kê định kỳ tháng 11' }) + '</div>' +
      '<div class="modal-foot"><button type="button" class="btn o" id="b-khop">Điền "khớp sổ" cho lô chưa nhập</button><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Ghi kiểm kê</button></div></form>');
    const o2 = () => [...$('f').querySelectorAll('[data-lo]')];
    $('b-khop').onclick = () => o2().forEach(i => { if (i.value === '') i.value = i.dataset.ton; });
    $('f').onsubmit = async (e) => {
      e.preventDefault(); const v = giaTri(e.target), dsx = o2().map(i => ({ lo: i.dataset.lo, ton_thuc: i.value }));
      const r = await chay(e.submitter, () => api('kho_kiem_ke', { kho, ke: k.ma, ngay: v.ngay, ghi_chu: v.ghi_chu, ds: dsx }));
      dongHop(); toast('Đã kiểm kê ' + r.so_lo + ' lô' + (+r.so_lech ? ' · ' + r.so_lech + ' lô lệch đã điều chỉnh tồn' : ' · khớp sổ sách')); dieuHuong();
    };
  }
  function inPhieuKiemKe(kho, k) {
    const ds = tatCaLo(k);
    window.PTN_IN.xemTruoc({ ten: 'Phieu kiem ke ' + k.ma + ' ' + homNay(), trang: [window.PTN_IN.bang({ ten: 'Kiem ke', tieuDe: 'PHIẾU KIỂM KÊ ' + tenKe(k.ma).toUpperCase() + ' – ' + KHO[kho].ten.toUpperCase(),
      phuDe: 'Ngày kiểm kê: ……/……/20……' + (k.ten_nhom ? ' · Kệ dành cho: ' + k.ten_nhom : ''),
      cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'TẦNG · VỊ TRÍ', rong: 8, can: 'c' }, { ten: 'TÊN – QUY CÁCH', rong: 28 }, { ten: 'SỐ LÔ', rong: 11 }, { ten: 'HẠN DÙNG', rong: 11, can: 'c' }, { ten: 'ĐVT', rong: 7, can: 'c' },
        { ten: 'TỒN SỔ', rong: 9 }, { ten: 'THỰC TẾ', rong: 9 }, { ten: 'CHÊNH LỆCH', rong: 8 }, { ten: 'GHI CHÚ', rong: 8 }],
      dong: ds.map((l, i) => Object.assign([i + 1, (l.tang || '') + (l.o_so ? ' · ' + l.o_so : ''), l.ten, l.so_lo || '', ngayVN(l.han_dung || ''), l.dvt, l.ton, '', '', ''], { cao: 22 })),
      ky: [['NGƯỜI KIỂM KÊ', '(Ký, ghi rõ họ tên)'], ['NGƯỜI CHỨNG KIẾN', '(Ký, ghi rõ họ tên)']] })] });
  }
  function hopKhaiKe(kho, ke, nhom) {
    const hc = kho === 'HC';
    const dong = (k) => '<tr data-id="' + esc(k.id || '') + '"><td><input data-k="ma" value="' + esc(k.ma || '') + '" style="width:80px"></td><td><input type="number" min="1" max="20" data-k="so_tang" value="' + esc(k.so_tang || 5) + '" style="width:80px"></td>' +
      (hc ? '<td><select data-k="nhom"><option value="">Dùng chung</option>' + Object.keys(nhom).map(n => '<option value="' + n + '"' + (n === k.nhom ? ' selected' : '') + '>' + esc(nhom[n]) + '</option>').join('') + '</select></td>' : '') +
      '<td><input data-k="suc_chua" value="' + esc(k.suc_chua || '') + '" placeholder="10 hoặc 6,8,10" style="width:120px" title="Số loại hóa chất mỗi tầng, tầng 1 → n (một số = mọi tầng; trống = không giới hạn)"></td>' +
      '<td><input data-k="ghi_chu" value="' + esc(k.ghi_chu || '') + '" placeholder="Vị trí, loại kệ…"></td><td><button type="button" class="btn red sm" data-xoa title="Xóa kệ">✕</button></td></tr>';
    moHop('<h2>Khai báo kệ – ' + esc(KHO[kho].ten) + '</h2><p class="note">Mỗi kệ: mã (1, 2, A…; mã bắt đầu bằng TM là tủ mát, VD: TM, TM2), số tầng' + (hc ? ', nhóm hóa chất dành cho (để cảnh báo khi xếp sai nhóm)' : '') + '. Đổi mã kệ thì các lô trên kệ đổi theo. Không xóa được kệ còn hóa chất.<br><b>Số loại / tầng</b>: số loại hóa chất mỗi tầng chứa được (VD kệ dài 120 cm: 10). Một số = mọi tầng; nhiều số cách dấu phẩy = tầng 1, 2, 3… (thiếu thì lấy số cuối); để trống = không giới hạn. Cùng hóa chất nhiều lô tính 1 chỗ.</p>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Mã kệ</th><th>Số tầng</th>' + (hc ? '<th>Nhóm dành cho</th>' : '') + '<th>Số loại / tầng</th><th>Ghi chú</th><th></th></tr></thead><tbody id="ds-ke">' + ke.map(dong).join('') + '</tbody></table></div>' +
      '<button type="button" class="btn o sm" id="b-them-ke" style="margin-top:8px">+ Thêm kệ</button><div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="b-luu-ke">Lưu</button></div>');
    const gan = () => $('ds-ke').querySelectorAll('[data-xoa]').forEach(b => { b.onclick = () => b.closest('tr').remove(); });
    $('b-them-ke').onclick = () => { const so = [...$('ds-ke').querySelectorAll('[data-k=ma]')].map(i => +i.value).filter(n => n > 0); $('ds-ke').insertAdjacentHTML('beforeend', dong({ ma: String((so.length ? Math.max(...so) : 0) + 1), so_tang: 5 })); gan(); };
    gan();
    $('b-luu-ke').onclick = async (e) => {
      const ds = [...$('ds-ke').children].map(tr => { const x = { id: tr.dataset.id }; tr.querySelectorAll('[data-k]').forEach(i => { x[i.dataset.k] = i.value; }); return x; });
      await chay(e.target, () => api('kho_ke_luu', { kho, ds })); dongHop(); toast('Đã lưu ' + ds.length + ' kệ'); dieuHuong();
    };
  }
  function hopNhanKe(kho, ke) {
    moHop('<h2>In nhãn QR kệ</h2><p class="note">Dán nhãn lên kệ / từng tầng. Cán bộ quét bằng điện thoại (đã đăng nhập trang quản lý) để mở danh sách hóa chất trên kệ, tầng đó. Tem khổ 63,5 × 38,1 mm (21 tem / tờ A4).</p>' +
      '<label class="check"><input type="radio" name="kieu" value="tang" checked> Mỗi tầng một nhãn</label><label class="check"><input type="radio" name="kieu" value="ke"> Mỗi kệ một nhãn</label>' +
      '<div class="card" style="max-height:40vh;overflow:auto">' + ke.map(k => '<label class="check"><input type="checkbox" value="' + esc(k.ma) + '" checked> ' + esc(tenKe(k.ma)) + ' (' + k.so_tang + ' tầng)' + (k.ten_nhom ? ' – ' + esc(k.ten_nhom) : '') + '</label>').join('') + '</div>' +
      '<div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="b-in-nhan">In nhãn</button></div>');
    $('b-in-nhan').onclick = () => {
      const chon = [...document.querySelectorAll('#modal-body input[type=checkbox]:checked')].map(i => ke.find(k => k.ma === i.value)), tung = document.querySelector('#modal-body input[name=kieu]:checked').value === 'tang';
      if (!chon.length) return toast('Chọn ít nhất một kệ', true);
      const ds = [].concat(...chon.map(k => tung ? Array.from({ length: +k.so_tang }, (_, i) => ({ k, tang: String(+k.so_tang - i) })) : [{ k, tang: '' }]))
        .map(x => ({ duong: KHO[kho].duong, ten_kho: KHO[kho].ten, ma: x.k.ma, tang: x.tang, ten_nhom: x.k.ten_nhom }));
      dongHop(); Q.inTem(ds, 'ke');
    };
  }
  async function hopLichSuKK(kho) {
    const ds = await api('kho_kk_ds', { kho });
    moHop('<h2>Lịch sử kiểm kê – ' + esc(KHO[kho].ten) + '</h2>' + (ds.length ? '<div class="tbl-wrap" style="max-height:60vh"><table><thead><tr><th>Ngày</th><th>Kệ</th><th>Người kiểm kê</th><th class="num">Số lô</th><th class="num">Lô lệch</th><th>Chi tiết lệch</th></tr></thead><tbody>' +
      ds.map(x => '<tr><td>' + ngayVN(x.ngay) + '</td><td>' + esc(tenKe(x.ke)) + '</td><td>' + esc(x.nguoi) + '</td><td class="num">' + esc(x.so_lo) + '</td><td class="num">' + (+x.so_lech ? '<b style="color:var(--bad)">' + esc(x.so_lech) + '</b>' : '0') + '</td><td>' +
        x.chi_tiet.filter(c => c.lech).map(c => esc(c.ten) + ' (lô ' + esc(c.so_lo || c.lo) + '): ' + fmt(c.ton_so) + ' → ' + fmt(c.ton_thuc) + ' ' + esc(c.dvt)).join('<br>') + (x.ghi_chu ? '<div class="note">' + esc(x.ghi_chu) + '</div>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<p class="note">Chưa có lần kiểm kê nào.</p>') + '<div class="modal-foot"><button class="btn" data-dong>Đóng</button></div>');
  }

  // ---------------- Báo cáo – thống kê ----------------
  function bieuDoCot(ds, khoa, nhan, donVi) { // một chuỗi số liệu: cột màu Khoa, rê chuột xem số
    const W = 640, H = 190, l = 36, b = 24, max = Math.max(1, ...ds.map(x => x[khoa])), bw = (W - l) / ds.length;
    const tron = (v) => Math.ceil(v / Math.pow(10, Math.floor(Math.log10(v)))) * Math.pow(10, Math.floor(Math.log10(v))), top = tron(max);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="bieu-do" role="img" aria-label="' + esc(nhan) + '">' +
      [0, 0.5, 1].map(f => { const y = H - b - (H - b - 10) * f; return '<line x1="' + l + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#E3E7EF"/><text x="' + (l - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#5B6475">' + fmt(top * f) + '</text>'; }).join('') +
      ds.map((x, i) => { const h = (H - b - 10) * x[khoa] / top, xx = l + i * bw + 4, w = Math.max(4, bw - 8), y = H - b - h;
        return '<g><title>' + esc(x.nhan) + ': ' + fmt(x[khoa]) + ' ' + donVi + '</title><rect x="' + (l + i * bw) + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"/>' +
          (h > 0 ? '<path d="M' + xx + ',' + (H - b) + 'V' + (y + Math.min(4, h)) + 'q0,-' + Math.min(4, h) + ' ' + Math.min(4, h) + ',-' + Math.min(4, h) + 'H' + (xx + w - Math.min(4, h)) + 'q' + Math.min(4, h) + ',0 ' + Math.min(4, h) + ',' + Math.min(4, h) + 'V' + (H - b) + 'Z" fill="#1E4FC2"/>' : '') +
          '<text x="' + (xx + w / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" fill="#5B6475">' + esc(x.nhan_ngan) + '</text></g>'; }).join('') + '</svg>';
  }
  async function manBaoCao(p) {
    const tab = p[1] || 'thang';
    const TAB = [['thang', 'Báo cáo tháng'], ['tb', 'Dashboard thiết bị'], ['khac', 'Báo cáo học kỳ']];
    const nd = trang('Báo cáo – thống kê', '', '<span class="btns">' + TAB.map(t => '<a class="btn sm ' + (t[0] === tab ? 'chon' : 'o') + '" href="#/bao-cao/' + t[0] + '">' + t[1] + '</a>').join('') + '</span>');
    if (tab === 'tb') return bcThietBi(nd, p[2] ? decodeURIComponent(p[2]) : '');
    if (tab === 'khac') return bcKhac(nd);
    return bcThang(nd);
  }
  async function bcThietBi(nd, id) {
    const ds = S.cache.tb || (S.cache.tb = await api('tb_ds'));
    nd.innerHTML = '<div class="tools"><select id="f-tb"><option value="">— Chọn thiết bị —</option>' + ds.filter(x => x.tinh_trang !== 'Đã thanh lý').map(x => '<option value="' + esc(x.id) + '"' + (x.id === id ? ' selected' : '') + '>' + esc(x.ten + (x.ma_ts ? ' (' + x.ma_ts + ')' : '') + ' – ' + (x.phong || '')) + '</option>').join('') +
      '</select><label>Từ <input type="date" id="tu"></label><label>Đến <input type="date" id="den"></label></div><div id="kq">' + (id ? '<div class="loading"><div class="spin"></div></div>' : '<div class="card empty">Chọn thiết bị để xem số lần, số giờ sử dụng, người dùng nhiều, tỷ lệ khai thác.</div>') + '</div>';
    $('f-tb').onchange = (e) => { location.hash = '#/bao-cao/tb/' + e.target.value; };
    if (!id) return;
    const ve = async () => {
      const r = await api('bc_tb', { id, tu: $('tu').value, den: $('den').value }), t = r.tong;
      $('tu').value = r.tu; $('den').value = r.den;
      $('kq').innerHTML = '<h2><a href="#/tai-san/' + esc(id) + '">' + esc(r.tb.ten) + '</a> ' + tag(r.tb.tinh_trang) + '</h2><div class="grid g4" style="margin-bottom:14px">' +
        st(t.so_lan, 'Lượt sử dụng (QR5)') + st(fmt(t.so_gio) || 0, 'Giờ sử dụng') + st(t.ty_le + '%', 'Tỷ lệ khai thác') + st(t.so_muon, 'Lượt cho mượn') + st(t.hong + ' / ' + t.sua + ' / ' + t.kiem_dinh, 'Hỏng / sửa / kiểm định', t.hong ? 'warn' : '') + st(tien(t.chi_phi) || '0', 'Chi phí sửa, KĐ') + '</div>' +
        '<div class="card"><h2>Giờ sử dụng theo tháng</h2>' + bieuDoCot(r.thang.map(x => Object.assign({ nhan: 'Tháng ' + x.thang.slice(5) + '/' + x.thang.slice(0, 4), nhan_ngan: x.thang.slice(5) + '/' + x.thang.slice(2, 4) }, x)), 'so_gio', 'Giờ sử dụng theo tháng', 'giờ') +
        '<details><summary class="note">Bảng số liệu</summary><div class="tbl-wrap"><table><thead><tr><th>Tháng</th><th class="num">Lượt</th><th class="num">Giờ</th><th class="num">Khai thác %</th><th class="num">Cho mượn</th></tr></thead><tbody>' +
        r.thang.map(x => '<tr><td>' + x.thang + '</td><td class="num">' + x.so_lan + '</td><td class="num">' + fmt(x.so_gio) + '</td><td class="num">' + x.ty_le + '</td><td class="num">' + x.so_muon + '</td></tr>').join('') + '</tbody></table></div></details></div>' +
        '<div class="grid g2"><div class="card"><h2>Ai dùng nhiều</h2>' + (r.nguoi_dung.length ? '<table><thead><tr><th>Lớp / nhóm / người</th><th class="num">Lượt</th><th class="num">Giờ</th></tr></thead><tbody>' + r.nguoi_dung.map(x => '<tr><td>' + esc(x.ai) + '</td><td class="num">' + x.so_lan + '</td><td class="num">' + fmt(x.so_gio) + '</td></tr>').join('') + '</tbody></table>' : '<div class="note">Chưa có.</div>') + '</div>' +
        '<div class="card"><h2>Sự kiện (hỏng – sửa – kiểm định – mượn)</h2>' + (r.su_kien.length ? r.su_kien.map(s => '<div class="note"><b>' + ngayVN(s.ngay) + '</b> · ' + esc(s.loai) + (s.noi_dung ? ' – ' + esc(s.noi_dung).slice(0, 120) : '') + (s.chi_phi ? ' · ' + tien(s.chi_phi) : '') + '</div>').join('') : '<div class="note">Không có.</div>') + '</div></div>' +
        '<div class="card"><h2>Phiên sử dụng gần đây</h2>' + (r.gan_day.length ? '<div class="tbl-wrap"><table><thead><tr><th>Bắt đầu</th><th>Kết thúc</th><th class="num">Giờ</th><th>Người</th><th>Tình trạng sau</th></tr></thead><tbody>' + r.gan_day.map(x => '<tr><td>' + ngayVN(x.tu) + '</td><td>' + esc(x.den.slice(11)) + '</td><td class="num">' + fmt(x.gio) + '</td><td>' + esc(x.ho_ten) + ' <span class="note">' + esc(x.ai) + '</span></td><td>' + esc(x.sau) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="note">Chưa có lượt QR5.</div>') + '</div>';
    };
    $('tu').onchange = ve; $('den').onchange = ve; await ve();
  }
  async function bcThang(nd) {
    const truoc = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
    nd.innerHTML = '<div class="tools"><label>Tháng <input type="month" id="th" value="' + truoc + '"></label><button class="btn sm" id="b-xem">Xem</button><span id="nut"></span></div><div id="kq"></div><div class="card" id="da-luu"></div>';
    const daLuu = async () => { const l = await api('bc_da_luu'); $('da-luu').innerHTML = '<h2>Báo cáo đã lưu trong Drive (' + l.length + ')</h2>' + (l.length ? '<ul class="files">' + l.map(f => '<li><span>📄 ' + esc(f.ten) + '<br><span class="note">' + esc(ngayVN(f.tao) + ' · ' + f.nguoi) + '</span></span><button class="btn o sm" data-tai="' + esc(f.id) + '">Tải về</button></li>').join('') + '</ul>' : '<div class="note">Chưa có. Hệ thống tự tạo ngày 1 hằng tháng (cần chạy caiLichBaoCao() một lần trong Apps Script), hoặc bấm "Lưu vào Drive".</div>');
      $('da-luu').querySelectorAll('[data-tai]').forEach(b => { b.onclick = (e) => chay(e.target, () => taiVe(b.dataset.tai)); }); };
    const ve = async () => {
      const r = await api('bc_thang', { thang: $('th').value }), t = r.tong; S.cache.bc = r;
      $('nut').innerHTML = '<button class="btn o sm" id="b-x">Xem trước – in / Excel</button><button class="btn o sm" id="b-luu">Lưu vào Drive</button>';
      $('kq').innerHTML = '<div class="grid g4" style="margin-bottom:14px">' + st(t.co_dung + ' / ' + t.so_tb, 'Thiết bị có sử dụng') + st(t.so_lan, 'Lượt sử dụng') + st(fmt(t.so_gio) || 0, 'Giờ sử dụng') + st(t.so_muon, 'Lượt cho mượn') + st(t.hong + ' / ' + t.sua + ' / ' + t.kiem_dinh, 'Hỏng / sửa / KĐ') + st(r.ngay_lam_viec, 'Ngày làm việc') + '</div>' +
        '<div class="grid g2"><div class="card"><h2>Đơn trong tháng</h2><table><tbody>' + r.don.map(d => '<tr><td><b>' + d.qr + '</b> ' + esc(d.ten) + '</td><td class="num">' + d.so + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="card"><h2>Theo phòng</h2><table><thead><tr><th>Phòng</th><th class="num">Lượt (QR1, 4, 5)</th><th class="num">Giờ thiết bị</th></tr></thead><tbody>' + r.phong.map(p => '<tr><td>' + esc(p.ma) + '</td><td class="num">' + p.luot + '</td><td class="num">' + fmt(p.tb) + '</td></tr>').join('') + '</tbody></table></div></div>' +
        '<div class="card"><h2>Từng thiết bị</h2><div class="tbl-wrap"><table><thead><tr><th>Thiết bị</th><th>Phòng</th><th class="num">Lượt</th><th class="num">Giờ</th><th class="num">Khai thác %</th><th class="num">Mượn</th><th class="num">Hỏng / sửa / KĐ</th><th>Tình trạng</th></tr></thead><tbody>' +
        r.ds.map(x => '<tr class="click" data-href="#/bao-cao/tb/' + esc(x.id) + '"><td>' + esc(x.ten) + ' <span class="note">' + esc(x.ma_ts) + '</span></td><td>' + esc(x.phong) + '</td><td class="num">' + x.so_lan + '</td><td class="num">' + fmt(x.so_gio) + '</td><td class="num">' + x.ty_le + '</td><td class="num">' + x.so_muon + '</td><td class="num">' + [x.hong, x.sua, x.kiem_dinh].join(' / ') + '</td><td>' + tag(x.tinh_trang) + '</td></tr>').join('') + '</tbody></table></div></div>';
      ganLink($('kq'));
      $('b-x').onclick = () => { const IN = window.PTN_IN, th = r.thang.slice(5) + '/' + r.thang.slice(0, 4);
        IN.xemTruoc({ ten: 'Bao cao su dung thiet bi PTN thang ' + r.thang, trang: [
          IN.bang({ ten: 'Tong hop', tieuDe: 'BÁO CÁO TÌNH HÌNH SỬ DỤNG THIẾT BỊ PHÒNG THÍ NGHIỆM – THÁNG ' + th, phuDe: 'Số ngày làm việc: ' + r.ngay_lam_viec + ' · giờ sử dụng tính từ nhật ký QR5',
            cot: [{ ten: 'CHỈ TIÊU', rong: 48 }, { ten: 'SỐ LIỆU', rong: 42 }], // hai cột gần bằng nhau: đầu trang chia đôi theo cột – quốc hiệu, tiêu đề, chữ ký không bị bóp
            dong: [['Số thiết bị quản lý', t.so_tb], ['Thiết bị có sử dụng trong tháng', t.co_dung], ['Lượt sử dụng (QR5)', t.so_lan], ['Tổng giờ sử dụng', t.so_gio], ['Lượt cho mượn', t.so_muon], ['Lần báo hỏng', t.hong], ['Lần sửa chữa', t.sua], ['Lần kiểm định', t.kiem_dinh], ['Chi phí sửa chữa, kiểm định (đ)', t.chi_phi]]
              .concat([{ nhom: 'Đơn đăng ký trong tháng' }]).concat(r.don.map(d => [d.qr + ' – ' + d.ten, d.so])).concat([{ nhom: 'Sử dụng theo phòng (lượt QR1, QR4, QR5 · giờ thiết bị)' }]).concat(r.phong.map(p => [p.ma + ' – ' + p.ten, p.luot + ' lượt · ' + (fmt(p.tb) || 0) + ' giờ'])),
            ky: [['NGƯỜI LẬP', '(Ký, ghi rõ họ tên)'], ['TRƯỞNG KHOA', '(Ký, ghi rõ họ tên)']] }),
          IN.bang({ ten: 'Tung thiet bi', huong: 'ngang', tieuDe: 'CHI TIẾT SỬ DỤNG TỪNG THIẾT BỊ – THÁNG ' + th,
            cot: [{ ten: 'STT', rong: 5, can: 'c' }, { ten: 'THIẾT BỊ', rong: 36 }, { ten: 'MÃ TS', rong: 13 }, { ten: 'PHÒNG', rong: 9, can: 'c' }, { ten: 'LƯỢT', rong: 8 }, { ten: 'GIỜ', rong: 9 }, { ten: 'KHAI THÁC %', rong: 11 },
              { ten: 'MƯỢN', rong: 8 }, { ten: 'HỎNG', rong: 8 }, { ten: 'SỬA', rong: 7 }, { ten: 'KĐ', rong: 6 }, { ten: 'CHI PHÍ (đ)', rong: 13, dd: '0' }, { ten: 'TÌNH TRẠNG', rong: 15 }],
            dong: r.ds.map((x, i) => [i + 1, x.ten, x.ma_ts, x.phong, x.so_lan, x.so_gio, x.ty_le, x.so_muon, x.hong, x.sua, x.kiem_dinh, x.chi_phi || '', x.tinh_trang]),
            tong: ['', 'Tổng', '', '', t.so_lan, t.so_gio, '', t.so_muon, t.hong, t.sua, t.kiem_dinh, t.chi_phi || '', ''] })] }); };
      $('b-luu').onclick = async (e) => { const l = await chay(e.target, () => api('bc_luu_thang', { thang: r.thang })); toast('Đã lưu ' + l.length + ' tệp vào Drive'); daLuu(); };
    };
    $('b-xem').onclick = (e) => chay(e.target, ve);
    await Promise.all([ve(), daLuu()]);
  }
  async function bcKhac(nd) {
    const hk = (S.dm.hoc_ky || [])[0] || '';
    nd.innerHTML = '<div class="tools"><b>Học kỳ</b> <select id="f-hk">' + (S.dm.hoc_ky || []).map(h => '<option>' + esc(h) + '</option>').join('') + '</select><button class="btn o sm" id="b-x">Xem trước – in / Excel</button></div><div id="kq"><div class="loading"><div class="spin"></div></div></div>';
    const ve = async () => {
      if (!$('f-hk').value) { $('kq').innerHTML = '<div class="card empty">Chưa có học kỳ.</div>'; return; }
      const r = await api('bc_khac', { hk: $('f-hk').value }); S.cache.bck = r;
      const v = r.vi_pham;
      $('kq').innerHTML = '<div class="grid g4" style="margin-bottom:14px">' + st(r.khcn_tong.gio, 'Giờ hoạt động thiết bị (KH&CN)') + st(r.khcn_tong.ty_le_tb + '%', 'Tỷ lệ khai thác trung bình') + st(r.khcn_tong.de_tai, 'Đề tài KLTN – NCKH') +
        st(v.mot_may_nhieu_nguoi.length + v.qua_han.length, 'Vi phạm / nghi vấn', v.mot_may_nhieu_nguoi.length + v.qua_han.length ? 'warn' : 'ok') + '</div>' +
        '<div class="card"><h2>Tần suất sử dụng phòng (' + esc(r.hk) + ')</h2><table><thead><tr><th>Phòng</th><th class="num">Buổi thực hành</th><th class="num">QR1 mượn phòng</th><th class="num">QR4 chìa khóa</th><th class="num">QR5 lượt dùng</th><th class="num">Đề tài</th></tr></thead><tbody>' +
        r.phong.map(p => '<tr><td>' + esc(p.ma) + ' – ' + esc(p.ten) + '</td><td class="num">' + p.ca_th + '</td><td class="num">' + p.qr1 + '</td><td class="num">' + p.qr4 + '</td><td class="num">' + p.qr5 + '</td><td class="num">' + p.de_tai + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="card"><h2>Dự trù – thực cấp hóa chất</h2><div class="tbl-wrap" style="max-height:420px"><table><thead><tr><th>Biên bản</th><th class="num">Dòng</th><th class="num">Dự trù</th><th class="num">Thực cấp</th><th class="num">Bổ sung</th><th class="num">Dòng vượt dự trù</th><th class="num">Ngoài định mức</th></tr></thead><tbody>' +
        r.du_tru.map(b => '<tr class="click" data-href="#/bien-ban/' + encodeURIComponent(b.id) + '"><td>' + esc(b.ten_mon) + ' <span class="note">' + esc(b.id) + '</span></td><td class="num">' + b.so_dong + '</td><td class="num">' + fmt(b.ke_hoach) + '</td><td class="num">' + fmt(b.thuc_cap) + '</td><td class="num">' + fmt(b.bo_sung) + '</td><td class="num">' + (b.vuot ? '<b style="color:var(--warn)">' + b.vuot + '</b>' : '') + '</td><td class="num">' + (b.ngoai_dm || '') + '</td></tr>').join('') + '</tbody></table></div></div>' +
        '<div class="card"><h2>Dụng cụ còn nợ (' + r.con_no.length + ' biên bản)</h2>' + (r.con_no.length ? r.con_no.map(b => '<div style="margin-bottom:6px"><a href="#/bien-ban/' + encodeURIComponent(b.id) + '">' + esc(b.id) + '</a> · ' + esc(b.nhanh) + ' · ' + esc(b.ten) + ' · ' + esc(b.lop) + '<div class="note">' + b.dong.map(d => esc(d.ten) + ': ' + fmt(d.no) + ' ' + esc(d.dvt)).join('; ') + '</div></div>').join('') : '<div class="note">Không còn nợ.</div>') + '</div>' +
        '<div class="card"><h2>Vi phạm – nghi vấn</h2>' + (v.mot_may_nhieu_nguoi.length ? '<b>Một máy gửi đơn cho nhiều người (nghi đăng ký thay)</b>' + v.mot_may_nhieu_nguoi.map(m => '<div class="note">' + esc(m.ma_may) + ': ' + esc(m.nguoi.join('; ')) + '</div>').join('') : '') +
        (v.mot_nguoi_nhieu_may.length ? '<b>Một người gửi từ nhiều máy</b>' + v.mot_nguoi_nhieu_may.map(m => '<div class="note">' + esc(m.ma_so) + ': ' + m.so_may + ' máy</div>').join('') : '') +
        (v.qua_han.length ? '<b>Đơn quá hạn chưa trả</b>' + v.qua_han.map(d => '<div class="note">' + d.qr + ' ' + esc(d.id) + ' · ' + esc(d.ho_ten) + ' (' + esc(d.ma_so) + ') · hạn ' + ngayVN(d.den_ngay) + '</div>').join('') : '') +
        (v.ghi_nhan.length ? '<b>Ghi nhận vi phạm trên hồ sơ thiết bị</b>' + v.ghi_nhan.map(s => '<div class="note">' + ngayVN(s.ngay) + ' · ' + esc(s.tb) + ' · ' + esc(s.noi_dung) + '</div>').join('') : '') +
        (!v.mot_may_nhieu_nguoi.length && !v.mot_nguoi_nhieu_may.length && !v.qua_han.length && !v.ghi_nhan.length ? '<div class="note">Không có.</div>' : '') +
        '<p class="note">Dùng máy không quét QR5: ghi sự kiện "Ghi chú" trên hồ sơ thiết bị có chữ "vi phạm" hoặc "không quét" để được liệt kê ở đây.</p></div>' +
        '<div class="card"><h2>Số liệu cho báo cáo KH&CN (P.QLKH)</h2><div class="tbl-wrap"><table><thead><tr><th>Thiết bị</th><th>Mã TS</th><th class="num">Lượt</th><th class="num">Giờ hoạt động</th><th class="num">Tỷ lệ khai thác %</th><th class="num">Hỏng / sửa / KĐ</th></tr></thead><tbody>' +
        r.khcn.map(x => '<tr><td>' + esc(x.ten) + '</td><td>' + esc(x.ma_ts) + '</td><td class="num">' + x.so_lan + '</td><td class="num">' + fmt(x.so_gio) + '</td><td class="num">' + x.ty_le + '</td><td class="num">' + [x.hong, x.sua, x.kiem_dinh].join(' / ') + '</td></tr>').join('') + '</tbody></table></div></div>';
      ganLink($('kq'));
    };
    $('f-hk').value = hk; $('f-hk').onchange = ve;
    $('b-x').onclick = () => {
      const r = S.cache.bck; if (!r) return; const IN = window.PTN_IN;
      IN.xemTruoc({ ten: 'Bao cao ' + r.hk, trang: [
        IN.bang({ ten: 'Phong', tieuDe: 'TẦN SUẤT SỬ DỤNG PHÒNG THÍ NGHIỆM – ' + r.hk.toUpperCase(), cot: [{ ten: 'PHÒNG', rong: 40 }, { ten: 'BUỔI TH', rong: 10 }, { ten: 'QR1', rong: 8 }, { ten: 'QR4', rong: 8 }, { ten: 'QR5', rong: 8 }, { ten: 'ĐỀ TÀI', rong: 9 }],
          dong: r.phong.map(p => [p.ma + ' – ' + p.ten, p.ca_th, p.qr1, p.qr4, p.qr5, p.de_tai]) }),
        IN.bang({ ten: 'Du tru - thuc cap', huong: 'ngang', tieuDe: 'DỰ TRÙ – THỰC CẤP HÓA CHẤT – ' + r.hk.toUpperCase(), cot: [{ ten: 'BIÊN BẢN', rong: 18 }, { ten: 'MÔN', rong: 40 }, { ten: 'SỐ DÒNG', rong: 9 }, { ten: 'DỰ TRÙ', rong: 12 }, { ten: 'THỰC CẤP', rong: 12 }, { ten: 'BỔ SUNG', rong: 11 }, { ten: 'DÒNG VƯỢT', rong: 10 }, { ten: 'NGOÀI ĐM', rong: 10 }],
          dong: r.du_tru.map(b => [b.id, b.ten_mon, b.so_dong, b.ke_hoach, b.thuc_cap, b.bo_sung, b.vuot, b.ngoai_dm]) }),
        IN.bang({ ten: 'Con no', tieuDe: 'DỤNG CỤ CÒN NỢ – ' + r.hk.toUpperCase(), cot: [{ ten: 'BIÊN BẢN', rong: 18 }, { ten: 'LỚP / NHÓM', rong: 22 }, { ten: 'DỤNG CỤ', rong: 32 }, { ten: 'CÒN NỢ', rong: 9 }, { ten: 'ĐVT', rong: 7 }],
          dong: [].concat(...r.con_no.map(b => [{ nhom: b.nhanh + ' · ' + b.ten }].concat(b.dong.map(d => [b.id, b.lop, d.ten, d.no, d.dvt])))) }),
        IN.bang({ ten: 'KHCN', huong: 'ngang', tieuDe: 'SỐ LIỆU THIẾT BỊ CHO BÁO CÁO KH&CN – ' + r.hk.toUpperCase(), cot: [{ ten: 'THIẾT BỊ', rong: 40 }, { ten: 'MÃ TS', rong: 14 }, { ten: 'LƯỢT', rong: 8 }, { ten: 'GIỜ HOẠT ĐỘNG', rong: 13 }, { ten: 'KHAI THÁC %', rong: 12 }, { ten: 'HỎNG / SỬA / KĐ', rong: 16, can: 'c' }],
          dong: r.khcn.map(x => [x.ten, x.ma_ts, x.so_lan, x.so_gio, x.ty_le, [x.hong, x.sua, x.kiem_dinh].join(' / ')]), tong: ['Tổng', '', '', r.khcn_tong.gio, r.khcn_tong.ty_le_tb + ' (TB)', ''],
          ky: [['NGƯỜI LẬP', '(Ký, ghi rõ họ tên)'], ['TRƯỞNG KHOA', '(Ký, ghi rõ họ tên)']] })] });
    };
    await ve();
  }

  // ---------------- Sổ theo dõi – in ấn ----------------
  const DU_LIEU_SO = {
    mua_sam: [['phong', 'Phòng đặt máy', 'phong'], ['hang', 'Hãng'], ['model', 'Model'], ['so_luong', 'Số lượng'], ['ma_ts', 'Mã tài sản (khi nhận)'], ['ly_do', 'Nhu cầu / lý do', 'area']],
    hc_de_tai: [['hs', 'Mã hồ sơ đề tài'], ['ds', 'Danh mục hóa chất (tên – số lượng)', 'area']],
    ung_tien: [['nguoi_ung', 'Người ứng'], ['da_chi', 'Đã chi (đ)'], ['hang_muc', 'Hạng mục mua', 'area']],
    muon_khoa: [['do_vat', 'Đồ vật / thiết bị', 'area'], ['nguoi_lien_he', 'Người liên hệ']],
    an_toan: [['hang_muc', 'Hạng mục (bình chữa cháy, tủ hút, tập huấn, sự cố…)'], ['vi_tri', 'Vị trí'], ['ket_qua', 'Kết quả / khắc phục', 'area']],
    bao_duong_he: [['thiet_bi', 'Thiết bị (tên hoặc ID, cách nhau dấu phẩy)', 'area'], ['vat_tu', 'Vật tư bảo dưỡng', 'area'], ['ket_qua', 'Kết quả', 'area']]
  };
  const IN_AN = [['tem', 'In tem nhãn'], ['chia-khoa', 'Bàn giao chìa khóa Bảo vệ'], ['thanh-ly', 'Đề nghị thanh lý'], ['bd-he', 'Danh sách bảo dưỡng hè']];
  async function manSo(p) {
    const loai = p[1] || 'mua_sam', L = S.dm.loai_so;
    const nd = trang('Sổ theo dõi – in ấn', '', '<span class="btns">' + Object.keys(L).map(k => '<a class="btn sm ' + (k === loai ? 'chon' : 'o') + '" href="#/so/' + k + '">' + esc(L[k].ten) + '</a>').join('') +
      IN_AN.map(x => '<a class="btn sm ' + (x[0] === loai ? 'chon' : 'o') + '" href="#/so/' + x[0] + '">⎙ ' + x[1] + '</a>').join('') + '</span>');
    if (loai === 'tem') return inAnTem(nd);
    if (loai === 'chia-khoa') return inChiaKhoa(nd);
    if (loai === 'thanh-ly') return inThanhLy(nd);
    if (loai === 'bd-he') return inBaoDuongHe(nd);
    if (!L[loai]) { nd.innerHTML = '<div class="card empty">Không có sổ này.</div>'; return; }
    const ds = await api('so_ds', { loai });
    nd.innerHTML = '<div class="tools"><input type="search" id="q" placeholder="Tìm…"><select id="f-tt"><option value="">Tất cả trạng thái</option>' + L[loai].tt.map(t => '<option>' + esc(t) + '</option>').join('') + '</select><button class="btn sm" id="b-them">+ Thêm</button></div><div id="kq"></div>';
    const ve = () => {
      const q = boDau($('q').value), tt = $('f-tt').value, l = ds.filter(x => (!q || boDau([x.tieu_de, x.doi_tac, x.ghi_chu, JSON.stringify(x.du_lieu)].join(' ')).indexOf(q) >= 0) && (!tt || x.trang_thai === tt));
      $('kq').innerHTML = !l.length ? '<div class="card empty">Chưa có mục nào.</div>' : '<div class="tbl-wrap"><table><thead><tr><th>Nội dung</th><th>Trạng thái</th><th>Ngày</th><th>Hạn</th><th class="num">Số tiền</th><th>Liên quan</th><th>Tệp</th></tr></thead><tbody>' +
        l.map(x => '<tr class="click" data-id="' + esc(x.id) + '"><td><b>' + esc(x.tieu_de) + '</b><div class="note">' + esc(DU_LIEU_SO[loai].map(f => x.du_lieu[f[0]]).filter(Boolean).join(' · ')).slice(0, 160) + '</div></td><td><span class="tag t-info">' + esc(x.trang_thai) + '</span></td><td>' + ngayVN(x.ngay) + '</td><td>' + (x.han ? (x.qua_han ? '<span class="tag t-bad">' + ngayVN(x.han) + ' · quá hạn</span>' : ngayVN(x.han)) : '') + '</td><td class="num">' + tien(x.so_tien) + '</td><td>' + esc(x.doi_tac) +
          (x.lien_ket ? ' <a href="#/tai-san/' + esc(x.lien_ket) + '">' + esc(x.lien_ket) + '</a>' : '') + '</td><td>' + (x.so_tep || '') + '</td></tr>').join('') + '</tbody></table></div>';
      $('kq').querySelectorAll('tr[data-id]').forEach(tr => { tr.onclick = (e) => { if (e.target.closest('a')) return; hopSo(loai, ds.find(x => x.id === tr.dataset.id)); }; });
    };
    $('q').oninput = ve; $('f-tt').onchange = ve; ve();
    $('b-them').onclick = () => hopSo(loai, null);
  }
  function hopSo(loai, x) {
    const L = S.dm.loai_so[loai], du = (x && x.du_lieu) || {};
    moHop('<h2>' + esc(L.ten) + (x ? ' – ' + esc(x.id) : '') + '</h2><form id="f"><div class="form-grid">' + o('tieu_de', 'Nội dung', { v: x && x.tieu_de, req: 1, full: 1 }) + o('trang_thai', 'Trạng thái', { select: L.tt, v: x && x.trang_thai }) +
      o('ngay', 'Ngày', { type: 'date', v: (x && x.ngay) || homNay() }) + o('han', 'Hạn', { type: 'date', v: x && x.han }) + o('so_tien', 'Số tiền (đ)', { v: x && x.so_tien }) + o('doi_tac', 'Người / đơn vị liên quan', { v: x && x.doi_tac }) +
      DU_LIEU_SO[loai].map(f => f[2] === 'phong' ? o('du_' + f[0], f[1], { select: dsPhongChon('—'), v: du[f[0]] }) : o('du_' + f[0], f[1], { v: du[f[0]], area: f[2] === 'area', full: f[2] === 'area' })).join('') +
      o('ghi_chu', 'Ghi chú', { v: x && x.ghi_chu, full: 1 }) + '</div>' + (loai === 'mua_sam' ? '<p class="note">Chọn trạng thái "Đã nhận – tạo tài sản" → hệ thống tạo hồ sơ thiết bị (tên, phòng, hãng, nguyên giá) và gắn mã.</p>' : '') +
      '<label class="f"><span>Đính kèm tệp (không bắt buộc)</span><input type="file" name="tep"></label><div class="modal-foot">' + (x && laAdmin() ? '<button type="button" class="btn red" id="b-xoa">Xóa</button>' : '') + '<button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
    $('f').onsubmit = async (e) => {
      e.preventDefault(); const v = giaTri(e.target), file = e.target.querySelector('[name=tep]').files[0], so = { loai, du_lieu: {} };
      Object.keys(v).forEach(k => { if (k === 'tep') return; if (k.indexOf('du_') === 0) so.du_lieu[k.slice(3)] = v[k]; else so[k] = v[k]; });
      if (x) { so.id = x.id; so.lien_ket = x.lien_ket; }
      const r = await chay(e.submitter, () => api('so_luu', { so }));
      if (file) await guiTep(r.id, file, L.ten);
      dongHop(); toast('Đã lưu' + (r.lien_ket && !(x && x.lien_ket) && loai === 'mua_sam' ? ' – đã tạo thiết bị ' + r.lien_ket : '')); dieuHuong();
    };
    if ($('b-xoa')) $('b-xoa').onclick = async (e) => { if (!confirm('Xóa mục này?')) return; await chay(e.target, () => api('so_xoa', { id: x.id })); dongHop(); dieuHuong(); };
  }
  // tem nhãn 3 × 7 trên khổ A4 (giấy decal 63,5 × 38,1 mm): mã QR mở đúng hồ sơ khi quét
  Q.inTem = async (ds, kieu) => {
    const tem = [];
    for (const x of ds) {
      const duong = kieu === 'tb' ? 'tai-san/' + x.id : kieu === 'lo' ? 'kho/lo/' + x.id : kieu === 'hs' ? 'de-tai/' + x.id : kieu === 'ke' ? x.duong + '/ke/' + encodeURIComponent(x.ma) + (x.tang ? '?t=' + x.tang : '') : 'phong/' + x.ma;
      const dong = kieu === 'tb' ? [x.ten, x.ma_ts ? 'Mã TS: ' + x.ma_ts : 'ID: ' + x.id, x.phong ? 'Phòng ' + x.phong : '']
        : kieu === 'lo' ? [x.ten, 'Lô ' + (x.so_lo || x.id) + (x.ma_vt ? ' · MVT ' + x.ma_vt : ''), x.han_dung ? 'HSD: ' + ngayVN(x.han_dung) : '', x.vi_tri ? 'Vị trí: ' + x.vi_tri : '']
        : kieu === 'hs' ? [x.id, x.ten, 'GVHD: ' + x.gvhd] : kieu === 'ke' ? [tenKe(x.ma).toUpperCase() + (x.tang ? ' – TẦNG ' + x.tang : ''), x.ten_kho, x.ten_nhom ? 'Dành cho: ' + x.ten_nhom : '', 'Quét xem hóa chất trên ' + (x.tang ? 'tầng' : 'kệ')] : ['Phòng ' + x.ma, x.ten];
      tem.push('<div class="tem"><div class="q">' + await svgQR(lienKet(duong), 2) + '</div><div class="t"><small>PTN KHOA KHSK – IUH</small>' + dong.filter(Boolean).map((d, i) => i === 0 ? '<b>' + esc(d) + '</b>' : '<div>' + esc(d) + '</div>').join('') + '</div></div>');
    }
    xem('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Tem nhan</title><style>@page{size:A4;margin:12mm 7mm}body{margin:0;font:10px/1.25 Arial,sans-serif}.luoi{display:grid;grid-template-columns:repeat(3,63.5mm);grid-auto-rows:38.1mm;column-gap:2.5mm}' +
      '.tem{display:flex;gap:2mm;align-items:center;padding:2mm;border:1px dashed #bbb;overflow:hidden}.tem .q svg{width:22mm;height:22mm}.tem .t{flex:1;min-width:0}.tem small{font-size:7px;color:#555}.tem b{display:block;font-size:11px;margin:1px 0}</style></head><body><div class="luoi">' + tem.join('') + '</div></body></html>');
  };
  async function inAnTem(nd) {
    const [tb, kho, hs] = await Promise.all([api('tb_ds'), api('kho_ds'), api('hs_ds')]);
    const lo = [].concat(...kho.map(g => g.lo.map(l => Object.assign({ ten: g.ten, ma_vt: g.ma_vt }, l))));
    const nhom = { tb: tb.filter(x => x.tinh_trang !== 'Đã thanh lý').map(x => [x.id, x.ten + (x.ma_ts ? ' (' + x.ma_ts + ')' : '') + ' – ' + (x.phong || ''), x]),
      lo: lo.map(x => [x.id, x.ten + ' – lô ' + (x.so_lo || x.id) + (x.han_dung ? ' – HSD ' + ngayVN(x.han_dung) : ''), x]),
      hs: hs.map(x => [x.id, x.id + ' – ' + x.ten, x]), phong: (S.dm.phong || []).map(x => [x.ma, x.ma + ' – ' + x.ten, x]) };
    nd.innerHTML = '<div class="tools"><select id="k"><option value="tb">Thiết bị</option><option value="lo">Lô hóa chất (thùng, chai)</option><option value="hs">Gáy hồ sơ đề tài</option><option value="phong">Phòng</option></select><input type="search" id="q" placeholder="Lọc…">' +
      '<label class="check" style="margin:0"><input type="checkbox" id="tat-ca"> Chọn tất cả</label><button class="btn sm" id="b-in">In tem đã chọn</button></div><div class="card" id="ds" style="max-height:60vh;overflow:auto"></div><p class="note">Tem khổ 63,5 × 38,1 mm (21 tem / tờ A4). Quét mã QR trên tem bằng điện thoại của cán bộ để mở hồ sơ.</p>';
    const ve = () => { const q = boDau($('q').value); $('ds').innerHTML = nhom[$('k').value].filter(x => !q || boDau(x[1]).indexOf(q) >= 0).map(x => '<label class="check"><input type="checkbox" value="' + esc(x[0]) + '"> ' + esc(x[1]) + '</label>').join('') || '<div class="note">Không có.</div>'; };
    $('k').onchange = ve; $('q').oninput = ve; $('tat-ca').onchange = (e) => $('ds').querySelectorAll('input').forEach(i => { i.checked = e.target.checked; }); ve();
    $('b-in').onclick = () => { const k = $('k').value, chon = [...$('ds').querySelectorAll('input:checked')].map(i => nhom[k].find(x => x[0] === i.value)[2]); if (!chon.length) return toast('Chọn ít nhất một mục', true); Q.inTem(chon, k); };
  }
  function inChiaKhoa(nd) {
    nd.innerHTML = '<div class="card"><h2>Biên bản bàn giao chìa khóa phòng cho Bảo vệ</h2><div class="tbl-wrap"><table><thead><tr><th></th><th>Phòng</th><th style="width:110px">Số chìa</th><th>Ghi chú</th></tr></thead><tbody>' +
      (S.dm.phong || []).map(p => '<tr><td><input type="checkbox" checked data-p="' + esc(p.ma) + '"></td><td><b>' + esc(p.ma) + '</b> – ' + esc(p.ten) + '</td><td><input type="number" min="1" value="1" data-sl="' + esc(p.ma) + '"></td><td><input type="text" data-gc="' + esc(p.ma) + '"></td></tr>').join('') + '</tbody></table></div>' +
      '<div class="form-grid" style="margin-top:10px">' + o('ben_giao', 'Bên giao (Khoa KHSK)', { v: S.toi.nguoi.ten }) + o('ben_nhan', 'Bên nhận (Bảo vệ)') + o('ngay', 'Ngày', { type: 'date', v: homNay() }) + '</div><button class="btn" id="b-in">In biên bản</button></div>';
    $('b-in').onclick = () => {
      const ds = [...nd.querySelectorAll('[data-p]:checked')].map(i => { const m = i.dataset.p, p = S.dm.phong.find(x => x.ma === m); return [m, p.ten, nd.querySelector('[data-sl="' + m + '"]').value, nd.querySelector('[data-gc="' + m + '"]').value]; });
      const g = (n) => nd.querySelector('[name=' + n + ']').value;
      xem('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Ban giao chia khoa</title><style>' + CSS_IN + '</style></head><body>' + dauTrang + '<h1>BIÊN BẢN BÀN GIAO CHÌA KHÓA PHÒNG THÍ NGHIỆM</h1><p class="c">Ngày ' + ngayVN(g('ngay')) + '</p>' +
        '<p>Bên giao: <b>' + esc(g('ben_giao')) + '</b> – Khoa Khoa học Sức khỏe.<br>Bên nhận: <b>' + esc(g('ben_nhan') || '……………………………') + '</b> – Tổ Bảo vệ.</p><p>Hai bên thống nhất bàn giao chìa khóa các phòng sau để Tổ Bảo vệ quản lý, giao cho giảng viên có đăng ký mượn chìa (QR4):</p>' +
        '<table class="ds"><tr><th>STT</th><th>Phòng</th><th>Tên phòng</th><th>Số chìa</th><th>Ghi chú</th></tr>' + ds.map((r, i) => '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td class="c">' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>').join('') + '</table>' +
        '<p>Biên bản lập thành 02 bản, mỗi bên giữ 01 bản.</p><table class="ky"><tr><td><b>BÊN NHẬN</b><br><i>(Ký, ghi rõ họ tên)</i></td><td><b>BÊN GIAO</b><br><i>(Ký, ghi rõ họ tên)</i></td></tr></table></body></html>');
    };
  }
  async function inThanhLy(nd) {
    const ds = (await api('tb_ds')).filter(x => x.tinh_trang !== 'Đã thanh lý');
    nd.innerHTML = '<div class="card"><h2>Đề nghị thanh lý tài sản</h2><p class="note">Chọn thiết bị và ghi lý do. Sau khi có quyết định, ghi sự kiện "Thanh lý" trên hồ sơ từng máy để chuyển trạng thái "Đã thanh lý".</p><div class="tbl-wrap" style="max-height:50vh"><table><thead><tr><th></th><th>Thiết bị</th><th>Mã TS</th><th>Tình trạng</th><th>Lý do thanh lý</th></tr></thead><tbody>' +
      ds.sort((a, b) => (/Hỏng|Ngưng/.test(b.tinh_trang) ? 1 : 0) - (/Hỏng|Ngưng/.test(a.tinh_trang) ? 1 : 0)).map(x => '<tr><td><input type="checkbox" data-id="' + esc(x.id) + '"></td><td>' + esc(x.ten) + '<div class="note">' + esc(x.phong) + '</div></td><td>' + esc(x.ma_ts) + '</td><td>' + tag(x.tinh_trang) + '</td><td><input type="text" data-ly="' + esc(x.id) + '" placeholder="Hư hỏng không sửa được…"></td></tr>').join('') +
      '</tbody></table></div><button class="btn" id="b-in" style="margin-top:10px">In đề nghị</button></div>';
    $('b-in').onclick = () => {
      const chon = [...nd.querySelectorAll('[data-id]:checked')].map(i => Object.assign({ ly: nd.querySelector('[data-ly="' + i.dataset.id + '"]').value }, ds.find(x => x.id === i.dataset.id)));
      if (!chon.length) return toast('Chọn thiết bị', true);
      xem('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>De nghi thanh ly</title><style>' + CSS_IN + '</style></head><body>' + dauTrang + '<p class="r"><i>TP. Hồ Chí Minh, ngày …… tháng …… năm 20……</i></p><h1>GIẤY ĐỀ NGHỊ THANH LÝ TÀI SẢN</h1>' +
        '<p>Kính gửi: Phòng Kế hoạch – Đầu tư; Ban Giám hiệu Trường Đại học Công nghiệp TP. Hồ Chí Minh.</p><p>Khoa Khoa học Sức khỏe đề nghị thanh lý các tài sản sau:</p>' +
        '<table class="ds"><tr><th>STT</th><th>Tên tài sản</th><th>Mã tài sản</th><th>Hãng – model</th><th>Năm đưa vào SD</th><th>Nguyên giá (đ)</th><th>Tình trạng</th><th>Lý do</th></tr>' +
        chon.map((x, i) => '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(x.ten) + '</td><td>' + esc(x.ma_ts) + '</td><td>' + esc([x.hang, x.model].filter(Boolean).join(' – ')) + '</td><td class="c">' + esc((x.ngay_nhan || '').slice(0, 4)) + '</td><td class="r">' + (x.nguyen_gia ? Number(x.nguyen_gia).toLocaleString('en-US') : '') + '</td><td>' + esc(x.tinh_trang) + '</td><td>' + esc(x.ly) + '</td></tr>').join('') + '</table>' +
        oKy([['NGƯỜI LẬP', window.PTN_KY.nguoi_lap || Q.S.toi.nguoi.ten], ['TRƯỞNG KHOA', window.PTN_KY.truong_khoa]]) + '</body></html>');
    };
  }
  async function inBaoDuongHe(nd) {
    const ds = (await api('tb_ds')).filter(x => x.tinh_trang !== 'Đã thanh lý' && x.tinh_trang !== 'Ngưng sử dụng');
    const nam = new Date().getFullYear();
    nd.innerHTML = '<div class="card"><h2>Danh sách bảo dưỡng hè ' + nam + '</h2><p class="note">Đã chọn sẵn máy có chu kỳ bảo dưỡng hoặc đến hạn trước tháng 9. In danh sách để giao việc; ghi kết quả bằng sự kiện "Bảo dưỡng" trên từng máy hoặc ở sổ "Bảo dưỡng hè".</p><div class="tbl-wrap" style="max-height:50vh"><table><thead><tr><th></th><th>Thiết bị</th><th>Phòng</th><th>Bảo dưỡng gần nhất</th><th>Kế tiếp</th><th>Vật tư dự kiến</th></tr></thead><tbody>' +
      ds.map(x => '<tr><td><input type="checkbox" data-id="' + esc(x.id) + '"' + (x.bd_chu_ky || (x.bd_ke && x.bd_ke <= nam + '-09-30') ? ' checked' : '') + '></td><td>' + esc(x.ten) + ' <span class="note">' + esc(x.ma_ts) + '</span></td><td>' + esc(x.phong) + '</td><td>' + ngayVN(x.bd_gan) + '</td><td>' + hanTag(x.bd_ke) + '</td><td><input type="text" data-vt="' + esc(x.id) + '"></td></tr>').join('') +
      '</tbody></table></div><div class="btns" style="margin-top:10px"><button class="btn" id="b-in">In danh sách</button><button class="btn o" id="b-so">Lưu vào sổ "Bảo dưỡng hè"</button></div></div>';
    const chon = () => [...nd.querySelectorAll('[data-id]:checked')].map(i => Object.assign({ vt: nd.querySelector('[data-vt="' + i.dataset.id + '"]').value }, ds.find(x => x.id === i.dataset.id)));
    $('b-in').onclick = () => { const c = chon(); if (!c.length) return toast('Chọn thiết bị', true);
      xem('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Bao duong he</title><style>' + CSS_IN + '</style></head><body>' + dauTrang + '<h1>DANH SÁCH THIẾT BỊ BẢO DƯỠNG HÈ ' + nam + '</h1>' +
        '<table class="ds"><tr><th>STT</th><th>Thiết bị</th><th>Mã TS</th><th>Phòng</th><th>BD gần nhất</th><th>Vật tư bảo dưỡng</th><th>Người thực hiện</th><th>Kết quả</th></tr>' +
        c.map((x, i) => '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(x.ten) + '</td><td>' + esc(x.ma_ts) + '</td><td>' + esc(x.phong) + '</td><td>' + ngayVN(x.bd_gan) + '</td><td>' + esc(x.vt) + '</td><td></td><td></td></tr>').join('') + '</table>' +
        oKy([['NGƯỜI LẬP', window.PTN_KY.nguoi_lap || Q.S.toi.nguoi.ten], ['TRƯỞNG KHOA', window.PTN_KY.truong_khoa]]) + '</body></html>'); };
    $('b-so').onclick = async (e) => { const c = chon(); if (!c.length) return toast('Chọn thiết bị', true);
      await chay(e.target, () => api('so_luu', { so: { loai: 'bao_duong_he', tieu_de: 'Bảo dưỡng hè ' + nam + ' (' + c.length + ' máy)', han: nam + '-08-31', du_lieu: { thiet_bi: c.map(x => x.ten + ' (' + x.id + ')').join(', '), vat_tu: c.filter(x => x.vt).map(x => x.ten + ': ' + x.vt).join('; ') } } }));
      toast('Đã lưu vào sổ'); location.hash = '#/so/bao_duong_he'; };
  }

  // ---------------- Bản ký: tự nhận qua mã QR, đọc thử số ----------------
  Q.hopTuNhanBanKy = () => {
    moHop('<h2>Tải bản ký – tự nhận qua mã QR</h2><p class="note">Chọn ảnh chụp biên bản / đơn đã ký (rõ mã QR ở góc). Hệ thống đọc mã QR để gắn tệp vào đúng biên bản hoặc hồ sơ đề tài. File PDF: mở biên bản rồi bấm "Đính kèm bản ký".</p>' +
      '<label class="f"><span>Ảnh (có thể chọn nhiều)</span><input type="file" id="anh" accept="image/*" multiple></label><div id="kq-qr"></div><div class="modal-foot"><button class="btn o" data-dong>Đóng</button></div>');
    $('anh').onchange = async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      $('kq-qr').innerHTML = '<div class="loading"><div class="spin"></div></div>';
      let jsQR; try { jsQR = await napScript('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js', 'jsQR'); } catch (err) { $('kq-qr').innerHTML = '<p class="err">' + esc(err.message) + '</p>'; return; }
      const out = [];
      for (const f of files) {
        let ma = '';
        try {
          const img = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
          const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height); ma = r ? r.data : '';
        } catch (err) { ma = ''; }
        const m = /#\/(bien-ban|de-tai)\/([^?#/]+)/.exec(ma) || (/^(HC|DC)-[\w-]+$/.test(ma) ? [0, 'bien-ban', ma] : null);
        if (!m) { out.push('<div class="err">✗ ' + esc(f.name) + ': không đọc được mã QR – mở biên bản và đính kèm thủ công.</div>'); continue; }
        const id = decodeURIComponent(m[2]), loai = m[1];
        try {
          await guiTep(id, f, 'Bản ký (tự nhận qua mã QR)');
          if (loai === 'bien-ban') await api('bb_sua', { id, trang_thai: 'Đã ký' }).catch(() => null);
          else await api('hs_xu_ly', { id, hd: 'nhan_don' }).catch(() => null);
          out.push('<div>✓ ' + esc(f.name) + ' → <a href="#/' + loai + '/' + encodeURIComponent(id) + '" data-dong>' + esc(id) + '</a></div>');
        } catch (err) { out.push('<div class="err">✗ ' + esc(f.name) + ' (' + esc(id) + '): ' + esc(err.message) + '</div>'); }
      }
      $('kq-qr').innerHTML = out.join('');
    };
  };
  // Cập nhật số từ bản giấy (ảnh chụp / PDF scan): đọc số, điền vào bảng biên bản đang mở; ô không chắc → viền đỏ, nhập tay
  Q.docThuBanKy = (r, tepId) => Q.capNhatTuGiay(r, tepId);
  Q.capNhatTuGiay = (r, tepId) => {
    const dc = r.bb.loai === 'DC';
    moHop('<h2>Cập nhật từ bản giấy – ' + esc(r.bb.id) + '</h2><p class="note">Hệ thống đọc số ' + (dc ? 'mượn, trả' : 'thực nhận, hoàn trả') + ' trên bản đã ký và <b>điền sẵn vào bảng</b>. Ô viền đỏ là chỗ mờ / không chắc – cần nhập tay. ' +
      'Kiểm tra rồi bấm "Lưu thay đổi" (có lưu vết). Chụp thẳng, đủ sáng, rõ cả tiêu đề cột sẽ đọc chính xác hơn.</p>' +
      (tepId ? '<p>Đọc từ tệp đã đính kèm.</p>' : '<label class="f"><span>Ảnh chụp hoặc file PDF bản đã ký</span><input type="file" id="sc-file" accept="image/*,.pdf"></label><label class="check"><input type="checkbox" id="sc-luu" checked> Lưu tệp này làm bản ký của biên bản</label>') +
      '<div id="sc-kq"></div><div class="modal-foot"><button class="btn o" data-dong>Đóng</button><button class="btn" id="sc-doc">Đọc bản giấy</button></div>');
    $('sc-doc').onclick = async (e) => {
      let blob, ten;
      if (tepId) { const f = await api('tep_tai', { id: tepId }), bin = atob(f.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); blob = new Blob([u8], { type: f.mime }); blob.name = f.ten; ten = f.ten; }
      else { blob = $('sc-file').files[0]; if (!blob) return toast('Chọn ảnh hoặc file PDF', true); ten = blob.name; }
      e.target.disabled = true;
      const tb = (t, p) => { if ($('sc-kq')) $('sc-kq').innerHTML = '<div class="loading" style="padding:20px 0"><div class="spin"></div></div><p class="note" style="text-align:center">' + esc(t) + (p ? ' ' + Math.round(p * 100) + '%' : '') + '</p>'; };
      const TEN_BUOC = { 'loading tesseract core': 'Đang tải bộ đọc chữ…', 'initializing tesseract': 'Khởi động bộ đọc…', 'loading language traineddata': 'Đang tải dữ liệu tiếng Việt…', 'initializing api': 'Khởi động…', 'recognizing text': 'Đang đọc số trên bản giấy…' };
      try {
        tb('Đang chuẩn bị ảnh…');
        if (!tepId && $('sc-luu').checked) await guiTep(r.bb.id, blob, 'Bản ký (cập nhật từ bản giấy)');
        const kq = await window.PTN_SCAN.doc(blob, r, (st, p) => tb(TEN_BUOC[st] || st, p));
        const moi = kq.de_xuat.filter(x => x.v !== null && !x.nghi), nghi = kq.de_xuat.filter(x => x.nghi);
        $('sc-kq').innerHTML = '<div class="card" style="margin-top:10px"><p>' + (kq.so_chu < 20 ? '<b class="err">Ảnh quá mờ hoặc không phải biên bản – hầu như không đọc được chữ.</b><br>' : '') +
          '<b>' + kq.khop + '</b> ô khớp với số trên web · <b style="color:var(--ok)">' + moi.length + '</b> ô sẽ điền mới · <b style="color:var(--bad)">' + nghi.length + '</b> ô cần kiểm tra · <b>' + kq.khong_thay.length + '</b> dòng không tìm thấy trên bản giấy' +
          '</p>' +
          (nghi.length || kq.khong_thay.length ? '<div style="max-height:200px;overflow:auto">' + nghi.map(x => '<div class="note">⚠ <b>' + esc(x.ten) + '</b>: ' + esc(x.ly_do.join('; ')) + (x.v !== null ? ' (đọc được ' + fmt(x.can) + ')' : '') + '</div>').join('') +
            kq.khong_thay.map(x => '<div class="note">✗ <b>' + esc(x.ten) + '</b>: không tìm thấy trên bản giấy – nhập tay</div>').join('') + '</div>' : '') + '</div>' +
          '<div class="modal-foot"><button class="btn o" data-dong>Bỏ qua</button><button class="btn" id="sc-dien"' + (moi.length + nghi.length + kq.khong_thay.length ? '' : ' disabled') + '>Điền vào bảng để kiểm tra</button></div>';
        $('sc-dien').onclick = () => { dongHop(); dienTuGiay(kq, ten); };
      } catch (err) { $('sc-kq').innerHTML = '<p class="err">Không đọc được: ' + esc(err.message) + '</p>'; e.target.disabled = false; }
    };
  };
  function dienTuGiay(kq, ten) {
    const o = (dong, k) => document.querySelector('.o-sua[data-d="' + dong + '"][data-k="' + k + '"]');
    document.querySelectorAll('.o-sua.nghi').forEach(i => { i.classList.remove('nghi'); i.removeAttribute('title'); });
    kq.de_xuat.forEach(x => {
      const i = o(x.dong, x.k); if (!i) return;
      if (x.v !== null) i.value = x.v;
      if (x.nghi) { i.classList.add('nghi'); i.title = x.ly_do.join('; '); }
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
    kq.khong_thay.forEach(x => { ['ban_giao', 'tra'].forEach(k => { const i = o(x.dong, k); if (i) { i.classList.add('nghi'); i.title = 'Không tìm thấy dòng trên bản giấy – nhập tay'; } }); });
    const n = document.querySelectorAll('.o-sua.nghi').length, ly = $('ly-do');
    if (ly) ly.value = 'Cập nhật từ bản giấy: ' + (ten || '');
    const bang = document.querySelector('.bb-sua'), tb = document.getElementById('scan-tb') || document.createElement('div');
    tb.id = 'scan-tb'; tb.className = 'scan-tb';
    tb.innerHTML = '📄 Đã điền số đọc từ bản giấy <b>' + esc(ten || '') + '</b>. ' + (n ? '<b style="color:var(--bad)">' + n + ' ô viền đỏ cần kiểm tra / nhập tay</b> (rê chuột vào ô để xem lý do). ' : 'Không có ô nghi ngờ. ') + 'Kiểm tra rồi bấm "Lưu thay đổi".';
    if (bang && !tb.parentNode) bang.closest('.card').insertBefore(tb, bang.closest('.tbl-wrap'));
    const dau = document.querySelector('.o-sua.nghi') || document.querySelector('.o-sua.da-sua'); if (dau) dau.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------------- Cài đặt – mã QR tổng (admin) ----------------
  async function manCaiDat() {
    if (!laAdmin()) { location.hash = '#/tong-quan'; return; }
    const nd = trang('Cài đặt – mã QR tổng');
    const cd = await api('cd_doc'), url = trangCongKhai(), urlTong = url + '?qr=TONG', logo = url + 'logo-mark.png', qr = await svgQR(urlTong, 4, logo);
    nd.innerHTML = '<div class="grid g2"><div class="card"><h2>Trang chủ công khai</h2><form id="f">' +
      o('hk_qr', 'Học kỳ áp dụng cho mã QR (danh sách lớp thực hành trên trang công khai)', { select: [['', 'Tự động theo ngày (khuyên dùng)' + (cd.hk_tu_dong ? ' – hiện là ' + cd.hk_tu_dong : '')]].concat((S.dm.hoc_ky || []).map(h => [h, h])), v: cd.hk_qr }) +
      '<p class="note" id="hk-qr-note" style="margin-top:-6px">Trang công khai đang dùng thời khóa biểu <b>' + esc(cd.hk_qr_dang || '—') + '</b>. Tự động: học kỳ có ngày bắt đầu – kết thúc chứa hôm nay (giữa hai kỳ: kỳ bắt đầu gần nhất). Chọn hẳn một học kỳ khi muốn chuyển sớm sang thời khóa biểu mới; chọn lại "Tự động" khi xong.</p>' +
      o('thong_bao', 'Thông báo trang chủ (để trống nếu không có)', { v: cd.thong_bao, area: 1 }) +
      o('le_phi_ngoai', 'Lệ phí SV ngoài đơn vị (Phụ lục 3)', { v: cd.le_phi_ngoai, ph: 'VD: 200.000 đ / tháng' }) + o('kho_tu_tru', 'Cấp phát theo biên bản tự trừ kho hóa chất', { select: ['Có', 'Không'], v: cd.kho_tu_tru }) +
      '<h2 style="margin-top:12px">Người ký trên biểu mẫu (in họ tên dưới chữ ký)</h2>' + o('ky_hieu_truong', 'Hiệu trưởng', { v: cd.ky_hieu_truong }) + o('ky_truong_khoa', 'Trưởng khoa', { v: cd.ky_truong_khoa }) + o('ky_nguoi_lap', 'Người lập biểu', { v: cd.ky_nguoi_lap }) +
      '<button class="btn">Lưu</button></form></div><div class="card"><h2>Mã QR tổng</h2><div class="qr-to">' + qr + '</div><p class="mono" style="word-break:break-all">' + esc(urlTong) + '</p>' +
      '<div class="btns"><button class="btn sm" id="b-poster">In poster QR tổng (A4)</button><a class="btn o sm" href="' + esc(url) + (Q.DEMO ? '?demo=1&' : '?') + 'qr=TONG" target="_blank" rel="noopener">Mở trang công khai</a></div>' +
      '<p class="note">Chỉ dùng mã QR tổng (có logo IUH): dán tại các phòng; quét → nhập thông tin một lần → dùng đủ các biểu mẫu. Mã QR riêng QR1 – QR8 đã bỏ.</p></div></div>' +
      '<div class="card"><h2>Xuất toàn bộ dữ liệu (sao lưu)</h2><p class="note">Một file Excel, mỗi bảng dữ liệu một trang tính: cán bộ, phòng, tủ, thiết bị, lịch sử thiết bị, học kỳ, vật tư, định mức, lớp TH, biên bản, dòng biên bản, cấp phát, đơn QR1 – QR8, hồ sơ đề tài, kho, dự trù, sổ theo dõi, nhật ký. Không gồm mật khẩu, khóa máy và phiên đăng nhập.</p>' +
      '<button class="btn sm" id="b-sao-luu">⇩ Tải toàn bộ dữ liệu (Excel)</button></div>' +
      '<div class="card"><h2>Làm mới dữ liệu</h2><p class="note">Hệ thống giữ tạm dữ liệu 10 phút để tải nhanh. Sau khi <b>sửa tay trực tiếp trong Google Sheet CSDL</b>, bấm nút này để mọi máy thấy ngay (thao tác trên web luôn cập nhật tức thì).</p><button class="btn o sm" id="b-lam-moi">↻ Làm mới dữ liệu</button></div>' +
      '<div class="card"><h2>Báo cáo tháng tự động</h2><p class="note">Trong trình soạn thảo Apps Script, chạy hàm <span class="mono">caiLichBaoCao</span> một lần (cần cấp quyền) → ngày 1 hằng tháng lúc 6 giờ hệ thống tự lưu báo cáo tháng trước (PDF + CSV mở bằng Excel) vào Drive: 05 HE THONG WEB PTN / BAO CAO THANG / NAM HOC ….</p></div>';
    $('f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); await chay(e.submitter, () => api('cd_luu', v)); toast('Đã lưu');
      Object.assign(window.PTN_KY, { hieu_truong: v.ky_hieu_truong, truong_khoa: v.ky_truong_khoa, nguoi_lap: v.ky_nguoi_lap });
      const cd2 = await api('cd_doc'); $('hk-qr-note').querySelector('b').textContent = cd2.hk_qr_dang || '—'; };
    const poster = async () => xem('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Poster QR tong</title><style>@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;text-align:center;color:#1F3E8C}h1{font-size:30px;margin:8px 0}h2{font-size:20px;color:#000;font-weight:normal}' +
      '.qr svg{width:120mm;height:120mm}ol{text-align:left;font-size:15px;color:#000;max-width:150mm;margin:10px auto}</style></head><body><div style="font-size:14px">ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH<br><b>KHOA KHOA HỌC SỨC KHỎE</b></div>' +
      '<h1>PHÒNG THÍ NGHIỆM – QUÉT MÃ ĐỂ ĐĂNG KÝ</h1><h2>Mượn phòng, thiết bị, dụng cụ · Nhật ký sử dụng (QR5) · Tủ · Hóa chất bổ sung · Hồ sơ KLTN – NCKH</h2><div class="qr">' + await svgQR(urlTong, 8, logo) + '</div>' +
      '<ol><li>Quét mã bằng camera điện thoại, nhập thông tin cá nhân một lần.</li><li>Chọn biểu mẫu QR1 – QR8 cần đăng ký.</li><li><b>Bắt buộc quét QR5 trước khi sử dụng thiết bị</b>; dùng xong bấm "Kết thúc sử dụng".</li><li>Theo dõi trạng thái ở "Đơn của tôi".</li></ol><p style="font-size:12px;color:#555">' + esc(urlTong) + '</p></body></html>');
    $('b-poster').onclick = poster;
    $('b-sao-luu').onclick = (e) => chay(e.target, xuatTatCa);
    $('b-lam-moi').onclick = async (e) => { await chay(e.target, () => api('cd_lam_moi')); toast('Đã làm mới – dữ liệu đọc lại từ Google Sheet'); };
  }

  // ---------------- Biên bản bàn giao: 3 mục riêng ----------------
  const NHOM_BB = {
    hc: { ten: 'BBBG Hóa chất – lớp thực hành', ngan: 'Hóa chất – lớp TH', loc: b => b.loai === 'HC' },
    dc: { ten: 'BBBG Dụng cụ – lớp thực hành', ngan: 'Dụng cụ – lớp TH', loc: b => b.loai === 'DC' && b.nhanh !== 'KLTN – NCKH' },
    kltn: { ten: 'BBBG Dụng cụ – Đồ án, KLTN, NCKH', ngan: 'Dụng cụ – Đồ án, KLTN, NCKH', loc: b => b.nhanh === 'KLTN – NCKH' }
  };
  const nhomCuaBB = (b) => b.nhanh === 'KLTN – NCKH' ? 'kltn' : b.loai === 'HC' ? 'hc' : 'dc';
  const MAU_BB = { 'Đã tạo': 't-gray', 'Đang soạn': 't-warn', 'Đã giao': 't-info', 'Đã ký': 't-ok', 'Đã quyết toán': 't-ok' };
  const TEN_CP = { ban_giao: 'Bàn giao', bo_sung: 'Bổ sung / mượn thêm', tra: 'Trả', sua_ke_hoach: 'Sửa SL dự trù / đăng ký', sua_ban_giao: 'Sửa bàn giao', sua_bo_sung: 'Sửa bổ sung', sua_tra: 'Sửa trả', sua_ghi_chu: 'Sửa ghi chú', doi_ten: 'Đổi tên / quy cách' };
  async function anhQR(text) { try { const QR = await napQR(), q = QR(0, 'M'); q.addData(text); q.make(); return { dataUrl: q.createDataURL(4, 1) }; } catch (e) { return null; } }
  async function moInBB(dsId) {
    const kq = await bbTheoMau({ ids: dsId }, { mau: true }, dsId.length === 1 ? 'BBBG ' + dsId[0] : 'BBBG ' + dsId.length + ' bien ban ' + homNay());
    window.PTN_IN.xemTruoc(kq);
  }
  // Biên bản theo mẫu (mỗi biên bản một trang tính, mã QR góc phải trên) và / hoặc các bảng số liệu: Tổng hợp · Chi tiết từng dòng · Tổng theo vật tư · Lịch sử cấp phát
  const LOAI_BB = (b) => NHOM_BB[nhomCuaBB(b)].ngan;
  async function bbTheoMau(loc, chon, tenTep) {
    const r = await api('bb_xuat', loc), IN = window.PTN_IN, r3 = (n) => Math.round((+n || 0) * 1000) / 1000;
    if (!r.bb.length) throw new Error('Không có biên bản để xuất');
    const bbTheoId = {}; r.bb.forEach(b => { bbTheoId[b.id] = b; });
    const dongTheoId = {}; r.dong.forEach(d => { dongTheoId[d.id] = d; });
    const thucDung = (d) => r3((+d.ban_giao || 0) + (+d.bo_sung || 0) - (+d.tra || 0));
    const bb = r.bb.slice().sort((a, b) => a.hk.localeCompare(b.hk) || LOAI_BB(a).localeCompare(LOAI_BB(b), 'vi') || a.ten_mon.localeCompare(b.ten_mon, 'vi') || a.id.localeCompare(b.id));
    const vungIn = loc.ids ? bb.length + ' biên bản đã chọn' : loc.hk ? 'học kỳ ' + loc.hk : 'mọi học kỳ', phu = 'Khoa Khoa học Sức khỏe – ' + vungIn + ', lập ngày ' + ngayVN(homNay()), lap = (window.PTN_KY || {}).nguoi_lap || S.toi.nguoi.ten;
    const S1 = IN.bieuMau({ ten: 'Tổng hợp', tieuDe: 'TỔNG HỢP BIÊN BẢN BÀN GIAO VẬT TƯ – HÓA CHẤT – DỤNG CỤ', phuDe: phu, nguoiLap: lap,
      cot: ['STT', 'Số biên bản', 'Loại', 'Môn / đề tài', 'Lớp / mã hồ sơ', 'GVHD', 'Phòng', 'Thời gian', { ten: 'Sĩ số', so: 1 }, { ten: 'Số dòng', so: 1 }, { ten: 'Dòng bổ sung', so: 1 }, { ten: 'Dòng nợ', so: 1 }, 'Trạng thái'],
      dong: bb.map((b, i) => [i + 1, b.id, LOAI_BB(b), b.ten_mon, b.lop, b.gv, b.phong, (b.thoi_gian || '').split(' → ').map(ngayVN).join(' → '), b.si_so, b.so_dong, b.bo_sung, b.no, b.trang_thai]) });
    const thuTu = {}; bb.forEach((b, i) => { thuTu[b.id] = i; });
    const dong = r.dong.slice().sort((a, b) => thuTu[a.bb] - thuTu[b.bb] || (+a.stt || 0) - (+b.stt || 0));
    const dongCT = []; let bbTruoc = '';
    dong.forEach(d => { const b = bbTheoId[d.bb]; if (d.bb !== bbTruoc) { bbTruoc = d.bb; dongCT.push({ nhom: b.id + ' – ' + b.ten_mon + ' – ' + b.lop + ' (' + b.trang_thai + ')' }); }
      dongCT.push([d.stt, d.ten + (d.canh_bao ? ' (*)' : ''), d.ma_vt || d.nsx, d.dvt, d.ke_hoach, d.ban_giao, d.bo_sung, d.tra, thucDung(d), d.ghi_chu]); });
    const S2 = IN.bieuMau({ ten: 'Chi tiết từng dòng', tieuDe: 'CHI TIẾT VẬT TƯ – HÓA CHẤT – DỤNG CỤ THEO BIÊN BẢN', phuDe: phu, nguoiLap: lap, ghiChu: '(*) Ngoài định mức. Cột "Thực dùng / còn nợ" = bàn giao + bổ sung − trả (hóa chất: thực dùng; dụng cụ: còn nợ).',
      cot: ['STT', 'Tên – quy cách', 'Mã VT / NSX', 'ĐVT', { ten: 'Dự trù / đăng ký', so: 1 }, { ten: 'Bàn giao', so: 1 }, { ten: 'Bổ sung', so: 1 }, { ten: 'Trả', so: 1 }, { ten: 'Thực dùng / còn nợ', so: 1 }, 'Ghi chú'], dong: dongCT });
    const gop = {};
    dong.forEach(d => { const b = bbTheoId[d.bb], k = [b.loai, d.ma_vt || boDau(d.ten), d.dvt].join('|');
      const g = gop[k] = gop[k] || { loai: b.loai === 'HC' ? 'Hóa chất – vật tư' : 'Dụng cụ', ma_vt: d.ma_vt, ten: d.ten, nsx: d.nsx, dvt: d.dvt, bb: {}, kh: 0, bg: 0, bs: 0, tra: 0 };
      g.bb[b.id] = 1; g.kh += +d.ke_hoach || 0; g.bg += +d.ban_giao || 0; g.bs += +d.bo_sung || 0; g.tra += +d.tra || 0; });
    const dongVT = []; let loaiTruoc = '';
    Object.keys(gop).map(k => gop[k]).sort((a, b) => a.loai.localeCompare(b.loai, 'vi') || a.ten.localeCompare(b.ten, 'vi')).forEach(g => {
      if (g.loai !== loaiTruoc) { loaiTruoc = g.loai; dongVT.push({ nhom: g.loai }); }
      dongVT.push([g.ma_vt, g.ten, g.nsx, g.dvt, Object.keys(g.bb).length, r3(g.kh), r3(g.bg), r3(g.bs), r3(g.tra), r3(g.bg + g.bs - g.tra)]); });
    const S3 = IN.bieuMau({ ten: 'Tổng theo vật tư', tieuDe: 'TỔNG HỢP VẬT TƯ – HÓA CHẤT – DỤNG CỤ ĐÃ BÀN GIAO', phuDe: phu, nguoiLap: lap,
      cot: ['Mã VT', 'Tên – quy cách', 'NSX', 'ĐVT', { ten: 'Số biên bản', so: 1 }, { ten: 'Dự trù / đăng ký', so: 1 }, { ten: 'Bàn giao', so: 1 }, { ten: 'Bổ sung', so: 1 }, { ten: 'Trả', so: 1 }, { ten: 'Thực dùng / còn nợ', so: 1 }], dong: dongVT });
    const S4 = IN.bieuMau({ ten: 'Lịch sử cấp phát', tieuDe: 'SỔ THEO DÕI CẤP PHÁT – HOÀN TRẢ THEO BIÊN BẢN', phuDe: phu, nguoiLap: lap,
      cot: ['Ngày', 'Số biên bản', 'Môn / đề tài', 'Tên – quy cách', 'ĐVT', 'Nội dung', { ten: 'Số lượng', so: 1 }, 'Người nhận', 'Ghi chú', 'Người ghi'],
      dong: r.cap_phat.slice().sort((a, b) => String(a.tao).localeCompare(String(b.tao))).map(c => { const b = bbTheoId[c.bb] || {}, d = dongTheoId[c.dong] || {};
        return [ngayVN(c.ngay), c.bb, b.ten_mon, d.ten, d.dvt, TEN_CP[c.loai] || c.loai, c.sl, c.nguoi_nhan, c.ghi_chu, c.nguoi]; }) });
    const trangTinh = [];
    if (chon.mau) for (const b of bb) {
      const hs = b.nhanh === 'KLTN – NCKH' ? await api('hs_ct', { id: b.lop }).catch(() => null) : null;
      const t = window.PTN_MAU.bienBan({ bb: b, dong: dong.filter(d => d.bb === b.id), cap_phat: r.cap_phat.filter(c => c.bb === b.id), tep: r.tep.filter(f => f.lien_ket === b.id) }, await anhQR(lienKet('bien-ban/' + b.id)), hs).trang[0];
      t.ten = b.id.slice(0, 31); trangTinh.push(t);
    }
    // bộ dụng cụ thứ 2, 3… giao thêm cho lớp (biên bản dụng cụ lớp thực hành)
    if ((chon.bo || []).length) for (const b of bb.filter(x => x.loai === 'DC' && x.nhanh !== 'KLTN – NCKH')) {
      const qr = await anhQR(lienKet('bien-ban/' + b.id)), r1 = { bb: b, dong: dong.filter(d => d.bb === b.id), cap_phat: [], tep: [] };
      chon.bo.forEach(k => trangTinh.push(window.PTN_MAU.bienBanDC(r1, qr, null, k)));
    }
    if (chon.soLieu) trangTinh.push(S1, S2, S3, S4);
    return { ten: tenTep, trang: trangTinh, so_bb: bb.length };
  }
  function hopXuatBB(hk, dangHien, daChon) {
    const lc = [['chon', 'Các biên bản đã chọn (' + daChon.length + ')', daChon.length], ['hien', 'Các biên bản đang hiển thị (' + dangHien.length + ')', dangHien.length],
      ['hk', 'Toàn bộ biên bản học kỳ ' + hk + ' (cả 3 loại)', hk], ['tat_ca', 'Toàn bộ biên bản mọi học kỳ', 1]].filter(x => x[2]);
    moHop('<h2>In / tải biên bản bàn giao</h2><form id="f"><div class="f"><span>Phạm vi</span>' + lc.map((x, i) => '<label class="check"><input type="radio" name="pv" value="' + x[0] + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(x[1]) + '</label>').join('') + '</div>' +
      '<div class="f"><span>Nội dung</span><label class="check"><input type="checkbox" name="mau" checked> Biên bản theo mẫu (mỗi biên bản một trang, mã QR góc phải trên)</label>' +
      '<label class="check"><input type="checkbox" name="so_lieu"> Bảng số liệu tổng hợp (Tổng hợp · Chi tiết từng dòng · Tổng theo vật tư · Lịch sử cấp phát)</label></div>' +
      '<p class="note">"Xem trước – in" mở bản khổ A4 để in thẳng từ web (hoặc chọn "Lưu thành PDF" trong hộp in); trong bản xem trước cũng có nút Tải Excel.</p>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button type="button" class="btn o" id="b-x-excel">Tải Excel</button><button class="btn">Xem trước – in</button></div></form>');
    const lam = async (nut, xem) => {
      const f = $('f'), pv = f.querySelector('[name=pv]:checked').value, chon = { mau: f.querySelector('[name=mau]').checked, soLieu: f.querySelector('[name=so_lieu]').checked };
      if (!chon.mau && !chon.soLieu) return toast('Chọn ít nhất một nội dung', true);
      const loc = pv === 'chon' ? { ids: daChon } : pv === 'hien' ? { ids: dangHien } : pv === 'hk' ? { hk } : {};
      const ten = 'BBBG ' + (pv === 'hk' ? hk : pv === 'tat_ca' ? 'tat ca hoc ky' : (pv === 'chon' ? daChon : dangHien).length + ' bien ban') + ' ' + homNay();
      await chay(nut, async () => { const kq = await bbTheoMau(loc, chon, ten); dongHop(); if (xem) window.PTN_IN.xemTruoc(kq); else { await window.PTN_IN.taiExcel(kq); toast('Đã tải ' + kq.so_bb + ' biên bản'); } });
    };
    $('f').onsubmit = (e) => { e.preventDefault(); lam(e.submitter, true); };
    $('b-x-excel').onclick = (e) => lam(e.target, false);
  }
  const gvNgan = (gv) => { const l = String(gv || '').split(/\s*,\s*/).filter(Boolean); return esc(l[0] || '') + (l.length > 1 ? ' <span class="note">+' + (l.length - 1) + '</span>' : ''); };
  async function manBB(p) {
    if (p[1] && !NHOM_BB[p[1]]) return manBBct(decodeURIComponent(p[1]));
    const nhom = p[1] || 'hc', N = NHOM_BB[nhom], kltn = nhom === 'kltn';
    const nd = trang('Biên bản bàn giao', '<button class="btn o sm" id="b-tu-nhan">Tải bản ký (tự nhận qua mã QR)</button>' +
      (kltn ? '' : '<button class="btn sm" id="b-tao">+ Tạo ' + esc(N.ten.replace('BBBG', 'biên bản').toLowerCase()) + '</button>'));
    $('b-xuat-trang').remove(); // biên bản in / tải theo mẫu bằng nút riêng
    const hk = Q.S.hk || (S.dm.hoc_ky || [])[0] || '';
    const tatCa = await api('bb_ds', { hk: '' }), cuaHK = tatCa.filter(b => kltn || b.hk === hk);
    const dem = (k) => tatCa.filter(b => NHOM_BB[k].loc(b) && (k === 'kltn' || b.hk === hk)).length;
    const ds = cuaHK.filter(N.loc).sort((a, b) => a.ten_mon.localeCompare(b.ten_mon, 'vi') || a.id.localeCompare(b.id));
    nd.innerHTML = '<div class="bb-nhom">' + Object.keys(NHOM_BB).map(k => '<a class="bb-the' + (k === nhom ? ' on' : '') + '" href="#/bien-ban/' + k + '"><span class="ico">' + Q.icon(k === 'hc' ? 'hoa-chat' : k === 'dc' ? 'kho' : 'de-tai') + '</span><b>' + esc(NHOM_BB[k].ten) + '</b><span class="note">' + dem(k) + ' biên bản' + (k === 'kltn' ? ' (mọi học kỳ)' : ' – ' + esc(hk)) + '</span></a>').join('') + '</div>' +
      (kltn ? '' : '<p class="note">Danh sách dòng và số dự trù lấy từ <b>dữ liệu gốc</b>: ' + (nhom === 'hc' ? '<a href="#/hoa-chat/du-tru-mon">Hóa chất – vật tư › Dự trù hóa chất ' + esc(hk) + '</a>' : '<a href="#/hoa-chat/dung-cu">Hóa chất – vật tư › Dụng cụ các môn</a>') +
        ' (tải file / sửa ở đó, biên bản tự cập nhật). Ở đây chọn môn theo lịch học kỳ để in / tải và ghi số bàn giao – hoàn trả.</p>') +
      '<div class="tools">' + (kltn ? '' : '<b>Học kỳ</b> <select id="f-hk">' + (S.dm.hoc_ky || []).map(h => '<option' + (h === hk ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select>') +
      '<input type="search" id="q" placeholder="Tìm ' + (kltn ? 'đề tài, mã hồ sơ, GVHD' : 'môn, lớp, GV, phòng') + '…"><select id="f-tt"><option value="">Mọi trạng thái</option>' + S.dm.trang_thai_bb.map(t => '<option>' + esc(t) + '</option>').join('') + '</select>' +
      '<label class="check" style="margin:0"><input type="checkbox" id="f-cb"> Có ⚠ / bổ sung / nợ</label><button class="btn sm" id="b-xuat-bb">🖨 In / tải biên bản</button></div><div id="kq"></div>';
    let dangHien = [];
    const ve = () => {
      const q = boDau($('q').value), tt = $('f-tt').value, cb = $('f-cb').checked;
      const l = ds.filter(b => (!q || boDau([b.id, b.ten_mon, b.lop, b.gv, b.phong].join(' ')).indexOf(q) >= 0) && (!tt || b.trang_thai === tt) && (!cb || b.canh_bao || b.bo_sung || b.no));
      dangHien = l.map(b => b.id);
      $('kq').innerHTML = !l.length ? '<div class="card empty">' + (ds.length ? 'Không có biên bản phù hợp.' : kltn ? 'Chưa có. Biên bản dụng cụ của đồ án, KLTN, NCKH được tạo khi duyệt hồ sơ đề tài (QR7).' : 'Học kỳ ' + esc(hk) + ' chưa có. Bấm "+ Tạo" – hệ thống tạo cho mọi môn có thời khóa biểu và định mức.') + '</div>'
        : '<div class="tbl-wrap"><table class="bb-bang"><thead><tr><th><input type="checkbox" id="chon-het" title="Chọn tất cả"></th><th>Số biên bản</th><th>' + (kltn ? 'Đề tài' : 'Môn thực hành') + '</th><th>' + (kltn ? 'Mã hồ sơ' : 'Lớp') + '</th><th>GVHD</th><th>Phòng</th><th>Thời gian</th>' +
          '<th class="num">' + (kltn ? 'SV' : 'SV / ca') + '</th><th class="num">Dòng</th><th>Theo dõi</th><th>Trạng thái</th><th>Bản ký</th></tr></thead><tbody>' +
          l.map(b => '<tr class="click" data-id="' + esc(b.id) + '"><td><input type="checkbox" data-chon="' + esc(b.id) + '"></td><td class="mono" style="white-space:nowrap">' + esc(b.id) + '</td><td><b>' + esc(b.ten_mon) + '</b></td><td>' + esc(b.lop) + '</td><td title="' + esc(b.gv) + '">' + gvNgan(b.gv) + '</td><td>' + esc(b.phong) + '</td>' +
            '<td style="white-space:nowrap">' + esc((b.thoi_gian || '').split(' → ').map(ngayVN).join(' → ')) + '</td><td class="num">' + esc(b.si_so) + (kltn ? '' : ' / ' + esc(b.so_nhom)) + '</td><td class="num">' + b.so_dong + '</td><td>' +
            [b.bo_sung ? '<span class="tag t-info">+' + b.bo_sung + ' bổ sung</span>' : '', b.no ? '<span class="tag t-bad">' + b.no + ' dòng nợ</span>' : '', b.canh_bao ? '<span class="tag t-warn">⚠ ' + b.canh_bao + '</span>' : '', b.tu ? '<span class="tag t-gray" title="' + esc(b.tu_giao) + '">🗄 ' + b.tu + ' tủ</span>' : ''].join(' ') +
            '</td><td><span class="tag ' + (MAU_BB[b.trang_thai] || 't-gray') + '">' + esc(b.trang_thai) + '</span></td><td>' + (b.ban_ky ? '📎 ' + b.ban_ky : '') + '</td></tr>').join('') + '</tbody></table></div><p class="note">' + l.length + ' / ' + ds.length + ' biên bản · bấm một dòng để mở và nhập trực tiếp số bàn giao, bổ sung, trả, ghi chú.</p>';
      Q.ganDieuHuong(l.map(b => '#/bien-ban/' + encodeURIComponent(b.id)), 'biên bản');
      $('kq').querySelectorAll('tr[data-id]').forEach(tr => { tr.onclick = (e) => { if (e.target.closest('input')) return; location.hash = '#/bien-ban/' + encodeURIComponent(tr.dataset.id); }; });
      const capNhat = () => { const n = $('kq').querySelectorAll('[data-chon]:checked').length; $('b-xuat-bb').textContent = '🖨 In / tải biên bản' + (n ? ' (' + n + ' đã chọn)' : ''); };
      $('kq').querySelectorAll('[data-chon]').forEach(c => { c.onchange = capNhat; });
      if ($('chon-het')) $('chon-het').onchange = (e) => { $('kq').querySelectorAll('[data-chon]').forEach(c => { c.checked = e.target.checked; }); capNhat(); };
    };
    ['q', 'f-tt', 'f-cb'].forEach(id => { $(id).oninput = ve; $(id).onchange = ve; }); ve();
    if ($('f-hk')) $('f-hk').onchange = (e) => { Q.S.hk = e.target.value; dieuHuong(); };
    $('b-tu-nhan').onclick = () => Q.hopTuNhanBanKy();
    $('b-xuat-bb').onclick = () => hopXuatBB(hk, dangHien, [...$('kq').querySelectorAll('[data-chon]:checked')].map(c => c.dataset.chon));
    if ($('b-tao')) $('b-tao').onclick = async (e) => {
      const loai = nhom === 'hc' ? 'HC' : 'DC', r = await chay(e.target, () => api('bb_tao', { hk, loai }));
      moHop('<h2>Tạo ' + esc(N.ten) + ' – ' + esc(hk) + '</h2><p><b>Đã tạo ' + r.tao.length + ' biên bản.</b></p>' + (r.bo_qua.length ? '<p>Bỏ qua ' + r.bo_qua.length + ':</p><ul class="note">' + r.bo_qua.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '<div class="modal-foot"><button class="btn" data-dong>Đóng</button></div>');
      dieuHuong();
    };
  }
  async function manBBct(id) {
    const r = await api('bb_ct', { id }), b = r.bb, nhom = nhomCuaBB(b), N = NHOM_BB[nhom], dc = b.loai === 'DC', kltn = nhom === 'kltn';
    const nd = trang(esc(b.ten_mon), '', '<a href="#/bien-ban/' + nhom + '">' + esc(N.ten) + '</a> ›');
    $('b-xuat-trang').remove();
    $('main').querySelector('h1').innerHTML = esc(b.ten_mon) + ' <span class="tag ' + (MAU_BB[b.trang_thai] || 't-gray') + '">' + esc(b.trang_thai) + '</span>';
    const suaDK = kltn, so = (v) => v === '' || v == null ? '' : Math.round(+v * 1000) / 1000;
    const no = (d) => Math.round(((+d.ban_giao || 0) + (+d.bo_sung || 0) - (+d.tra || 0)) * 1000) / 1000;
    const o2 = (d, k, w) => '<input class="o-sua" type="' + (k === 'ghi_chu' ? 'text' : 'number') + '"' + (k === 'ghi_chu' ? '' : ' step="any" min="0" inputmode="decimal"') + ' data-d="' + esc(d.id) + '" data-k="' + k + '" value="' + esc(k === 'ghi_chu' ? d[k] : so(d[k])) + '" data-goc="' + esc(k === 'ghi_chu' ? d[k] : so(d[k])) + '" style="width:' + w + '">';
    let h = '<div class="btns" style="margin-bottom:12px"><button class="btn sm" id="b-in">🖨 Xem trước – in / tải Excel</button><button class="btn sm" id="b-giay">⇪ Cập nhật từ bản giấy</button><button class="btn o sm" id="b-ky">Đính kèm bản ký</button>' +
      '<button class="btn o sm" id="b-dien">Điền bàn giao = ' + (kltn ? 'SL đăng ký' : 'dự trù') + '</button>' + (kltn ? '<button class="btn o sm" id="b-them">+ Thêm dòng</button>' : '<a class="btn o sm" href="' + (dc ? '#/hoa-chat/mon/' + encodeURIComponent(b.mon) : '#/hoa-chat/du-tru-mon') + '" title="Danh sách dòng và số dự trù sửa ở dữ liệu gốc – biên bản tự cập nhật">✎ Sửa danh sách gốc</a>') + (dc && !kltn ? '<button class="btn o sm" id="b-in-bo" title="Lớp nhận thêm bộ dụng cụ thứ 2, 3…">🖨 Xuất bộ 2, 3…</button>' : '') + '<button class="btn o sm" id="b-sua-bb">Sửa thông tin</button>' +
      '<select id="f-tt">' + S.dm.trang_thai_bb.map(t => '<option' + (t === b.trang_thai ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select><button class="btn o sm" id="b-tt">Đổi trạng thái</button>' +
      (laAdmin() ? '<button class="btn red sm" id="b-xoa">Xóa</button>' : '') + '</div>';
    h += '<div class="grid g2"><div class="card"><dl class="kv"><dt>Số biên bản</dt><dd class="mono">' + esc(b.id) + '</dd><dt>Loại</dt><dd>' + esc(N.ten) + '</dd><dt>Học kỳ</dt><dd>' + esc(b.hk) + '</dd>' +
      (kltn ? '<dt>Hồ sơ đề tài</dt><dd><a href="#/de-tai/' + esc(b.lop) + '">' + esc(b.lop) + '</a></dd>' : '<dt>Môn</dt><dd>' + (coQuyen('hoa-chat', 'xem') && b.mon ? '<a href="#/hoa-chat/mon/' + esc(b.mon) + '">' + esc(b.ten_mon) + '</a>' : esc(b.ten_mon)) + '</dd><dt>Lớp</dt><dd>' + esc(b.lop) + '</dd>') +
      '<dt>' + (kltn ? 'Số SV' : 'Tổng sĩ số') + '</dt><dd>' + esc(b.si_so) + (kltn ? '' : ' SV · ' + esc(b.so_nhom) + ' ca/nhóm') + '</dd><dt>GVHD</dt><dd>' + esc(b.gv) + '</dd><dt>Phòng</dt><dd>' + esc(b.phong) + '</dd><dt>Thời gian</dt><dd>' + esc((b.thoi_gian || '').split(' → ').map(ngayVN).join(' → ')) + '</dd>' +
      (b.ghi_chu ? '<dt>Ghi chú</dt><dd>' + esc(b.ghi_chu) + '</dd>' : '') + '</dl></div>' +
      '<div class="card"><h2>Bản ký & tệp (' + r.tep.length + ')</h2>' + (r.tep.length ? '<ul class="files">' + r.tep.map(f => '<li><span>📄 ' + esc(f.ten) + '<br><span class="note">' + esc(ngayVN(f.tao) + ' · ' + f.nguoi) + '</span></span><span class="btns">' + (/^image\/|pdf/.test(f.mime) ? '<button class="btn o sm" data-doc="' + esc(f.id) + '">Cập nhật số từ tệp này</button>' : '') + '<button class="btn o sm" data-tai="' + esc(f.id) + '">Tải về</button></span></li>').join('') + '</ul>' : '<div class="note">Chưa có. Sau khi ký, chụp/scan biên bản và bấm "Đính kèm bản ký".</div>') +
      '<h2 style="margin-top:14px">Lịch sử cấp phát – chỉnh sửa (' + r.cap_phat.length + ')</h2>' + (r.cap_phat.length ? '<div style="max-height:240px;overflow:auto">' + r.cap_phat.map(c => { const d = r.dong.find(x => x.id === c.dong) || {};
        return '<div class="note" style="padding:2px 0"><b>' + esc(TEN_CP[c.loai] || c.loai) + '</b> · ' + esc(d.ten || '') + (c.sl !== '' && !/^sua_/.test(c.loai) ? ' · ' + fmt(c.sl) : '') + (c.ghi_chu ? ' · ' + esc(c.ghi_chu) : '') + (c.nguoi_nhan ? ' · ' + esc(c.nguoi_nhan) : '') + '<br>' + esc(ngayVN(c.tao) + ' · ' + c.nguoi + ' · ' + c.nguon) + '</div>'; }).join('') + '</div>' : '<div class="note">Chưa có.</div>') + '</div></div>';
    // tủ giao kèm biên bản (cất hóa chất / dụng cụ) – xong biên bản thì nhắc thu
    const xlBB = coQuyen('bien-ban', 'xu_ly'), hanTu = (b.thoi_gian || '').split(' → ').pop();
    h += '<div class="card" id="the-tu"' + (r.xong && r.tu.length ? ' style="border-color:#E8C77A;background:#FFFBEF"' : '') + '><div class="btns" style="justify-content:space-between"><h2 style="margin:0">Tủ giao kèm (' + r.tu.length + ')</h2>' +
      (xlBB ? '<span class="btns">' + (r.tu.length ? '<button class="btn o sm" id="b-thu-tu">Thu tủ</button>' : '') + '<button class="btn sm" id="b-giao-tu">+ Giao tủ</button></span>' : '') + '</div>' +
      (r.xong && r.tu.length ? '<p>⚠ Biên bản đã xong (' + esc(b.trang_thai === 'Đã quyết toán' ? 'đã quyết toán' : 'hồ sơ đề tài đã đóng') + ') – còn <b>' + r.tu.length + '</b> tủ chưa thu. Kiểm tra tủ rồi bấm <b>Thu tủ</b>.</p>' : '') +
      (r.tu.length ? '<div class="tbl-wrap"><table><thead><tr><th>Phòng</th><th>Tủ</th><th>Công dụng</th><th>Người sử dụng</th><th>Từ ngày</th><th>Hạn trả</th></tr></thead><tbody>' +
        r.tu.map(t => '<tr><td><a href="#/phong/' + esc(t.phong) + '">' + esc(t.phong) + '</a></td><td><b>' + esc(t.so) + '</b></td><td>' + esc(t.cong_dung) + '</td><td>' + esc(t.nguoi) + '</td><td>' + ngayVN(t.tu_ngay) + '</td><td>' + (t.han ? hanTag(t.han) : '') + '</td></tr>').join('') + '</tbody></table></div>'
        : '<p class="note">Chưa giao tủ. Bấm "+ Giao tủ" để giao tủ trống trong phòng cho lớp / nhóm cất hóa chất, dụng cụ; tủ được in vào biên bản và hiện ở Đơn của tôi của GV, SV.</p>') + '</div>';
    h += '<div class="card"><div class="btns" style="justify-content:space-between"><h2 style="margin:0">Danh mục ' + (dc ? 'dụng cụ' : 'vật tư – hóa chất') + ' (' + r.dong.length + ')</h2><span class="note">Nhập trực tiếp vào ô trắng rồi bấm "Lưu thay đổi". Mọi thay đổi được lưu vết.</span></div>' +
      '<div class="tbl-wrap"><table class="bb-sua"><thead><tr><th>STT</th><th>' + (dc ? 'Tên dụng cụ' : 'Tên nguyên liệu – quy cách') + '</th><th>' + (dc ? 'NSX' : 'Mã VT') + '</th><th>ĐVT</th>' + (kltn ? '' : '<th class="num">' + (dc ? 'ĐM/1 bộ' : 'ĐM 1SV') + '</th>') +
      '<th class="num">' + (kltn ? 'SL đăng ký' : 'Dự trù') + '</th><th>' + (dc ? 'Mượn (bàn giao)' : 'Bàn giao (thực nhận)') + '</th><th>' + (dc ? 'Mượn thêm' : 'Bổ sung') + '</th><th>' + (dc ? 'Trả' : 'Hoàn trả') + '</th>' + (dc ? '<th class="num">Còn nợ</th>' : '') + '<th>Ghi chú</th></tr></thead><tbody>';
    let nhomDong = '';
    r.dong.forEach(d => {
      if (d.nhom && d.nhom !== nhomDong && r.dong.some(x => x.nhom !== d.nhom)) { nhomDong = d.nhom; h += '<tr><td colspan="' + (kltn ? 10 : 11) + '" class="nhom-dong">' + esc(d.nhom) + '</td></tr>'; }
      h += '<tr data-dong-id="' + esc(d.id) + '"' + (d.canh_bao ? ' class="canh-bao"' : '') + '><td>' + esc(d.stt) + '</td><td>' + esc(d.ten) + (dc && kltn ? nutDoiTen(d.id) : '') + (d.kiem_soat ? ' <span class="tag t-bad">kiểm soát</span>' : '') + (d.canh_bao ? '<div><span class="tag t-warn">⚠ ' + esc(d.canh_bao) + '</span> <span class="note">' + esc(d.nguon) + '</span></div>' : '') + '</td>' +
        '<td class="mono">' + esc(dc ? d.nsx : d.ma_vt || '') + '</td><td>' + esc(d.dvt) + '</td>' + (kltn ? '' : '<td class="num">' + fmt(d.dm) + '</td>') +
        '<td class="num">' + (suaDK ? o2(d, 'ke_hoach', '78px') : fmt(d.ke_hoach)) + '</td><td>' + o2(d, 'ban_giao', '88px') + '</td><td>' + o2(d, 'bo_sung', '80px') + '</td><td>' + o2(d, 'tra', '76px') + '</td>' +
        (dc ? '<td class="num">' + (no(d) > 0 ? '<b style="color:var(--bad)">' + fmt(no(d)) + '</b>' : '') + '</td>' : '') + '<td>' + o2(d, 'ghi_chu', '100%') + '</td></tr>';
    });
    h += '</tbody></table></div></div><div class="luu-thanh hide" id="luu-thanh"><span id="so-doi"></span><input type="text" id="ly-do" placeholder="Người nhận / lý do (không bắt buộc)"><button class="btn" id="b-luu">Lưu thay đổi</button><button class="btn o" id="b-huy">Bỏ</button></div>';
    nd.innerHTML = h;
    nd.querySelectorAll('[data-doi-ten]').forEach(n => { n.onclick = () => hopDoiTenDC(r.dong.find(d => d.id === n.dataset.doiTen), (v) => api('bb_doi_ten', Object.assign({ id, dong: n.dataset.doiTen }, v))); });
    const doi = () => [...nd.querySelectorAll('.o-sua')].filter(i => i.value.trim() !== i.dataset.goc);
    const capNhat = () => { const n = doi().length; $('luu-thanh').classList.toggle('hide', !n); $('so-doi').textContent = n + ' ô đã sửa chưa lưu'; nd.querySelectorAll('.o-sua').forEach(i => i.classList.toggle('da-sua', i.value.trim() !== i.dataset.goc)); };
    nd.addEventListener('input', (e) => { if (e.target.classList.contains('o-sua')) capNhat(); });
    $('b-huy').onclick = () => { nd.querySelectorAll('.o-sua').forEach(i => { i.value = i.dataset.goc; }); capNhat(); };
    $('b-luu').onclick = async (e) => {
      const g = {}; doi().forEach(i => { (g[i.dataset.d] = g[i.dataset.d] || { dong: i.dataset.d })[i.dataset.k] = i.value.trim(); });
      const kq = await chay(e.target, () => api('bb_sua_dong', { id, ds: Object.keys(g).map(k => g[k]), ly_do: $('ly-do').value.trim() }));
      toast('Đã lưu ' + (kq.so_thay_doi || 0) + ' thay đổi' + (kq.kho ? (kq.kho.tru ? ' · đã trừ kho ' + kq.kho.tru + ' vật tư' : '') + (kq.kho.hoan ? ' · nhập lại kho ' + kq.kho.hoan + ' vật tư' : '') + (kq.kho.thieu.length ? ' · thiếu kho: ' + kq.kho.thieu.join('; ') : '') : ''), kq.kho && kq.kho.thieu.length);
      dieuHuong();
    };
    $('b-dien').onclick = () => { r.dong.forEach(d => { const i = nd.querySelector('.o-sua[data-d="' + d.id + '"][data-k="ban_giao"]'); if (i && !i.value && +d.ke_hoach) i.value = so(d.ke_hoach); }); capNhat(); };
    $('b-in').onclick = (e) => chay(e.target, () => moInBB([id]));
    if ($('b-in-bo')) $('b-in-bo').onclick = () => {
      moHop('<h2>Xuất biên bản bộ dụng cụ giao thêm</h2><p class="note">Định mức dụng cụ là <b>1 bộ cho 1 lớp thực hành</b>. Lớp nhận thêm bộ 2, 3… thì không cần tải thêm file: hệ thống xuất biên bản cho từng bộ (cùng danh mục, số lượng = 1 bộ, số biên bản ' + esc(id) + '/B2, /B3…) để in, ký bàn giao.</p>' +
        '<form id="f"><div class="form-grid"><label class="f"><span>Xuất đến bộ số</span><select name="den">' + [2, 3, 4, 5].map(k => '<option value="' + k + '">Bộ ' + k + '</option>').join('') + '</select></label></div>' +
        '<label class="check"><input type="checkbox" name="bo1"> Kèm biên bản bộ 1 (biên bản gốc, số liệu đã ghi)</label>' +
        '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Xem trước – in / Excel</button></div></form>');
      $('f').onsubmit = async (e) => { e.preventDefault(); const f = $('f'), den = +f.querySelector('[name=den]').value, bo = []; for (let k = 2; k <= den; k++) bo.push(k);
        await chay(e.submitter, async () => { const kq = await bbTheoMau({ ids: [id] }, { mau: f.querySelector('[name=bo1]').checked, bo }, 'BBBG ' + id + ' bo ' + (f.querySelector('[name=bo1]').checked ? 1 : 2) + '-' + den); dongHop(); window.PTN_IN.xemTruoc(kq); }); };
    };
    $('b-giay').onclick = () => Q.capNhatTuGiay(r);
    if ($('b-giao-tu')) $('b-giao-tu').onclick = () => {
      const phong = [...new Set(r.tu_trong.map(t => t.phong))].sort(), dau = (b.phong || '').split(',').map(x => x.trim()).find(p => phong.indexOf(p) >= 0) || phong[0];
      if (!phong.length) return toast('Không còn tủ trống ở phòng nào', true);
      moHop('<h2>Giao tủ kèm biên bản ' + esc(b.id) + '</h2><p class="note">Chọn tủ trống để ' + (kltn ? 'nhóm đề tài' : 'lớp') + ' cất hóa chất, dụng cụ. Tủ chuyển "Đang dùng" tới hạn trả; biên bản đã quyết toán (hoặc hồ sơ đóng) thì web nhắc thu tủ.</p>' +
        '<form id="f"><div class="form-grid"><label class="f"><span>Phòng</span><select id="tu-phong">' + phong.map(p => '<option' + (p === dau ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select></label>' +
        '<label class="f"><span>Công dụng</span><select name="cong_dung">' + r.cong_dung_tu.map(c => '<option' + (c === (dc ? 'Cất dụng cụ' : 'Cất hóa chất') ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>' +
        '<label class="f"><span>Hạn trả tủ</span><input type="date" name="han" value="' + (/^\d{4}-\d{2}-\d{2}$/.test(hanTu) ? hanTu : '') + '"></label></div>' +
        '<div class="f"><span>Tủ trống</span><div id="tu-ds" class="btns" style="flex-wrap:wrap"></div></div>' +
        '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Giao tủ</button></div></form>');
      const ve = () => { const p = $('tu-phong').value; $('tu-ds').innerHTML = r.tu_trong.filter(t => t.phong === p).map(t => '<label class="check" style="min-width:76px"><input type="checkbox" data-tu="' + esc(t.so) + '"> Tủ ' + esc(t.so) + '</label>').join(''); };
      $('tu-phong').onchange = ve; ve();
      $('f').onsubmit = async (e) => {
        e.preventDefault(); const p = $('tu-phong').value, tu = [...document.querySelectorAll('[data-tu]:checked')].map(x => ({ phong: p, so: x.dataset.tu }));
        if (!tu.length) return toast('Chọn tủ giao kèm', true);
        await chay(e.submitter, () => api('bb_giao_tu', { id, tu, cong_dung: $('f').cong_dung.value, han: $('f').han.value })); dongHop(); toast('Đã giao ' + tu.length + ' tủ'); dieuHuong();
      };
    };
    if ($('b-thu-tu')) $('b-thu-tu').onclick = () => {
      moHop('<h2>Thu tủ – ' + esc(b.id) + '</h2><p class="note">Kiểm tra tủ đã dọn sạch, không còn hóa chất, dụng cụ rồi đánh dấu tủ thu về.</p><form id="f">' +
        r.tu.map(t => '<label class="check"><input type="checkbox" data-thu="' + esc(t.phong + '|' + t.so) + '" checked> ' + esc(t.phong) + ' – tủ <b>' + esc(t.so) + '</b> <span class="note">' + esc(t.cong_dung) + '</span></label>').join('') +
        '<div class="form-grid"><label class="f"><span>Tình trạng tủ khi thu</span><select name="trang_thai"><option value="Trống">Bình thường – về Trống</option><option value="Hỏng">Hỏng</option></select></label>' +
        '<label class="f"><span>Ghi chú</span><input type="text" name="ghi_chu" placeholder="Hư khóa, gãy bản lề…"></label></div>' +
        '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Thu tủ</button></div></form>');
      $('f').onsubmit = async (e) => {
        e.preventDefault(); const tu = [...document.querySelectorAll('[data-thu]:checked')].map(x => { const [phong, so] = x.dataset.thu.split('|'); return { phong, so }; });
        if (!tu.length) return toast('Chọn tủ cần thu', true);
        await chay(e.submitter, () => api('bb_thu_tu', { id, tu, trang_thai: $('f').trang_thai.value, ghi_chu: $('f').ghi_chu.value })); dongHop(); toast('Đã thu ' + tu.length + ' tủ'); dieuHuong();
      };
    };
    $('b-ky').onclick = () => {
      moHop('<h2>Đính kèm bản ký – ' + esc(b.id) + '</h2><form id="f"><label class="f"><span>Ảnh chụp / file scan biên bản đã ký (PDF, ảnh – tối đa 15 MB) <em>*</em></span><input type="file" name="tep" accept=".pdf,image/*" required></label>' +
        o('mo_ta', 'Mô tả', { v: 'Bản ký – ' + b.ten_mon }) + '<p class="note">Bản ký lưu làm chứng từ trong Drive của Khoa. Số liệu chính thức là số đã ghi trên web.</p><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Tải lên</button></div></form>');
      $('f').onsubmit = async (e) => {
        e.preventDefault(); const file = e.target.querySelector('[name=tep]').files[0]; if (!file) return;
        await chay(e.submitter, () => guiTep(b.id, file, e.target.querySelector('[name=mo_ta]').value.trim()));
        if (b.trang_thai !== 'Đã ký' && b.trang_thai !== 'Đã quyết toán' && confirm('Chuyển trạng thái biên bản sang "Đã ký"?')) await api('bb_sua', { id: b.id, trang_thai: 'Đã ký' });
        dongHop(); toast('Đã tải lên'); dieuHuong();
      };
    };
    if ($('b-them')) $('b-them').onclick = () => {
      moHop('<h2>Thêm dòng ngoài định mức</h2><form id="f"><div class="form-grid">' + o('ten', 'Tên – quy cách', { req: 1, full: 1 }) + o('ma_vt', 'Mã VT') + o('dvt', 'ĐVT') + o('nsx', 'NSX') + o('ghi_chu', 'Ghi chú') +
        '</div><p class="note">Dòng thêm ngoài định mức được đánh dấu ⚠ để kiểm tra. Nhập số lượng trực tiếp trên bảng sau khi thêm.</p><div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Thêm</button></div></form>');
      ganGoiYVT($('f'));
      $('f').onsubmit = async (e) => { e.preventDefault(); await chay(e.submitter, () => api('bb_them_dong', { id, dong: giaTri(e.target) })); dongHop(); toast('Đã thêm dòng'); dieuHuong(); };
    };
    $('b-tt').onclick = async (e) => { await chay(e.target, () => api('bb_sua', { id, trang_thai: $('f-tt').value })); toast('Đã đổi trạng thái'); dieuHuong(); };
    $('b-sua-bb').onclick = () => {
      moHop('<h2>Sửa thông tin biên bản</h2><form id="f">' + o('gv', 'GVHD', { v: b.gv }) + o('phong', 'Phòng', { v: b.phong }) + (kltn ? '' : o('lop', 'Lớp', { v: b.lop })) + o('thoi_gian', 'Thời gian', { v: b.thoi_gian }) + o('ghi_chu', 'Ghi chú', { v: b.ghi_chu, area: 1 }) +
        '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>');
      $('f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); v.id = id; await chay(e.submitter, () => api('bb_sua', v)); dongHop(); toast('Đã lưu'); dieuHuong(); };
    };
    if ($('b-xoa')) $('b-xoa').onclick = async (e) => { if (!confirm('Xóa biên bản ' + id + ' cùng toàn bộ lịch sử cấp phát?')) return; await chay(e.target, () => api('bb_xoa', { id })); toast('Đã xóa'); location.hash = '#/bien-ban/' + nhom; };
    nd.querySelectorAll('[data-tai]').forEach(x => { x.onclick = (e) => chay(e.target, () => taiVe(x.dataset.tai)); });
    nd.querySelectorAll('[data-doc]').forEach(x => { x.onclick = () => Q.docThuBanKy(r, x.dataset.doc); });
  }

  // ---------------- Dự trù vật tư theo đợt (mục Hóa chất – vật tư, chỉ admin) ----------------
  // Mỗi học kỳ 2 đợt, chia theo môn (môn học trước → đợt 1, môn học sau → đợt 2): đợt 1 tối thiểu 70% nhu cầu cả học kỳ của môn; đợt 2 = nhu cầu cả học kỳ (cộng môn chưa dự trù) − đã nhận đợt 1; thêm đợt 3, 4 khi chưa nhận đủ
  const thangVN = (t) => t ? t.slice(5) + '/' + t.slice(0, 4) : '';
  const tenDot = (d) => d === 'HK' ? 'cả học kỳ' : 'đợt ' + d;
  Q.manDuTru = async (nd) => {
    if (!(S.dm.hoc_ky || []).length) { nd.innerHTML = '<div class="card empty">Chưa có học kỳ – tạo ở thẻ "Học kỳ & thời khóa biểu".</div>'; return; }
    const hk = Q.S.hk || S.dm.hoc_ky[0], [bd, cap] = await Promise.all([api('dt_dot', { hk }), api('dt_cap_ds', { hk })]);
    const capDot = {}; cap.forEach(c => { capDot[c.dot] = c; });
    const moTa = (n) => n === 1 ? 'Chỉ các môn học trước (bắt đầu học ở giai đoạn 1): tối thiểu ' + bd.ty_le + '% nhu cầu cả học kỳ của môn; lớp học giai đoạn 1 nhiều hơn thì lấy theo lớp giai đoạn 1.'
      : n === 2 ? 'Các môn học sau (giai đoạn 2) – đủ nhu cầu cả học kỳ – cộng phần còn lại của môn đợt 1, trừ danh sách nhận hàng đợt 1.'
      : 'Nhu cầu cả học kỳ trừ tổng đã nhận đợt ' + Array.from({ length: n - 1 }, (_, i) => i + 1).join(', ') + ' – dùng khi các đợt trước chưa nhận đủ.';
    nd.innerHTML = '<div class="tools"><b>Học kỳ</b> <select id="f-hk">' + S.dm.hoc_ky.map(h => '<option' + (h === hk ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select></div>' +
      '<div class="grid g2"><div class="card"><h2>Cách chia đợt dự trù</h2><p class="note">Mỗi học kỳ dự trù 2 đợt, căn cứ thời gian học: lớp bắt đầu học trong tháng nào thì thuộc giai đoạn 1 hoặc 2 (mặc định 2 tháng đầu học kỳ → giai đoạn 1). ' +
      'Chia theo môn: môn bắt đầu học ở giai đoạn 1 → dự trù đợt 1; môn bắt đầu ở giai đoạn 2 → không vào đợt 1, dự trù ở đợt 2. Môn của đợt 1 dự trù tối thiểu tỷ lệ bên dưới của nhu cầu cả học kỳ; đợt 2 lấy phần còn lại, trừ danh sách nhận hàng của đợt 1.</p>' +
      '<table><thead><tr><th>Tháng bắt đầu học</th><th class="num">Số nhóm TH</th><th>Giai đoạn</th></tr></thead><tbody>' +
      Object.keys(bd.map).map(t => '<tr><td>Tháng ' + thangVN(t) + '</td><td class="num">' + bd.so_lop[t] + '</td><td><select data-thang="' + t + '">' +
        [1, 2].map(g => '<option value="' + g + '"' + (bd.map[t] === g ? ' selected' : '') + '>Giai đoạn ' + g + '</option>').join('') + '</select></td></tr>').join('') +
      '</tbody></table><div class="form-grid" style="margin-top:10px"><label class="f"><span>Đợt 1 dự trù tối thiểu (% nhu cầu cả học kỳ)</span><input type="number" id="dt-ty-le" min="50" max="100" step="5" value="' + bd.ty_le + '"></label></div>' +
      '<h2 style="margin-top:14px">Môn – đợt dự trù</h2><p class="note">Tự chia theo ngày bắt đầu học của môn (lớp học sớm nhất). Đổi ô "Đợt" để chỉnh tay từng môn rồi bấm "Lưu cách chia đợt".</p>' +
      (bd.mon.length ? '<div class="tbl-wrap" style="max-height:340px"><table><thead><tr><th>Môn</th><th>Bắt đầu học</th><th class="num">Nhóm TH</th><th>Đợt</th></tr></thead><tbody>' +
        bd.mon.slice().sort((a, b) => String(a.bat_dau).localeCompare(String(b.bat_dau)) || a.ten.localeCompare(b.ten, 'vi')).map(x => '<tr><td style="min-width:190px">' + esc(x.ten) + '</td><td style="white-space:nowrap">' + (x.bat_dau ? ngayVN(x.bat_dau) : '—') + '</td><td class="num">' + x.so_nhom + '</td><td><select data-mon-dot="' + esc(x.ma) + '">' +
          [1, 2].map(g => '<option value="' + g + '"' + (x.dot === g ? ' selected' : '') + '>Đợt ' + g + (g === x.dot_md ? '' : ' (chỉnh tay)') + '</option>').join('') + '</select></td></tr>').join('') + '</tbody></table></div>'
        : '<div class="note">Học kỳ chưa có thời khóa biểu thực hành.</div>') +
      '<button class="btn o sm" id="b-luu-dot" style="margin-top:6px">Lưu cách chia đợt</button></div>' +
      '<div class="card"><h2>Các đợt dự trù ' + esc(hk) + '</h2>' + bd.dots.map(d => { const c = capDot[d.dot], n = +d.dot;
        return '<div class="dot-dt"><div><b>' + esc(d.ten) + '</b>' + (n <= 2 ? ' · ' + (d.so_mon || 0) + ' môn · ' + d.so_lop + ' nhóm TH học giai đoạn ' + n : ' <span class="tag t-gray">tùy chọn</span>') +
          '<div class="note">' + moTa(n) + '</div><div class="note">Nộp P.KHĐT ngày <input type="date" data-ngay="' + d.dot + '" value="' + esc(d.ngay_nop) + '" style="width:auto;padding:2px 4px"> · Danh sách nhận hàng: ' +
          (c ? '<b>' + esc(c.loai) + '</b> ' + ngayVN(c.ngay) + ' · ' + c.so_dong + ' dòng' : 'chưa nhập') + '</div></div><div class="btns">' +
          '<button class="btn sm" data-xem="' + d.dot + '">Xem dự trù</button><button class="btn o sm" data-in="' + d.dot + '" title="3 trang tính: tổng dự trù học kỳ theo lớp · dự trù đợt · tổng hợp HC – VT – DL của đợt">Xem trước – in / Excel (3 sheet)</button><button class="btn o sm" data-cap="' + d.dot + '">' + (c ? 'Nhập lại' : 'Nhập') + ' DS nhận hàng</button>' +
          (c ? '<button class="btn red sm" data-xoa-cap="' + d.dot + '">Xóa DS nhận hàng</button>' : '') + (n > 2 && n === bd.so_dot && !c ? '<button class="btn red o sm" data-bo-dot="' + n + '">Bỏ đợt ' + n + '</button>' : '') + '</div></div>'; }).join('') +
      (bd.so_dot < 4 ? '<div class="dot-dt"><div><b>Thêm đợt ' + (bd.so_dot + 1) + '</b><div class="note">Khi đợt 1' + (bd.so_dot > 2 ? ' – ' + bd.so_dot : ', 2') + ' chưa nhận đủ hàng: dự trù tiếp phần còn thiếu.</div></div><div class="btns"><button class="btn o sm" id="b-them-dot">+ Thêm đợt ' + (bd.so_dot + 1) + '</button></div></div>' : '') +
      '<div class="dot-dt"><div><b>Cả học kỳ</b><div class="note">Tổng nhu cầu mọi lớp (chưa trừ đã nhận).</div></div><div class="btns"><button class="btn sm" data-xem="HK">Xem</button><button class="btn o sm" data-in="HK">Xem trước – in / Excel</button></div></div></div></div>' +
      '<div id="kq"></div>';
    const luu = (btn, them) => { const map = {}, ngay = {}, mon = {}; nd.querySelectorAll('[data-thang]').forEach(s2 => { map[s2.dataset.thang] = +s2.value; }); nd.querySelectorAll('[data-ngay]').forEach(x => { ngay[x.dataset.ngay] = x.value; });
      nd.querySelectorAll('[data-mon-dot]').forEach(s2 => { mon[s2.dataset.monDot] = +s2.value; });
      return chay(btn, () => api('dt_luu_dot', Object.assign({ hk, map, ngay, mon, ty_le: +$('dt-ty-le').value }, them))); };
    $('f-hk').onchange = (e) => { Q.S.hk = e.target.value; dieuHuong(); };
    $('b-luu-dot').onclick = async (e) => { await luu(e.target); toast('Đã lưu cách chia đợt'); dieuHuong(); };
    nd.querySelectorAll('[data-ngay]').forEach(x => { x.onchange = async () => { await luu(null); toast('Đã lưu ngày nộp ' + tenDot(x.dataset.ngay)); }; });
    if ($('b-them-dot')) $('b-them-dot').onclick = async (e) => { await luu(e.target, { so_dot: bd.so_dot + 1 }); toast('Đã thêm đợt ' + (bd.so_dot + 1)); dieuHuong(); };
    nd.querySelectorAll('[data-bo-dot]').forEach(b => { b.onclick = async (e) => { if (!confirm('Bỏ đợt ' + b.dataset.boDot + '?')) return; await luu(e.target, { so_dot: +b.dataset.boDot - 1 }); dieuHuong(); }; });
    nd.querySelectorAll('[data-xem]').forEach(b => { b.onclick = (e) => chay(e.target, async () => veDuTru(await api('dt_tinh', { hk, dot: b.dataset.xem }))); });
    nd.querySelectorAll('[data-in]').forEach(b => { b.onclick = (e) => chay(e.target, async () => window.PTN_IN.xemTruoc(await fileDuTru(hk, b.dataset.in))); });
    nd.querySelectorAll('[data-xoa-cap]').forEach(b => { b.onclick = async (e) => { if (!confirm('Xóa danh sách nhận hàng của ' + tenDot(b.dataset.xoaCap) + '?')) return; await chay(e.target, () => api('dt_xoa_cap', { hk, dot: b.dataset.xoaCap })); dieuHuong(); }; });
    nd.querySelectorAll('[data-cap]').forEach(b => { b.onclick = () => hopNhapCap(hk, b.dataset.cap); });
  };
  // một đợt → 3 sheet (tổng học kỳ theo lớp · dự trù đợt · tổng hợp đợt); cả học kỳ → tổng hợp + kế hoạch theo môn
  async function fileDuTru(hk, dot, rSan) {
    if (dot === 'HK') return window.PTN_MAU.duTru(rSan || await api('dt_tinh', { hk, dot }));
    const [rHK, rDot] = await Promise.all([api('dt_tinh', { hk, dot: 'HK' }), rSan || api('dt_tinh', { hk, dot })]);
    return window.PTN_MAU.duTruThang(rHK, rDot);
  }
  function veDuTru(r) {
    const caHK = r.dot === 'HK', tru = r.tong.reduce((a, t) => a + (t.tru > 0 ? 1 : 0), 0), moi = r.khoi.filter(k => k.moi).length;
    $('kq').innerHTML = '<div class="card"><div class="btns" style="justify-content:space-between"><h2 style="margin:0">' + (caHK ? 'Tổng dự trù ' + esc(r.hk) : 'Dự trù ' + esc(r.ten_dot) + ' – ' + esc(r.hk) + (r.ngay_nop ? ' · nộp ' + ngayVN(r.ngay_nop) : '')) + '</h2><button class="btn o sm" id="b-in-kq">Xem trước – in / Excel</button></div>' +
      '<p class="note">' + r.khoi.length + ' môn' + (moi ? ' (gồm ' + moi + ' môn chưa dự trù ở đợt trước)' : '') + ' · ' + r.tong.length + ' vật tư' + (tru ? ' · ' + tru + ' vật tư đã trừ phần đã nhận' : '') +
      (r.dot === '1' ? ' · đợt 1 tối thiểu ' + r.ty_le + '% nhu cầu cả học kỳ' : '') + '</p>' +
      ((r.tam_tinh || []).length ? '<p class="err">Đợt ' + r.tam_tinh.join(', ') + ' chưa nhập danh sách nhận hàng – coi như chưa nhận gì, chưa trừ: đợt này gồm đủ nhu cầu cả học kỳ của các môn đợt đó. Khi nhận hàng, nhập danh sách nhận hàng để trừ theo số thực nhận.</p>' : '') +
      '<div class="tbl-wrap" style="max-height:460px"><table><thead><tr><th>Mã VT</th><th>Tên vật tư – hóa chất</th><th>ĐVT</th><th class="num">Nhu cầu HK</th>' + (caHK ? '' : '<th class="num">Trừ đã nhận</th>') + '<th class="num">Dự trù</th><th>Môn</th></tr></thead><tbody>' +
      r.tong.map((t, i) => (i === 0 || r.tong[i - 1].nhom_in !== t.nhom_in ? '<tr><td colspan="' + (caHK ? 6 : 7) + '" class="nhom-dong">' + esc(t.nhom_in) + '</td></tr>' : '') + '<tr><td class="mono">' + esc(t.ma_vt || 'Chua MVT') + '</td><td>' + esc(t.ten) + '</td><td>' + esc(t.dvt) + '</td><td class="num">' + fmt(t.can_hk) + '</td>' +
        (caHK ? '' : '<td class="num">' + (fmt(t.tru) || '') + '</td>') + '<td class="num"><b>' + (fmt(t.sl) || 0) + '</b></td><td class="note">' + esc(t.mon.join(', ')) + '</td></tr>').join('') +
      '</tbody></table></div>' + (r.con_du.length ? '<p class="note">Còn ' + r.con_du.length + ' vật tư đã nhận dư so với nhu cầu (chưa dùng hết).</p>' : '') + '</div>';
    $('b-in-kq').onclick = (e) => chay(e.target, async () => window.PTN_IN.xemTruoc(await fileDuTru(r.hk, r.dot, r)));
    $('kq').scrollIntoView({ behavior: 'smooth' });
  }
  // Nhập danh sách được cấp (Excel): tự nhận cột, cho chọn lại
  function hopNhapCap(hk, dot) {
    moHop('<h2>Danh sách nhận hàng – ' + tenDot(dot) + '</h2><p class="note">Chọn file Excel danh sách vật tư – hóa chất được cấp / đã nhận (dự kiến hoặc thực tế). Hệ thống trừ số này vào dự trù các đợt sau. Nhập lại sẽ thay danh sách cũ của đợt này.' + (window.PTN_MAU_FILE ? window.PTN_MAU_FILE.link('cap_dot') : '') + '</p>' +
      '<div class="form-grid">' + o('loai', 'Loại danh sách', { select: [['du_kien', 'Dự kiến'], ['thuc_te', 'Thực tế (đã cấp)']] }) + o('ngay', 'Ngày', { type: 'date', v: homNay() }) + '</div><label class="f"><span>File Excel</span><input type="file" id="x-file" accept=".xlsx,.xls,.xlsm,.csv"></label><div id="x-kq"></div>');
    if (window.PTN_MAU_FILE) window.PTN_MAU_FILE.ganLink($('modal-body'));
    $('x-file').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      $('x-kq').innerHTML = '<div class="loading"><div class="spin"></div></div>';
      try {
        const X = await napXlsx(), wb = X.read(await file.arrayBuffer());
        const ve = (tenSheet) => {
          const rows = X.utils.sheet_to_json(wb.Sheets[tenSheet], { header: 1, raw: true, defval: '' }), bd2 = (v) => boDau(String(v).replace(/\s+/g, ' '));
          const MAU = { ma_vt: /ma\s*vt|ma vat tu/, ten: /ten|qu[iy] cach|danh muc/, dvt: /^dv|don vi/, sl: /so luong|slg|sl cap|duoc cap|tong sl|thuc cap/ };
          let hd = rows.findIndex(r => r.filter(c => Object.keys(MAU).some(k => MAU[k].test(bd2(c)))).length >= 2); if (hd < 0) hd = 0;
          const td = rows[hd].map(c => String(c).replace(/\s+/g, ' ').trim()), map = {};
          Object.keys(MAU).forEach(k => { const j = td.findIndex((c, j2) => MAU[k].test(bd2(c)) && Object.values(map).indexOf(j2) < 0); if (j >= 0) map[k] = j; });
          const chonCot = (k, nhan) => '<label class="f"><span>' + nhan + '</span><select data-k="' + k + '"><option value="">— không có —</option>' + td.map((t, j) => t ? '<option value="' + j + '"' + (map[k] === j ? ' selected' : '') + '>' + esc(t) + '</option>' : '').join('') + '</select></label>';
          const du = rows.slice(hd + 1).filter(r => r.some(c => c !== ''));
          $('x-kq').innerHTML = (wb.SheetNames.length > 1 ? '<label class="f"><span>Trang tính</span><select id="x-sheet">' + wb.SheetNames.map(n => '<option' + (n === tenSheet ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>' : '') +
            '<p>' + du.length + ' dòng dữ liệu (tiêu đề ở dòng ' + (hd + 1) + '). Kiểm tra cột:</p><div class="form-grid">' + chonCot('ma_vt', 'Mã VT') + chonCot('ten', 'Tên – quy cách') + chonCot('dvt', 'ĐVT') + chonCot('sl', 'Số lượng được cấp *') + '</div>' +
            '<div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="x-ok">Nhập danh sách</button></div>';
          if ($('x-sheet')) $('x-sheet').onchange = (ev) => ve(ev.target.value);
          $('x-ok').onclick = async (ev) => {
            const m = {}; $('x-kq').querySelectorAll('[data-k]').forEach(s2 => { if (s2.value !== '') m[s2.dataset.k] = +s2.value; });
            if (m.sl === undefined || (m.ten === undefined && m.ma_vt === undefined)) return toast('Chọn cột số lượng và cột mã VT hoặc tên', true);
            const ds = du.map(r => ({ ma_vt: m.ma_vt !== undefined ? String(r[m.ma_vt]).trim() : '', ten: m.ten !== undefined ? String(r[m.ten]).trim() : '', dvt: m.dvt !== undefined ? String(r[m.dvt]).trim() : '', sl: +String(r[m.sl]).replace(',', '.') || 0 })).filter(x => x.sl > 0);
            const v = { loai: $('modal-body').querySelector('[name=loai]').value, ngay: $('modal-body').querySelector('[name=ngay]').value };
            const kq = await chay(ev.target, () => api('dt_nhap_cap', Object.assign({ hk, dot, ds }, v)));
            dongHop(); toast('Đã nhập ' + kq.so_dong + ' dòng được cấp' + (kq.khong_ma ? ' (' + kq.khong_ma + ' dòng không có mã VT – khớp theo tên)' : '')); dieuHuong();
          };
        };
        ve(wb.SheetNames[0]);
      } catch (err) { $('x-kq').innerHTML = '<p class="err">' + esc(err.message) + '</p>'; }
    };
  }

  const TEN_BANG = { CAN_BO: 'Cán bộ', PHONG: 'Phòng', TU: 'Tủ', THIET_BI: 'Thiết bị', SU_KIEN: 'Lịch sử thiết bị', TEP: 'Tệp đính kèm', NHAT_KY: 'Nhật ký',
    HOC_KY: 'Học kỳ', VAT_TU: 'Vật tư', MON_TH: 'Môn thực hành', DINH_MUC: 'Định mức', LOP_TH: 'Lớp TH (TKB)', BIEN_BAN: 'Biên bản', BB_DONG: 'Dòng biên bản', CAP_PHAT: 'Cấp phát biên bản',
    DON: 'Đơn QR1 – QR8', HO_SO: 'Hồ sơ đề tài', CAI_DAT: 'Cài đặt', KHO_LO: 'Kho – lô hàng', CAP_DU_TRU: 'Dự trù – được cấp', KHO_GD: 'Kho – giao dịch', SO_THEO_DOI: 'Sổ theo dõi' };
  const COT_SO = /^(sl|sl_nhap|dm|ke_hoach|ban_giao|bo_sung|tra|si_so|so_nhom|nguyen_gia|chi_phi|so_tien|ton_toi_thieu|kich_thuoc|stt|dien_tich|so_tu|kd_chu_ky|bd_chu_ky)$/;
  async function xuatTatCa() {
    const r = await api('xuat_tat_ca'), IN = window.PTN_IN;
    await IN.taiExcel({ ten: 'Sao luu du lieu PTN KHSK ' + homNay(), trang: r.map(t => IN.duLieu((TEN_BANG[t.bang] || t.bang).replace(/[\\/?*[\]:]/g, '-'), t.cot.map(c => ({ ten: c[1], so: COT_SO.test(c[0]) })), t.dong)) });
    toast('Đã tải ' + r.length + ' bảng · ' + r.reduce((a, t) => a + t.dong.length, 0) + ' dòng');
  }

  // ---------------- Dự trù vật tư – hóa chất của các môn học (thu thập theo học kỳ, đối chiếu với biên bản bàn giao hóa chất) ----------------
  const MAU_DG = { 'Khớp': 't-ok', 'Bàn giao vượt': 't-warn', 'Bàn giao thiếu': 't-bad', 'Chưa bàn giao': 't-gray', 'Ngoài dự trù': 't-info' };
  Q.manDuTruMon = async (nd) => {
    if (!(S.dm.hoc_ky || []).length) { nd.innerHTML = '<div class="card empty">Chưa có học kỳ – tạo ở thẻ "Học kỳ & thời khóa biểu".</div>'; return; }
    const hk = Q.S.hk || S.dm.hoc_ky[0], ds = await api('dtm_tong', { hk }), da = ds.filter(x => x.co_du_tru), chua = ds.filter(x => !x.co_du_tru && x.so_lop);
    const coLop = ds.filter(x => x.so_lop);
    // đề nghị dự trù GV gửi từ trang dùng chung (chỉ admin xem / duyệt)
    const dn = laAdmin() ? await api('dtm_dn_ds', { hk }).catch(() => []) : [], choDuyet = dn.filter(x => x.trang_thai === 'Chờ duyệt'), dnMon = {};
    choDuyet.forEach(x => { dnMon[x.mon] = x; });
    nd.innerHTML = '<h2 style="margin-top:0">Dự trù hóa chất ' + esc(hk) + ' <span class="note" style="font-weight:400">– theo thời khóa biểu học kỳ</span></h2>' +
      '<div class="tools"><b>Học kỳ</b> <select id="f-hk">' + S.dm.hoc_ky.map(h => '<option' + (h === hk ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select>' +
      '<button class="btn sm" id="b-lay-dm"' + (coLop.length ? '' : ' disabled') + ' title="Lấy dự trù của các môn đã chọn từ Môn & định mức (định mức / 1 SV × sĩ số theo TKB)">⤵ Lấy dự trù từ định mức (môn đã chọn)</button>' +
      '<button class="btn sm" id="b-lay-dm-het"' + (coLop.length ? '' : ' disabled') + ' title="Lấy (lại) dự trù của TẤT CẢ môn có lớp trong thời khóa biểu học kỳ từ Môn & định mức">⤵ Lấy lại từ định mức – tất cả ' + coLop.length + ' môn</button>' +
      '<button class="btn o sm" id="b-phieu-dtm">📄 Phiếu dự trù tất cả môn (điền sẵn)</button><button class="btn o sm" id="b-them-dtm">+ Thêm môn khác</button><button class="btn o sm" id="b-nhap-dtm">⇪ Tải file dự trù của môn (nếu có)</button><button class="btn o sm" id="b-dong-bo-bb"' + (da.length ? '' : ' disabled') + ' title="Cập nhật dòng + số dự trù của biên bản bàn giao hóa chất theo dự trù hiện có của các môn (không đổi dự trù)">↻ Cập nhật biên bản theo dự trù</button><button class="btn o sm" id="b-in-dtm"' + (ds.length ? '' : ' disabled') + '>🖨 In / tải Excel (tổng hợp + đối chiếu)</button></div>' +
      '<p class="note"><b>Cách làm nhanh (không cần file):</b> chọn các môn ở cột ☐ (môn có lớp thực hành trong thời khóa biểu ' + esc(hk) + ') → bấm <b>"Lấy dự trù từ định mức"</b>: dự trù = định mức hóa chất / 1 SV (thẻ "Môn & định mức") × tổng sĩ số các nhóm của môn trong TKB. ' +
      'Sau đó có thể "Sửa trên web" từng môn nếu kỳ này khác định mức. Vẫn dùng được cách cũ: phiếu dự trù gửi môn → tải file đã điền. Mọi lần lấy / tải đều thu hồi được ở Lịch sử tải file. ' +
      '<b>Dự trù là chuẩn:</b> mỗi lần lấy / sửa / tải dự trù, <b>biên bản bàn giao hóa chất</b> của môn tự cập nhật dòng và số dự trù theo dự trù (dòng đã giao được giữ). ' +
      'Đối chiếu: <span class="tag t-gray">chưa giao</span> = biên bản chưa ghi số bàn giao (chưa phải lệch) · <span class="tag t-warn">lệch</span> = đã giao thiếu / vượt / ngoài dự trù · <span class="tag t-ok">khớp</span> = giao đúng dự trù.</p>' +
      (choDuyet.length ? '<div class="card" style="border-color:#F2D58A;background:#FFFBEA;margin-bottom:12px"><h2 style="margin-top:0">📨 Đề nghị dự trù của GV chờ duyệt (' + choDuyet.length + ')</h2><div class="tbl-wrap"><table><thead><tr><th>Môn</th><th>GV đề nghị</th><th>Gửi lúc</th><th class="num">Dòng</th><th>Ghi chú của GV</th><th></th></tr></thead><tbody>' +
        choDuyet.map(x => '<tr><td><b>' + esc(x.ten_mon) + '</b></td><td>' + esc(x.gv) + '<div class="note">' + esc([x.ma_so, x.sdt].filter(Boolean).join(' · ')) + '</div></td><td>' + esc(ngayVN(x.tg)) + '</td><td class="num">' + x.so_dong + '</td><td class="note">' + esc(x.ghi_chu) + '</td>' +
          '<td><button class="btn sm" data-dn="' + esc(x.id) + '">Xem – duyệt</button></td></tr>').join('') + '</tbody></table></div></div>' : '') +
      '<div class="grid g4" style="margin-bottom:14px">' + st(ds.filter(x => x.so_lop).length, 'Môn có lớp thực hành') + st(da.length, 'Đã có dự trù', 'ok') + st(chua.length, 'Chưa có dự trù', chua.length ? 'bad' : 'ok') +
      st(da.filter(x => x.lech).length, 'Môn giao lệch dự trù (thiếu / vượt / ngoài dự trù)', da.some(x => x.lech) ? 'warn' : 'ok') + '</div>' +
      (!ds.length ? '<div class="card empty">Học kỳ ' + esc(hk) + ' chưa có lớp thực hành (tải thời khóa biểu ở thẻ "Học kỳ & thời khóa biểu").</div>' :
        '<div class="tbl-wrap"><table><thead><tr><th style="width:64px"><label style="display:flex;gap:4px;align-items:center;cursor:pointer;font-weight:600"><input type="checkbox" id="chon-het-dtm" title="Chọn tất cả môn có lớp"> Tất cả</label></th><th>Môn thực hành</th><th>Mã HP</th><th class="num">Nhóm / sĩ số (TKB)</th><th>Dự trù của môn</th><th>Biên bản hóa chất</th><th>Đối chiếu</th><th></th></tr></thead><tbody>' +
        ds.map(x => '<tr class="click" data-mon="' + esc(x.mon) + '"><td>' + (x.so_lop ? '<input type="checkbox" data-chon-dtm="' + esc(x.mon) + '"' + (x.co_du_tru ? '' : ' checked') + '>' : '') + '</td><td><b>' + esc(x.ten) + '</b></td><td class="mono">' + esc(x.ma_hp) + '</td><td class="num">' + x.so_lop + ' / ' + x.si_so + '</td><td>' +
          (x.co_du_tru ? '<span class="tag t-ok">' + (x.tep === 'Lấy từ Môn & định mức' ? 'Lấy từ định mức' : 'Đã nộp') + ' · ' + x.so_dong + ' dòng</span><div class="note">' + esc(x.tep) + ' · ' + esc(ngayVN(x.ngay)) + '</div>' : '<span class="tag t-bad">Chưa có</span>') + (dnMon[x.mon] ? '<div><button class="btn o sm" data-dn="' + esc(dnMon[x.mon].id) + '" style="margin-top:4px">📨 GV đề nghị – chờ duyệt</button></div>' : '') + '</td><td>' +
          (x.bien_ban.length ? x.bien_ban.map(b => '<a href="#/bien-ban/' + encodeURIComponent(b) + '">' + esc(b) + '</a>').join('<br>') : '<span class="note">Chưa có</span>') + '</td><td>' +
          (x.co_du_tru ? (x.chua_giao ? '<span class="tag t-gray">' + x.chua_giao + ' chưa giao</span> ' : '') + (x.lech ? '<span class="tag t-warn">' + x.lech + ' lệch</span> ' : '') + '<span class="tag t-ok">' + x.khop + ' khớp</span>' : '') + '</td><td class="btns">' +
          (x.so_lop ? '<button class="btn sm" data-lay-dm="' + esc(x.mon) + '" title="Lấy dự trù của môn từ Môn & định mức">' + (x.co_du_tru ? 'Lấy lại từ định mức' : 'Lấy từ định mức') + '</button>' : '') + '<button class="btn o sm" data-sua-dtm="' + esc(x.mon) + '" title="Nhập / sửa dự trù của môn ngay trên web">Sửa trên web</button><button class="btn o sm" data-phieu="' + esc(x.mon) + '" title="Phiếu dự trù điền sẵn của môn">Phiếu dự trù</button>' +
          (x.co_du_tru ? '<button class="btn o sm" data-dc="' + esc(x.mon) + '">Đối chiếu</button><button class="btn red sm" data-xoa-dtm="' + esc(x.mon) + '">Xóa</button>' : '') +
          (laAdmin() ? '<button class="btn o sm" data-ma-gv="' + esc(x.mon) + '" title="Cấp mã cho GV tự nhập / sửa dự trù của môn trên trang dùng chung (PTN duyệt)">🔑 Mã GV</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>') +
      '<div id="kq"></div>';
    $('f-hk').onchange = (e) => { Q.S.hk = e.target.value; dieuHuong(); };
    $('b-nhap-dtm').onclick = () => nhapFileDTM(hk);
    // lấy dự trù từ Môn & định mức (không cần file)
    const layDM = async (btn, mons) => {
      if (!mons.length) return toast('Chọn ít nhất một môn (cột ☐)', true);
      const daCo = ds.filter(x => mons.indexOf(x.mon) >= 0 && x.co_du_tru);
      if (daCo.length && !confirm(daCo.length + ' môn đã có dự trù (' + daCo.map(x => x.ten).join(', ') + ') – thay bằng số tính từ định mức?\n(Thu hồi lại được ở Lịch sử tải file.)')) return;
      const r = await chay(btn, () => api('dtm_tu_dinh_muc', { hk, mons }));
      toast('Đã lấy dự trù từ định mức: ' + r.mon.length + ' môn, ' + r.so_dong + ' dòng' + ttBB(r) + (r.khong_dinh_muc.length ? ' · chưa có định mức: ' + r.khong_dinh_muc.join(', ') : ''), !!r.khong_dinh_muc.length); dieuHuong();
    };
    $('b-dong-bo-bb').onclick = async (e) => { if (!confirm('Cập nhật biên bản bàn giao hóa chất của ' + da.length + ' môn theo dự trù hiện có?\nDòng đã giao được giữ (đánh dấu ⚠ nếu không còn trong dự trù); thu hồi được ở Lịch sử tải file.')) return;
      const b = await chay(e.target, () => api('dtm_dong_bo_bb', { hk })); toast('Biên bản hóa chất: ' + b.tao.length + ' tạo mới, ' + b.cap_nhat.length + ' cập nhật theo dự trù'); dieuHuong(); };
    if ($('chon-het-dtm')) $('chon-het-dtm').onchange = (e) => nd.querySelectorAll('[data-chon-dtm]').forEach(c => { c.checked = e.target.checked; });
    $('b-lay-dm').onclick = (e) => layDM(e.target, [...nd.querySelectorAll('[data-chon-dtm]:checked')].map(c => c.dataset.chonDtm));
    $('b-lay-dm-het').onclick = (e) => layDM(e.target, coLop.map(x => x.mon));
    nd.querySelectorAll('[data-lay-dm]').forEach(b => { b.onclick = (e) => layDM(e.target, [b.dataset.layDm]); });
    const moPhieu = (btn, mon) => chay(btn, async () => { const ds = await api('dtm_phieu', { hk, mon }); if (!ds.length) throw new Error('Chưa có môn nào có lớp thực hành trong ' + hk);
      window.PTN_IN.xemTruoc(window.PTN_MAU.duTruMonNhieu(ds, window.PTN_KY, hk)); });
    $('b-phieu-dtm').onclick = (e) => moPhieu(e.target, '');
    $('b-them-dtm').onclick = () => themMonDTM(hk, ds.map(x => x.mon));
    nd.querySelectorAll('[data-sua-dtm]').forEach(b => { b.onclick = (e) => chay(e.target, () => suaDuTruMon(hk, b.dataset.suaDtm)); });
    nd.querySelectorAll('[data-ma-gv]').forEach(b => { b.onclick = (e) => { e.stopPropagation(); hopMaGV(hk, ds.find(x => x.mon === b.dataset.maGv)); }; });
    nd.querySelectorAll('[data-dn]').forEach(b => { b.onclick = (e) => { e.stopPropagation(); chay(e.target, () => hopDeNghiDTM(b.dataset.dn)); }; });
    nd.querySelectorAll('[data-phieu]').forEach(b => { b.onclick = (e) => moPhieu(e.target, b.dataset.phieu); });
    $('b-in-dtm').onclick = (e) => chay(e.target, async () => window.PTN_IN.xemTruoc(fileDTM(await api('dtm_xuat', { hk }))));
    const moDC = (mon) => chay(null, async () => { veDoiChieuDTM(await api('dtm_doi_chieu', { hk, mon })); $('kq').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    nd.querySelectorAll('tr[data-mon]').forEach(tr => { tr.onclick = (e) => { if (e.target.closest('a, button, input')) return; if (ds.find(x => x.mon === tr.dataset.mon).co_du_tru) moDC(tr.dataset.mon); else chay(null, () => suaDuTruMon(hk, tr.dataset.mon)); }; });
    nd.querySelectorAll('[data-dc]').forEach(b => { b.onclick = () => moDC(b.dataset.dc); });
    nd.querySelectorAll('[data-xoa-dtm]').forEach(b => { b.onclick = async (e) => { if (!confirm('Xóa dự trù đã nộp của môn này?')) return; await chay(e.target, () => api('dtm_xoa', { hk, mon: b.dataset.xoaDtm })); toast('Đã xóa'); dieuHuong(); }; });
  };
  // Nhập / sửa dự trù của một môn ngay trên web. Môn chưa nộp: điền sẵn từ định mức (/1 SV) và tổng sĩ số theo TKB.
  async function suaDuTruMon(hk, mon) {
    const r = await api('dtm_ct', { hk, mon }), M = window.PTN_MAU, NH = ['Hóa chất', 'Dược liệu', 'Nguyên liệu thực phẩm', 'Vật tư tiêu hao'], r3 = (n) => Math.round((+n || 0) * 1000) / 1000;
    let ds = r.dm.map(d => ({ nhom: M.nhomDuTru(d), ten: d.ten, cong_thuc: d.cong_thuc || '', ma_vt: /^\d+$/.test(d.ma_vt || '') ? d.ma_vt : '', nsx: d.nsx || '', dvt: d.dvt || '', dm: d.dm === '' || d.dm == null ? '' : +d.dm, sl: +d.sl || '', ghi_chu: d.ghi_chu || '' }));
    let ss = +r.si_so || 0, doi = false;
    const box = $('kq'), oN = (i, k, w, kieu) => '<input class="o-sua" data-i="' + i + '" data-k="' + k + '"' + (kieu === 'so' ? ' type="number" step="any" min="0" inputmode="decimal"' : ' type="text"') + (k === 'ten' ? ' list="dt-goi-y"' : k === 'ma_vt' ? ' placeholder="Chưa MVT"' : '') +
      ' value="' + esc(ds[i][k] === '' || ds[i][k] == null ? '' : ds[i][k]) + '" style="width:' + w + '">';
    const slCua = (d) => d.dm === '' ? (+d.sl || '') : r3(d.dm * ss);
    const tenSo = (s) => boDau(s).replace(/[^a-z0-9]+/g, ' ').trim();
    const trungTen = (i) => { const t = tenSo(ds[i].ten); return t ? ds.findIndex((d, j) => j !== i && tenSo(d.ten) === t) : -1; };
    const ve = () => {
      // trong mỗi nhóm: tên A → Z (STT tự đánh), dòng mới chưa có tên ở cuối
      const thuTu = []; [0, 1, 2, 3].forEach(k => ds.map((d, i) => i).filter(i => ds[i].nhom === k)
        .sort((a, b) => (!ds[a].ten.trim()) - (!ds[b].ten.trim()) || ds[a].ten.trim().localeCompare(ds[b].ten.trim(), 'vi', { sensitivity: 'base' })).forEach(i => thuTu.push(i)));
      let stt = 0;
      box.innerHTML = '<div class="card"><div class="btns" style="justify-content:space-between"><h2 style="margin:0">' + (r.nguon === 'du_tru' ? 'Sửa' : 'Nhập') + ' dự trù: ' + esc(r.mon.ten) + ' – ' + esc(hk) + '</h2>' +
        '<span class="btns"><button class="btn o sm" id="dt-phieu">🖨 Phiếu dự trù (số đang sửa)</button><button class="btn o sm" id="dt-bo">Đóng</button><button class="btn sm" id="dt-luu">Lưu dự trù</button></span></div>' +
        '<p class="note">' + (r.nguon === 'du_tru' ? 'Đang sửa dự trù đã lưu (' + esc(r.tep || '') + ' · ' + esc(ngayVN(r.ngay)) + ').' : 'Môn chưa nộp dự trù – đã điền sẵn từ định mức / 1 SV của môn' + (r.dm.length ? '' : ' (môn chưa có định mức – thêm dòng bên dưới)') + '.') +
          ' Gõ tên để chọn từ danh mục vật tư (tự điền mã VT, ĐVT, NSX). SL dự trù = ĐM 1 SV × tổng SV; dòng không ghi ĐM thì nhập thẳng SL.</p>' +
        '<label class="f" style="max-width:260px"><span>Tổng số sinh viên (cả học kỳ)</span><input type="number" min="0" id="dt-ss" value="' + ss + '"></label>' +
        '<datalist id="dt-goi-y"></datalist><div class="tbl-wrap"><table class="bb-sua dt-sua"><thead><tr><th>STT</th><th>Tên nguyên liệu – quy cách</th><th>Công thức</th><th>Mã VT</th><th>NSX</th><th>ĐVT</th><th>ĐM 1 SV</th><th class="num">SL dự trù</th><th>Ghi chú</th><th>Nhóm</th><th></th></tr></thead><tbody>' +
        [0, 1, 2, 3].map(k => '<tr><td colspan="11" class="nhom-dong">' + (k + 1) + '. ' + NH[k].toUpperCase() + ' <button type="button" class="btn o sm" data-them="' + k + '" style="margin-left:10px">+ Thêm dòng</button></td></tr>' +
          thuTu.filter(i => ds[i].nhom === k).map(i => '<tr' + (trungTen(i) >= 0 ? ' class="canh-bao" title="Tên trùng với dòng khác"' : '') + '><td>' + (++stt) + '</td><td>' + oN(i, 'ten', '100%') + (trungTen(i) >= 0 ? '<span class="tag t-warn">⚠ trùng tên</span>' : '') + '</td><td>' + oN(i, 'cong_thuc', '76px') + '</td><td>' + oN(i, 'ma_vt', '62px') + '</td><td>' + oN(i, 'nsx', '48px') + '</td><td>' + oN(i, 'dvt', '54px') +
            '</td><td>' + oN(i, 'dm', '66px', 'so') + '</td><td class="num">' + (ds[i].dm === '' ? oN(i, 'sl', '76px', 'so') : '<b data-sl="' + i + '">' + fmt(slCua(ds[i])) + '</b>') + '</td><td>' + oN(i, 'ghi_chu', '110px') +
            '</td><td><select data-i="' + i + '" data-k="nhom">' + NH.map((n, j) => '<option value="' + j + '"' + (j === ds[i].nhom ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></td><td><button type="button" class="btn red sm" data-xoa="' + i + '" title="Xóa dòng">✕</button></td></tr>').join('')).join('') +
        '</tbody></table></div><p class="note">' + ds.filter(d => d.ten).length + ' dòng · ' + [0, 1, 2, 3].map(k => NH[k].toLowerCase() + ': ' + ds.filter(d => d.nhom === k && d.ten).length).join(' · ') + '</p></div>';
      const bang = box.querySelector('table');
      bang.addEventListener('input', (e) => { const el = e.target, i = el.dataset.i, k = el.dataset.k; if (i === undefined || k === 'nhom') return; doi = true;
        ds[i][k] = el.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value;
        if (k === 'dm') { const b = box.querySelector('[data-sl="' + i + '"]'); if (b) b.textContent = fmt(slCua(ds[i])); else if (ds[i].dm !== '') ve(); }
        if (k === 'ten') goiY(el.value); });
      bang.addEventListener('change', (e) => { const el = e.target, i = el.dataset.i, k = el.dataset.k; if (i === undefined) return;
        if (k === 'nhom') { ds[i].nhom = +el.value; doi = true; ve(); }
        else if (k === 'ten') { const v = (goiY.ds || []).find(x => x.ten === el.value), d = ds[i]; if (v) { d.ma_vt = v.ma_vt || ''; d.dvt = d.dvt || v.dvt; d.nsx = d.nsx || v.nsx; }
          const j = trungTen(i); if (j >= 0) toast('"' + ds[j].ten + '" đã có trong danh sách dự trù – sửa số lượng ở dòng đó rồi xóa dòng trùng', true);
          ve(); }
        else if (k === 'dm' && el.value === '') ve(); });
      box.querySelectorAll('[data-them]').forEach(b => { b.onclick = () => { ds.push({ nhom: +b.dataset.them, ten: '', cong_thuc: '', ma_vt: '', nsx: '', dvt: '', dm: '', sl: '', ghi_chu: '' }); doi = true; ve();
        const oTen = box.querySelector('input[data-k="ten"][data-i="' + (ds.length - 1) + '"]'); if (oTen) oTen.focus(); }; });
      box.querySelectorAll('[data-xoa]').forEach(b => { b.onclick = () => { ds.splice(+b.dataset.xoa, 1); doi = true; ve(); }; });
      $('dt-ss').oninput = (e) => { ss = +e.target.value || 0; doi = true; box.querySelectorAll('[data-sl]').forEach(b => { b.textContent = fmt(slCua(ds[+b.dataset.sl])); }); };
      $('dt-bo').onclick = () => { if (doi && !confirm('Bỏ các thay đổi chưa lưu?')) return; box.innerHTML = ''; };
      const dongIn = () => { const t = []; [0, 1, 2, 3].forEach(k => ds.forEach(d => { if (d.nhom === k && String(d.ten).trim()) t.push(d); }));
        return t.map((d, i) => ({ stt: i + 1, nhom: NH[d.nhom], nhom_dt: String(M.THU_VE_MA[d.nhom]), ten: String(d.ten).trim(), cong_thuc: d.cong_thuc, ma_vt: d.ma_vt, nsx: d.nsx, dvt: d.dvt, dm: d.dm, sl: slCua(d), ghi_chu: d.ghi_chu })); };
      $('dt-phieu').onclick = () => window.PTN_IN.xemTruoc(M.duTruMonNhieu([{ hk, mon: r.mon, si_so: ss, dm: dongIn() }], window.PTN_KY, hk));
      $('dt-luu').onclick = (e) => chay(e.target, async () => {
        if (ds.some((d, i) => trungTen(i) >= 0) && !confirm('Có hóa chất trùng tên trong danh sách (dòng ⚠ trùng tên). Vẫn lưu?')) return;
        const dm = dongIn();
        if (!dm.length) { if (r.nguon === 'du_tru' && confirm('Không còn dòng nào – xóa dự trù đã lưu của môn?')) { await api('dtm_xoa', { hk, mon }); toast('Đã xóa dự trù'); dieuHuong(); } else toast('Chưa có dòng dự trù nào', true); return; }
        const kq = await api('dtm_nhap', { hk, tep: 'Nhập / sửa trên web', ds: [{ mon, ten: r.mon.ten, ma_hp: [], lop: [{ lop: '', ma_lhp: '', si_so: ss }], dm }] });
        toast('Đã lưu dự trù ' + r.mon.ten + ' · ' + kq.so_dong + ' dòng' + ttBB(kq)); doi = false; dieuHuong();
      });
    };
    // gợi ý tên từ danh mục vật tư (gõ ≥ 2 ký tự)
    const goiY = (q) => { clearTimeout(goiY.t); if (String(q).trim().length < 2) return; goiY.t = setTimeout(async () => { try { goiY.ds = await api('vt_goi_y', { q }); const dl = $('dt-goi-y'); if (dl) dl.innerHTML = goiY.ds.map(v => '<option value="' + esc(v.ten) + '">' + esc((v.ma_vt ? 'MVT ' + v.ma_vt : 'Chưa MVT') + ' · ' + (v.dvt || '') + (v.nsx ? ' · ' + v.nsx : '')) + '</option>').join(''); } catch (err) { /* bỏ qua gợi ý */ } }, 250); };
    ve(); box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // Thêm dự trù cho môn thực hành khác (môn chưa có lớp trong TKB học kỳ này, hoặc môn mới)
  async function themMonDTM(hk, daCo) {
    const mons = (await api('mon_ds')).filter(m => daCo.indexOf(m.ma) < 0).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
    moHop('<h2>Thêm dự trù cho môn thực hành khác – ' + esc(hk) + '</h2><form id="f"><label class="f"><span>Môn thực hành</span><select name="mon" required><option value="">— Chọn môn —</option>' +
      mons.map(m => '<option value="' + esc(m.ma) + '">' + esc(m.ten) + (m.so_hc ? ' (có ' + m.so_hc + ' dòng định mức)' : '') + '</option>').join('') + '<option value="~moi">+ Môn mới (chưa có trên web)</option></select></label>' +
      '<div id="o-moi" class="hide">' + o('ten', 'Tên môn thực hành', { ph: 'VD: TH Hóa dược 2' }) + o('ma_hp', 'Mã học phần (nếu có)') + o('bo_mon', 'Bộ môn') + '</div>' +
      '<p class="note">Sau khi chọn, bảng dự trù của môn mở ngay bên dưới để nhập trên web (môn có định mức thì điền sẵn). Cũng có thể bấm "Phiếu dự trù" để gửi môn điền rồi tải file lên.</p>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Tiếp tục – nhập dự trù</button></div></form>');
    const f = $('f'); f.mon.onchange = () => $('o-moi').classList.toggle('hide', f.mon.value !== '~moi');
    f.onsubmit = async (e) => { e.preventDefault(); let ma = f.mon.value;
      if (ma === '~moi') { if (!f.ten.value.trim()) return toast('Nhập tên môn', true); ma = (await chay(e.submitter, () => api('mon_luu', { mon: { ten: f.ten.value.trim(), ma_hp: f.ma_hp.value.trim(), bo_mon: f.bo_mon.value.trim() } }))).ma; }
      dongHop(); await chay(null, () => suaDuTruMon(hk, ma)); };
  }
  async function nhapFileDTM(hk) {
    const mons = await api('mon_ds'), chuan = (t) => boDau(t).replace(/^th\s+/, '').replace(/\s+/g, ' ').trim();
    // đoán môn: trùng mã học phần, rồi trùng tên (bỏ "TH")
    const doan = (m) => (mons.find(x => m.mon && x.ma === m.mon) || mons.find(x => m.ma_hp.some(h => String(x.ma_hp || '').indexOf(h) >= 0)) || mons.find(x => chuan(x.ten) === chuan(m.ten)) || {}).ma || '';
    Q.hopFileExcel('Tải file dự trù của môn', 'Chọn file dự trù theo mẫu kế hoạch vật tư (khối môn "1. TH …" hoặc tên môn ở cột TÊN BÀI TẬP, cột QUI CÁCH VẬT TƯ, MÃ VT, ĐVỊ, SLG/1HS, SLG). File có thể gồm <b>một hay nhiều môn</b>; dự trù cũ của các môn trong file được thay. ' +
      '<br><b>Nhóm (Hóa chất · Dược liệu · Nguyên liệu thực phẩm · Vật tư tiêu hao):</b> nên dùng <b>Phiếu dự trù</b> do hệ thống in (nút "📄 Phiếu dự trù…") – ghi dưới đúng tiêu đề "1. HÓA CHẤT / 2. DƯỢC LIỆU / 3. VẬT TƯ TIÊU HAO" thì xếp đúng 100%. ' +
      'Dự trù chia khối theo nhóm: mỗi nhóm một bảng có dòng tiêu đề nhóm ("HÓA CHẤT", "DƯỢC LIỆU", "VẬT TƯ TIÊU HAO") ngay trên dòng tiêu đề cột – thứ tự nhóm tùy ý, mỗi sheet một môn. ' +
      'File kế hoạch vật tư: mỗi môn chia <b>3 vùng ngăn bằng một dòng trắng</b> – vùng 1 Hóa chất · vùng 2 Dược liệu · vùng 3 Vật tư tiêu hao (môn không có nhóm nào thì để 2 dòng trắng liền nhau); ' +
      'hoặc dòng nhãn ở cột đầu (VD "DƯỢC LIỆU"). Không chia vùng / không nhãn thì hệ thống tự xếp theo tên / mã VT. Xếp nhầm: chuyển nhóm từng dòng ở bảng sửa dự trù hoặc định mức của môn. ' +
      'Dòng không ghi SLG tính bằng SLG/1HS × tổng sĩ số các lớp trong file.', (rows, ten, sheets, docSheet) => {
      // phiếu dự trù (mẫu hệ thống in) hoặc dự trù chia khối theo nhóm (dòng tiêu đề HÓA CHẤT / DƯỢC LIỆU / VẬT TƯ TIÊU HAO trên mỗi bảng):
      // đọc mọi trang tính cùng mẫu – mỗi trang một môn; không thì đọc theo mẫu kế hoạch vật tư
      const laPhieu = Q.docPhieuDuTru(rows), laNhom = !laPhieu && Q.docDuTruNhom(rows, ten), mau = laPhieu ? 'phieu' : laNhom ? 'nhom' : 'kh';
      const docMau = (n) => { const r2 = n === ten ? rows : docSheet(n); return mau === 'phieu' ? Q.docPhieuDuTru(r2) : Q.docDuTruNhom(r2, n); };
      const kh = mau === 'kh' ? Q.docKeHoachVatTu(rows, { monKhongSo: true }) : sheets.map(n => n === ten ? (laPhieu || laNhom) : docMau(n)).filter(p => p && p.dm.length), tong = kh.reduce((a, m) => a + m.dm.length, 0);
      const demNhom = (m) => ['Hóa chất', 'Dược liệu', 'Nguyên liệu thực phẩm', 'Vật tư tiêu hao'].map(n => [n, m.dm.filter(d => d.nhom === n).length]).filter(x => x[1]).map(x => x[0] + ' ' + x[1]).join(' · ');
      const chon = (m, i) => '<select data-i="' + i + '"><option value="">— Bỏ qua —</option>' + mons.map(x => '<option value="' + esc(x.ma) + '"' + (x.ma === doan(m) ? ' selected' : '') + '>' + esc(x.ten) + '</option>').join('') + '</select>';
      $('x-kq').innerHTML = (mau !== 'kh' ? '' : Q.hopFileExcel.chonSheet(ten)) + '<p>' + ({ phieu: 'Phiếu dự trù – ', nhom: 'Dự trù chia theo nhóm (Hóa chất / Dược liệu / Vật tư tiêu hao) – ', kh: 'Kế hoạch vật tư – ' })[mau] + 'đọc được <b>' + kh.length + '</b> môn, <b>' + tong + '</b> dòng dự trù. Kiểm tra cột "Môn trên web" (đã đoán theo mã môn / mã học phần / tên môn).</p>' +
        '<div class="tbl-wrap" style="max-height:300px"><table><thead><tr><th>Môn trong file</th><th class="num">Lớp</th><th class="num">Sĩ số</th><th class="num">Dòng</th><th>Môn trên web</th></tr></thead><tbody>' +
        kh.map((m, i) => '<tr><td>' + esc(m.ten) + '<div class="note mono">' + esc(m.ma_hp.join(', ')) + '</div><div class="note">' + esc(demNhom(m)) + '</div></td><td class="num">' + m.lop.length + '</td><td class="num">' + m.lop.reduce((a, l) => a + (+l.si_so || 0), 0) + '</td><td class="num">' + m.dm.length + '</td><td>' + chon(m, i) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="modal-foot"><button class="btn o" data-dong>Hủy</button><button class="btn" id="x-ok">Lưu dự trù ' + esc(hk) + '</button></div>';
      Q.hopFileExcel.ganSheet();
      $('x-ok').onclick = async (e) => {
        const ds = kh.map((m, i) => Object.assign({}, m, { mon: $('x-kq').querySelector('[data-i="' + i + '"]').value })).filter(m => m.mon);
        if (!ds.length) return toast('Chọn môn trên web cho ít nhất một môn trong file', true);
        const tep = (($('x-file').files || [])[0] || {}).name || '';
        const r = await chay(e.target, () => api('dtm_nhap', { hk, ds, tep }));
        dongHop(); toast('Đã lưu dự trù ' + r.mon.length + ' môn · ' + r.so_dong + ' dòng' + ttBB(r)); dieuHuong();
      };
    }, /du tru|DUOC|KH|HK/i);
  }
  // ---- Mã dự trù cho GV (mỗi mã: một môn – một học kỳ, hạn tự đặt) – GV mở trang dùng chung bằng mã, gửi đề nghị; admin duyệt ----
  const linkDTM = (ma) => Q.trangCongKhai() + '#/DT/' + ma;
  async function hopMaGV(hk, mon) {
    const ds = await api('dtm_ma_ds', { hk, mon: mon.mon }), hn = homNay(), han14 = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    const tt = (x) => x.trang_thai !== 'Hiệu lực' ? '<span class="tag t-gray">Thu hồi</span>' : x.han < hn ? '<span class="tag t-bad">Hết hạn</span>' : '<span class="tag t-ok">Hiệu lực</span>';
    moHop('<h2>🔑 Mã dự trù cho GV – ' + esc(mon.ten) + ' (' + esc(hk) + ')</h2><p class="note">Mã chỉ mở được dự trù của <b>đúng môn này</b> trên trang dùng chung (mục Giảng viên – thiết bị → Dự trù hóa chất môn học). ' +
      'GV sửa bản nháp và gửi đề nghị; <b>chỉ admin duyệt</b> mới áp vào dự trù gốc. Hết hạn hoặc thu hồi thì mã không dùng được nữa.</p>' +
      '<form id="f-ma" class="form-grid">' + o('han', 'Hạn dùng *', { type: 'date', v: han14 }) + o('ghi_chu', 'Ghi chú (GV nhận mã)', { ph: 'VD: ThS. Nguyễn Văn A – 0901…' }) + '<div class="f" style="align-self:end"><button class="btn">Cấp mã mới</button></div></form>' +
      '<div id="ma-moi"></div><h2 style="margin-top:14px">Mã đã cấp (' + ds.length + ')</h2>' + (ds.length ? '<div class="tbl-wrap"><table><thead><tr><th>Mã</th><th>Hạn dùng</th><th>Trạng thái</th><th>Ghi chú</th><th>Cấp lúc</th><th></th></tr></thead><tbody>' +
        ds.map(x => '<tr><td class="mono"><b>' + esc(x.ma) + '</b></td><td>' + esc(ngayVN(x.han)) + '</td><td>' + tt(x) + '</td><td class="note">' + esc(x.ghi_chu) + '</td><td class="note">' + esc(ngayVN(x.tao)) + ' · ' + esc(x.nguoi) + '</td><td class="btns">' +
          (x.con_hieu_luc ? '<button class="btn o sm" data-xem-ma="' + esc(x.ma) + '">Link / QR</button><button class="btn red o sm" data-thu-ma="' + esc(x.ma) + '">Thu hồi</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="note">Chưa cấp mã nào.</p>') +
      '<div class="modal-foot"><button class="btn o" data-dong>Đóng</button></div>');
    const hien = async (ma, han) => {
      const l = linkDTM(ma), qr = await anhQR(l);
      $('ma-moi').innerHTML = '<div class="card" style="text-align:center;margin-top:10px"><div class="note">Gửi GV mã hoặc link / mã QR dưới đây' + (han ? ' – hạn dùng đến <b>' + esc(ngayVN(han)) + '</b>' : '') + '</div>' +
        '<div class="mono" style="font-size:26px;font-weight:700;letter-spacing:2px;margin:6px 0">' + esc(ma) + '</div>' + (qr ? '<img src="' + qr.dataUrl + '" alt="QR" style="width:160px;height:160px">' : '') +
        '<div style="display:flex;gap:6px;margin-top:6px"><input type="text" readonly value="' + esc(l) + '" style="flex:1" id="ma-link"><button type="button" class="btn o sm" id="ma-chep">Chép link</button></div></div>';
      $('ma-chep').onclick = () => { $('ma-link').select(); try { navigator.clipboard.writeText(l); } catch (e) { document.execCommand('copy'); } toast('Đã chép link'); };
    };
    $('f-ma').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); if (!v.han) return toast('Chọn hạn dùng', true);
      const x = await chay(e.submitter, () => api('dtm_cap_ma', { hk, mon: mon.mon, han: v.han, ghi_chu: v.ghi_chu })); toast('Đã cấp mã ' + x.ma); await hopMaGV(hk, mon); await hien(x.ma, x.han); };
    document.querySelectorAll('[data-xem-ma]').forEach(b => { b.onclick = () => hien(b.dataset.xemMa, (ds.find(x => x.ma === b.dataset.xemMa) || {}).han); });
    document.querySelectorAll('[data-thu-ma]').forEach(b => { b.onclick = async (e) => { if (!confirm('Thu hồi mã ' + b.dataset.thuMa + '? GV sẽ không mở / gửi được bằng mã này nữa.')) return;
      await chay(e.target, () => api('dtm_thu_hoi_ma', { ma: b.dataset.thuMa })); toast('Đã thu hồi mã'); hopMaGV(hk, mon); }; });
  }
  // xem đề nghị: so sánh với dự trù gốc (thêm / sửa / bỏ) → Duyệt (áp vào dự trù gốc) hoặc Trả lại (kèm lý do)
  async function hopDeNghiDTM(id) {
    const r = await api('dtm_dn_ct', { id }), MAU = { them: '#E8F5E9', sua: '#FFF8E1', bo: '#FDECEA', giu: '' }, NHAN = { them: 'Thêm', sua: 'Sửa', bo: 'Bỏ', giu: 'Giữ' };
    const sl = (x) => !x ? '' : (x.dm !== '' && x.dm != null ? fmt(x.dm) + ' / SV → ' : '') + fmt(x.sl) + ' ' + esc(x.dvt || '');
    const dem = (k) => r.so_sanh.filter(x => x.loai === k).length, cho = r.trang_thai === 'Chờ duyệt';
    moHop('<h2>📨 Đề nghị dự trù ' + esc(r.id) + ' – ' + esc(r.ten_mon) + ' (' + esc(r.hk) + ')</h2>' +
      '<p>GV: <b>' + esc(r.gv) + '</b> ' + esc([r.ma_so, r.sdt].filter(Boolean).join(' · ')) + ' · gửi ' + esc(ngayVN(r.tg)) + ' · tổng SV ' + esc(r.si_so) + ' · trạng thái <b>' + esc(r.trang_thai) + '</b>' + (r.ly_do ? ' – ' + esc(r.ly_do) : '') + '</p>' +
      (r.ghi_chu ? '<p class="note">Ghi chú của GV: ' + esc(r.ghi_chu) + '</p>' : '') +
      '<p><span class="tag" style="background:' + MAU.them + '">' + dem('them') + ' thêm</span> <span class="tag" style="background:' + MAU.sua + '">' + dem('sua') + ' sửa</span> <span class="tag" style="background:' + MAU.bo + '">' + dem('bo') + ' bỏ</span> <span class="tag t-gray">' + dem('giu') + ' giữ nguyên</span>' +
      (r.co_goc ? '' : ' <span class="note">(môn chưa có dự trù gốc – mọi dòng là thêm mới)</span>') + ' <label class="check" style="display:inline-flex;margin-left:8px"><input type="checkbox" id="chi-doi" checked> Chỉ hiện dòng thay đổi</label></p>' +
      '<div class="tbl-wrap" style="max-height:380px"><table id="bang-dn"><thead><tr><th></th><th>Nhóm</th><th>Tên – quy cách</th><th>Dự trù gốc</th><th>GV đề nghị</th><th>Ghi chú</th></tr></thead><tbody>' +
      r.so_sanh.map(x => '<tr data-loai="' + x.loai + '" style="background:' + MAU[x.loai] + '"><td><b>' + NHAN[x.loai] + '</b></td><td class="note">' + esc(x.nhom) + '</td><td' + (x.loai === 'bo' ? ' style="text-decoration:line-through"' : '') + '>' + esc(x.ten) + '</td><td>' + sl(x.cu) + '</td><td><b>' + sl(x.moi) + '</b></td><td class="note">' + esc(x.ghi_chu || '') + '</td></tr>').join('') +
      '</tbody></table></div>' + (cho ? '<label class="check" style="margin-top:10px"><input type="checkbox" id="dn-cap-dm"> <span><b>Cập nhật luôn vào định mức chuẩn của môn</b> <span class="note">(Môn & định mức – dùng cho các học kỳ sau): hóa chất mới có ĐM 1 SV → thêm vào định mức đúng nhóm; hóa chất đã có mà ĐM khác → sửa ĐM. ' +
        'Dòng chỉ ghi SL tổng không đưa vào; dòng GV bỏ không xóa khỏi định mức.</span></span></label>' : '') +
      '<div class="modal-foot"><button class="btn o" data-dong>Đóng</button>' + (cho ? '<button class="btn red o" id="dn-tra">↩ Trả lại</button><button class="btn" id="dn-duyet">✓ Duyệt – áp vào dự trù gốc</button>' : '') + '</div>');
    const loc = () => document.querySelectorAll('#bang-dn tr[data-loai]').forEach(tr => { tr.style.display = $('chi-doi').checked && tr.dataset.loai === 'giu' ? 'none' : ''; });
    $('chi-doi').onchange = loc; loc();
    if (!cho) return;
    $('dn-duyet').onclick = async (e) => { if (!confirm('Duyệt đề nghị ' + r.id + '? Dự trù gốc của môn ' + r.ten_mon + ' được thay bằng bản GV đề nghị (thu hồi được ở Lịch sử tải file).')) return;
      const k = await chay(e.target, () => api('dtm_dn_duyet', { id, cap_dm: $('dn-cap-dm').checked })); dongHop();
      toast('Đã duyệt – dự trù ' + r.ten_mon + ' cập nhật' + ttBB(k) + (k.dinh_muc ? ' · định mức chuẩn: thêm ' + k.dinh_muc.them + ', sửa ' + k.dinh_muc.sua + ' dòng' : '')); dieuHuong(); };
    $('dn-tra').onclick = async (e) => { const ly = prompt('Lý do trả lại (GV sẽ thấy khi mở bằng mã):'); if (!ly || !ly.trim()) return;
      await chay(e.target, () => api('dtm_dn_tra', { id, ly_do: ly.trim() })); dongHop(); toast('Đã trả lại đề nghị ' + r.id); dieuHuong(); };
  }
  const fmtO = (v) => v === '' || v == null ? '' : fmt(v);
  // biên bản hóa chất cập nhật theo dự trù vừa lưu
  const ttBB = (r) => { const b = r.bien_ban || {}, n = (b.tao || []).length + (b.cap_nhat || []).length; return n ? ' · biên bản hóa chất: ' + (b.tao || []).length + ' tạo mới, ' + (b.cap_nhat || []).length + ' cập nhật theo dự trù' : ''; };
  function veDoiChieuDTM(r) {
    const lech = r.dong.filter(x => x.danh_gia !== 'Khớp' && x.danh_gia !== 'Chưa bàn giao');
    $('kq').innerHTML = '<div class="card"><div class="btns" style="justify-content:space-between"><h2 style="margin:0">Đối chiếu dự trù – bàn giao: ' + esc(r.ten) + '</h2>' +
      '<span class="btns"><label class="check" style="margin:0"><input type="checkbox" id="chi-lech"> Chỉ dòng lệch – giao thiếu / vượt / ngoài dự trù (' + lech.length + ')</label><button class="btn o sm" id="b-in-dc">🖨 In / tải Excel</button></span></div>' +
      '<p class="note">Dự trù: ' + esc(r.tep || '') + ' · ' + esc(ngayVN(r.ngay)) + ' · lớp ' + esc(r.lop.map(l => l.lop + ' (' + l.si_so + ')').join(', ')) + '<br>Biên bản: ' +
        (r.bien_ban.length ? r.bien_ban.map(b => '<a href="#/bien-ban/' + encodeURIComponent(b.id) + '">' + esc(b.id) + '</a> (' + esc(b.trang_thai) + ')').join(', ') : 'chưa có biên bản hóa chất của môn trong học kỳ') + '</p>' +
      '<div class="tbl-wrap"><table id="bang-dc"><thead><tr><th>STT</th><th>Tên – quy cách</th><th>Mã VT</th><th>ĐVT</th><th class="num">Dự trù</th><th class="num">Đã bàn giao</th><th class="num">Hoàn trả</th><th class="num">Chênh lệch</th><th>Đánh giá</th></tr></thead><tbody>' +
      r.dong.map(x => '<tr data-dg="' + esc(x.danh_gia) + '"><td>' + esc(x.stt) + '</td><td>' + esc(x.ten) + '</td><td class="mono">' + esc(x.ma_vt) + '</td><td>' + esc(x.dvt) + '</td><td class="num">' + fmtO(x.du_tru) + '</td><td class="num">' + fmtO(x.ban_giao) +
        '</td><td class="num">' + fmtO(x.tra) + '</td><td class="num">' + (x.chenh ? '<b style="color:' + (x.chenh > 0 ? 'var(--warn,#B7791F)' : 'var(--bad)') + '">' + (x.chenh > 0 ? '+' : '') + fmt(x.chenh) + '</b>' : '') + '</td><td><span class="tag ' + (MAU_DG[x.danh_gia] || 't-gray') + '">' + esc(x.danh_gia) + '</span></td></tr>').join('') + '</tbody></table></div></div>';
    $('chi-lech').onchange = (e) => $('bang-dc').querySelectorAll('tr[data-dg]').forEach(tr => { tr.style.display = e.target.checked && (tr.dataset.dg === 'Khớp' || tr.dataset.dg === 'Chưa bàn giao') ? 'none' : ''; });
    $('b-in-dc').onclick = () => window.PTN_IN.xemTruoc({ ten: 'Doi chieu du tru ' + r.mon + ' ' + homNay(), trang: [trangDoiChieu(r)] });
  }
  // Biểu mẫu đối chiếu một môn
  function trangDoiChieu(r, ten) {
    return window.PTN_IN.bieuMau({ ten: ten || ('Đối chiếu ' + r.ten).slice(0, 28), tieuDe: 'BẢNG ĐỐI CHIẾU DỰ TRÙ – BÀN GIAO HÓA CHẤT, VẬT TƯ',
      phuDe: ['Môn: ' + r.ten + ' – ' + r.hk + (r.lop.length ? ' · Lớp: ' + r.lop.map(l => l.lop).join(', ') + ' (' + r.lop.reduce((a, l) => a + (+l.si_so || 0), 0) + ' SV)' : ''),
        'Biên bản: ' + (r.bien_ban.map(b => b.id).join(', ') || 'chưa có')], nguoiLap: (window.PTN_KY || {}).nguoi_lap || S.toi.nguoi.ten, huong: 'ngang',
      ghiChu: 'Đã bàn giao = thực nhận + bổ sung trên biên bản bàn giao hóa chất. Chênh lệch = đã bàn giao − dự trù (âm: bàn giao thiếu; dương: bàn giao vượt).',
      cot: ['STT', 'Tên – quy cách', 'Mã VT', 'ĐVT', { ten: 'Dự trù', so: 1 }, { ten: 'Đã bàn giao', so: 1 }, { ten: 'Hoàn trả', so: 1 }, { ten: 'Chênh lệch', so: 1 }, 'Đánh giá', 'Ghi chú'],
      dong: r.dong.map((x, i) => [i + 1, x.ten, x.ma_vt, x.dvt, x.du_tru, x.ban_giao, x.tra, x.chenh || '', x.danh_gia, x.ghi_chu || '']) });
  }
  // File in / tải: (1) tình hình thu thập, (2) dự trù các môn đã thu (mẫu kế hoạch vật tư), (3) đối chiếu từng môn
  function fileDTM(x) {
    const IN = window.PTN_IN, dung = {};
    const t1 = IN.bieuMau({ ten: 'Tổng hợp thu thập', tieuDe: 'TÌNH HÌNH THU THẬP DỰ TRÙ HÓA CHẤT – VẬT TƯ CÁC MÔN THỰC HÀNH', phuDe: 'Khoa Khoa học Sức khỏe – ' + x.hk + ', lập ngày ' + ngayVN(homNay()), nguoiLap: (window.PTN_KY || {}).nguoi_lap || S.toi.nguoi.ten, huong: 'ngang',
      cot: ['Môn thực hành', 'Mã học phần', { ten: 'Số lớp', so: 1 }, { ten: 'Sĩ số', so: 1 }, 'Dự trù', { ten: 'Số dòng', so: 1 }, 'Ngày nộp', 'Biên bản hóa chất', { ten: 'Dòng khớp', so: 1 }, { ten: 'Chưa giao', so: 1 }, { ten: 'Dòng lệch', so: 1 }],
      dong: x.tong.map(t => [t.ten, t.ma_hp, t.so_lop, t.si_so, t.co_du_tru ? 'Đã nộp' : 'Chưa nộp', t.so_dong || '', ngayVN((t.ngay || '').slice(0, 10)), t.bien_ban.join(', '), t.co_du_tru ? t.khop : '', t.co_du_tru ? t.chua_giao : '', t.co_du_tru ? t.lech : '']),
      tong: undefined });
    const trang = [t1];
    if (x.doi_chieu.length) {
      const kh = window.PTN_MAU.duTru({ hk: x.hk, dot: 'HK', ngay_nop: '', tong: [], da_cap: [], ky: x.ky,
        khoi: x.doi_chieu.map(r => ({ ten_mon: r.ten, si_so: r.lop.reduce((a, l) => a + (+l.si_so || 0), 0), lop: r.lop,
          dong: r.dong.filter(d => d.du_tru !== '').map(d => ({ ten: d.ten, ma_vt: d.ma_vt, nsx: d.nsx || '', dvt: d.dvt, dm: d.dm, sl: d.du_tru, tru: 0 })) })) });
      trang.push(Object.assign({}, kh.s2, { ten: 'Dự trù các môn ' + x.hk }));
      x.doi_chieu.forEach(r => { let ten = ('ĐC ' + r.ten).slice(0, 28), k = ten, i = 1; while (dung[k]) k = ten.slice(0, 25) + ' ' + (++i); dung[k] = 1; trang.push(trangDoiChieu(r, k)); });
    }
    return { ten: 'Du tru cac mon ' + x.hk + ' ' + homNay(), trang };
  }

  // ---------------- Đăng ký trang ----------------
  Q.taiMauKho = taiMauKho;
  Q.hopDon = (id) => hopDon(id); // mở hộp đơn từ trang khác (lịch khung giờ của thiết bị) // tạo bộ file mẫu (kiem-thu)
  Object.assign(Q.TUYEN, {
    'tong-quan': manHomNay, 'don': manDon, 'chia-khoa': manChiaKhoa, 'chia-khoa': manChiaKhoa, 'de-tai': manDeTai, 'nguoi-dung': manNguoiDung, 'kho': (p) => manKho(p, 'HC'), 'kho-dl': manKhoDL, 'bao-cao': manBaoCao, 'so': manSo, 'cai-dat': manCaiDat, 'bien-ban': manBB
  });
})();
