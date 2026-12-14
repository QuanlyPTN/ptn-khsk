/* Trang quản lý – "Sổ tài sản theo năm" (#/so-ts[/năm]): sổ TSCĐ từng năm, song song với danh sách thiết bị dùng chung (#/tai-san).
   Tạo sổ năm (trống / chép năm trước / lấy từ danh sách thiết bị); tải file sổ (file Trường "DMTSC…" – chọn mã đơn vị – hoặc file đã lọc) → so sánh với năm trước
   (mới có / không còn / thay đổi / không đổi) → lưu; so sánh hai năm bất kỳ; cập nhật danh sách thiết bị theo sổ; xuất Excel sổ và bảng so sánh.
   Máy chủ: apps-script/30_SoTaiSan.gs. */
(function () {
  'use strict';
  const Q = window.PTN_QL;
  const { $, api, chay, trang, moHop, dongHop, o, giaTri, esc, toast, ngayVN, coQuyen, fmt, boDau, napXlsx, dsPhongChon } = Q;
  let D = null;
  const xl = () => coQuyen('tai-san', 'xu_ly');
  const vt = (x) => x.phong || x.vi_tri || '';
  const so = (n) => fmt(n) || '0';
  const hopLoc = (x, loc) => !loc || (loc.indexOf('p:') === 0 ? x.phong === loc.slice(2) : loc === 'v:' ? !x.phong && !x.vi_tri : x.vi_tri === loc.slice(2) && !x.phong);
  const tenVoi = (v) => v === 'tb' ? 'danh sách thiết bị trên web' : 'sổ năm ' + v;
  function chuanNgay(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
    const s = String(v).trim(); let m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(s); if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    return s;
  }

  async function manSoTS(p) {
    const nam = /^\d{4}$/.test(p[1] || '') ? p[1] : '';
    const nd = trang('Sổ tài sản theo năm', '', '<a href="#/tai-san">Tài sản</a> ›');
    D = await api('tss_ds', nam ? { nam } : {});
    $('main').querySelector('h1').innerHTML = 'Sổ tài sản năm <select id="ts-nam" class="sm" style="font-size:inherit;font-weight:700">' +
      D.cac_nam.map(n => '<option' + (n === D.nam ? ' selected' : '') + '>' + n + '</option>').join('') + (xl() ? '<option value="+">+ Tạo sổ năm…</option>' : '') + '</select>';
    $('ts-nam').onchange = (e) => { if (e.target.value === '+') { e.target.value = D.nam; return hopTaoNam(); } location.hash = '#/so-ts/' + e.target.value; };
    nd.innerHTML = '<p class="note">Sổ tài sản cố định từng năm theo danh sách của Trường. <b>Danh sách thiết bị</b> (menu Tài sản – dùng cho mượn, mã QR, kiểm định, kiểm kê phòng) vẫn là một danh sách chung; ' +
      'mỗi dòng sổ khớp với thiết bị trên web theo <b>Mã KT</b> → mã cũ → mã tài sản. Tải file sổ năm mới: web so sánh với sổ năm trước rồi mới lưu; sau đó bấm <b>⟳ Cập nhật danh sách thiết bị</b> nếu cần.</p>' +
      '<div class="btns" style="margin:10px 0">' + (xl() ? '<button class="btn sm" id="ts-them">+ Thêm dòng</button><label class="btn o sm">⇪ Tải file sổ lên<input type="file" id="x-file" accept=".xls,.xlsx" hidden></label>' +
        '<button class="btn o sm" id="ts-ap">⟳ Cập nhật danh sách thiết bị</button>' : '') +
      '<button class="btn o sm" id="ts-ss">⇄ So sánh với năm khác</button><button class="btn o sm" id="ts-xuat">⇩ Xuất sổ Excel</button></div>' +
      '<div class="tools"><input type="search" id="ts-q" placeholder="Tìm tên, mã tài sản, mã cũ, Mã KT…"><select id="ts-loc"></select>' +
      '<select id="ts-lk"><option value="">Mọi dòng</option><option value="co">Đã khớp thiết bị trên web</option><option value="chua">Chưa có trên web</option></select></div>' +
      '<div id="ts-tong" class="note" style="margin:6px 0"></div><div id="ts-ds"></div>';
    veLoc();
    $('ts-q').oninput = veDS; $('ts-loc').onchange = veDS; $('ts-lk').onchange = veDS;
    const nx = $('b-xuat-trang'); if (nx) { nx.textContent = '⇩ Xuất sổ Excel'; nx.onclick = () => chay(null, () => xuat(dangLoc())); }
    $('ts-xuat').onclick = () => chay(null, () => xuat(dangLoc()));
    $('ts-ss').onclick = hopSoSanh;
    if (xl()) {
      $('ts-them').onclick = () => hopSua(null);
      $('x-file').onchange = (e) => { const f = e.target.files[0]; if (f) hopNhap(f); };
      $('ts-ap').onclick = hopApDung;
    }
    veDS();
  }
  async function taiLai() { const y = window.scrollY, q = $('ts-q').value, l = $('ts-loc').value, k = $('ts-lk').value; D = await api('tss_ds', { nam: D.nam }); veLoc(); $('ts-q').value = q; $('ts-loc').value = l; $('ts-lk').value = k; veDS(); window.scrollTo(0, y); }
  function veLoc() {
    const P = {}, V = {}; let khong = 0; D.ds.forEach(x => { if (x.phong) P[x.phong] = (P[x.phong] || 0) + 1; else if (x.vi_tri) V[x.vi_tri] = (V[x.vi_tri] || 0) + 1; else khong++; });
    $('ts-loc').innerHTML = '<option value="">Mọi vị trí</option>' + Object.keys(P).sort().map(k => '<option value="p:' + esc(k) + '">Phòng ' + esc(k) + ' (' + P[k] + ')</option>').join('') +
      Object.keys(V).sort().map(k => '<option value="v:' + esc(k) + '">' + esc(k) + ' (' + V[k] + ')</option>').join('') + (khong ? '<option value="v:">Chưa có vị trí (' + khong + ')</option>' : '');
  }
  function dangLoc() {
    const q = boDau($('ts-q').value.trim()), loc = $('ts-loc').value, lk = $('ts-lk').value;
    return D.ds.filter(x => hopLoc(x, loc) && (!q || boDau([x.ten, x.ma, x.ma_cu, x.ma_kt, x.vi_tri, x.phong, x.ghi_chu].join(' ')).indexOf(q) >= 0) && (!lk || (lk === 'co' ? !!x.tb : !x.tb)));
  }
  function veDS() {
    const l = dangLoc(), tat = D.ds, co = tat.filter(x => x.tb).length;
    $('ts-tong').innerHTML = '<b>' + l.length + '</b> / ' + tat.length + ' tài sản · đã khớp thiết bị trên web <b>' + co + '</b>' + (tat.length - co ? ' · <b style="color:#B42318">' + (tat.length - co) + ' chưa có trên web</b>' : '') +
      (D.truoc ? ' · năm trước: sổ ' + esc(D.truoc) : '');
    if (!tat.length) { $('ts-ds').innerHTML = '<div class="card empty">Sổ năm ' + esc(D.nam) + ' chưa có dòng nào.' + (xl() ? ' Bấm "⇪ Tải file sổ lên" (file tài sản của Trường) hoặc chọn "+ Tạo sổ năm…" ở tiêu đề để lấy từ danh sách thiết bị / sổ năm trước.' : '') + '</div>'; return; }
    $('ts-ds').innerHTML = '<div class="tbl-wrap"><table><thead><tr><th>STT</th><th>Mã tài sản</th><th>Mã KT</th><th>Tên tài sản</th><th>Vị trí</th><th>Ngày SD</th><th>Trên web</th><th>Ghi chú</th>' + (xl() ? '<th></th>' : '') + '</tr></thead><tbody>' +
      l.map(x => '<tr data-id="' + esc(x.id) + '"><td>' + (tat.indexOf(x) + 1) + '</td><td class="mono" style="white-space:nowrap">' + esc(x.ma) + (x.ma_cu ? '<div class="note" title="Mã cũ">cũ ' + esc(x.ma_cu) + '</div>' : '') + '</td><td class="mono">' + esc(x.ma_kt) + '</td>' +
        '<td style="min-width:220px"><b>' + esc(x.ten) + '</b></td><td>' + (x.phong ? '<a href="#/phong/' + encodeURIComponent(x.phong) + '">' + esc(x.phong) + '</a>' + (x.vi_tri ? '<div class="note">' + esc(x.vi_tri) + '</div>' : '') : esc(x.vi_tri)) + '</td>' +
        '<td>' + (/^\d{4}-\d{2}-\d{2}$/.test(x.ngay_sd || '') ? ngayVN(x.ngay_sd) : esc(x.ngay_sd || '')) + '</td>' +
        '<td>' + (x.tb ? '<a href="#/tai-san/' + encodeURIComponent(x.tb) + '">' + esc(x.tb_ma || x.tb) + '</a>' + (x.tb_phong && x.phong && x.tb_phong !== x.phong ? '<div class="note" style="color:#B42318">web: ' + esc(x.tb_phong) + '</div>' : '') + (x.tb_tt && x.tb_tt !== 'Đang sử dụng' ? '<div class="note">' + esc(x.tb_tt) + '</div>' : '') : '<span class="note">chưa có</span>') + '</td>' +
        '<td class="note">' + esc(x.ghi_chu) + '</td>' + (xl() ? '<td style="white-space:nowrap"><button class="btn o sm" data-sua="' + esc(x.id) + '" title="Sửa">✎</button><button class="btn red o sm" data-xoa="' + esc(x.id) + '" title="Xóa">✕</button></td>' : '') + '</tr>').join('') + '</tbody></table></div>';
    document.querySelectorAll('#ts-ds [data-sua]').forEach(b => { b.onclick = () => hopSua(D.ds.find(x => x.id === b.dataset.sua)); });
    document.querySelectorAll('#ts-ds [data-xoa]').forEach(b => { b.onclick = (e) => { const x = D.ds.find(y => y.id === b.dataset.xoa); if (!confirm('Xóa "' + x.ten + '" (' + (x.ma || 'không mã') + ') khỏi sổ tài sản năm ' + D.nam + '? Thiết bị trên web không bị xóa.')) return;
      chay(e.target, async () => { await api('tss_xoa', { ids: [x.id] }); toast('Đã xóa'); await taiLai(); }); }; });
  }
  function hopSua(x) {
    const loc = $('ts-loc') ? $('ts-loc').value : '';
    x = x || { phong: loc.indexOf('p:') === 0 ? loc.slice(2) : '' };
    moHop('<h2>' + (x.id ? 'Sửa dòng sổ tài sản' : 'Thêm vào sổ tài sản năm ' + esc(D.nam)) + '</h2><form id="ts-f" class="form-grid">' +
      o('ma', 'Mã tài sản (theo sổ năm này)', { v: x.ma }) + o('ma_cu', 'Mã cũ', { v: x.ma_cu }) + o('ma_kt', 'Mã KT', { v: x.ma_kt }) + o('ngay_sd', 'Ngày đưa vào sử dụng', { type: 'date', v: /^\d{4}-\d{2}-\d{2}$/.test(x.ngay_sd || '') ? x.ngay_sd : '' }) +
      o('ten', 'Tên tài sản', { v: x.ten, req: 1, full: 1 }) + o('phong', 'Phòng', { select: dsPhongChon('— Chưa xếp phòng —'), v: x.phong_chon || '' }) + o('vi_tri', 'Mã vị trí theo sổ (VD 1F04.02)', { v: x.vi_tri }) +
      o('nguyen_gia', 'Nguyên giá (đồng)', { v: x.nguyen_gia }) + o('ghi_chu', 'Ghi chú', { v: x.ghi_chu }) +
      '<div class="modal-foot full"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Lưu</button></div></form>', (m) => {
      m.querySelector('#ts-f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); if (!v.ngay_sd && x.ngay_sd && !/^\d{4}-/.test(x.ngay_sd)) v.ngay_sd = x.ngay_sd;
        await chay(e.submitter, () => api('tss_luu', { nam: D.nam, d: Object.assign(v, { id: x.id || '' }) })); dongHop(); toast('Đã lưu'); await taiLai(); };
    });
  }
  function hopTaoNam() {
    const goi = D.cac_nam.some(n => D.nam === n) && D.ds.length ? String(Math.max.apply(null, D.cac_nam.map(Number)) + 1) : D.nam;
    moHop('<h2>Tạo sổ tài sản năm mới</h2><form id="ts-f" class="form-grid">' + o('nam', 'Năm', { type: 'number', v: goi, req: 1, extra: ' min="2000" max="2100"' }) +
      o('tu', 'Dữ liệu ban đầu', { select: [['', 'Sổ trống (tải file sổ lên sau)'], ['tb', 'Lấy từ danh sách thiết bị đang dùng trên web (' + D.so_tb + ' thiết bị, trừ đã thanh lý)']]
        .concat(D.cac_nam.slice().reverse().map(n => [n, 'Chép toàn bộ sổ năm ' + n])), v: D.ds.length ? D.nam : 'tb', full: 1 }) +
      '<p class="note full">Sổ đầu tiên: chọn "Lấy từ danh sách thiết bị" (VD sổ 2025), rồi tạo sổ năm sau (trống) và tải file của Trường lên để so sánh.</p>' +
      '<div class="modal-foot full"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Tạo sổ</button></div></form>', (m) => {
      m.querySelector('#ts-f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target); const r = await chay(e.submitter, () => api('tss_tao_nam', { nam: v.nam, tu: v.tu }));
        dongHop(); toast(r.n ? 'Đã tạo sổ năm ' + r.nam + ' – ' + r.n + ' dòng' : 'Đã tạo sổ năm ' + r.nam); location.hash = '#/so-ts/' + r.nam; };
    });
  }

  // ---------- đọc file sổ tài sản (.xls / .xlsx): file Trường (mã mới, mã cũ, Mã KT, Tên, Mã đơn vị, Mã vị trí…) hoặc file đã lọc / file xuất từ web ----------
  function docFile(XLSX, wb) {
    const b = (v) => boDau(String(v == null ? '' : v)).replace(/\s+/g, ' ').trim();
    const ten = wb.SheetNames.slice().sort((x, y) => (/tscd|tai san|thiet bi/.test(b(y)) ? 1 : 0) - (/tscd|tai san|thiet bi/.test(b(x)) ? 1 : 0));
    for (const t of ten) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[t], { header: 1, raw: true, defval: '' });
      const hd = rows.findIndex(r => r.some(v => /^ten/.test(b(v))) && r.some(v => /^ma (moi|cu|tai san|ts|kt|ke toan)/.test(b(v))) && !r.some(v => /ma ccdc/.test(b(v))));
      if (hd < 0) continue;
      const h = rows[hd].map(b), cot = (re) => h.findIndex(x => re.test(x));
      const c = { ma_moi: cot(/^ma moi/), ma_cu: cot(/^ma cu/), ma_ts: cot(/^ma tai san|^ma ts\b|^ma thiet bi/), ma_kt: cot(/^ma kt|^ma ke toan/), ten: cot(/^ten/), phong: cot(/^ma phong/), vi_tri: cot(/^ma vi tri/),
        ngay: cot(/ngay dua vao|nam dua vao|ngay su dung|nam su dung/), nguyen_gia: cot(/nguyen gia/), ghi_chu: cot(/^ghi chu/), dv: cot(/^ma don vi/), ten_dv: cot(/^don vi$/) };
      const nam = ((rows.slice(0, hd).map(r => r.join(' ')).join(' ').match(/(20\d\d)/g) || []).pop()) || '', dong = [];
      for (let i = hd + 1; i < rows.length; i++) {
        const r = rows[i], g = (k) => c[k] >= 0 ? String(r[c[k]] == null ? '' : r[c[k]]).trim() : '';
        const tn = g('ten'); if (!tn || /^ten/.test(b(tn))) continue;
        let gc = g('ghi_chu'), ma = g('ma_moi') || g('ma_ts'), ma_cu = g('ma_moi') ? (g('ma_cu') || g('ma_ts')) : g('ma_cu'), vi = g('vi_tri');
        const mm = /Mã mới:\s*([\w.\-\/]+)/i.exec(gc); if (mm && !g('ma_moi')) { ma_cu = ma_cu || ma; ma = mm[1]; }
        const vg = /Vị trí gốc:\s*([\w.]+)/i.exec(gc); if (vg && !vi) vi = vg[1];
        gc = gc.replace(/Mã mới:\s*[\w.\-\/]+\s*;?\s*/i, '').replace(/Vị trí gốc:\s*[\w.]+(\s*–\s*[^;]*)?\s*;?\s*/i, '').replace(/^[;\s]+|[;\s]+$/g, '');
        dong.push({ ma, ma_cu, ma_kt: g('ma_kt'), ten: tn, phong: g('phong'), vi_tri: vi, ngay_sd: c.ngay >= 0 ? chuanNgay(r[c.ngay]) : '', nguyen_gia: g('nguyen_gia'), ghi_chu: gc, _dv: g('dv'), _ten_dv: g('ten_dv') });
      }
      return { ten: t, nam, dong, co_dv: c.dv >= 0 };
    }
    throw new Error('Không thấy dòng tiêu đề của sổ tài sản (cần cột "Tên" và "Mã tài sản" / "mã mới" / "Mã KT")');
  }
  // đơn vị mặc định: tên đơn vị trong file giống tên đơn vị của web nhất (đếm từ trùng)
  function donViMacDinh(ds) {
    const tu = boDau(D.don_vi || '').split(/[^a-z0-9]+/).filter(x => x.length > 1), dv = {};
    ds.forEach(x => { if (x._dv) { const k = dv[x._dv] || (dv[x._dv] = { ma: x._dv, ten: x._ten_dv, n: 0 }); k.n++; } });
    const l = Object.values(dv).map(k => Object.assign(k, { diem: boDau(k.ten || '').split(/[^a-z0-9]+/).filter(w => tu.indexOf(w) >= 0).length })).sort((a, c) => c.diem - a.diem || c.n - a.n);
    return l;
  }
  async function hopNhap(f) {
    let r;
    try { const XLSX = await napXlsx(); r = docFile(XLSX, XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true })); }
    catch (err) { toast(err.message, true); const x = $('x-file'); if (x) x.value = ''; return; }
    const dvs = r.co_dv ? donViMacDinh(r.dong) : [], namF = r.nam && D.cac_nam.indexOf(r.nam) >= 0 || r.nam > D.nam ? r.nam : D.nam;
    moHop('<h2>Tải sổ tài sản</h2><p class="note">' + esc(f.name) + ' · trang tính <b>' + esc(r.ten) + '</b> · <b>' + r.dong.length + '</b> dòng có tên tài sản</p>' +
      '<form id="ts-f" class="form-grid">' + (dvs.length ? o('dv', 'Đơn vị (cột "Mã đơn vị" của file)', { select: dvs.map(k => [k.ma, k.ma + ' – ' + (k.ten || '') + ' (' + k.n + ' dòng)']), v: dvs[0].ma, full: 1 }) : '') +
      o('nam', 'Nhập vào sổ năm', { type: 'number', v: namF || D.nam, req: 1, extra: ' min="2000" max="2100"' }) +
      o('cach', 'Cách nhập', { select: [['thay', 'Thay toàn bộ sổ của năm'], ['them', 'Cập nhật theo mã (trùng mã / Mã KT thì sửa, mới thì thêm cuối sổ)']], v: 'thay' }) +
      '<div class="full" id="ts-kq"><p class="note">Đang so sánh…</p></div>' +
      '<div class="modal-foot full"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn" id="ts-luu" disabled>Lưu vào sổ</button></div></form>', (m) => {
      const chon = () => { const dv = m.querySelector('[name=dv]'); return r.dong.filter(x => !dv || x._dv === dv.value).map(x => { const y = Object.assign({}, x); delete y._dv; delete y._ten_dv; return y; }); };
      let lan = 0;
      const soSanh = async () => {
        const n = ++lan, nam = m.querySelector('[name=nam]').value, ds = chon(); $('ts-luu').disabled = true;
        if (!/^\d{4}$/.test(nam)) return;
        $('ts-kq').innerHTML = '<p class="note">Đang so sánh ' + ds.length + ' dòng…</p>';
        try { const k = await api('tss_so_sanh', { nam, dong: ds }); if (n !== lan) return; veSoSanh(k, $('ts-kq'), ds.length + ' dòng trong file'); $('ts-luu').disabled = !ds.length; $('ts-luu').textContent = 'Lưu ' + ds.length + ' dòng vào sổ năm ' + nam; }
        catch (e) { if (n === lan) $('ts-kq').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; }
      };
      m.querySelectorAll('[name=dv],[name=nam]').forEach(s => { s.onchange = soSanh; });
      soSanh();
      m.querySelector('#ts-f').onsubmit = async (e) => { e.preventDefault(); const v = giaTri(e.target), ds = chon();
        if (v.cach === 'thay' && D.cac_nam.indexOf(String(v.nam)) >= 0 && String(v.nam) === D.nam && D.ds.length && !confirm('Thay toàn bộ ' + D.ds.length + ' dòng của sổ năm ' + v.nam + ' bằng ' + ds.length + ' dòng trong file?')) return;
        const k = await chay(e.submitter, () => api('tss_nhap', { nam: v.nam, thay: v.cach === 'thay' ? 1 : 0, dong: ds, tep: f.name }));
        dongHop(); toast('Sổ năm ' + k.nam + ': ' + k.tong + ' dòng (thêm ' + k.them + ', cập nhật ' + k.sua + ') · khớp thiết bị trên web ' + k.lien_ket); location.hash = '#/so-ts/' + k.nam; Q.dieuHuong(); };
    });
    const x = $('x-file'); if (x) x.value = '';
  }
  // ---------- bảng so sánh ----------
  function veSoSanh(k, el, ghi) {
    const nhom = [['doi', 'Có thay đổi', k.doi.length], ['moi', 'Mới có năm ' + k.nam, k.moi.length], ['mat', 'Không còn (có ở ' + tenVoi(k.voi) + ')', k.mat.length]];
    el.innerHTML = '<div class="card" style="margin:0"><p style="margin:0 0 6px"><b>So với ' + esc(tenVoi(k.voi)) + '</b> (' + so(k.n_cu) + ' dòng) – ' + esc(ghi || ('sổ năm ' + k.nam + ': ' + so(k.n_moi) + ' dòng')) + ':</p>' +
      '<div class="btns" style="flex-wrap:wrap">' + nhom.map(([id, t, n]) => '<button type="button" class="btn o sm" data-nhom="' + id + '">' + esc(t) + ': <b>' + so(n) + '</b></button>').join('') +
      '<span class="note" style="align-self:center">Không đổi: <b>' + so(k.giu) + '</b></span><button type="button" class="btn o sm" data-ss-xuat style="margin-left:auto">⇩ Excel so sánh</button></div><div data-ss-bang style="margin-top:8px"></div></div>';
    const bang = el.querySelector('[data-ss-bang]'), GH = 400;
    const ve = (id) => {
      el.querySelectorAll('[data-nhom]').forEach(b => b.classList.toggle('o', b.dataset.nhom !== id));
      const l = k[id];
      if (!l.length) { bang.innerHTML = '<p class="note">Không có dòng nào.</p>'; return; }
      const dau = id === 'doi' ? '<th>Tài sản (năm ' + esc(k.nam) + ')</th><th>Thay đổi</th>' : '<th>Mã tài sản</th><th>Mã KT</th><th>Tên tài sản</th><th>Vị trí</th>';
      bang.innerHTML = '<div class="tbl-wrap" style="max-height:340px"><table><thead><tr><th>#</th>' + dau + '</tr></thead><tbody>' + l.slice(0, GH).map((x, i) => '<tr><td>' + (i + 1) + '</td>' +
        (id === 'doi' ? '<td><b>' + esc(x.b.ten) + '</b><div class="note mono">' + esc(x.b.ma) + (x.b.ma_kt ? ' · KT ' + esc(x.b.ma_kt) : '') + '</div></td><td>' + x.khac.map(([t, a, c]) => '<div><span class="note">' + esc(t) + ':</span> ' + esc(a || '—') + ' → <b>' + esc(c || '—') + '</b></div>').join('') + '</td>'
          : '<td class="mono">' + esc(x.ma) + (x.ma_cu ? '<div class="note">cũ ' + esc(x.ma_cu) + '</div>' : '') + '</td><td class="mono">' + esc(x.ma_kt) + '</td><td>' + esc(x.ten) + '</td><td>' + esc(vt(x)) + '</td>') + '</tr>').join('') +
        '</tbody></table></div>' + (l.length > GH ? '<p class="note">Hiện ' + GH + ' / ' + l.length + ' dòng – xem đủ trong file Excel so sánh.</p>' : '');
    };
    el.querySelectorAll('[data-nhom]').forEach(b => { b.onclick = () => ve(b.dataset.nhom); });
    el.querySelector('[data-ss-xuat]').onclick = (e) => chay(e.target, () => xuatSoSanh(k));
    ve(nhom.find(x => x[2]) ? nhom.find(x => x[2])[0] : 'doi');
  }
  function hopSoSanh() {
    const khac = D.cac_nam.filter(n => n !== D.nam).reverse();
    moHop('<h2>So sánh sổ tài sản năm ' + esc(D.nam) + '</h2><form id="ts-f" class="form-grid">' +
      o('voi', 'So với', { select: khac.map(n => [n, 'Sổ năm ' + n]).concat([['tb', 'Danh sách thiết bị trên web (' + D.so_tb + ' thiết bị)']]), v: D.truoc || (khac[0] || 'tb'), full: 1 }) +
      '<div class="full" id="ts-kq"></div><div class="modal-foot full"><button type="button" class="btn o" data-dong>Đóng</button></div></form>', (m) => {
      const ss = async () => { $('ts-kq').innerHTML = '<p class="note">Đang so sánh…</p>';
        try { veSoSanh(await api('tss_so_sanh', { nam: D.nam, voi: m.querySelector('[name=voi]').value }), $('ts-kq')); } catch (e) { $('ts-kq').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; } };
      m.querySelector('[name=voi]').onchange = ss; m.querySelector('#ts-f').onsubmit = (e) => e.preventDefault(); ss();
    });
  }
  // ---------- cập nhật danh sách thiết bị theo sổ ----------
  async function hopApDung() {
    const r = await chay(null, () => api('tss_ap_dung', { nam: D.nam, thu: 1 }));
    const muc = [['them', 'Thêm ' + r.them + ' tài sản chưa có trên web vào danh sách thiết bị (mặc định không cho mượn; xếp phòng nếu mã vị trí khớp phòng)', r.them, 1, r.vd_them],
      ['ma', 'Đổi mã tài sản của ' + r.ma + ' thiết bị sang mã của sổ năm ' + D.nam + ' (mã cũ ghi vào Ghi chú)', r.ma, 1, r.vd_ma],
      ['phong', 'Xếp phòng cho ' + r.phong + ' thiết bị chưa có phòng, theo vị trí trong sổ', r.phong, 1],
      ['danh_dau', 'Ghi chú "[Không có trong sổ tài sản ' + D.nam + ']" cho ' + r.danh_dau + ' thiết bị trên web không có trong sổ (không xóa, để kiểm tra)', r.danh_dau, 0]];
    moHop('<h2>Cập nhật danh sách thiết bị theo sổ năm ' + esc(D.nam) + '</h2><form id="ts-f">' +
      muc.map(([k, t, n, mac, vd]) => '<label class="f" style="display:flex;gap:8px;align-items:flex-start;margin:8px 0"><input type="checkbox" name="' + k + '"' + (n && mac ? ' checked' : '') + (n ? '' : ' disabled') + ' style="width:auto;margin-top:3px"><span>' + esc(t) +
        (vd && vd.length ? '<span class="note" style="display:block">VD: ' + esc(vd.join(' · ')) + (n > vd.length ? '…' : '') + '</span>' : '') + '</span></label>').join('') +
      '<p class="note">Thiết bị đang có phòng khác với sổ thì không tự đổi (điều chuyển qua biên bản bàn giao) – xem cột "Trên web" của sổ. Lần cập nhật ghi vào <b>Lịch sử tải file</b> (thu hồi được).</p>' +
      '<div class="modal-foot"><button type="button" class="btn o" data-dong>Hủy</button><button class="btn">Cập nhật</button></div></form>', (m) => {
      m.querySelector('#ts-f').onsubmit = async (e) => { e.preventDefault(); const v = {}; muc.forEach(([k]) => { v[k] = m.querySelector('[name=' + k + ']').checked ? 1 : 0; });
        if (!v.them && !v.ma && !v.phong && !v.danh_dau) return toast('Chưa chọn việc nào', true);
        const k = await chay(e.submitter, () => api('tss_ap_dung', Object.assign({ nam: D.nam }, v)));
        dongHop(); toast('Đã cập nhật: thêm ' + k.them + ', đổi mã ' + k.ma + ', xếp phòng ' + k.phong + ', ghi chú ' + k.danh_dau); await taiLai(); };
    });
  }
  // ---------- xuất Excel ----------
  const COT = ['STT', 'MÃ TÀI SẢN', 'MÃ CŨ', 'MÃ KT', 'TÊN TÀI SẢN', 'MÃ VỊ TRÍ', 'MÃ PHÒNG', 'TÊN PHÒNG', 'NGÀY ĐƯA VÀO SỬ DỤNG', 'NGUYÊN GIÁ', 'GHI CHÚ'];
  // mã vị trí theo sổ Trường suy từ mã phòng (dòng sổ chưa ghi mã vị trí): F4.02 → 1F04.02, D10.01 → 1D10.01, F7.07A → 1F07.07A, F8 → 1F08
  const viTriTu = (p) => { const m = /^([A-Z]+)(\d+)(\..+)?$/.exec(String(p || '').toUpperCase()); return m ? '1' + m[1] + m[2].padStart(2, '0') + (m[3] || '') : ''; };
  const tenPhong = (p) => { try { return p ? Q.phongTen(p) || '' : ''; } catch (e) { return ''; } };
  const dauSo = (tieu, phu, n) => [{ o: [{ v: 'TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH', cs: n, b: 1, co: 10 }] }, { o: [{ v: String(D.don_vi || '').toUpperCase(), cs: n, co: 10 }] }, { o: [{ v: '', cs: n }] },
    { cao: 24, o: [{ v: tieu, cs: n, can: 'c', b: 1, co: 15 }] }, { o: [{ v: phu, cs: n, can: 'c', b: 1, co: 11 }] }, { o: [{ v: '', cs: n }] }];
  const tieuDe = (cot) => ({ cao: 30, o: cot.map(c => ({ v: c, b: 1, can: 'c', vien: 1, nen: '#D9E2F3', co: 10 })) });
  const ngayO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? ngayVN(s) : (s || '');
  async function xuat(ds) {
    const hang = dauSo('SỔ TÀI SẢN CỐ ĐỊNH', 'NĂM ' + D.nam, COT.length).concat([tieuDe(COT)]);
    ds.forEach((x, i) => hang.push({ o: [{ v: i + 1, can: 'c' }, { v: x.ma }, { v: x.ma_cu }, { v: x.ma_kt }, { v: x.ten }, { v: x.vi_tri || viTriTu(x.phong), can: 'c' }, { v: x.phong, can: 'c' }, { v: tenPhong(x.phong) }, { v: ngayO(x.ngay_sd), can: 'c' }, { v: +x.nguyen_gia || '', can: 'r' }, { v: x.ghi_chu }]
      .map(c => Object.assign(c, { vien: 1, co: 10 })) }));
    hang.push({ o: [{ v: 'Cộng: ' + ds.length + ' tài sản', cs: COT.length, b: 1, vien: 1, co: 10 }] });
    await window.PTN_IN.taiExcel({ ten: 'SO TAI SAN ' + D.nam, trang: [{ ten: 'TSCD ' + D.nam, huong: 'ngang', cot: [6, 14, 14, 12, 40, 11, 10, 26, 12, 14, 26], hang, lapLai: [7, 7] }] });
    toast('Đã tạo sổ tài sản năm ' + D.nam + ': ' + ds.length + ' dòng');
  }
  async function xuatSoSanh(k) {
    const n = 7, cotL = ['STT', 'MÃ TÀI SẢN', 'MÃ CŨ', 'MÃ KT', 'TÊN TÀI SẢN', 'VỊ TRÍ', 'GHI CHÚ'];
    const ds = (l) => l.map((x, i) => ({ o: [{ v: i + 1, can: 'c' }, { v: x.ma }, { v: x.ma_cu }, { v: x.ma_kt }, { v: x.ten }, { v: vt(x), can: 'c' }, { v: x.ghi_chu || '' }].map(c => Object.assign(c, { vien: 1, co: 10 })) }));
    const trangL = (ten, tieu, l) => ({ ten, huong: 'ngang', cot: [6, 14, 14, 12, 46, 11, 30], hang: dauSo(tieu, 'Sổ năm ' + k.nam + ' so với ' + tenVoi(k.voi) + ' – ' + l.length + ' dòng', n).concat([tieuDe(cotL)], ds(l)), lapLai: [7, 7] });
    const doi = dauSo('TÀI SẢN CÓ THAY ĐỔI', 'Sổ năm ' + k.nam + ' so với ' + tenVoi(k.voi) + ' – ' + k.doi.length + ' dòng', n).concat([tieuDe(['STT', 'MÃ TÀI SẢN', 'MÃ KT', 'TÊN TÀI SẢN', 'NỘI DUNG THAY ĐỔI', 'TRƯỚC', 'SAU'])]);
    k.doi.forEach((d, i) => d.khac.forEach(([t, a, c], j) => doi.push({ o: [{ v: j ? '' : i + 1, can: 'c' }, { v: j ? '' : d.b.ma }, { v: j ? '' : d.b.ma_kt }, { v: j ? '' : d.b.ten }, { v: t }, { v: a }, { v: c }].map(x => Object.assign(x, { vien: 1, co: 10 })) })));
    await window.PTN_IN.taiExcel({ ten: 'SO SANH SO TAI SAN ' + k.nam + ' - ' + (k.voi === 'tb' ? 'DANH SACH THIET BI' : k.voi), trang: [
      trangL('Moi co', 'TÀI SẢN MỚI CÓ', k.moi), trangL('Khong con', 'TÀI SẢN KHÔNG CÒN TRONG SỔ', k.mat),
      { ten: 'Thay doi', huong: 'ngang', cot: [6, 14, 12, 40, 14, 26, 26], hang: doi, lapLai: [7, 7] }] });
    toast('Đã tạo file so sánh');
  }
  Object.assign(Q.TUYEN, { 'so-ts': manSoTS });
})();
