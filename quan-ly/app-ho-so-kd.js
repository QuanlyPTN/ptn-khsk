/* Trang quản lý – "Hồ sơ kiểm định" (#/ho-so-kd): gom các dữ liệu web đang quản lý thành minh chứng cho kiểm định chất lượng
   (AUN-QA cấp chương trình, tiêu chuẩn 7 "Cơ sở vật chất và hạ tầng" và các tiêu chuẩn liên quan). Mỗi mục: xem trước – in – tải Excel
   theo biểu mẫu chuẩn; "Tải tất cả" gộp mọi mục thành một file Excel nhiều trang tính. Chỉ đọc dữ liệu (không cần sửa máy chủ);
   mục nào tài khoản không có quyền xem thì báo và bỏ qua. Quyền vào trang: theo mục "Báo cáo – thống kê". */
(function () {
  'use strict';
  const Q = window.PTN_QL;
  const { $, api, chay, trang, esc, toast, ngayVN, homNay, phongTen } = Q;
  const DON_VI = 'Khoa Khoa học Sức khỏe';
  const ngay = (s) => s ? ngayVN(String(s).slice(0, 10)) : '';
  const trong = (s, tu, den) => { const d = String(s || '').slice(0, 10); return (!tu || d >= tu) && (!den || d <= den); };
  const so = (x) => (x === '' || x == null || !isFinite(+x)) ? '' : +x;

  // ---- các mục minh chứng: [mã, nhóm tiêu chuẩn, tên, mô tả, hàm tạo bảng (kỳ) → {tieuDe, cot, dong, ghiChu?}] ----
  const MUC = [
    ['phong', 'Phòng thí nghiệm, phòng thực hành', 'Danh mục phòng thí nghiệm, phòng thực hành', 'Mã, tên, vị trí, chức năng, diện tích, GV quản lý, số thiết bị, số tủ',
      async () => { const ds = await api('phong_ds');
        return { tieuDe: 'DANH MỤC PHÒNG THÍ NGHIỆM, PHÒNG THỰC HÀNH', cot: ['Mã phòng', 'Tên phòng', 'Vị trí', 'Chức năng', { ten: 'Diện tích (m²)', so: 1 }, 'Cán bộ / GV quản lý', { ten: 'Số thiết bị', so: 1 }, { ten: 'Số tủ', so: 1 }],
          dong: ds.map(p => [p.ma, p.ten, p.vi_tri, p.chuc_nang, so(p.dien_tich), p.phu_trach || (p.gv_ql || []).map(g => g.ten || g.ho_ten || g).join(', '), p.so_tb, p.tu_tong]) }; }],
    ['thiet-bi', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Danh mục thiết bị', 'Mã tài sản, tên, phòng, hãng – model – serial, xuất xứ, năm SX, ngày đưa vào sử dụng, nguyên giá, tình trạng',
      async () => { const ds = (await api('tb_ds')).filter(x => x.tinh_trang !== 'Đã thanh lý').sort((a, b) => (a.phong + a.ten).localeCompare(b.phong + b.ten, 'vi'));
        return { tieuDe: 'DANH MỤC THIẾT BỊ PHÒNG THÍ NGHIỆM, PHÒNG THỰC HÀNH', cot: ['Mã tài sản', 'Tên thiết bị', 'Phòng', 'Loại', 'Hãng – model – serial', 'Xuất xứ', 'Năm SX', 'Đưa vào sử dụng', { ten: 'Nguyên giá (đồng)', so: 1 }, 'Tình trạng'],
          dong: ds.map(x => [x.ma_ts, x.ten, x.phong, x.loai, [x.hang, x.model, x.serial && 'SN ' + x.serial].filter(Boolean).join(' – '), x.xuat_xu, x.nam_sx, ngay(x.ngay_nhan), so(x.nguyen_gia), x.tinh_trang]),
          ghiChu: 'Không gồm thiết bị đã thanh lý. Tổng: ' + ds.length + ' thiết bị.' }; }],
    ['kiem-dinh', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Kế hoạch kiểm định – hiệu chuẩn, bảo dưỡng', 'Từng thiết bị: lần gần nhất, chu kỳ, lần kế tiếp; đánh dấu quá hạn',
      async () => { const hn = homNay(), ds = (await api('tb_ds')).filter(x => x.tinh_trang !== 'Đã thanh lý' && (x.kd_ke || x.kd_gan || x.bd_ke || x.bd_gan || x.kd_chu_ky || x.bd_chu_ky));
        const tt = (k) => !k ? '' : k < hn ? 'Quá hạn' : 'Còn hạn';
        return { tieuDe: 'KẾ HOẠCH KIỂM ĐỊNH – HIỆU CHUẨN, BẢO DƯỠNG THIẾT BỊ', cot: ['Mã tài sản', 'Tên thiết bị', 'Phòng', 'KĐ gần nhất', { ten: 'Chu kỳ KĐ (tháng)', so: 1 }, 'KĐ kế tiếp', 'Tình trạng KĐ', 'BD gần nhất', { ten: 'Chu kỳ BD (tháng)', so: 1 }, 'BD kế tiếp', 'Tình trạng BD'],
          dong: ds.map(x => [x.ma_ts, x.ten, x.phong, ngay(x.kd_gan), so(x.kd_chu_ky), ngay(x.kd_ke), tt(x.kd_ke), ngay(x.bd_gan), so(x.bd_chu_ky), ngay(x.bd_ke), tt(x.bd_ke)]),
          ghiChu: 'Chỉ gồm thiết bị đã có lịch kiểm định / bảo dưỡng. Bổ sung lịch ở menu Kiểm định – bảo dưỡng.' }; }],
    ['su-kien', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Lịch sử kiểm định, bảo dưỡng, sửa chữa (kèm giấy chứng nhận đã tải lên)', 'Mọi lần kiểm định / hiệu chuẩn, bảo dưỡng, báo hỏng, sửa chữa trong khoảng thời gian chọn',
      async (k) => { const tb = (await api('tb_ds')).filter(x => x.tinh_trang !== 'Đã thanh lý'), dong = [], LOAI = ['kiem_dinh', 'bao_duong', 'bao_hong', 'sua_chua', 'sua_xong'];
        for (let i = 0; i < tb.length; i += 6) { // hỏi từng thiết bị, 6 máy một lượt
          const ct = await Promise.all(tb.slice(i, i + 6).map(t => api('tb_ct', { id: t.id }).catch(() => null)));
          ct.forEach((c, j) => { if (!c) return; const t = tb[i + j], tep = (c.tep || []).map(f => f.ten).join('; ');
            c.su_kien.filter(s => LOAI.indexOf(s.loai) >= 0 && trong(s.ngay, k.tu, k.den)).forEach(s => dong.push([ngay(s.ngay), t.ma_ts, t.ten, t.phong, s.ten_loai, s.noi_dung, so(s.chi_phi), s.nguoi, tep])); });
          if (k.tien) k.tien(Math.min(i + 6, tb.length) + ' / ' + tb.length + ' thiết bị');
        }
        dong.sort((a, b) => String(a[0]).split('/').reverse().join('').localeCompare(String(b[0]).split('/').reverse().join('')));
        return { tieuDe: 'SỔ THEO DÕI KIỂM ĐỊNH, BẢO DƯỠNG, SỬA CHỮA THIẾT BỊ', cot: ['Ngày', 'Mã tài sản', 'Thiết bị', 'Phòng', 'Loại công việc', 'Nội dung', { ten: 'Chi phí (đồng)', so: 1 }, 'Người ghi', 'Tệp minh chứng đã lưu'],
          dong, ghiChu: 'Tệp minh chứng (giấy chứng nhận hiệu chuẩn, biên bản sửa chữa…) tải về ở trang chi tiết từng thiết bị (menu Tài sản).' }; }],
    ['su-dung', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Nhật ký sử dụng phòng, thiết bị (đơn mượn QR1, QR2, nhật ký QR5)', 'Ai mượn phòng / thiết bị nào, khi nào, mục đích, trạng thái – trong khoảng thời gian chọn',
      async (k) => { const ds = (await Promise.all(['QR1', 'QR2', 'QR5'].map(q => api('don_ds', { qr: q })))).flat().filter(d => trong(d.tu_ngay || d.tg, k.tu, k.den))
          .sort((a, b) => String(a.tu_ngay || a.tg).localeCompare(String(b.tu_ngay || b.tg)));
        return { tieuDe: 'NHẬT KÝ SỬ DỤNG PHÒNG THÍ NGHIỆM, THIẾT BỊ', cot: ['Mã đơn', 'Loại đơn', 'Người sử dụng', 'Đối tượng', 'Lớp / bộ môn', 'Phòng', 'Thiết bị', 'Từ', 'Đến', 'Mục đích', 'Trạng thái'],
          dong: ds.map(d => [d.id, d.ten_qr, d.ho_ten, d.doi_tuong, d.lop || d.bo_mon, d.phong, (d.ten_tb || []).join('; '), ngay(d.tu_ngay), ngay(d.den_ngay), (d.nd && (d.nd.muc_dich_txt || d.nd.muc_dich || d.nd.noi_dung)) || '', d.trang_thai]) }; }],
    ['thong-ke-tb', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Thống kê sử dụng từng thiết bị (nhật ký QR5)', 'Từng thiết bị: số lượt, số giờ sử dụng (QR5), tỷ lệ khai thác, lượt cho mượn, hỏng – sửa – kiểm định – trong khoảng thời gian chọn',
      async (k) => { const r = await api('bc_tb_ky', { tu: k.tu, den: k.den }), t = r.tong;
        return { tieuDe: 'THỐNG KÊ TÌNH HÌNH SỬ DỤNG THIẾT BỊ PHÒNG THÍ NGHIỆM', cot: ['Thiết bị', 'Mã tài sản', 'Phòng', { ten: 'Lượt sử dụng (QR5)', so: 1 }, { ten: 'Giờ sử dụng', so: 1 }, { ten: 'Tỷ lệ khai thác (%)', so: 1 },
          { ten: 'Lượt cho mượn', so: 1 }, { ten: 'Báo hỏng', so: 1 }, { ten: 'Sửa chữa', so: 1 }, { ten: 'Kiểm định', so: 1 }, 'Tình trạng'],
          dong: r.ds.map(x => [x.ten, x.ma_ts, x.phong, x.so_lan, x.so_gio, x.ty_le, x.so_muon, x.hong, x.sua, x.kiem_dinh, x.tinh_trang])
            .concat(r.ds.length ? [['Tổng: ' + t.co_dung + ' / ' + t.so_tb + ' thiết bị có sử dụng', '', '', t.so_lan, t.so_gio, '', t.so_muon, t.hong, t.sua, t.kiem_dinh, '']] : []),
          ghiChu: 'Lượt, giờ sử dụng tính từ nhật ký QR5 đã kết thúc (kể cả nhật ký tự tạo khi giao thiết bị theo đơn QR1). Tỷ lệ khai thác = giờ sử dụng / (' + r.ngay_lam_viec + ' ngày làm việc × ' + r.gio_ngay + ' giờ). Lượt cho mượn gồm đơn QR1, QR2.' }; }],
    ['chia-khoa', 'Phòng thí nghiệm, phòng thực hành', 'Sổ theo dõi chìa khóa – cửa phòng', 'Giao – nhận chìa, mở / khóa cửa, cửa đã mở sẵn (GV, Bảo vệ), ghi chú sinh viên đến trễ / không đến – trong khoảng thời gian chọn',
      async (k) => { const s = await api('cua_so', { tu: k.tu, den: k.den });
        return { tieuDe: 'SỔ THEO DÕI CHÌA KHÓA – CỬA PHÒNG THÍ NGHIỆM', cot: ['Ngày', 'Giờ', 'Phòng', 'Nội dung', 'Người mượn / liên quan', 'Mã đơn', 'Người ghi'],
          dong: s.dong.map(x => [ngay(x.ngay), x.gio, x.phong, x.viec, x.nguoi, x.don, x.ghi]), ghiChu: 'Dữ liệu từ menu Chìa khóa – cửa phòng (ghi từ 21/12/2026).' }; }],
    ['de-tai', 'Phòng thí nghiệm, phòng thực hành', 'Hồ sơ đề tài KLTN – NCKH sử dụng PTN (QR7)', 'Tên đề tài, GVHD, nhóm SV, phòng, thiết bị, thời gian, trạng thái',
      async (k) => { const ds = (await api('hs_ds')).filter(h => trong(h.tu_ngay || h.tg, k.tu, k.den) || trong(h.den_ngay, k.tu, k.den));
        return { tieuDe: 'DANH SÁCH ĐỀ TÀI KLTN – NCKH SỬ DỤNG PHÒNG THÍ NGHIỆM', cot: ['Mã hồ sơ', 'Loại', 'Tên đề tài', 'GVHD', 'Sinh viên', 'Phòng', 'Thiết bị', 'Từ ngày', 'Đến ngày', 'Trạng thái'],
          dong: ds.map(h => [h.id, h.ten_loai, h.ten, h.gvhd, (h.nhom || []).map(n => n.ho_ten || n.ten || '').filter(Boolean).join(', '), (h.phong_ds || []).map(p => p.ma).join(', '), (h.ten_tb || []).join('; '), ngay(h.tu_ngay), ngay(h.den_ngay), h.trang_thai]) }; }],
    ['tien-do-nhom', 'Phòng thí nghiệm, phòng thực hành', 'Tiến độ nhóm đồ án, KLTN, NCKH theo GVHD', 'Từng GVHD: số nhóm, sinh viên, mốc tiến độ đạt / quá hạn, số lần ghi nhật ký thí nghiệm, lịch gặp nhóm, nhóm cần chú ý',
      async () => { const r = await api('hs_tk'), pt = (a, b) => b ? Math.round(a * 100 / b) + '%' : '';
        return { tieuDe: 'THỐNG KÊ TIẾN ĐỘ NHÓM ĐỒ ÁN, KHÓA LUẬN, NCKH THEO GIẢNG VIÊN HƯỚNG DẪN', cot: ['GVHD', 'Bộ môn', { ten: 'Số nhóm', so: 1 }, { ten: 'Đang thực hiện', so: 1 }, { ten: 'Đã đóng', so: 1 }, { ten: 'Sinh viên', so: 1 },
          { ten: 'Mốc đạt', so: 1 }, { ten: 'Tổng mốc', so: 1 }, 'Tỷ lệ đạt', { ten: 'Mốc quá hạn', so: 1 }, { ten: 'Lần ghi nhật ký', so: 1 }, { ten: 'Lịch gặp nhóm', so: 1 }, { ten: 'Nhóm cần chú ý', so: 1 }],
          dong: r.gv.map(g => [g.ho_ten, g.bo_mon, g.nhom, g.dang, g.dong, g.sv, g.moc_dat, g.moc, pt(g.moc_dat, g.moc), g.moc_qua_han, g.nk, g.hen, g.can_chu_y]),
          ghiChu: 'Mốc tiến độ, nhật ký thí nghiệm, lịch gặp do GVHD và sinh viên cập nhật ở trang dùng chung. ' + (r.chua_khop.length ? r.chua_khop.length + ' hồ sơ chưa khớp tài khoản GV không tính vào bảng.' : '') }; }],
    ['kiem-ke', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Kết quả kiểm kê thiết bị phòng (GV quản lý phòng)', 'Từng phiếu kiểm kê: phòng, đợt, GV, số thiết bị, số hỏng, số không thấy, trạng thái xử lý',
      async () => { const r = await api('kkp_ds', {}), dot = {}; (r.dot || []).forEach(d => { dot[d.id] = d.ten; });
        return { tieuDe: 'TỔNG HỢP KẾT QUẢ KIỂM KÊ THIẾT BỊ CÁC PHÒNG', cot: ['Mã phiếu', 'Phòng', 'Đợt kiểm kê', 'GV kiểm kê', 'Ngày gửi', { ten: 'Số thiết bị', so: 1 }, { ten: 'Số hỏng', so: 1 }, { ten: 'Không thấy', so: 1 }, 'Trạng thái', 'Ghi chú xử lý'],
          dong: (r.ds || []).map(x => [x.id, x.phong, dot[x.dot] || x.dot || '', x.ho_ten, ngay(x.tg), so(x.so_tb), so(x.so_hong), so(x.so_khong), x.trang_thai, x.ghi_chu_xl || '']) }; }],
    ['ban-giao', 'Thiết bị: danh mục, kiểm định, sử dụng', 'Biên bản bàn giao thiết bị cho GV quản lý phòng', 'Mã biên bản, ngày, phòng, bên giao – bên nhận, số thiết bị, trạng thái xác nhận',
      async () => { const ds = await api('bgtb_ds');
        return { tieuDe: 'DANH SÁCH BIÊN BẢN BÀN GIAO THIẾT BỊ CHO GIẢNG VIÊN QUẢN LÝ PHÒNG', cot: ['Mã biên bản', 'Ngày bàn giao', 'Phòng', 'Bên giao', 'Bên nhận', { ten: 'Số thiết bị', so: 1 }, 'Trạng thái'],
          dong: ds.map(b => [b.id, ngay(b.ngay), b.phong + (b.ten_phong ? ' – ' + b.ten_phong : ''), b.ben_giao, b.ben_nhan, so(b.so_tb), b.trang_thai || '']) }; }],
    ['kho-hc', 'An toàn, hóa chất, nội quy', 'Tồn kho hóa chất và hạn dùng (kho D11.01)', 'Từng lô: tên, công thức, số lô, hạn dùng, tồn, vị trí; đánh dấu hết hạn',
      async () => { const hn = homNay(), ds = await api('kho_ds', { kho: 'HC' }), dong = [];
        (Array.isArray(ds) ? ds : ds.ds || []).forEach(g => (g.lo || []).forEach(l => dong.push([g.ma_vt, g.ten, g.cong_thuc || l.cong_thuc || '', l.so_lo, ngay(l.han_dung), l.han_dung && l.han_dung < hn ? 'Hết hạn' : '', so(l.ton), g.dvt, l.cho || l.vi_tri || '', g.kiem_soat ? 'Có' : ''])));
        return { tieuDe: 'SỔ TỒN KHO HÓA CHẤT – KHO D11.01', cot: ['Mã VT', 'Tên hóa chất', 'Công thức', 'Số lô', 'Hạn dùng', 'Ghi chú hạn', { ten: 'Tồn', so: 1 }, 'ĐVT', 'Vị trí', 'Kiểm soát'], dong }; }],
    ['kho-dl', 'An toàn, hóa chất, nội quy', 'Tồn kho dược liệu', 'Từng lô dược liệu: tên, số lô, hạn dùng, tồn, vị trí',
      async () => { const hn = homNay(), ds = await api('kho_ds', { kho: 'DL' }), dong = [];
        (Array.isArray(ds) ? ds : ds.ds || []).forEach(g => (g.lo || []).forEach(l => dong.push([g.ma_vt, g.ten, g.ten_kh || '', l.so_lo, ngay(l.han_dung), l.han_dung && l.han_dung < hn ? 'Hết hạn' : '', so(l.ton), g.dvt, l.cho || l.vi_tri || ''])));
        return { tieuDe: 'SỔ TỒN KHO DƯỢC LIỆU', cot: ['Mã VT', 'Tên dược liệu', 'Tên khoa học', 'Số lô', 'Hạn dùng', 'Ghi chú hạn', { ten: 'Tồn', so: 1 }, 'ĐVT', 'Vị trí'], dong }; }],
    ['noi-quy', 'An toàn, hóa chất, nội quy', 'Nội quy, quy định PTN và tỷ lệ SV / GV đã xác nhận đọc', 'Tài liệu ban hành, hiệu lực, phiên bản, số người đã xác nhận / tổng số',
      async () => { const r = await api('nq_ds', {});
        return { tieuDe: 'DANH MỤC NỘI QUY, QUY ĐỊNH PHÒNG THÍ NGHIỆM VÀ XÁC NHẬN ĐÃ ĐỌC', cot: ['Nhóm', 'Tên tài liệu', 'Đối tượng', 'Hiệu lực từ', { ten: 'Phiên bản', so: 1 }, 'Bắt buộc', { ten: 'Đã xác nhận', so: 1 }, { ten: 'Tổng số người', so: 1 }, 'Tỷ lệ'],
          dong: (r.ds || []).filter(d => !d.an).map(d => [d.nhom, d.ten, d.doi_tuong, ngay(d.hieu_luc), so(d.phien_ban), d.bat_buoc ? 'Có' : '', d.bat_buoc ? d.so_xn : '', d.bat_buoc ? d.so_nguoi : '', d.bat_buoc && d.so_nguoi ? Math.round(d.so_xn * 100 / d.so_nguoi) + '%' : '']),
          ghiChu: 'Danh sách từng người đã / chưa xác nhận: menu Nội quy – quy định, bấm số ở cột "Đã xác nhận".' }; }],
    ['so-theo-doi', 'An toàn, hóa chất, nội quy', 'Sổ theo dõi: an toàn lao động, bảo dưỡng hè, mua sắm', 'Các việc đã ghi ở menu Sổ theo dõi trong khoảng thời gian chọn',
      async (k) => { const ds = (await api('so_ds', {})).filter(x => trong(x.ngay, k.tu, k.den)), TEN = { mua_sam: 'Mua sắm thiết bị', hc_de_tai: 'Hóa chất NCKH', ung_tien: 'Ứng tiền', muon_khoa: 'Mượn với Khoa khác', an_toan: 'An toàn lao động', bao_duong_he: 'Bảo dưỡng hè' };
        ds.sort((a, b) => (a.loai === 'an_toan' ? 0 : 1) - (b.loai === 'an_toan' ? 0 : 1) || String(a.ngay).localeCompare(String(b.ngay)));
        return { tieuDe: 'SỔ THEO DÕI CÔNG TÁC PHÒNG THÍ NGHIỆM', cot: ['Loại sổ', 'Nội dung', 'Ngày', 'Hạn', 'Trạng thái', 'Người / đơn vị liên quan', { ten: 'Số tiền (đồng)', so: 1 }, 'Ghi chú'],
          dong: ds.map(x => [TEN[x.loai] || x.loai, x.tieu_de, ngay(x.ngay), ngay(x.han), x.trang_thai, x.doi_tac, so(x.so_tien), x.ghi_chu]) }; }],
    ['su-dung-hk', 'Phòng thí nghiệm, phòng thực hành', 'Tình hình sử dụng các phòng trong học kỳ', 'Số ca thực hành theo TKB, số lượt mượn phòng (QR1), số đề tài sử dụng từng phòng – học kỳ hiện tại',
      async () => { const r = await api('bc_khac', {});
        return { tieuDe: 'TÌNH HÌNH SỬ DỤNG PHÒNG THÍ NGHIỆM, PHÒNG THỰC HÀNH' + (r.hk ? ' – HỌC KỲ ' + String(r.hk).toUpperCase() : ''),
          cot: ['Mã phòng', 'Tên phòng', { ten: 'Ca thực hành (TKB)', so: 1 }, { ten: 'Lượt mượn phòng (QR1)', so: 1 }, { ten: 'Đơn QR4', so: 1 }, { ten: 'Đơn QR5', so: 1 }, { ten: 'Đề tài sử dụng', so: 1 }],
          dong: (r.phong || []).map(p => [p.ma, p.ten, p.ca_th, p.qr1, p.qr4, p.qr5, p.de_tai]) }; }],
    ['hanh-chinh', 'Quản lý, đề xuất, cải tiến', 'Tờ trình, biên bản, văn bản đã lập (Thủ tục hành chánh)', 'Số, ngày, tên văn bản, nhóm, trạng thái – minh chứng đề xuất mua sắm, sửa chữa, cải tiến',
      async (k) => { const r = await api('hc_ds'), ds = (r.ds || []).filter(d => trong(d.ngay || d.tao, k.tu, k.den));
        return { tieuDe: 'DANH MỤC TỜ TRÌNH, BIÊN BẢN, VĂN BẢN CÔNG TÁC PHÒNG THÍ NGHIỆM', cot: ['Số văn bản', 'Ngày', 'Loại', 'Nhóm', 'Tên / vấn đề trình', 'Trạng thái'],
          dong: ds.map(d => [d.so || '', ngay(d.ngay), d.loai, d.nhom, d.ten, d.trang_thai]) }; }]
  ];
  const NHOM = [...new Set(MUC.map(m => m[1]))];

  async function taoTrang(m, k) {
    const b = await m[4](k);
    return window.PTN_IN.bieuMau({ ten: m[2].replace(/[\\/?*[\]:]/g, '-').slice(0, 28), tieuDe: b.tieuDe,
      phuDe: [DON_VI + ' – hồ sơ kiểm định: ' + m[1].toLowerCase() + (k.tu || k.den ? ' – từ ' + (k.tu ? ngayVN(k.tu) : '…') + ' đến ' + (k.den ? ngayVN(k.den) : '…') : ''), b.dong.length + ' dòng, lập ngày ' + ngayVN(homNay())],
      cot: b.cot, dong: b.dong.length ? b.dong : [b.cot.map((_, j) => j ? '' : 'Chưa có dữ liệu')], ghiChu: b.ghiChu, nguoiLap: (window.PTN_KY || {}).nguoi_lap || Q.S.toi.nguoi.ten });
  }

  async function manHoSoKD() {
    const nd = trang('Hồ sơ kiểm định', '<button class="btn sm" id="b-tat-ca">⬇ Tải tất cả (1 file Excel)</button>');
    const nam = +homNay().slice(0, 4), tuMD = (homNay().slice(5, 7) >= '08' ? nam : nam - 1) + '-08-01'; // mặc định: từ đầu năm học
    nd.innerHTML = '<div class="card"><p style="margin-top:0">Trang này gom dữ liệu web đang quản lý thành <b>biểu mẫu minh chứng</b> cho kiểm định chất lượng chương trình đào tạo (AUN-QA), chủ yếu <b>tiêu chuẩn 7 – Cơ sở vật chất và hạ tầng</b>. ' +
      'Mỗi dòng: <b>Xem / tải</b> để xem trước, in hoặc tải Excel; <b>Tải tất cả</b> gộp mọi mục thành một file Excel nhiều trang tính. Số liệu lấy tại thời điểm bấm.</p>' +
      '<div class="tools"><label>Từ ngày <input type="date" id="kd-tu" value="' + tuMD + '"></label><label>Đến ngày <input type="date" id="kd-den" value="' + homNay() + '"></label>' +
      '<span class="note">Áp dụng cho các mục có thời gian (nhật ký sử dụng, lịch sử kiểm định, đề tài, sổ theo dõi, văn bản).</span></div></div>' +
      NHOM.map(g => '<div class="card"><h2>' + esc(g) + '</h2><div class="tbl-wrap"><table class="kd-ds"><thead><tr><th>Minh chứng</th><th>Nội dung</th><th></th></tr></thead><tbody>' +
        MUC.filter(m => m[1] === g).map(m => '<tr><td><b>' + esc(m[2]) + '</b></td><td class="note">' + esc(m[3]) + '</td><td class="btns" style="white-space:nowrap"><button class="btn o sm" data-kd="' + m[0] + '">🖨 Xem / tải</button></td></tr>').join('') +
        '</tbody></table></div></div>').join('') +
      '<div class="card"><h2>Minh chứng lưu ngoài web</h2><p class="note" style="margin:0">Quyết định thành lập, quy định PTN đã ký, giấy chứng nhận hiệu chuẩn của đơn vị ngoài, hợp đồng thu gom chất thải nguy hại, biên bản kiểm tra PCCC, ' +
      'kết quả khảo sát SV về cơ sở vật chất: lưu ở thư mục "KIEM DINH AUN-QA 2027" trên máy, hoặc tải lên menu Nội quy – quy định / Thủ tục hành chánh để có bản trên web.</p></div>';
    // nút "In / tải Excel" chung của trang không dùng ở đây (bảng trên trang chỉ là danh mục)
    const kyHan = (tien) => ({ tu: $('kd-tu').value, den: $('kd-den').value, tien });
    nd.querySelectorAll('[data-kd]').forEach(b => { b.onclick = (e) => chay(e.currentTarget, async () => {
      const m = MUC.find(x => x[0] === b.dataset.kd), nut = e.currentTarget, cu = nut.textContent;
      try { const tt = await taoTrang(m, kyHan(t => { nut.textContent = '⏳ ' + t; }));
        window.PTN_IN.xemTruoc({ ten: 'Ho so kiem dinh - ' + m[0] + ' ' + homNay(), trang: [tt] }); }
      finally { nut.textContent = cu; } }); });
    $('b-tat-ca').onclick = (e) => chay(e.currentTarget, async () => {
      const nut = e.currentTarget, cu = nut.textContent, tt = [], loi = [];
      try {
        for (let i = 0; i < MUC.length; i++) {
          nut.textContent = '⏳ ' + (i + 1) + ' / ' + MUC.length + ': ' + MUC[i][2].slice(0, 30) + '…';
          try { tt.push(await taoTrang(MUC[i], kyHan())); } catch (err) { loi.push(MUC[i][2] + ' (' + err.message + ')'); }
        }
      } finally { nut.textContent = cu; }
      if (!tt.length) return toast('Không lấy được mục nào: ' + loi.join('; '), true);
      if (loi.length) toast('Bỏ qua ' + loi.length + ' mục không có quyền / lỗi: ' + loi.join('; '), true);
      window.PTN_IN.xemTruoc({ ten: 'Ho so kiem dinh AUN-QA ' + homNay(), trang: tt });
    });
  }

  Object.assign(Q.TUYEN, { 'ho-so-kd': manHoSoKD });
  window.PTN_HO_SO_KD = { MUC }; // cho kiểm thử
})();
