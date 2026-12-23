'use strict';
// ===== Tiện ích =====
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tien = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + 'đ';
const gonTien = n => n >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n || 0);
const docSo = s => Number(String(s || '').replace(/\D/g, '')) || 0;
const ngayVN = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '', ngayGon = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const congNgay = (g, n) => { const d = new Date(g + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const thu = g => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(g + 'T00:00:00Z').getUTCDay()];
const IC = { nha: '<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z"/>', lich: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', hd: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', bc: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', them: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', cong: '<path d="M12 5v14M5 12h14"/>', luong: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.6"/>', chuong: '<path d="M6 16V11a6 6 0 1112 0v5l2 2H4zM10 21h4"/>', nguoi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', dong: '<path d="M6 6l12 12M18 6L6 18"/>', in: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>', tim: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', thuchi: '<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>', soat: '<path d="M12 3l9 17H3zM12 10v4M12 17v.5"/>', ghe: '<path d="M4 12h16v5H4zM6 17v3M18 17v3M6 12V6h5v6"/>', phai: '<path d="M9 5l7 7-7 7"/>', trai: '<path d="M15 5l-7 7 7 7"/>' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const av = n => `<span class="av" style="background:${esc(n && n.mau || '#8d8175')}">${esc(n ? n.ten.split(' ').pop()[0] : '?')}</span>`;

// ===== Nối máy chủ =====
const APP = document.body.dataset.app, KHOA = 'cami_' + APP;
let TOI = null, DM = null;
let tokenTam = null; // máy chặn bộ nhớ trình duyệt thì giữ tạm tới khi đóng app
const luuTru = { get: () => { try { return localStorage.getItem(KHOA) || tokenTam } catch (e) { return tokenTam } }, set: v => { tokenTam = v; NHO.clear(); try { localStorage.removeItem(KHOA + '_dm'); v ? localStorage.setItem(KHOA, v) : localStorage.removeItem(KHOA) } catch (e) { } } };
// Nhớ câu trả lời gần nhất của từng việc CHỈ ĐỌC, chỉ trong lúc app đang mở: hiện ngay số cũ rồi tải số mới đè lên (xem hàm ve)
const NHO = new Map(), DOC_NHO = ['lichHen', 'hoaDon', 'khach', 'nangSuat', 'bangLuong', 'thongBao', 'tongQuan', 'soat', 'luongTatCa', 'thuChi', 'nguoiDung', 'ngayCong', 'dsDichVu'];
let docNho = false, luotNho = 0;
const khoaNho = (viec, p) => viec + JSON.stringify(p || {});
const nhoLai = (viec, p, d) => { if (!DOC_NHO.includes(viec)) return; const k = khoaNho(viec, p); NHO.delete(k); NHO.set(k, JSON.stringify(d)); if (NHO.size > 60) NHO.delete(NHO.keys().next().value); };
const layNho = (viec, p) => { luotNho++; const s = NHO.get(khoaNho(viec, p)); if (s === undefined) throw Object.assign(new Error('Chưa có'), { ma: 'THIEU_NHO' }); return JSON.parse(s); };
let dangGoi = 0;
/** im = true: gọi ngầm, không hiện vạch đang tải */
async function goi(viec, p, im) {
  if (docNho) return layNho(viec, p);
  const tk = luuTru.get(); let r; if (!im) { dangGoi++; document.body.classList.add('dang-goi'); }
  try { const q = await fetch(window.CAMI_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ viec, token: tk }, p)) }); r = await q.json(); }
  catch (e) { throw Object.assign(new Error('Mất kết nối. Kiểm tra mạng rồi bấm lại.'), { ma: 'MANG' }); }
  finally { if (!im && !--dangGoi) document.body.classList.remove('dang-goi'); }
  if (!r.ok) { if (r.ma === 'DANG_NHAP' && viec !== 'dangNhap' && viec !== 'kichHoat') hetPhien(tk, r.loi); throw Object.assign(new Error(r.loi), { ma: r.ma }); }
  if (luuTru.get() === tk) nhoLai(viec, p, r.data);
  return r.data;
}
/** Hết phiên: chỉ về màn đăng nhập 1 lần, và không đuổi người vừa đăng nhập lại */
function hetPhien(tk, tin) { if (!tk || luuTru.get() !== tk) return; luuTru.set(null); TOI = null; manVao(tin); }
/** Gộp nhiều việc 1 lần gọi: nhieu(['toi'], ['lichHen', {...}]) -> [kết quả...]. Lỗi giữa chừng: e.truoc = các kết quả đã xong */
async function nhieu(...ds) { return nhieuIm(false, ds); }
async function nhieuIm(im, ds) {
  if (docNho) return ds.map(d => layNho(d[0], d[1]));
  const tk = luuTru.get(), r = await goi('nhieu', { ds: ds.map(d => Object.assign({}, d[1], { viec: d[0] })) }, im), ra = [];
  for (const x of r) { if (x.ok) { const d = ds[ra.length]; if (luuTru.get() === tk) nhoLai(d[0], d[1], x.data); ra.push(x.data); continue; } if (x.ma === 'DANG_NHAP') hetPhien(tk, x.loi); throw Object.assign(new Error(x.loi), { ma: x.ma, truoc: ra }); }
  return ra;
}
const co = q => TOI && (TOI.vaiTro === 'CHU' || TOI.quyen.includes(q)), laChu = () => TOI && TOI.vaiTro === 'CHU';
const dv = id => DM.dichVu.find(d => d.id === id), nv = id => DM.nhanVien.concat(DM.nhanVienCu || []).find(n => n.id === id), tenNV = id => (nv(id) || {}).ten || 'Chưa xếp';

