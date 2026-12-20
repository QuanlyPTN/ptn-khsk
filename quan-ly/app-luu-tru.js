/* Trang quản lý – "Lưu trữ – dọn tệp" (#/luu-tru, chỉ admin): xem dung lượng tệp đính kèm theo loại / năm học; lọc tệp cũ
   (tệp đề tài: hồ sơ đã đóng / từ chối; tệp khác: tải lên trước ngày chọn) → tải ZIP (mỗi hồ sơ một thư mục + danh mục CSV) → xóa khỏi máy chủ.
   Chỉ xóa tệp, dữ liệu chữ giữ nguyên; mỗi lần dọn ghi sổ. Máy chủ: apps-script/32_LuuTru.gs (luutru_tk, luutru_ds, luutru_tep, luutru_xoa). */
(function () {
  'use strict';
  const Q = window.PTN_QL;
  const { $, api, chay, trang, esc, toast, ngayVN, homNay, congNgay, laAdmin, dieuHuong } = Q;
  const JSZIP = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
  const napZip = () => window.JSZip ? Promise.resolve(window.JSZip) : new Promise((ok, loi) => {
    const s = document.createElement('script'); s.src = JSZIP; s.onload = () => ok(window.JSZip); s.onerror = () => loi(new Error('Không tải được thư viện ZIP (cần mạng)')); document.head.appendChild(s); });
  const so = (n) => (+n || 0).toLocaleString('en-US');
  const mb = (kb) => (+kb || 0) >= 1024 ? ((+kb || 0) / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' MB' : (+kb || 0) < 1 ? '< 1 KB' : so(kb) + ' KB';
  const MAC_DINH = ['bc', 'nk', 'hs'], GOI_TOI_DA = 300 * 1024; // KB mỗi gói ZIP
  const sach = (s) => String(s || '').replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const tai = (blob, ten) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); };

  async function manLuuTru() {
    const nd = trang('Lưu trữ – dọn tệp');
    if (!laAdmin()) { nd.innerHTML = '<div class="card empty">Chỉ admin dùng được trang này.</div>'; return; }
    const r = await api('luutru_tk'), ten = {}; r.loai.forEach(l => { ten[l.ma] = l.ten; });
    let ds = [], daTai = new Set(), dangChon = MAC_DINH.slice();
    nd.innerHTML = '<p class="note">Tệp SV, GV, cán bộ gửi lên (báo cáo đồ án, ảnh nhật ký, minh chứng, giấy hiệu chuẩn…) lưu trên máy chủ và chiếm dung lượng. Mỗi học kỳ: <b>lọc</b> tệp cũ → <b>tải ZIP</b> về máy (hoặc chép lên Google Drive của PTN) → <b>xóa khỏi máy chủ</b>. ' +
      'Chỉ xóa tệp; nội dung chữ (báo cáo, nhận xét, mốc, đơn…) giữ nguyên, chỗ tệp ghi "đã lưu trữ". Tệp của hồ sơ đề tài chỉ dọn khi hồ sơ <b>đã đóng hoặc từ chối</b>.</p>' +
      '<div class="grid g4"><div class="stat"><div class="n">' + so(r.tong.so) + '</div><div class="l">Tệp trên máy chủ</div></div><div class="stat"><div class="n">' + mb(r.tong.kb) + '</div><div class="l">Tổng dung lượng</div></div>' +
      '<div class="stat"><div class="n">' + mb(r.loai.filter(l => MAC_DINH.indexOf(l.ma) >= 0).reduce((a, l) => a + l.kb_dong, 0)) + '</div><div class="l">Tệp đề tài đã đóng – dọn được</div></div>' +
      '<div class="stat"><div class="n">' + so(r.lich_su.reduce((a, x) => a + x.so, 0)) + '</div><div class="l">Tệp đã dọn (30 lần gần nhất)</div></div></div>' +
      '<div class="grid g2"><div class="card"><h2>Theo loại tệp</h2><div class="tbl-wrap"><table><thead><tr><th>Loại</th><th>Số tệp</th><th>Dung lượng</th><th>Của hồ sơ đã đóng</th></tr></thead><tbody>' +
      r.loai.filter(l => l.so).map(l => '<tr><td>' + esc(l.ten) + '</td><td class="num">' + so(l.so) + '</td><td>' + mb(l.kb) + '</td><td>' + (MAC_DINH.indexOf(l.ma) >= 0 ? so(l.dong) + ' tệp · ' + mb(l.kb_dong) : '') + '</td></tr>').join('') + '</tbody></table></div></div>' +
      '<div class="card"><h2>Theo năm học (ngày tải lên)</h2><div class="tbl-wrap"><table><thead><tr><th>Năm học</th><th>Số tệp</th><th>Dung lượng</th></tr></thead><tbody>' +
      r.nam.map(n => '<tr><td>' + esc(n.nam_hoc) + '</td><td class="num">' + so(n.so) + '</td><td>' + mb(n.kb) + '</td></tr>').join('') + '</tbody></table></div></div></div>' +
      '<div class="card"><h2>Chọn tệp cần dọn</h2><div class="btns" style="flex-wrap:wrap">' + r.loai.filter(l => l.don_duoc).map(l => '<label class="check" style="display:inline-flex;gap:6px;margin-right:14px"><input type="checkbox" data-lt="' + l.ma + '"' + (MAC_DINH.indexOf(l.ma) >= 0 ? ' checked' : '') + '>' + esc(l.ten) + (l.so ? ' <span class="note">(' + so(l.so) + ')</span>' : '') + '</label>').join('') + '</div>' +
      '<div class="tools" style="margin-top:8px"><label>Tệp (hồ sơ đóng) trước ngày <input type="date" id="lt-truoc" value="' + congNgay(-120) + '" max="' + homNay() + '"></label><button class="btn sm" id="lt-loc">🔍 Lọc tệp</button></div>' +
      '<p class="note">Nội quy – quy định và Thủ tục hành chánh không dọn ở đây (tệp đang dùng). Gợi ý: đầu học kỳ mới, chọn ngày bắt đầu học kỳ trước.</p><div id="lt-kq"></div></div>' +
      '<div class="card"><h2>Lịch sử dọn tệp</h2>' + (r.lich_su.length ? '<div class="tbl-wrap"><table><thead><tr><th>Thời gian</th><th>Người dọn</th><th>Số tệp</th><th>Dung lượng</th><th>Ghi chú</th></tr></thead><tbody>' +
        r.lich_su.map(x => '<tr><td>' + ngayVN(x.tg) + '</td><td>' + esc(x.nguoi) + '</td><td class="num">' + so(x.so) + '</td><td>' + mb(x.kb) + '</td><td>' + esc(x.ghi_chu || '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="note">Chưa dọn lần nào.</div>') + '</div>';
    const veKQ = (tb) => {
      const tong = ds.reduce((a, x) => a + x.kb, 0), so_hs = new Set(ds.filter(x => x.hs).map(x => x.hs)).size, xong = ds.length && ds.every(x => daTai.has(x.id));
      $('lt-kq').innerHTML = !ds.length ? '<div class="card empty">Không có tệp nào phù hợp.</div>' :
        '<div class="card" style="background:#F7FAFF"><b>' + so(ds.length) + ' tệp · ' + mb(tong) + '</b>' + (so_hs ? ' · ' + so_hs + ' hồ sơ đề tài' : '') + (tb ? '<div class="note">' + tb + '</div>' : '') +
        '<div class="btns" style="margin-top:8px"><button class="btn sm" id="lt-zip">⬇ Bước 1: Tải ZIP' + (tong > GOI_TOI_DA ? ' (chia ' + Math.ceil(tong / GOI_TOI_DA) + ' gói)' : '') + '</button>' +
        '<button class="btn red sm" id="lt-xoa"' + (xong ? '' : ' disabled title="Tải ZIP xong mới xóa được"') + '>🗑 Bước 2: Xóa ' + so(ds.length) + ' tệp khỏi máy chủ</button></div>' +
        '<p class="note">' + (xong ? '✓ Đã tải ZIP đủ ' + so(ds.length) + ' tệp. Mở thử file ZIP, cất vào ổ lưu trữ / Google Drive của PTN rồi mới xóa.' : 'ZIP gồm mỗi hồ sơ một thư mục "mã hồ sơ – tên đề tài", tệp khác xếp theo loại, kèm DANH MUC TEP.csv (mở bằng Excel).') + '</p></div>' +
        '<div class="tbl-wrap"><table><thead><tr><th>Tệp</th><th>Loại</th><th>Hồ sơ / gắn với</th><th>Ngày</th><th>Dung lượng</th><th>Đã tải</th></tr></thead><tbody>' +
        ds.slice(0, 300).map(x => '<tr><td>' + esc(x.ten) + '</td><td>' + esc((ten[x.loai] || x.loai).split(' (')[0]) + '</td><td>' + (x.hs ? '<b>' + esc(x.hs) + '</b> ' + esc(x.ten_hs || '') : esc(x.lien_ket)) + '</td><td>' + ngayVN(x.ngay) + '</td><td>' + mb(x.kb) + '</td><td>' + (daTai.has(x.id) ? '✓' : '') + '</td></tr>').join('') +
        (ds.length > 300 ? '<tr><td colspan="6" class="note">… và ' + so(ds.length - 300) + ' tệp khác (vẫn có trong ZIP)</td></tr>' : '') + '</tbody></table></div>';
      $('lt-zip').onclick = (e) => chay(e.target, () => taiZip(e.target));
      $('lt-xoa').onclick = (e) => xoa(e.target);
    };
    const taiZip = async (nut) => {
      const JSZip = await napZip(), goi = []; let g = [], kb = 0;
      ds.forEach(x => { if (g.length && kb + x.kb > GOI_TOI_DA) { goi.push(g); g = []; kb = 0; } g.push(x); kb += x.kb; }); if (g.length) goi.push(g);
      const truoc = $('lt-truoc').value, dem = { n: 0 };
      for (let i = 0; i < goi.length; i++) {
        const z = new JSZip(), dung = {}, dong = [['Tệp trong ZIP', 'Tên gốc', 'Loại', 'Hồ sơ', 'Tên đề tài', 'Gắn với', 'Ngày', 'KB']];
        for (const x of goi[i]) {
          nut.textContent = '⏳ Gói ' + (i + 1) + '/' + goi.length + ' – tệp ' + (++dem.n) + '/' + ds.length;
          const f = await api('luutru_tep', { id: x.id });
          const thu = x.hs ? sach(x.hs + ' - ' + (x.ten_hs || '')) : sach(ten[x.loai] || x.loai).split(' (')[0];
          let duong = thu + '/' + sach(f.ten || x.ten || x.id); if (dung[duong]) duong = thu + '/' + x.id + ' - ' + sach(f.ten || x.ten); dung[duong] = 1;
          z.file(duong, f.b64, { base64: true }); dong.push([duong, x.ten, ten[x.loai] || x.loai, x.hs, x.ten_hs || '', x.lien_ket, x.ngay, x.kb]);
        }
        z.file('DANH MUC TEP.csv', '﻿' + dong.map(d => d.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n'));
        nut.textContent = '⏳ Đang nén gói ' + (i + 1) + '/' + goi.length + '…';
        tai(await z.generateAsync({ type: 'blob' }), 'Luu tru tep PTN truoc ' + truoc + (goi.length > 1 ? ' - goi ' + (i + 1) : '') + '.zip');
        goi[i].forEach(x => daTai.add(x.id));
      }
      nut.textContent = '⬇ Tải lại ZIP'; toast('Đã tải ' + goi.length + ' gói ZIP (' + so(ds.length) + ' tệp)'); veKQ('Đã tải ZIP lúc ' + new Date().toLocaleTimeString('vi-VN'));
    };
    const xoa = async (nut) => {
      const ids = ds.filter(x => daTai.has(x.id)).map(x => x.id); if (!ids.length) return;
      const g = prompt('Xóa ' + so(ids.length) + ' tệp (' + mb(ds.reduce((a, x) => a + x.kb, 0)) + ') khỏi máy chủ.\nViệc này KHÔNG thu hồi được – chỉ còn bản trong file ZIP đã tải.\nGõ XOA để xác nhận:');
      if (g === null) return; if (g.trim().toUpperCase() !== 'XOA') return toast('Chưa xóa – phải gõ đúng XOA', true);
      nut.disabled = true; let n = 0, kb = 0;
      try { for (let i = 0; i < ids.length; i += 300) { nut.textContent = '⏳ Đang xóa ' + Math.min(i + 300, ids.length) + '/' + ids.length;
          const x = await api('luutru_xoa', { ids: ids.slice(i, i + 300), xac_nhan: 'XOA', ghi_chu: 'Đã tải ZIP – tệp trước ' + ngayVN($('lt-truoc').value) }); n += x.so; kb += x.kb; }
        toast('Đã xóa ' + so(n) + ' tệp, giải phóng ' + mb(kb)); dieuHuong(); }
      catch (e) { toast(e.message + (n ? ' (đã xóa ' + n + ' tệp)' : ''), true); nut.disabled = false; }
    };
    nd.querySelectorAll('[data-lt]').forEach(c => { c.onchange = () => { dangChon = [...nd.querySelectorAll('[data-lt]:checked')].map(x => x.dataset.lt); }; });
    $('lt-loc').onclick = (e) => chay(e.target, async () => {
      if (!dangChon.length) return toast('Chọn ít nhất một loại tệp', true);
      const k = await api('luutru_ds', { loai: dangChon, truoc: $('lt-truoc').value }); ds = k.ds; daTai = new Set(); veKQ(); });
  }
  Object.assign(Q.TUYEN, { 'luu-tru': manLuuTru });
})();
