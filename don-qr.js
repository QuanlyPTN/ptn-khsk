/* Đơn / phiếu điền sẵn cho các mã QR1 – QR6, QR8 (QR7 dùng đơn Phụ lục 1A – 3 trong don-phu-luc.js).
   Cùng khuôn với đơn Phụ lục: đầu trang Trường – Khoa | Quốc hiệu; "Mẫu QRx", mã đơn, mã QR ở chân trang góc phải; lề hai bên đều, ngày theo ngày duyệt,
   xem trước A4 trên trang + In + file Word .docx. QR2 bám mẫu "Đơn đề nghị mượn thiết bị dài ngày (GV) – Mẫu QR2". Dùng chung trang công khai và trang quản lý. */
(function () {
  'use strict';
  const D = window.PTN_DON, { R, GT, P, TRONG, bang, ky, chan, dsSo, ngay } = D;
  const gio = (s) => String(s || '').slice(11, 16), soVN = (n) => n === '' || n == null ? '' : (Math.round(+n * 1000) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 });
  const buoc = (d, re) => (d.xu_ly || []).filter(x => re.test(x.hd)).pop(); // bước xử lý gần nhất khớp tên
  // ngày ghi cuối đơn: ngày duyệt; đơn không qua bước duyệt (QR5, giao thẳng) → ngày giao / ngày sử dụng; chưa xử lý → để chấm
  function ngayKy(d) {
    const b = buoc(d, /^Duyệt$/) || buoc(d, /^(Đã giao|Đã cấp|Giao chìa)/) || (d.qr === 'QR5' ? { tg: d.tu_ngay } : null), m = b && /^(\d{4})-(\d{2})-(\d{2})/.exec(b.tg || '');
    return 'TP. Hồ Chí Minh, ngày ' + (m ? m[3] + ' tháng ' + m[2] + ' năm ' + m[1] : '…… tháng …… năm 20……');
  }
  const gv = (d) => d.doi_tuong === 'Giảng viên';
  // đầu đơn: Trường – Khoa | Quốc hiệu, tiêu đề ("Mẫu QRx", mã đơn, mã QR in ở chân trang góc phải – xem khoi)
  const dau = (ma, tieuDe, phu) => [{ hd: 1 }, TRONG, P(R(tieuDe, { b: 1, sz: 28 }), { al: 'center' })].concat(phu ? [P(R(phu, { b: 1 }), { al: 'center' })] : []);
  const kinhGui = (ds) => [P([R('Kính gửi:  ', { i: 1 }), ds[0]], { ind: { left: 1134 } })].concat(ds.slice(1).map(x => P(x, { ind: { left: 2268 } })));
  // thông tin người đăng ký (SV: MSSV, lớp, GVHD; GV: mã viên chức, bộ môn)
  const nguoi = (d) => [P(['Tôi tên: ', GT(d.ho_ten, 22), (gv(d) ? '   Mã viên chức: ' : '   MSSV: '), GT(d.ma_so, 8)]),
    P([gv(d) ? 'Bộ môn: ' : 'Lớp: ', GT(gv(d) ? d.bo_mon : d.lop, 16), '   Điện thoại: ', GT(d.sdt, 8)]), P(['Email: ', GT(d.email, 30)])]
    .concat(!gv(d) && d.nd.gvhd ? [P(['Giảng viên hướng dẫn: ', GT(d.nd.gvhd, 26)])] : []);
  const thoiGian = (a, b) => [ngay(a), gio(a) && gio(a) + ' giờ', '→', ngay(b), gio(b) && gio(b)].filter(Boolean).join(' ');
  // người giải quyết: họ tên + tài khoản đăng nhập web quản lý PTN (đơn xử lý trước 25/10/2026 chỉ có họ tên)
  const nguoiGQ = (t) => 'Người giải quyết: ' + t.nguoi + (t.email ? ' – ' + t.email : '');
  const ghiChuTra = (d) => { const t = buoc(d, /^(Nhận trả|Nhận lại chìa khóa|Trả tủ|Kết thúc sử dụng)/); return t ? [P([R('Xác nhận trả: ', { b: 1 }), R(ngay(t.tg) + ' ' + gio(t.tg) + (t.nd ? ' – ' + t.nd : '') + ' (' + nguoiGQ(t) + ')')])] : []; };
  const cuoi = (d, dsKy, trong) => [P(R(ngayKy(d), { i: 1 }), { al: 'right' }), ky(dsKy, trong == null ? 3 : trong)];
  // bảng thiết bị của đơn: tb_ct (chi tiết) hoặc ten_tb
  // tủ của đơn QR6: "tủ số 05 (phòng D11.02), tủ số 07 (phòng D11.03)"
  const tuDon = (d) => { const ps = String(d.phong || '').split(/\s*,\s*/); return String(d.tu || '').split(/\s*,\s*/).filter(Boolean).map((so, i) => /^HL-/.test(ps[i] || ps[0]) ? 'ô số ' + so + ' (tủ sắt hành lang ' + (ps[i] || ps[0]).replace(/^HL-(.+)-(\d+)$/, '$1 – Tủ $2') + ')' : 'tủ số ' + so + ' (phòng ' + (ps[i] || ps[0]) + ')').join(', ') || 'tủ số ……… tại phòng ………'; };
  // thiết bị gõ tay ngoài danh sách (QR2) đã nằm cuối ten_tb; tb_ct chỉ có thiết bị trong danh mục
  const dsTB = (d) => {
    const nd = d.nd || {}, khac = (nd.tb_khac_ds || []).map(x => ({ ten: x.ten + (x.ghi_chu ? ' (' + x.ghi_chu + ')' : ''), sl: x.sl, tinh_trang: x.tinh_trang, ngoai: 1 }));
    if (khac.length) return (d.tb_ct && d.tb_ct.length ? d.tb_ct : (d.ten_tb || []).slice(0, (d.ten_tb || []).length - khac.length).map(t => ({ ten: t }))).concat(khac);
    return d.tb_ct && d.tb_ct.length ? d.tb_ct.concat((d.ten_tb || []).slice(d.tb_ct.length).map(t => ({ ten: t }))) : (d.ten_tb || []).map(t => ({ ten: t }));
  };

  // QR1 in đủ thiết bị đã đăng ký, xếp theo từng phòng; thiết bị không có phòng (nhập tay) ở cuối
  const theoPhong = (ds) => ds.slice().sort((a, b) => !a.phong - !b.phong || String(a.phong || '').localeCompare(String(b.phong || '')));
  const MAU = {
    QR1: (d) => d.nd && d.nd.muc === 'ngoai_gio' ? NG(d) : dau('QR1', 'ĐƠN ĐỀ NGHỊ MƯỢN PHÒNG, THIẾT BỊ – DỤNG CỤ', '(SỬ DỤNG TRONG NGÀY)').concat(
      kinhGui(['Bộ phận quản lý Phòng thí nghiệm Khoa Khoa học Sức khỏe.']), nguoi(d),
      [P(['Tôi làm đơn này kính đề nghị bộ phận quản lý PTN cho phép mượn phòng ', GT(d.phong, 6), ' và các thiết bị, dụng cụ dưới đây.'], { al: 'both' }),
        P(['Mục đích: ', GT(d.nd.muc_dich || d.nd.noi_dung, 34)], { al: 'both' }),
        P(['Thời gian sử dụng: ngày ', R(ngay(d.tu_ngay), { b: 1 }), ', từ ', R(gio(d.tu_ngay) || '……', { b: 1 }), ' đến ', R(gio(d.den_ngay) || '……', { b: 1 })]),
        bang([600, 3000, 1300, 1100, 1536, 1535], ['STT', 'Tên thiết bị', 'Mã tài sản', 'Phòng', 'Tình trạng khi nhận', 'Tình trạng khi trả'], theoPhong(dsTB(d)).map((t, i) => [i + 1, t.ten + (t.model ? ' – ' + t.model : ''), t.ma_ts || '', t.phong || '', '', '']), 3),
        ...(d.nd.dung_cu && !d.nd.dung_cu_ds ? [P(['Thiết bị, dụng cụ mượn thêm: ', GT(d.nd.dung_cu, 30)], { al: 'both' })]
          : [P(R('Thiết bị, dụng cụ mượn thêm:', { b: 1 })), bang([700, 4300, 1000, 3071], ['STT', 'Tên thiết bị, dụng cụ', 'SL', 'Ghi chú'], (d.nd.dung_cu_ds || []).map((x, i) => [i + 1, x.ten, x.sl, x.ghi_chu || '']), 2)]), TRONG,
        P(R('Tôi cam kết:', { b: 1 }))], dsSo(['Sử dụng đúng mục đích, đúng phòng và thời gian đã đăng ký; quét mã QR5 trước khi sử dụng thiết bị.',
        'Vận hành thiết bị theo hướng dẫn; báo ngay cho PTN khi có sự cố.', 'Trả đúng giờ, đầy đủ và đúng tình trạng như khi nhận; vệ sinh phòng, tắt điện, khóa nước trước khi ra về.',
        'Bồi thường những hư hỏng, mất mát do lỗi chủ quan gây ra.']), ghiChuTra(d),
      cuoi(d, [['NGƯỜI MƯỢN', d.ho_ten], gv(d) ? 'QUẢN LÝ PHÒNG' : ['GIẢNG VIÊN HƯỚNG DẪN', d.nd.gvhd], 'QUẢN LÝ PTN'])),

    // bám "Mẫu QR2"
    QR2: (d) => dau('QR2', 'ĐƠN ĐỀ NGHỊ MƯỢN THIẾT BỊ DÀI NGÀY', '(DÀNH CHO GIẢNG VIÊN – TỪ 02 NGÀY TRỞ LÊN)').concat(
      kinhGui(['- Ban lãnh đạo Khoa Khoa học Sức khỏe;', '- Bộ phận quản lý Phòng thí nghiệm Khoa.']),
      [P(['Tôi tên: ', GT(d.ho_ten, 22), '  Mã viên chức: ', GT(d.ma_so, 8)]), P(['Bộ môn: ', GT(d.bo_mon, 22), '  Điện thoại: ', GT(d.sdt, 8)]), P(['Email: ', GT(d.email, 34)]),
        P('Tôi làm đơn này kính đề nghị BLĐ Khoa và bộ phận quản lý PTN cho phép mượn các thiết bị dưới đây.', { al: 'both' }), P(R('Mục đích mượn:', { b: 1 })),
        P([(d.lop_hp || d.nd.dung_cho === 'lop' ? '☒' : '☐') + '  Phục vụ lớp thực hành – Học phần / mã LHP: ', GT(d.lop_hp ? (d.nd.ten_mon ? d.nd.ten_mon + ' / ' : '') + String(d.lop_hp).slice(0, 10) : d.nd.dung_cho === 'lop' ? d.nd.ten_mon || '' : '', 16)], { ind: { left: 360 } }),
        P([(d.hs ? '☒' : '☐') + '  Phục vụ đồ án, KLTN, NCKH của SV – Đề tài / nhóm SV: ', GT(d.hs ? d.hs + (d.nd.ten_hs ? ' – ' + d.nd.ten_hs : '') : '', 10)], { ind: { left: 360 } }),
        P([(!d.lop_hp && !d.hs && d.nd.dung_cho !== 'lop' ? '☒' : '☐') + '  Khác: ', GT(!d.lop_hp && !d.hs && d.nd.dung_cho !== 'lop' ? d.nd.muc_dich : '', 30)], { ind: { left: 360 } })]
        .concat(d.nd.muc_dich && (d.lop_hp || d.hs) ? [P(['Nội dung sử dụng: ', R(d.nd.muc_dich, { b: 1 })], { ind: { left: 360 } })] : []),
      [P(['Thời gian mượn: từ ngày ', R(ngay(d.tu_ngay), { b: 1 }), ' đến ngày ', R(ngay(d.den_ngay), { b: 1 })]),
        P(['Nơi sử dụng (phòng): ', GT(d.nd.noi_su_dung || d.phong, 22)]),
        bang([594, 1294, 2686, 559, 1197, 1395, 1345], ['STT', 'Mã tài sản', 'Tên thiết bị (model, số serial)', 'SL', 'Phòng hiện tại', 'Tình trạng khi nhận', 'Tình trạng khi trả'],
          dsTB(d).map((t, i) => [i + 1, t.ma_ts || (t.ngoai ? 'Ngoài DS' : ''), [t.ten, t.model, t.serial && 'S/N ' + t.serial].filter(Boolean).join(' – '), t.sl || 1, t.phong || '', t.tinh_trang || '', '']), 3),
        P(R('Tôi cam kết:', { b: 1 }))],
      ['Sử dụng thiết bị đúng mục đích, đúng nơi đã đăng ký; không cho người khác mượn lại.', 'Bảo quản, vận hành theo hướng dẫn sử dụng; báo ngay cho PTN khi có sự cố (theo Biểu mẫu báo hỏng thiết bị).',
        'Trả đúng hạn, đầy đủ phụ kiện và đúng tình trạng như khi nhận; muốn gia hạn phải đăng ký lại.', 'Bồi thường những hư hỏng, mất mát do lỗi chủ quan gây ra.']
        .map((x, i) => P((i + 1) + '. ' + x, { al: 'both', ind: { left: 567 } })),
      [P([R('Ghi chú: ', { i: 1 }), 'Giảng viên đăng ký trực tuyến qua mã QR2; đơn được lưu trên hệ thống quản lý PTN, không cần ký và nộp bản giấy. Việc bồi thường (nếu có) được xử lý theo Điều 18 Quy định quản lý, sử dụng phòng TN – TH của Khoa.'], { al: 'both' })],
      ghiChuTra(d), cuoi(d, [['GIẢNG VIÊN MƯỢN', d.ho_ten], 'QUẢN LÝ PTN', 'BAN LÃNH ĐẠO KHOA'])),

    QR3: (d) => { const cap = d.trang_thai === 'Đã cấp phát';
      return dau('QR3', 'PHIẾU ĐỀ NGHỊ CẤP BỔ SUNG HÓA CHẤT – VẬT TƯ', '(NGOÀI SỐ LƯỢNG ĐÃ BÀN GIAO THEO BIÊN BẢN)').concat(
        kinhGui(['Bộ phận quản lý Phòng thí nghiệm Khoa Khoa học Sức khỏe.']), nguoi(d),
        [P(['Môn thực hành: ', GT(d.nd.ten_mon || d.ten_bb, 24), '   Phòng: ', GT(d.phong, 6)]),
          P(['Giảng viên phụ trách: ', GT(d.nd.gvhd, 26)])].concat(d.nd.bai ? [P(['Bài thực hành: ', R(d.nd.bai, { b: 1 })])] : [], d.nd.ly_do ? [P(['Lý do cấp bổ sung: ', R(d.nd.ly_do, { b: 1 })], { al: 'both' })] : [], [
          P(['Ngày cần: ', d.den_ngay ? R(ngay(d.den_ngay), { b: 1 }) : '……/……/20……']),
          bang([700, 3400, 900, 900, 1100, 1100, 971], ['STT', 'Tên hóa chất – vật tư', 'Mã VT', 'ĐVT', 'SL đề nghị', 'SL thực cấp', 'Ghi chú'],
            (d.nd.dong || []).map((x, i) => [i + 1, x.ten + (x.dong ? '' : ' (*)'), x.ma_vt || '', x.dvt || '', soVN(x.sl_dk != null ? x.sl_dk : x.sl), cap ? soVN(x.sl) : '', x.ghi_chu || '']), 3),
          P([R('Ghi chú: ', { i: 1 }), (d.nd.khong_bb ? 'Môn ngoài thời khóa biểu: số lượng thực cấp lưu theo phiếu này, không cộng vào biên bản bàn giao hóa chất của lớp.' : '(*) ngoài danh mục biên bản. Số lượng thực cấp được cộng vào cột "Bổ sung" của biên bản bàn giao hóa chất' + (d.bb ? ' số ' + d.bb : '') + '.') + (d.nd.dang_ky_thay ? ' ' + d.nd.dang_ky_thay + '.' : '')], { al: 'both' })]),
          // QR3 do giảng viên quét: người đề nghị chính là GV phụ trách → 2 chỗ ký; chỗ ký rộng thêm 2 dòng (28/12/2026)
          cuoi(d, gv(d) ? [['GIẢNG VIÊN ĐỀ NGHỊ', d.ho_ten], 'CÁN BỘ PTN CẤP'] : [['NGƯỜI ĐỀ NGHỊ', d.ho_ten], ['GIẢNG VIÊN PHỤ TRÁCH', d.nd.gvhd], 'CÁN BỘ PTN CẤP'], 5)); },

    QR4: (d) => dau('QR4', 'PHIẾU MƯỢN CHÌA KHÓA PHÒNG THỰC HÀNH', '(GIẢNG VIÊN MƯỢN TẠI PHÒNG BẢO VỆ)').concat(
      kinhGui(['- Bộ phận Bảo vệ;', '- Bộ phận quản lý Phòng thí nghiệm Khoa Khoa học Sức khỏe.']),
      [P(['Tôi tên: ', GT(d.ho_ten, 22), '  Mã viên chức: ', GT(d.ma_so, 8)]), P(['Bộ môn: ', GT(d.bo_mon, 22), '  Điện thoại: ', GT(d.sdt, 8)]),
        P(['Đề nghị mượn chìa khóa ' + (String(d.phong).indexOf(',') > 0 ? 'các phòng ' : 'phòng '), GT(d.phong, 6), ' để: ', GT(d.nd.muc_dich || d.nd.hoc_phan, 24)], { al: 'both' }),
        P(['Học phần / nội dung: ', GT(d.nd.hoc_phan, 30)]),
        bang([700, 1800, 2000, 2000, 2571], ['STT', 'Phòng', 'Nhận chìa (ngày, giờ)', 'Trả chìa dự kiến', 'Ghi chú'], String(d.phong || '').split(/\s*,\s*/).map((p, i) => [i + 1, p, ngay(d.tu_ngay) + ' ' + gio(d.tu_ngay), gio(d.den_ngay), i ? '' : d.nd.ghi_chu || '']), 1),
        P(R('Tôi cam kết:', { b: 1 }))], dsSo(['Giữ chìa khóa cẩn thận, không giao cho người khác.', 'Khóa cửa, tắt điện, khóa nước khi rời phòng.', 'Trả chìa khóa cho Bộ phận Bảo vệ đúng giờ đã đăng ký.']),
      ghiChuTra(d), cuoi(d, [['GIẢNG VIÊN MƯỢN', d.ho_ten], 'BẢO VỆ GIAO CHÌA', 'BẢO VỆ NHẬN LẠI'])),

    QR5: (d) => { const kt = d.trang_thai !== 'Đang dùng' && d.den_ngay, phut = kt ? Math.round((new Date(d.den_ngay.replace(' ', 'T')) - new Date(d.tu_ngay.replace(' ', 'T'))) / 60000) : 0;
      return dau('QR5', 'PHIẾU GHI NHẬN SỬ DỤNG PHÒNG – THIẾT BỊ', '(NHẬT KÝ SỬ DỤNG – MÃ QR5)').concat(nguoi(d),
        [P(['Phòng: ', GT(d.phong, 6), '   Số người sử dụng: ', GT(d.nd.so_nguoi, 3)]), P(['Mục đích: ', GT(d.nd.muc_dich, 34)], { al: 'both' }),
          P(['Bắt đầu: ', R(ngay(d.tu_ngay) + ' ' + gio(d.tu_ngay), { b: 1 }), '   Kết thúc: ', kt ? R(ngay(d.den_ngay) + ' ' + gio(d.den_ngay), { b: 1 }) : '…… giờ ……', kt && phut > 0 ? '   (' + Math.floor(phut / 60) + ' giờ ' + (phut % 60) + ' phút)' : '']),
          bang([700, 3900, 1500, 1500, 1471], ['STT', 'Thiết bị sử dụng', 'Mã tài sản', 'Tình trạng trước', 'Tình trạng sau'],
            dsTB(d).map((t, i) => [i + 1, t.ten, t.ma_ts || '', d.nd.tinh_trang_truoc || '', d.nd.tinh_trang_sau || '']), 2)],
        cuoi(d, [['NGƯỜI SỬ DỤNG', d.ho_ten], gv(d) ? '' : ['GIẢNG VIÊN HƯỚNG DẪN', d.nd.gvhd], 'CÁN BỘ PTN'].filter(Boolean))); },

    QR6: (d) => dau('QR6', 'ĐƠN ĐĂNG KÝ SỬ DỤNG TỦ', '(CẤT GIỮ ĐỒ DÙNG, MẪU THÍ NGHIỆM TẠI PTN)').concat(
      kinhGui(['Bộ phận quản lý Phòng thí nghiệm Khoa Khoa học Sức khỏe.']), nguoi(d),
      [P(['Tôi làm đơn này kính đề nghị được sử dụng ', R(tuDon(d), { b: 1 }), '.'], { al: 'both' }),
        P(['Thời gian sử dụng: từ ngày ', R(ngay(d.tu_ngay), { b: 1 }), ' đến ngày ', R(ngay(d.den_ngay), { b: 1 })]),
        P(['Mục đích: ', GT(d.nd.muc_dich, 34)], { al: 'both' }), P(['Đồ dùng cất giữ: ', GT(d.nd.do_dung, 32)], { al: 'both' }), TRONG, P(R('Tôi cam kết:', { b: 1 }))],
      dsSo(['Chỉ cất giữ đồ dùng, mẫu phục vụ học tập, nghiên cứu; không cất hóa chất độc, dễ cháy nổ khi chưa được PTN cho phép.', 'Giữ tủ sạch sẽ; không làm hư hỏng tủ, ổ khóa.',
        'Trả tủ và chìa khóa đúng hạn; quá hạn PTN được quyền mở tủ, thu dọn đồ dùng.', 'Tự chịu trách nhiệm về tài sản cá nhân cất trong tủ; bồi thường nếu làm hư hỏng, mất chìa khóa.']),
      ghiChuTra(d), cuoi(d, [['NGƯỜI ĐĂNG KÝ', d.ho_ten], gv(d) ? '' : ['GIẢNG VIÊN HƯỚNG DẪN', d.nd.gvhd], 'QUẢN LÝ PTN'].filter(Boolean))),

    QR8: (d) => { const hs = d.nd.nhanh === 'Đồ án – KLTN – NCKH', giao = /Đang mượn|Đã trả/.test(d.trang_thai);
      return dau('QR8', 'PHIẾU ĐỀ NGHỊ MƯỢN THÊM DỤNG CỤ', hs ? '(ĐỒ ÁN – KHÓA LUẬN – NGHIÊN CỨU KHOA HỌC)' : '(LỚP THỰC HÀNH)').concat(
        kinhGui(['Bộ phận quản lý Phòng thí nghiệm Khoa Khoa học Sức khỏe.']), nguoi(d),
        [hs ? P(['Đề tài: ', GT((d.hs ? d.hs + ' – ' : '') + (d.nd.ten_hs || ''), 30)], { al: 'both' }) : (d.nd.lop_tu_nhap ? P(['Môn – lớp – giảng viên: ', GT(d.nd.ten_mon, 30)], { al: 'both' }) : P(['Lớp học phần: ', GT(d.lop_hp, 12), d.nd.ten_mon ? ' – ' + d.nd.ten_mon : ''])),
          P(['Phòng: ', GT(d.phong, 6), '   Hạn trả: ', d.den_ngay ? R(ngay(d.den_ngay), { b: 1 }) : '……/……/20……']),
          P('Tôi làm đơn này kính đề nghị PTN cho mượn thêm các dụng cụ dưới đây (ngoài số lượng đã bàn giao theo biên bản):', { al: 'both' }),
          bang([700, 3600, 900, 1200, 1200, 1471], ['STT', 'Tên dụng cụ – quy cách', 'ĐVT', 'SL đề nghị', 'SL mượn thêm', 'Ghi chú'],
            (d.nd.dong || []).map((x, i) => [i + 1, x.ten + (x.quy_cach ? ' – ' + x.quy_cach : ''), x.dvt || '', soVN(x.sl_dk != null ? x.sl_dk : x.sl), giao ? soVN(x.sl) : '', x.ghi_chu || '']), 3),
          P([R('Ghi chú: ', { i: 1 }), d.nd.lop_tu_nhap && !d.bb ? 'Lớp ngoài thời khóa biểu: PTN lập biên bản bàn giao dụng cụ riêng theo danh sách trên (mã đơn ' + d.id + ').' : 'Số lượng mượn thêm được ghi vào cột "Mượn thêm" của biên bản bàn giao dụng cụ' + (d.bb ? ' số ' + d.bb : '') + '; khi trả, PTN ghi vào cột "Trả".'], { al: 'both' }),
          P(R('Tôi cam kết:', { b: 1 }))], dsSo(['Trả đúng hạn, đủ số lượng và đúng tình trạng như khi nhận; vệ sinh, sấy khô dụng cụ trước khi trả.', 'Bồi thường dụng cụ nứt, mẻ, gãy, vỡ hoặc mất trong thời gian mượn.']),
        ghiChuTra(d), cuoi(d, [['NGƯỜI MƯỢN', d.ho_ten], ['GIẢNG VIÊN HƯỚNG DẪN', gv(d) ? d.ho_ten : d.nd.gvhd], 'CÁN BỘ PTN'])); }
  };
  // Đơn đăng ký thí nghiệm ngoài giờ (QR1, muc 'ngoai_gio'): nhóm SV – GV dạy thực hành và GV quản lý phòng ký (hoặc xác nhận trực tuyến)
  const tgNG = (d) => 'từ ngày ' + ngay(d.tu_ngay) + (d.den_ngay ? ' (dự kiến đến ngày ' + ngay(d.den_ngay) + ')' : '') + ' đến khi PTN xác nhận kết thúc đợt'; // đơn đợt: chỉ ngày; giờ vào – ra theo từng buổi (QR1)
  const NG = (d) => { const nd = d.nd, xn = nd.xn || [], th = xn.find(x => x.vai === 'th') || {}, ph = xn.filter(x => x.vai === 'phong'), daXN = xn.filter(x => x.tt);
    const nhom = [{ ho_ten: d.ho_ten + ' (trưởng nhóm)', ma_so: d.ma_so, sdt: d.sdt }].concat(nd.nhom || []);
    return dau('QR1', 'ĐƠN ĐĂNG KÝ THÍ NGHIỆM NGOÀI GIỜ', '(NHÓM SINH VIÊN LÀM THÍ NGHIỆM NGOÀI GIỜ HỌC THỰC HÀNH)').concat(
      kinhGui(['- Giảng viên dạy thực hành' + (th.ten ? ': ' + th.ten : '') + ';', '- Giảng viên quản lý phòng' + (ph.length ? ': ' + ph.map(x => x.ten + ' (phòng ' + x.phong + ')').join('; ') : '') + ';', '- Bộ phận quản lý Phòng thí nghiệm ' + DV_BG + '.']),
      [P(['Tôi tên: ', GT(d.ho_ten, 22), '   MSSV: ', GT(d.ma_so, 8)]), P(['Lớp: ', GT(d.lop, 16), '   Điện thoại: ', GT(d.sdt, 8)]),
        P(['Là trưởng nhóm sinh viên học phần: ', GT((nd.ten_mon || '') + ' – ' + (nd.lop_th || '') + ' (mã LHP ' + (d.lop_hp || '') + ')', 26)], { al: 'both' }),
        P(['Giảng viên dạy thực hành: ', GT(nd.gvhd || th.ten, 26)]),
        P('Nhóm chúng tôi làm đơn này kính đề nghị Quý Thầy/Cô cho phép nhóm vào Phòng thí nghiệm làm thí nghiệm ngoài giờ học thực hành với nội dung sau:', { al: 'both' }),
        P([R('1. Nội dung thí nghiệm: ', { b: 1 }), GT(nd.noi_dung_tn || nd.muc_dich, 30)], { al: 'both' }),
        P([R('2. Phòng sử dụng: ', { b: 1 }), GT(d.phong, 20)].concat(!nd.phong_lop ? [] : d.phong === nd.phong_lop ? [' (phòng thực hành của lớp)'] : [' (phòng thực hành của lớp: ', R(nd.phong_lop, { b: 1 }), ')']), { al: 'both' }),
        P([R('3. Thời gian: ', { b: 1 }), R(tgNG(d), { b: 1 })]),
        P(R('4. Thành viên nhóm:', { b: 1 })),
        bang([600, 3300, 1500, 1700, 1971], ['STT', 'Họ và tên', 'MSSV', 'Điện thoại', 'Ký tên'], nhom.map((m, i) => [i + 1, m.ho_ten, m.ma_so, m.sdt || '', '']), 3),
        P(R('5. Thiết bị sử dụng:', { b: 1 })),
        bang([600, 3000, 1300, 1100, 1536, 1535], ['STT', 'Tên thiết bị', 'Mã tài sản', 'Phòng', 'Tình trạng khi nhận', 'Tình trạng khi trả'], theoPhong(dsTB(d)).map((t, i) => [i + 1, t.ten + (t.model ? ' – ' + t.model : ''), t.ma_ts || '', t.phong || '', '', '']), 2),
        ...((nd.dung_cu_ds || []).length ? [P(R('Thiết bị, dụng cụ mượn thêm:', { b: 1 })), bang([700, 4300, 1000, 3071], ['STT', 'Tên thiết bị, dụng cụ', 'SL', 'Ghi chú'], nd.dung_cu_ds.map((x, i) => [i + 1, x.ten, x.sl, x.ghi_chu || '']), 1)] : []),
        TRONG, P(R('Nhóm chúng tôi cam kết:', { b: 1 }))],
      dsSo(['Chỉ làm đúng nội dung thí nghiệm, đúng phòng và thời gian đã đăng ký; chỉ các thành viên có tên trong đơn được vào phòng.',
        'Chấp hành Nội quy Phòng thí nghiệm, quy định an toàn hóa chất, phòng cháy chữa cháy; mặc áo blouse, dùng đủ bảo hộ cá nhân.',
        'Vận hành thiết bị theo hướng dẫn, quét mã QR5 trước khi sử dụng thiết bị; khi có sự cố, dừng thí nghiệm và báo ngay giảng viên, cán bộ PTN.',
        'Không mang hóa chất, dụng cụ, thiết bị ra khỏi phòng khi chưa được phép; không để thí nghiệm chạy khi không có người trông.',
        'Trước khi ra về: vệ sinh khu vực làm việc, thu gom chất thải đúng nơi quy định, tắt điện, khóa nước, đóng cửa phòng.',
        'Bồi thường hư hỏng, mất mát do lỗi của nhóm gây ra.']),
      daXN.length ? [P(R('Xác nhận trực tuyến trên hệ thống quản lý PTN:', { b: 1 }))].concat(xn.map(x => P('-  ' + (x.vai === 'th' ? 'GV dạy thực hành' : 'GV quản lý phòng ' + x.phong) + ' ' + (x.nguoi || x.ten || '') + ': ' +
        (x.tt ? x.tt + ' lúc ' + gio(x.tg) + ' ngày ' + ngay(x.tg) + (x.y_kien ? ' (' + x.y_kien + ')' : '') : 'chưa xác nhận'), { al: 'both' }))) : [],
      [P(R('Đơn được duyệt khi có chữ ký (hoặc xác nhận trực tuyến) của giảng viên dạy thực hành và giảng viên quản lý phòng.', { i: 1 }), { al: 'both' })],
      ghiChuTra(d),
      cuoi(d, [['TRƯỞNG NHÓM', d.ho_ten], ['GV DẠY THỰC HÀNH', nd.gvhd || th.ten || ''], ['GV QUẢN LÝ PHÒNG', ph.map(x => x.ten).join(' / ')]])); };
  const tenDon = (d) => d && d.nd && d.nd.muc === 'ngoai_gio' ? 'Đơn đăng ký thí nghiệm ngoài giờ' : TEN[d.qr];
  // Biên bản bàn giao dụng cụ của đơn QR8 lớp nhập tay (không có biên bản lớp trong thời khóa biểu): giao – trả theo chính danh sách đã đăng ký
  const BB8 = (d) => { const giao = /Đang mượn|Đã trả/.test(d.trang_thai), tra = /Đã trả/.test(d.trang_thai), bg = buoc(d, /^Đã giao/), bt = buoc(d, /^Nhận trả/);
    return dau('QR8', 'BIÊN BẢN BÀN GIAO DỤNG CỤ THỰC HÀNH', '(MƯỢN THEO ĐƠN QR8 – LỚP / MÔN NGOÀI THỜI KHÓA BIỂU)').concat(
      [P(['Hôm nay, ngày ', bg ? R(ngay(bg.tg), { b: 1 }) : '……/……/20……', ', tại Phòng thí nghiệm Khoa Khoa học Sức khỏe, chúng tôi gồm:'], { al: 'both' }),
        P(R('Bên giao: Bộ phận quản lý Phòng thí nghiệm Khoa Khoa học Sức khỏe', { b: 1 })), P(['Cán bộ giao: ', GT(bg ? bg.nguoi : '', 26)]),
        P(R('Bên nhận:', { b: 1 })), P(['Họ tên: ', GT(d.ho_ten, 22), (gv(d) ? '   Mã viên chức: ' : '   MSSV: '), GT(d.ma_so, 8)]),
        P([gv(d) ? 'Bộ môn: ' : 'Lớp: ', GT(gv(d) ? d.bo_mon : d.lop, 16), '   Điện thoại: ', GT(d.sdt, 8)]),
        P(['Môn – lớp – giảng viên: ', GT(d.nd.ten_mon, 30)], { al: 'both' }),
        P(['Phòng sử dụng: ', GT(d.phong, 8), '   Thời gian mượn: từ ngày ', R(ngay(d.tu_ngay), { b: 1 }), ' đến ngày ', d.den_ngay ? R(ngay(d.den_ngay), { b: 1 }) : '……/……/20……']),
        P('Hai bên thống nhất bàn giao các dụng cụ dưới đây:', { al: 'both' }),
        bang([560, 2600, 700, 900, 1300, 900, 1300, 811], ['STT', 'Tên dụng cụ – quy cách', 'ĐVT', 'SL giao', 'Tình trạng khi giao', 'SL trả', 'Tình trạng khi trả', 'Ghi chú'],
          (d.nd.dong || []).map((x, i) => [i + 1, x.ten + (x.quy_cach ? ' – ' + x.quy_cach : ''), x.dvt || '', giao ? soVN(x.sl) : '', giao ? 'Tốt' : '', tra ? soVN(x.sl) : '', tra ? (d.nd.tinh_trang_tra || 'Đủ, nguyên vẹn') : '', x.ghi_chu || '']), 5),
        P(R('Bên nhận cam kết:', { b: 1 }))],
      dsSo(['Sử dụng dụng cụ đúng mục đích; giữ gìn, vệ sinh và sấy khô trước khi trả.', 'Trả đúng hạn, đủ số lượng và đúng tình trạng như khi nhận.', 'Bồi thường dụng cụ nứt, mẻ, gãy, vỡ hoặc mất trong thời gian mượn.']),
      [P([R('Xác nhận trả: ', { b: 1 }), bt ? R(ngay(bt.tg) + ' ' + gio(bt.tg) + ' (' + nguoiGQ(bt) + ')') : '……/……/20……'], { al: 'both' }),
        P(R('Biên bản được lập thành 02 bản, bên giao và bên nhận mỗi bên giữ 01 bản.', { i: 1 }), { al: 'both' })],
      cuoi(d, [bg ? ['BÊN GIAO (CÁN BỘ PTN)', bg.nguoi] : 'BÊN GIAO (CÁN BỘ PTN)', ['BÊN NHẬN', d.ho_ten], ['GIẢNG VIÊN PHỤ TRÁCH', gv(d) ? d.ho_ten : d.nd.gvhd]])); };
  const coBienBan = (d) => d.qr === 'QR8' && !!(d.nd && d.nd.lop_tu_nhap) && d.trang_thai !== 'Từ chối';
  const TEN = { QR1: 'Đơn mượn phòng, TB – DC trong ngày', QR2: 'Đơn mượn thiết bị dài ngày', QR3: 'Phiếu đề nghị cấp bổ sung hóa chất', QR4: 'Phiếu mượn chìa khóa',
    QR5: 'Phiếu ghi nhận sử dụng', QR6: 'Đơn đăng ký sử dụng tủ', QR8: 'Phiếu đề nghị mượn thêm dụng cụ' };
  MAU.QR7 = (d) => NG(d); TEN.QR7 = 'Đơn đăng ký thí nghiệm ngoài giờ'; // đơn đợt ngoài giờ (QR7) – hồ sơ đề tài QR7 dùng don-phu-luc.js
  const coMau = (qr) => !!MAU[qr];
  // mẫu đăng ký từ tệp khác (phieu-gv.js – mục Giảng viên): mã, tên, hàm dựng khối, nhãn chân trang (mặc định "Mẫu <mã>")
  const CHAN = {};
  const them = (qr, ten, fn, nhanChan) => { MAU[qr] = fn; TEN[qr] = ten; if (nhanChan) CHAN[qr] = nhanChan; };
  // d: đơn (xemDon_ / ctDon), qr: ảnh mã QR (dataURL) dẫn tới đơn trên trang quản lý
  // chân trang góc phải (cuối trang A4): "Mẫu QRx", mã đơn, mã QR
  // mẫu trả về các khối của một trang, hoặc { trang: [khối trang 1, khối trang 2…] } khi in kèm giấy tờ khác (phiếu GV mang tài sản ra: tờ trình + giấy báo)
  const khoi = (d, bb) => { const k = (bb ? BB8 : MAU[d.qr])(d), c = chan([R((CHAN[d.qr] || 'Mẫu ' + d.qr) + (bb ? ' – Biên bản bàn giao' : d.nd && d.nd.muc === 'ngoai_gio' ? ' – Thí nghiệm ngoài giờ' : ''), { b: 1, i: 1 })], [R('Mã đơn: ', { i: 1 }), R(d.id || '……………', { b: 1 })]);
    return k.trang ? k.trang.map(t => t.concat([c])) : [k.concat([c])]; };
  const taiLieu = (d, qr, bb) => bb ? { ten: 'Biên bản bàn giao dụng cụ · ' + d.id, tep: 'BBBG_' + d.id, trang: khoi(d, 1), qr } : { ten: d.qr + ' · ' + tenDon(d) + ' · ' + d.id, tep: (d.nd && d.nd.muc === 'ngoai_gio' ? 'Don_ngoai_gio_' : d.qr + '_') + d.id, trang: khoi(d), qr };
  // ---- Biên bản bàn giao thiết bị cho phòng (PTN → giảng viên quản lý phòng) – theo mẫu "BBBG Thiet bi.docx" ----
  // bb: biên bản (bgtb_ct / Đơn của tôi): ngay, phong, ten_phong, ben_giao, ben_nhan, chuc_vu_nhan, dong [{ten, model, dvt, sl, tinh_trang, ghi_chu, tb_ct}]
  const DV_BG = 'Khoa Khoa học Sức khỏe';
  const LUU_Y_BG = ['Bên nhận có trách nhiệm kiểm tra tình trạng thiết bị ngay khi nhận bàn giao; nếu phát hiện hư hỏng, thiếu phụ kiện phải báo ngay cho Phòng thí nghiệm để xác nhận trước khi ký biên bản.',
    'Trong quá trình sử dụng, nếu thiết bị xảy ra sự cố, hư hỏng. Bên nhận báo ngay cho Phòng thí nghiệm theo Biểu mẫu báo hỏng thiết bị.',
    'Thiết bị được bàn giao về phòng để phục vụ các lớp học thực hành và đồ án. Giảng viên quản lý phòng chịu trách nhiệm giám sát quá trình sử dụng và bảo quản thiết bị; hướng dẫn sinh viên sử dụng đúng quy trình vận hành.',
    'Khi thay đổi giảng viên quản lý phòng hoặc điều chuyển thiết bị, các bên phải lập biên bản bàn giao lại, ghi nhận tình trạng thiết bị và phụ kiện tại thời điểm bàn giao.',
    'Biên bản được lập thành 02 bản, Bên giao và Bên nhận mỗi bên giữ 01 bản.'];
  function khoiBanGiaoTB(bb) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(bb.ngay || ''), ngayChu = m ? 'ngày ' + m[3] + ' tháng ' + m[2] + ' năm ' + m[1] : 'ngày ….. tháng ….. năm 20…..';
    const maTS = (d) => (d.tb_ct || []).map(t => t.ma_ts).filter(Boolean);
    const dong = (bb.dong || []).map((d, i) => { const ts = maTS(d); return [i + 1, d.ten + (ts.length === 1 && (d.tb_ct || []).length === 1 ? ' (' + ts[0] + ')' : ''), d.model || '', d.dvt || '', soVN(d.sl),
      d.tinh_trang || '', [d.ghi_chu, ts.length > 1 ? 'Mã TS: ' + ts.join(', ') : ''].filter(Boolean).join('; ')]; });
    return [{ hd: 1 }, P(R('TP. Hồ Chí Minh, ' + ngayChu, { i: 1 }), { al: 'right' }), TRONG, P(R('BIÊN BẢN BÀN GIAO THIẾT BỊ', { b: 1, sz: 28 }), { al: 'center' }),
      P(R('(Phòng thí nghiệm bàn giao thiết bị cho Giảng viên sử dụng)', { i: 1 }), { al: 'center' }), TRONG,
      P('Hôm nay, ' + ngayChu + ', tại Phòng thí nghiệm ' + DV_BG + ' – Trường Đại học Công nghiệp Thành phố Hồ Chí Minh, chúng tôi gồm:', { al: 'both' }),
      P(R('I. BÊN GIAO (Phòng thí nghiệm)', { b: 1 })), P(['Họ và tên: ', GT(bb.ben_giao, 22), '   Chức vụ/Vai trò: ', R('Quản lý PTN', { b: 1 })]),
      P(R('II. BÊN NHẬN (Giảng viên)', { b: 1 })), P(['Họ và tên: ', GT(bb.ben_nhan, 22), '   Chức vụ: ', R(bb.chuc_vu_nhan || 'Giảng viên', { b: 1 })]),
      P(['Phòng sử dụng: ', GT(bb.phong + (bb.ten_phong ? ' – ' + bb.ten_phong : ''), 30)]),
      P(R('III. DANH MỤC THIẾT BỊ BÀN GIAO', { b: 1 })),
      bang([560, 2700, 1200, 700, 600, 2111, 1200], ['STT', 'Tên thiết bị', 'Model', 'ĐVT', 'SL', 'Tình trạng thiết bị lúc bàn giao', 'Ghi chú'], dong),
      P(R('IV. LƯU Ý', { b: 1 }))].concat(LUU_Y_BG.map(t => P('-  ' + t, { al: 'both' })),
      [TRONG, ky([['BÊN NHẬN', /^[….\s]*$/.test(bb.ben_nhan || '') ? '' : bb.ben_nhan], ['BÊN GIAO', bb.ben_giao], ['BAN LÃNH ĐẠO KHOA', (window.PTN_KY || {}).truong_khoa || '']], 5),
        chan([R('Biên bản bàn giao thiết bị', { b: 1, i: 1 })], [R('Mã: ', { i: 1 }), R(bb.id || '……………', { b: 1 })])]);
  }
  const tlBanGiaoTB = (bb, qr) => ({ ten: 'Biên bản bàn giao thiết bị · ' + bb.id, tep: 'BBBG_thiet_bi_' + bb.id, trang: [khoiBanGiaoTB(bb)], qr });
  window.PTN_DON_QR = { coMau, coBienBan, TEN, tenDon, khoi, them, html: (d, qr, bb) => D.htmlTL(taiLieu(d, qr, bb)), docx: (d, qr, bb) => D.docxTL(taiLieu(d, qr, bb)),
    xemTruoc: (d, qr, bb) => D.xemTruocTL(taiLieu(d, qr, bb)), taiWord: (d, qr, bb) => D.taiWordTL(taiLieu(d, qr, bb)),
    banGiaoTB: { html: (bb, qr) => D.htmlTL(tlBanGiaoTB(bb, qr)), xemTruoc: (bb, qr) => D.xemTruocTL(tlBanGiaoTB(bb, qr)), taiWord: (bb, qr) => D.taiWordTL(tlBanGiaoTB(bb, qr)) } };
})();