// ===== Khung chung =====
let tBao; function bao(t, xau) { $$('.bao').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'bao' + (xau ? ' loi' : ''); d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); clearTimeout(tBao); tBao = setTimeout(() => d.remove(), xau ? 5000 : 2600); }
/** Hộp nổi: ruot = html, nut = [[chữ, kiểu, hàm]] ; hàm trả về false thì giữ hộp mở */
function hop(tieuDe, ruot, nut, o) {
  o = o || {}; const cu = document.activeElement, p = document.createElement('div'); p.className = 'phu';
  p.innerHTML = `<div class="hop ${o.rong ? 'rong' : ''}" role="dialog" aria-modal="true" aria-label="${esc(tieuDe)}"><header><h2 class="gian">${esc(tieuDe)}</h2><button data-dong aria-label="Đóng">${ic('dong')}</button></header><div class="ruot">${ruot}</div>${nut && nut.length ? `<footer>${nut.map((n, i) => `<button class="nut ${n[1]}" data-n="${i}">${esc(n[0])}</button>`).join('')}</footer>` : ''}</div>`;
  const dong = () => { p.remove(); document.removeEventListener('keydown', esc_); if (cu && cu.isConnected) cu.focus(); if (o.khiDong) o.khiDong(); };
  const esc_ = e => { if (e.key === 'Escape' && $$('.phu').pop() === p) dong(); };
  document.addEventListener('keydown', esc_);
  p.addEventListener('click', async e => { if (e.target === p && !o.giu || e.target.closest('[data-dong]')) return dong(); const b = e.target.closest('footer [data-n]'); if (b) await ban(b, async () => { if (await nut[b.dataset.n][2](p) !== false) dong(); }); });
  document.body.append(p); const f = $('[autofocus]', p) || $('[data-dong]', p); if (f) f.focus();
  p.dong = dong; return p;
}
/** Khóa nút trong lúc chờ để không bấm 2 lần */
async function ban(b, f) { if (b.disabled) return; b.disabled = true; try { return await f(); } catch (e) { bao(e.message, true); return false; } finally { if (b.isConnected) b.disabled = false; } }
const hoi = (td, tin, nut, kieu) => new Promise(ok => { let r = false; hop(td, `<p>${esc(tin)}</p>`, [['Không', '', () => { }], [nut || 'Đồng ý', kieu || 'chinh', () => { r = true; }]], { khiDong: () => ok(r) }); });
const HANH = {}; // hành động: <button data-a="ten" data-...>
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && HANH[b.dataset.a]) { e.preventDefault(); ban(b, () => HANH[b.dataset.a](b.dataset, b)); } });
document.addEventListener('input', e => { if (e.target.matches('[data-tien]')) { const n = docSo(e.target.value); e.target.value = n ? n.toLocaleString('vi-VN') : ''; } });

function manVao(tin) {
  $$('.phu').forEach(x => x.remove());
  $('#app').innerHTML = `<div class="vao"><form><img src="icon/logo.png" alt="CAMI"><h1>${esc(document.body.dataset.ten)}</h1><p class="mo nho" style="text-align:center">${esc(tin || document.body.dataset.mota)}</p><label for="dn">Số điện thoại hoặc tên đăng nhập</label><input id="dn" autocomplete="username" autocapitalize="none" required><label for="pin">Mã PIN 6 số</label><input id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" required><p class="do nho" id="lv" role="alert" style="min-height:22px;margin-top:8px"></p><button class="nut chinh het">Đăng nhập</button><button type="button" class="nut het" style="border:0;font-weight:400;font-size:13px" data-a="kichHoat">Kích hoạt lần đầu (chủ tiệm)</button></form></div>`;
  $('form').onsubmit = e => { e.preventDefault(); ban($('form .nut'), async () => { try { const r = await goi('dangNhap', { dangNhap: $('#dn').value.trim(), pin: $('#pin').value, app: APP }); luuTru.set(r.token); TOI = r.toi; await vao(); } catch (x) { $('#lv').textContent = x.message; } }); };
}
HANH.kichHoat = () => { hop('Kích hoạt lần đầu', `<p class="mo nho">Mã kích hoạt nằm trong Google Sheet dữ liệu, tab CAI_DAT, dòng MA_KICH_HOAT. Mã chỉ dùng được 1 lần.</p><label for="km">Mã kích hoạt</label><input id="km" autocomplete="off" autocapitalize="characters" autofocus><label for="k1">Đặt mã PIN của bạn, 6 số</label><input id="k1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"><label for="k2">Nhập lại PIN</label><input id="k2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password">`, [['Kích hoạt', 'chinh', async p => { if ($('#k1', p).value !== $('#k2', p).value) throw Error('Hai lần nhập PIN không giống nhau'); const r = await goi('kichHoat', { ma: $('#km', p).value.trim(), pin: $('#k1', p).value, app: APP }); luuTru.set(r.token); TOI = r.toi; setTimeout(() => vao()); }]]); };
async function vao(dm) { DM = dm || await goi('danhMuc'); luuDM(); await window.moApp(); taiTruoc(); }
// Danh mục (dịch vụ, tên nhân viên, quyền) lưu trên máy để mở app là thấy ngay; đăng xuất thì xóa. Không lưu khách hay doanh thu.
const luuDM = () => { try { localStorage.setItem(KHOA + '_dm', JSON.stringify({ toi: TOI, dm: DM })); } catch (e) { } };
const docDM = () => { try { const c = JSON.parse(localStorage.getItem(KHOA + '_dm')); return c && c.toi && c.dm ? c : null; } catch (e) { return null; } };
const ngayMay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
/** Tải sẵn ngầm các mục hay mở; lỗi thì thôi, lúc bấm vào sẽ tải lại */
const taiTruoc = () => { if (window.canTruoc) setTimeout(() => { if (TOI && DM) nhieuIm(true, window.canTruoc()).catch(() => { }); }, 400); };
async function batDau() {
  if (!luuTru.get()) return manVao();
  const c = docDM(), so1 = d => JSON.stringify(Object.assign({}, d, { gio: 0 }));
  if (c) {
    TOI = c.toi; DM = c.dm; DM.homNay = ngayMay(); window.moApp();
    try {
      const [t, d] = await nhieuIm(true, [['toi'], ['danhMuc']]), khacT = JSON.stringify(t) !== JSON.stringify(TOI), khacD = so1(d) !== so1(DM);
      TOI = t; DM = d; luuDM(); if ((khacT || khacD) && !$('.phu')) khacT ? await window.moApp() : await khung.lai(); taiTruoc();
    } catch (e) { if (e.ma !== 'DANG_NHAP') bao(e.message, true); }
    return;
  }
  $('#app').innerHTML = '<p class="xoay">Đang tải…</p>';
  try { const [t, d] = await nhieu(['toi'], ['danhMuc']); TOI = t; await vao(d); } catch (e) { if (e.ma !== 'DANG_NHAP') { $('#app').innerHTML = `<div class="trong"><p>${esc(e.message)}</p><br><button class="nut chinh" onclick="location.reload()">Thử lại</button></div>`; } }
}
HANH.dangXuat = async () => { try { await goi('dangXuat'); } catch (e) { } luuTru.set(null); TOI = null; manVao(); };
HANH.doiPin = () => { hop('Đổi mã PIN', `<label for="p1">PIN hiện tại</label><input id="p1" type="password" inputmode="numeric" maxlength="6" autofocus><label for="p2">PIN mới, 6 số</label><input id="p2" type="password" inputmode="numeric" maxlength="6"><label for="p3">Nhập lại PIN mới</label><input id="p3" type="password" inputmode="numeric" maxlength="6">`, [['Lưu', 'chinh', async p => { if ($('#p2', p).value !== $('#p3', p).value) throw Error('Hai lần nhập PIN mới không giống nhau'); await goi('doiPin', { cu: $('#p1', p).value, moi: $('#p2', p).value }); bao('Đã đổi PIN'); }]]); };
/** Khung app điện thoại: đầu trang + thanh dưới */
function khung(tabs, coChuong) {
  $('#app').innerHTML = `${DM.thu ? '<div class="thu">Bản thử, khách hàng và số liệu đều là giả</div>' : ''}<header class="dau"><img src="icon/${APP}-192.png" alt=""><div class="gian"><h1 id="td"></h1><div class="nho" style="opacity:.8">${esc(TOI.ten)}</div></div>${coChuong ? `<button data-a="thongBao" aria-label="Thông báo">${ic('chuong')}<i id="cham"></i></button>` : ''}<button data-a="taiKhoan" aria-label="Tài khoản">${ic('nguoi')}</button></header><main class="than" id="than"></main><nav class="duoi">${tabs.map(t => `<button data-a="tab" data-t="${t[0]}">${ic(t[1])}<span>${t[2]}</span></button>`).join('')}</nav>`;
  const mo = async t => { const x = tabs.find(y => y[0] === t) || tabs[0]; khung.nay = x[0]; $('#td').textContent = x[4] || x[2]; $$('.duoi button').forEach(b => { b.classList.toggle('on', b.dataset.t === x[0]); b.setAttribute('aria-current', b.dataset.t === x[0] ? 'page' : 'false'); }); scrollTo(0, 0); await ve($('#than'), x[3]); };
  khung.lai = () => mo(khung.nay); HANH.tab = d => mo(d.t); return mo(khung.nay || tabs[0][0]);
}
let lanVe = 0;
/** Vẽ 1 mục: có sẵn câu trả lời cũ thì hiện ngay, rồi tải số mới đè lên; chưa có thì hiện Đang tải */
async function ve(o, f) {
  const l = ++lanVe; let cu = null; document.body.classList.remove('cu');
  // Lượt lấy số đã nhớ chạy gọn trong 1 nhịp riêng của trình duyệt: không lượt gọi máy chủ nào khác chen vào lúc docNho đang bật
  await new Promise(r => setTimeout(r)); if (l !== lanVe || !o.isConnected) return;
  docNho = true; luotNho = 0;
  try { cu = await f(); } catch (e) { if (e.ma !== 'THIEU_NHO') console.error(e); cu = null; } finally { docNho = false; }
  if (l !== lanVe || !o.isConnected) return;
  if (cu !== null && cu !== undefined) { o.innerHTML = cu; if (!luotNho) return; document.body.classList.add('cu'); }
  else o.innerHTML = '<p class="xoay">Đang tải…</p>';
  const moi = (async () => {
    try {
      const h = await f(); if (l !== lanVe || !o.isConnected || h === undefined || h === cu) return;
      const a = document.activeElement; if (cu !== null && a && o.contains(a) && a.matches('input,textarea,select')) return;   // đang gõ dở thì không vẽ đè
      const y = scrollY, y2 = o.scrollTop; o.innerHTML = h; if (cu !== null) { scrollTo(0, y); o.scrollTop = y2; }
    } catch (e) {
      if (l !== lanVe || !TOI) return;
      if (cu !== null && e.ma === 'MANG') { if (!$('.bao.loi')) bao('Mất kết nối, đang hiện số cũ', true); }
      else o.innerHTML = `<div class="trong">${esc(e.message)}<br><br><button class="nut" data-a="lai">Tải lại</button></div>`;
    } finally { if (l === lanVe) document.body.classList.remove('cu'); }
  })();
  if (cu === null) await moi;
}
HANH.lai = () => khung.lai();
HANH.taiKhoan = () => { hop('Tài khoản', `<div class="hang" style="margin-bottom:14px">${av(TOI)}<div><b>${esc(TOI.ten)}</b><div class="mo nho">${{ CHU: 'Chủ tiệm', TN: 'Thu ngân', NV: 'Chuyên viên' }[TOI.vaiTro]}</div></div></div><div class="the ds"><button data-a="doiPin">Đổi mã PIN</button><button data-a="dangXuat" class="do">Đăng xuất</button></div>`); };

// ===== Khoảng ngày =====
const KY = { homnay: 'Hôm nay', homqua: 'Hôm qua', tuan: 'Tuần này', thang: 'Tháng này', thangtruoc: 'Tháng trước' };
function khoang(k) { const T = DM.homNay, d = (new Date(T + 'T00:00:00Z').getUTCDay() + 6) % 7; if (k === 'homqua') return { tu: congNgay(T, -1), den: congNgay(T, -1) }; if (k === 'tuan') return { tu: congNgay(T, -d), den: T }; if (k === 'thang') return { tu: T.slice(0, 8) + '01', den: T }; if (k === 'thangtruoc') { const c = congNgay(T.slice(0, 8) + '01', -1); return { tu: c.slice(0, 8) + '01', den: c }; } return { tu: T, den: T }; }
const chonKy = (nay, ds) => `<div class="chon" role="group" aria-label="Khoảng thời gian">${(ds || Object.keys(KY)).map(k => `<button data-a="ky" data-k="${k}" class="${k === nay ? 'on' : ''}" aria-pressed="${k === nay}">${KY[k]}</button>`).join('')}</div>`;

// ===== Lịch hẹn =====
const TTL = { XAC_NHAN: ['Đã đặt', 'l'], DA_DEN: ['Đã đến', 'v'], XONG: ['Xong', 'x'], HUY: ['Đã hủy', 'd'] }, TTH = { CHUA_TT: ['Chưa thanh toán', 'v'], DA_TT: ['Đã thanh toán', 'x'], HUY: ['Đã hủy', 'd'] };
const nhan = t => `<span class="nhan ${t[1]}">${t[0]}</span>`;
let LICH = [];
const dongLich = l => `<button data-a="xemLich" data-id="${l.id}"><b class="so" style="font-size:17px;width:52px">${l.gio}</b><span class="gian"><b>${esc(l.tenKhach)}</b>${l.soKhach > 1 ? ` <span class="mo">· ${l.soKhach} khách</span>` : ''}<br><span class="mo nho">${esc(l.dichVu.map(i => (dv(i) || {}).ten).join(', '))}</span><br><span class="nho">${l.nvId ? esc(tenNV(l.nvId)) : '<span class="do">Chưa xếp nhân viên</span>'}</span></span>${nhan(TTL[l.trangThai])}</button>`;
const nhanLich = d => LICH = d.map(l => (l.soKhach = Number(l.soKhach), l));
async function taiLich(p) { return nhanLich(await goi('lichHen', p)); }
function theoNgay(ds, f) { const g = {}; ds.forEach(x => (g[x.ngay] = g[x.ngay] || []).push(x)); return Object.keys(g).map(n => `<h3 style="margin:14px 2px 6px">${thu(n)}, ${ngayVN(n)}${n === DM.homNay ? ' · hôm nay' : ''}</h3><div class="the ds">${g[n].map(f).join('')}</div>`).join(''); }
HANH.xemLich = d => {
  const l = LICH.find(x => x.id === d.id), mo = l.trangThai === 'XAC_NHAN' || l.trangThai === 'DA_DEN', n = [];
  if (mo && co('suaLich')) { n.push(['Hủy lịch', 'xoa', async () => { if (!await hoi('Hủy lịch hẹn', `Hủy lịch của ${l.tenKhach} lúc ${l.gio}?`, 'Hủy lịch', 'xoa')) return false; await goi('ttLich', { id: l.id, trangThai: 'HUY' }); bao('Đã hủy lịch'); khung.lai(); }], ['Sửa', '', () => { setTimeout(() => formLich(l)); }]); if (l.trangThai === 'XAC_NHAN') n.push(['Khách đã đến', 'chinh', async () => { await goi('ttLich', { id: l.id, trangThai: 'DA_DEN' }); khung.lai(); }]); }
  if (mo && window.moHDTuLich) n.push(['Mở hóa đơn', 'vang', () => window.moHDTuLich(l)]);
  hop('Lịch hẹn ' + l.ma, `<div class="the"><div class="dong"><span class="mo">Giờ hẹn</span><b>${l.gio}, ${thu(l.ngay)} ${ngayVN(l.ngay)}</b></div><div class="dong"><span class="mo">Khách</span><b>${esc(l.tenKhach)}</b></div><div class="dong"><span class="mo">Điện thoại</span><span class="so">${/^0\d+$/.test(l.sdt) ? `<a href="tel:${l.sdt}">${l.sdt}</a>` : esc(l.sdt) || 'Không có'}</span></div><div class="dong"><span class="mo">Số khách</span><span>${l.soKhach}</span></div><div class="dong"><span class="mo">Dịch vụ</span><span class="phai">${l.dichVu.map(i => esc((dv(i) || {}).ten)).join('<br>')}</span></div><div class="dong"><span class="mo">Nhân viên</span><span>${esc(tenNV(l.nvId))}</span></div><div class="dong"><span class="mo">Trạng thái</span>${nhan(TTL[l.trangThai])}</div>${l.ghiChu ? `<div class="dong"><span class="mo">Ghi chú</span><span class="phai">${esc(l.ghiChu)}</span></div>` : ''}</div>`, n);
};
const oKhach = (k) => `<label for="ks">Số điện thoại khách</label><input id="ks" inputmode="tel" list="goiY" autocomplete="off" value="${esc(k && k.sdt)}"><datalist id="goiY"></datalist><label for="kt">Tên khách</label><input id="kt" autocomplete="off" value="${esc(k && k.ten)}">`;
function goiYKhach(p) { let t; $('#ks', p).addEventListener('input', e => { clearTimeout(t); const v = e.target.value.replace(/\D/g, ''); if (v.length < 4) return; t = setTimeout(async () => { try { const r = await goi('khach', { q: v }); $('#goiY', p).innerHTML = r.ds.slice(0, 8).filter(k => /^0\d+$/.test(k.sdt)).map(k => `<option value="${k.sdt}">${esc(k.ten)}</option>`).join(''); const k = r.ds.find(x => x.sdt === v); if (k && !$('#kt', p).value) $('#kt', p).value = k.ten; } catch (x) { } }, 300); }); }
// người đã nghỉ việc chỉ hiện trong danh sách khi hóa đơn hoặc lịch cũ đang ghi tên người đó
const chonNV = (id, x, nhanTrong) => `<select ${x}><option value="">${nhanTrong || 'Chưa xếp'}</option>${DM.nhanVien.map(n => `<option value="${n.id}" ${n.id === id ? 'selected' : ''}>${esc(n.ten)}</option>`).join('')}${id && !DM.nhanVien.some(n => n.id === id) && nv(id) ? `<option value="${id}" selected>${esc(tenNV(id))} (đã nghỉ)</option>` : ''}</select>`;
// giờ kiểu 24 giờ, giống nhau trên mọi máy (ô giờ có sẵn của trình duyệt hiện SA/CH tùy máy)
const chonSo = (id, n, nay, trong) => `<select id="${id}" class="so">${trong ? `<option value="">${trong}</option>` : ''}${Array.from({ length: n }, (_, i) => String(i).padStart(2, '0')).map(x => `<option ${x === nay ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
function formLich(l) {
  const nh = [...new Set(DM.dichVu.filter(d => d.datLich).map(d => d.nhom))], moi = !l; l = l || { ngay: DM.homNay, gio: '', dichVu: [], soKhach: 1 };
  const p = hop(moi ? 'Đặt lịch mới' : 'Sửa lịch ' + l.ma, `${moi ? oKhach() : `<p><b>${esc(l.tenKhach)}</b> <span class="mo">${esc(l.sdt)}</span></p>`}<div class="o2" style="margin:0"><div><label for="ln">Ngày</label><input id="ln" type="date" value="${l.ngay}" min="${DM.homNay}"></div><div><label for="lk">Số khách</label><input id="lk" type="number" min="1" max="20" value="${l.soKhach}"></div><div><label for="lg">Giờ (0 đến 23)</label>${chonSo('lg', 24, l.gio.slice(0, 2), 'Chọn giờ')}</div><div><label for="lp">Phút (0 đến 59)</label>${chonSo('lp', 60, l.gio.slice(3, 5) || '00')}</div></div><label for="lv">Nhân viên</label>${chonNV(l.nvId, 'id="lv"', 'Để tiệm xếp')}<label>Dịch vụ</label>${nh.map(n => `<h3 style="margin:8px 0 2px">${esc(n)}</h3>` + DM.dichVu.filter(d => d.datLich && d.nhom === n).map(d => `<label class="gat"><input type="checkbox" name="dv" value="${d.id}" ${l.dichVu.includes(d.id) ? 'checked' : ''}><span class="gian">${esc(d.ten)}</span><span class="mo so">${d.gia ? tien(d.gia) : ''}</span></label>`).join('')).join('')}<label for="lc">Ghi chú</label><textarea id="lc">${esc(l.ghiChu)}</textarea>`, [['Lưu lịch', 'chinh', async p => { await goi('luuLich', { id: l.id, ngay: $('#ln', p).value, gio: $('#lg', p).value && $('#lg', p).value + ':' + $('#lp', p).value, soKhach: $('#lk', p).value, nvId: $('#lv', p).value, dichVu: $$('[name=dv]:checked', p).map(x => x.value), ghiChu: $('#lc', p).value, khach: moi ? { ten: $('#kt', p).value, sdt: $('#ks', p).value } : undefined }); bao('Đã lưu lịch hẹn'); khung.lai(); }]], { giu: true });
  if (moi) goiYKhach(p);
}
HANH.themLich = () => { formLich(); };

// ===== Hóa đơn =====
const soTien = h => h.anTien ? '' : `<b class="so">${tien(h.tong)}</b>`;
const dongHD = h => `<button data-a="xemHD" data-id="${h.id}"><span class="gian"><b>${esc(h.tenKhach)}</b> <span class="mo nho so">${h.ma} · ${h.gio}</span><br><span class="mo nho">${esc(h.ct.map(x => x.tenDV).join(', '))}</span><br><span class="nho">${h.ct.some(x => !x.nvId && (dv(x.dvId) || {}).canNV) ? '<span class="do">Chưa xếp nhân viên</span>' : esc([...new Set(h.ct.filter(x => x.nvId).map(x => tenNV(x.nvId)))].join(', '))}</span></span><span class="phai">${soTien(h)}<br>${nhan(TTH[h.trangThai])}</span></button>`;
const HT = [['tienMat', 'Tiền mặt'], ['chuyenKhoan', 'Chuyển khoản'], ['quetThe', 'Quẹt thẻ']];
function theHD(h) {
  return `<div class="the"><div class="hang"><div class="gian"><b>${esc(h.tenKhach)}</b><div class="mo nho so">${esc(h.sdt) || 'Không có số điện thoại'}</div></div>${nhan(TTH[h.trangThai])}</div><div class="mo nho" style="margin-top:4px">${h.gio}, ${thu(h.ngay)} ${ngayVN(h.ngay)}${h.thanhToanLuc ? ' · thu tiền lúc ' + h.thanhToanLuc.slice(11) : ''}</div>${h.ghiChu ? `<div class="nho">Ghi chú: ${esc(h.ghiChu)}</div>` : ''}${h.lyDoHuy ? `<div class="nho do">Lý do hủy: ${esc(h.lyDoHuy)}</div>` : ''}</div>
<div class="the">${h.ct.map(x => `<div class="dong"><span><b>${esc(x.tenDV)}</b><br><span class="nho mo">${esc(tenNV(x.nvId))}${x.tyLe !== undefined && x.nvId ? ` · ${x.tyLe}%${x.tangCa === true || x.tangCa === 'true' ? ' tăng ca' : ''}` : ''}</span></span><span class="phai so">${x.thanhTien !== undefined && !h.anTien ? tien(x.thanhTien) : ''}${Number(x.giam) && !h.anTien ? `<br><s class="mo nho">${tien(x.donGia)}</s>` : ''}${x.hoaHong !== undefined && x.nvId ? `<br><span class="nho xanh">Hoa hồng ${tien(x.hoaHong)}</span>` : ''}</span></div>`).join('')}${h.anTien ? '' : `${Number(h.giam) ? `<div class="dong"><span>Giảm cả hóa đơn</span><span class="so">-${tien(h.giam)}</span></div>` : ''}<div class="dong tong"><span>Tổng tiền</span><span class="so">${tien(h.tong)}</span></div>${h.trangThai === 'DA_TT' ? HT.filter(t => Number(h[t[0]])).map(t => `<div class="dong"><span class="mo">${t[1]}</span><span class="so">${tien(h[t[0]])}</span></div>`).join('') : ''}`}${h.tips.map(t => `<div class="dong"><span class="mo">Tip ${esc(tenNV(t.nvId))}</span><span class="so">${tien(t.soTien)}</span></div>`).join('')}</div>`;
}
HANH.xemHD = async d => {
  const h = await goi('hoaDon1', { id: d.id }), n = [];
  if (h.trangThai !== 'HUY' && (h.trangThai === 'DA_TT' ? laChu() : co('huyHD'))) n.push(['Hủy', 'xoa', () => huyHD(h)]);
  if (h.trangThai === 'CHUA_TT' && window.moHD) n.push(['Mở ở quầy', 'chinh', () => window.moHD(h)]);
  if (h.trangThai === 'DA_TT' && laChu()) n.push(['Mở lại', '', async () => { if (!await hoi('Mở lại hóa đơn', `${h.ma} sẽ về chưa thanh toán, tiền và tip ghi lại từ đầu.`, 'Mở lại')) return false; await goi('moLaiHD', { id: h.id }); bao('Đã mở lại ' + h.ma); khung.lai(); }]);
  if (h.trangThai !== 'HUY' && co('inHD')) n.push([APP === 'quay' ? 'In' : 'In ở quầy', 'vang', async () => { if (APP === 'quay') await inHD(h); else { await goi('lenhIn', { id: h.id }); bao('Đã gửi lệnh in về máy quầy'); } return false; }]);
  const p = hop('Hóa đơn ' + h.ma, theHD(h) + (laChu() && h.trangThai !== 'HUY' ? `<button class="nut het" data-a="suaNVHD" data-id="${h.id}">Sửa người làm, % hoa hồng</button>` : ''), n);
  HANH.suaNVHD = () => { p.dong(); hop('Người làm ' + h.ma, h.ct.map((x, i) => `<div class="the"><b>${esc(x.tenDV)}</b><div class="o2" style="margin:0"><div><label for="n${i}">Nhân viên</label>${chonNV(x.nvId, `id="n${i}"`)}</div><div><label for="t${i}">% hoa hồng</label><input id="t${i}" type="number" min="0" max="100" placeholder="Tự động" value="${String(x.suaTay) === 'true' ? x.tyLe : ''}"></div></div></div>`).join(''), [['Lưu', 'chinh', async q => { for (let i = 0; i < h.ct.length; i++) { const x = h.ct[i], a = $('#n' + i, q).value, t = $('#t' + i, q).value; if (a !== x.nvId || t !== (String(x.suaTay) === 'true' ? String(x.tyLe) : '')) await goi('xepNV', { ctId: x.id, nvId: a, tyLe: t }); } bao('Đã lưu'); khung.lai(); }]]); };
};
const huyHD = h => new Promise(ok => { let r = false; hop('Hủy hóa đơn ' + h.ma, `<label for="ld">Lý do hủy</label><input id="ld" autofocus placeholder="Ví dụ: khách đổi ý, tạo trùng">`, [['Hủy hóa đơn', 'xoa', async p => { await goi('huyHoaDon', { id: h.id, lyDo: $('#ld', p).value }); bao('Đã hủy ' + h.ma); r = true; khung.lai(); }]], { khiDong: () => ok(r) }); });

// ===== Khách, phiếu thu chi, soát lỗi =====
async function veKhach(q) { const r = await goi('khach', { q: q || '' }); return `<input id="tk" placeholder="Tìm tên hoặc số điện thoại" value="${esc(q)}" aria-label="Tìm khách" style="margin-bottom:12px"><div id="kkq">${dsKhach(r)}</div>`; }
const dsKhach = r => `<p class="mo nho" style="margin:0 2px 6px">${r.tong} khách${r.tong > r.ds.length ? `, đang hiện ${r.ds.length} khách mới nhất` : ''}</p><div class="the ds">${r.ds.map(k => `<button data-a="suaKhach" data-k="${esc(JSON.stringify(k))}">${`<span class="gian"><b>${esc(k.ten)}</b><br><span class="mo nho so">${esc(k.sdt)}</span>${k.ghiChu ? `<br><span class="nho">${esc(k.ghiChu)}</span>` : ''}</span>`}<span class="mo nho phai">${k.lan} lần${k.cuoi ? '<br>' + ngayVN(k.cuoi) : ''}</span></button>`).join('') || '<div class="trong">Không tìm thấy khách.</div>'}</div>`;
let tK; document.addEventListener('input', e => { if (e.target.id === 'tk') { clearTimeout(tK); tK = setTimeout(async () => { const r = await goi('khach', { q: e.target.value }); if ($('#kkq')) $('#kkq').innerHTML = dsKhach(r); }, 250); } });
HANH.suaKhach = d => { const k = JSON.parse(d.k); if (!co('suaLich')) return; hop('Khách ' + k.ma, `<label for="st">Tên</label><input id="st" value="${esc(k.ten)}">${co('xemSDT') ? `<label for="ss">Số điện thoại</label><input id="ss" inputmode="tel" value="${esc(k.sdt)}">` : ''}<label for="sg">Ghi chú (sở thích, lưu ý)</label><textarea id="sg">${esc(k.ghiChu)}</textarea>`, [['Lưu', 'chinh', async p => { await goi('suaKhach', { id: k.id, ten: $('#st', p).value, sdt: $('#ss', p) ? $('#ss', p).value : undefined, ghiChu: $('#sg', p).value }); bao('Đã lưu khách'); khung.lai(); }]]); };
HANH.phieu = d => { hop(d.l === 'CHI' ? 'Phiếu chi' : 'Phiếu thu', `<label for="pm">Danh mục</label><select id="pm">${(d.l === 'CHI' ? ['Vật tư', 'Tiền nhà', 'Điện', 'Nước', 'Wifi, rác', 'Marketing', 'Thanh toán lương', 'Chi khác'] : ['Thu khác', 'Vốn góp', 'Trả thiết bị']).map(x => `<option>${x}</option>`).join('')}</select><label for="pn">Nội dung</label><input id="pn" autofocus><div class="o2" style="margin:0"><div><label for="ps">Số tiền</label><input id="ps" data-tien inputmode="numeric"></div><div><label for="ph">Hình thức</label><select id="ph"><option value="TM">Tiền mặt</option><option value="CK">Chuyển khoản</option></select></div></div>`, [['Lưu phiếu', 'chinh', async p => { await goi('ghiThuChi', { loai: d.l, danhMuc: $('#pm', p).value, noiDung: $('#pn', p).value, soTien: docSo($('#ps', p).value), hinhThuc: $('#ph', p).value }); bao('Đã lưu phiếu'); khung.lai(); }]]); };
const LS = { TREO: ['Chưa thu tiền', 'v'], THIEU_NV: ['Thiếu nhân viên', 'l'], TRUNG: ['Nghi thu 2 lần', 'd'] };
const htmlSoat = ds => ds.length ? `<div class="the ds">${ds.map(x => `<button data-a="xemHD" data-id="${x.id}"><span class="gian"><b>${esc(x.ma)}</b> <span class="mo nho">${ngayVN(x.ngay)}</span><br><span class="nho">${esc(x.tin)}</span></span>${nhan(LS[x.loai])}</button>`).join('')}</div>` : '<div class="the trong">Không có hóa đơn nào cần xem lại.</div>';

// ===== In 80mm =====
function giay(h) {
  const t = DM.tiem;
  return `<div class="giay"><h4>${esc(t.ten)}</h4><div class="g">${esc(t.diaChi)}<br>Hotline: ${esc(t.hotline)}</div><hr><div class="g"><b>HÓA ĐƠN ${h.trangThai === 'DA_TT' ? 'THANH TOÁN' : 'TẠM TÍNH'}</b><br>Số: ${h.ma}</div><div class="r"><span>Ngày: ${ngayVN(h.ngay)}</span><span>${h.gio}</span></div><div>Khách: ${esc(h.tenKhach)}</div>${h.sdt ? `<div>SĐT: ${esc(h.sdt)}</div>` : ''}<hr>${h.ct.map(x => `<div class="r"><span>${esc(x.tenDV)}</span><span>${tien(x.donGia)}</span></div>${Number(x.giam) ? `<div class="r"><small>Giảm${x.giamLoai === 'PT' ? ' ' + x.giamGT + '%' : ''}</small><small>-${tien(x.giam)}</small></div>` : ''}${x.nvId ? `<small>KTV: ${esc(tenNV(x.nvId))}</small>` : ''}`).join('')}<hr>${Number(h.giam) ? `<div class="r"><span>Giảm hóa đơn</span><span>-${tien(h.giam)}</span></div>` : ''}<div class="r t"><span>TỔNG</span><span>${tien(h.tong)}</span></div>${Number(h.tip) ? `<div class="r"><span>Tip nhân viên</span><span>${tien(h.tip)}</span></div>` : ''}${h.trangThai === 'DA_TT' ? HT.filter(k => Number(h[k[0]])).map(k => `<div class="r"><span>${k[1]}</span><span>${tien(h[k[0]])}</span></div>`).join('') : ''}<hr><div class="g">${esc(t.camOn)}</div>${Number(h.soLanIn) ? `<div class="g"><small>In lại lần ${Number(h.soLanIn) + 1}</small></div>` : ''}</div>`;
}
async function inHD(h, lenhId) { let o = $('#in'); if (!o) { o = document.createElement('div'); o.id = 'in'; document.body.append(o); } o.innerHTML = giay(h); window.print(); h.soLanIn = Number(h.soLanIn) + 1; const g = goi('daIn', { id: h.id, lenhId }); if (lenhId) await g; else g.catch(() => { }); }

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
// máy quầy mở qua đêm: sang ngày mới thì tự lấy lại ngày, dịch vụ, nhân viên
setInterval(async () => { if (!TOI || !DM || $('.phu') || new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) === DM.homNay) return; try { DM = await goi('danhMuc'); if (typeof ngayL !== 'undefined') ngayL = DM.homNay; await khung.lai(); } catch (e) { } }, 60000);
document.addEventListener('DOMContentLoaded', batDau);

// ===== Bảng lương (Chuyên viên xem của mình, Boss xem từng người) =====
const NCL = { NGHI: ['Nghỉ', 'l'], THUONG: ['Thưởng', 'x'], PHAT: ['Phạt', 'd'], TAMUNG: ['Tạm ứng', 'v'], TIPDUA: ['Đã nhận tip', ''] };
function htmlLuong(r, chu) {
  const d = (n, v, x) => `<div class="dong"><span>${n}${x ? `<br><span class="mo nho">${x}</span>` : ''}</span><span class="so">${v}</span></div>`, tru = n => n ? '-' + tien(n) : '0đ';
  return `<div class="the"><span class="mo nho">${r.daHetThang ? 'Lương thực nhận' : 'Lương tạm tính tới hôm nay'}</span><div class="so" style="font-size:32px;font-weight:650;line-height:1.25">${tien(r.daHetThang ? r.cuoiThang : r.tamTinh)}</div>${r.daHetThang || !(r.troCap + r.chuyenCan) ? '' : `<span class="mo nho">Cuối tháng cộng thêm trợ cấp và chuyên cần ${tien(r.troCap + r.chuyenCan)}</span>`}</div>
<div class="o3">${[['Ngày công', r.cong], ['Đã nghỉ', r.nghi], ['Phép còn', Math.max(0, r.nghiPhep - r.nghi)]].map(x => `<div class="the chiso"><span class="mo nho">${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>${r.duThang === false ? `<p class="mo nho" style="margin:0 2px 10px">Tháng này tính từ ${ngayVN(r.tuNgay)} đến ${ngayVN(r.denNgay)}: trợ cấp chia theo số ngày, không có chuyên cần.</p>` : ''}${r.matChuyenCan ? '<p class="do nho" style="margin:0 2px 10px">Nghỉ quá số ngày phép nên tháng này không có chuyên cần.</p>' : ''}
<div class="the"><h2>Cách tính</h2>${r.luongCungThang ? d('Lương cứng', tien(r.luongCung), `${tien(r.luongCungThang)} × ${Math.min(r.cong, r.congChuan)}/${r.congChuan} công`) : ''}${d('Hoa hồng dịch vụ', tien(r.hoaHong), `${r.luot} lượt${r.luotTangCa ? ', ' + r.luotTangCa + ' lượt tăng ca' : ''}`)}${r.thuong ? d('Thưởng', tien(r.thuong)) : ''}${r.phat ? d('Phạt', tru(r.phat)) : ''}${d('Tip chưa nhận', tien(r.tipCon), `khách cho ${tien(r.tip)}, đã nhận ${tien(r.tipDua)}`)}${r.tamUng ? d('Tạm ứng', tru(r.tamUng)) : ''}${r.troCap ? d('Trợ cấp', tien(r.troCap), r.daHetThang ? '' : 'tính vào cuối tháng') : ''}${r.chuyenCan ? d('Chuyên cần', tien(r.chuyenCan), r.daHetThang ? '' : 'tính vào cuối tháng') : ''}</div>
<h2 style="margin:16px 2px 8px">Nghỉ, thưởng, phạt, tạm ứng</h2>${r.chiTiet.length ? `<div class="the ds">${r.chiTiet.map(x => `<div><span class="gian"><b>${ngayVN(x.ngay)}</b>${x.ghiChu ? `<br><span class="mo nho">${esc(x.ghiChu)}</span>` : ''}</span><span class="phai">${nhan(NCL[x.loai])}<br><span class="so nho">${x.loai === 'NGHI' ? x.soLuong + ' ngày' : tien(x.soTien)}</span></span>${chu ? `<button class="nho44" style="min-width:40px;min-height:40px" data-xc="${x.id}" aria-label="Xóa">${ic('dong')}</button>` : ''}</div>`).join('')}</div>` : '<div class="the trong">Tháng này chưa có.</div>'}`;
}
