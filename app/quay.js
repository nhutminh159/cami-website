'use strict';
let B, sanTreo = null, TREO = [], tQ = 'ban', kyQ = 'homnay', ngayL;
const billMoi = () => ({ id: 'HD' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), moi: true, khach: {}, dong: [], giamLoai: 'TIEN', giamGT: 0, ghiChu: '' });
const tinhGiam = (g, l, v) => { v = Number(v) || 0; return v <= 0 ? 0 : Math.min(l === 'PT' ? Math.round(g * Math.min(v, 100) / 100) : Math.round(v), g); };
const tinhBill = () => { const g = B.dong.reduce((t, d) => t + d.gia - tinhGiam(d.gia, d.giamLoai, d.giamGT), 0), x = tinhGiam(g, B.giamLoai, B.giamGT); return { goc: g, giam: x, tong: g - x }; };
const tuHD = h => ({ id: h.id, ma: h.ma, pb: h.pb, khach: { id: h.khachId, ten: h.tenKhach, sdt: h.sdt }, dong: h.ct.map(x => ({ id: x.id, dvId: x.dvId, ten: x.tenDV, gia: Number(x.donGia), nvId: x.nvId, giamLoai: x.giamLoai, giamGT: Number(x.giamGT), suaTay: String(x.suaTay) === 'true', tyLe: x.tyLe })), giamLoai: h.giamLoai, giamGT: Number(h.giamGT), ghiChu: h.ghiChu, lichHenId: h.lichHenId });
window.moApp = async () => {
  B = B || billMoi(); ngayL = DM.homNay;
  const M = [['ban', 'ghe', 'Thu ngân'], ['lich', 'lich', 'Lịch hẹn'], ['hd', 'hd', 'Hóa đơn'], ['khach', 'nguoi', 'Khách'], ['tc', 'thuchi', 'Thu chi'], ['soat', 'soat', 'Soát lỗi']];
  $('#app').innerHTML = `${DM.thu ? '<div class="thu">Bản thử, khách hàng và số liệu đều là giả</div>' : ''}<div class="q ${DM.thu ? 'co-thu' : ''}"><nav class="ben"><img src="icon/quay-192.png" alt="CAMI">${M.map(m => `<button data-a="mucQ" data-t="${m[0]}">${ic(m[1])}${m[2]}</button>`).join('')}<button class="day" data-a="taiKhoan">${ic('nguoi')}Tài khoản</button></nav><main class="chinhq" id="cq"></main></div>`;
  khung.lai = () => veQ(); await veQ(); clearInterval(window.tIn); if (co('inHD')) window.tIn = setInterval(xemLenhIn, 10000);
};
window.canTruoc = () => [['hoaDon', khoang('homnay')], ['lichHen', { tu: DM.homNay }], ['khach', { q: '' }], ['soat', { tu: congNgay(DM.homNay, -6), den: DM.homNay }], ['thuChi', khoang('homnay')]];
HANH.mucQ = d => { tQ = d.t; return veQ(); };
async function veQ() { $$('.ben button').forEach(b => b.classList.toggle('on', b.dataset.t === tQ)); const o = $('#cq'); o.classList.toggle('sat', tQ === 'ban'); const f = { ban: veBan, lich: veLich, hd: veHD, khach: veKhach, tc: veTC, soat: veSoat }[tQ]; await ve(o, async () => { const h = await f(); return tQ === 'ban' ? h : `<div class="rongq">${h}</div>`; }); }
let dangIn = false;
async function xemLenhIn() { if (dangIn || !TOI || $('.phu')) return; dangIn = true; try { for (const l of await goi('choIn', undefined, true)) await inHD(l.hoaDon, l.id); } catch (e) { } dangIn = false; }

// ===== Bàn thu ngân =====
async function veBan() {
  TREO = sanTreo || await goi(...TREO_Q()); sanTreo = null;
  const tu = TREO.find(h => h.id === B.id); if (tu && !B.moi && !B.sua && Number(tu.pb) > Number(B.pb)) B = tuHD(tu);   // máy khác vừa sửa hóa đơn đang mở
  const nh = [...new Set(DM.dichVu.map(d => d.nhom))];
  return `<div class="ban"><section class="dvu"><div class="mo-hd"><button data-a="billMoi" class="${B.moi ? 'on' : ''}"><b>+ Hóa đơn mới</b></button>${TREO.map(h => `<button data-a="moTreo" data-id="${h.id}" class="${h.id === B.id ? 'on' : ''}"><b>${esc(h.tenKhach)}</b><br><span class="mo so">${h.gio}${h.ngay !== DM.homNay ? ' ' + ngayGon(h.ngay) : ''} · ${tien(h.tong)}</span></button>`).join('')}</div>${nh.map(n => `<h2 style="margin-bottom:8px">${esc(n)}</h2><div class="luoi">${DM.dichVu.filter(d => d.nhom === n).map(d => `<button data-a="themDV" data-id="${d.id}"><b>${esc(d.ten)}</b><span class="so">${tien(d.gia)}</span></button>`).join('')}</div>`).join('')}</section><aside class="bill" id="bill">${htmlBill()}</aside></div>`;
}
function htmlBill() {
  const t = tinhBill();
  return `<div class="tr hang"><button class="gian" style="text-align:left;min-height:44px" data-a="chonKhach"><b>${esc(B.khach.ten || 'Khách vãng lai')}</b><br><span class="mo nho">${esc(B.khach.sdt || 'Bấm để thêm khách')}</span></button><span class="nhan ${B.moi ? '' : 'v'}">${B.moi ? 'Chưa lưu' : B.ma}</span></div>
<div class="gi">${B.dong.length ? B.dong.map((d, i) => { const g = tinhGiam(d.gia, d.giamLoai, d.giamGT), can = (dv(d.dvId) || {}).canNV; return `<div class="muc"><div class="hang" style="margin:0"><b class="gian">${esc(d.ten)}</b><span class="so dam">${tien(d.gia - g)}</span></div>${g ? `<div class="nho mo">Giá ${tien(d.gia)}, giảm ${d.giamLoai === 'PT' ? d.giamGT + '%' : tien(g)}</div>` : ''}<div class="hang"><div class="gian">${chonNV(d.nvId, `data-nv="${i}" aria-label="Nhân viên làm ${esc(d.ten)}" class="${!d.nvId && can ? 'thieu' : ''}"`, can ? 'Chọn nhân viên' : 'Không cần nhân viên')}</div><button class="nut be" data-a="giamDong" data-i="${i}">Giảm</button><button class="nho44" data-a="xoaDong" data-i="${i}" aria-label="Xóa ${esc(d.ten)}">${ic('dong')}</button></div></div>`; }).join('') : '<div class="trong">Bấm dịch vụ bên trái để thêm vào hóa đơn.<br>Mỗi khách trong một dịch vụ là 1 dòng.</div>'}</div>
<div class="du"><div class="hang nho" style="margin-bottom:6px"><button class="nut be" data-a="giamBill">${t.giam ? 'Giảm ' + (B.giamLoai === 'PT' ? B.giamGT + '%' : tien(t.giam)) : 'Giảm cả hóa đơn'}</button><button class="nut be" data-a="ghiChuBill">${B.ghiChu ? 'Sửa ghi chú' : 'Ghi chú'}</button></div>${B.ghiChu ? `<div class="nho mo cat">${esc(B.ghiChu)}</div>` : ''}<div class="dong tong"><span>Tổng</span><span class="so">${tien(t.tong)}</span></div><div class="hang" style="margin-top:8px">${B.moi ? '' : `<button class="nut xoa" data-a="huyBill">Hủy</button><button class="nut" data-a="inTam" aria-label="In tạm tính">${ic('in')}</button>`}<button class="nut gian" data-a="luuBill" ${B.dong.length ? '' : 'disabled'}>Lưu</button><button class="nut chinh gian" data-a="thu" ${B.dong.length ? '' : 'disabled'}>Thu tiền</button></div></div>`;
}
const veBill = () => { const b = $('#bill'); if (b) { const y = $('.gi', b).scrollTop; b.innerHTML = htmlBill(); $('.gi', b).scrollTop = y; } };
document.addEventListener('change', e => { if (e.target.dataset.nv !== undefined && B) { B.dong[e.target.dataset.nv].nvId = e.target.value; B.dong[e.target.dataset.nv].suaTay = false; B.sua = true; veBill(); } });
async function boBill() { return !B.sua || !B.dong.length || await hoi('Hóa đơn chưa lưu', 'Hóa đơn đang mở có thay đổi chưa lưu. Bỏ thay đổi?', 'Bỏ thay đổi', 'xoa'); }
HANH.billMoi = async () => { if (!await boBill()) return; B = billMoi(); await veQ(); };
HANH.moTreo = async d => { if (d.id === B.id || !await boBill()) return; B = tuHD(TREO.find(h => h.id === d.id)); await veQ(); };
HANH.themDV = d => { const x = dv(d.id), tr = [...B.dong].reverse().find(y => y.nvId); B.dong.push({ dvId: x.id, ten: x.ten, gia: x.gia, nvId: x.canNV && tr ? tr.nvId : '', giamLoai: 'TIEN', giamGT: 0 }); B.sua = true; veBill(); const g = $('.gi'); g.scrollTop = g.scrollHeight; };
HANH.xoaDong = d => { B.dong.splice(d.i, 1); B.sua = true; veBill(); };
const hopGiam = (td, goc, l, v, f) => { const p = hop(td, `<div class="chon">${[5, 7, 10, 15, 20, 50, 100].map(n => `<button data-pt="${n}">${n}%</button>`).join('')}</div><label for="gl">Giảm theo</label><select id="gl"><option value="PT">Phần trăm</option><option value="TIEN" ${v && l === 'TIEN' ? 'selected' : ''}>Số tiền</option></select><label for="gv">Mức giảm (giá đang là ${tien(goc)})</label><input id="gv" inputmode="numeric" value="${v || ''}" autofocus>`, [['Bỏ giảm', '', () => { f('TIEN', 0); }], ['Áp dụng', 'chinh', p => { const n = docSo($('#gv', p).value), k = $('#gl', p).value; if (k === 'PT' && n > 100) throw Error('Phần trăm giảm tối đa 100'); f(k, n); }]]); p.addEventListener('click', e => { const b = e.target.closest('[data-pt]'); if (b) { $('#gl', p).value = 'PT'; $('#gv', p).value = b.dataset.pt; } }); };
HANH.giamDong = d => { const x = B.dong[d.i]; hopGiam('Giảm giá ' + x.ten, x.gia, x.giamLoai, x.giamGT, (l, v) => { x.giamLoai = l; x.giamGT = v; B.sua = true; veBill(); }); };
HANH.giamBill = () => { hopGiam('Giảm cả hóa đơn', tinhBill().goc, B.giamLoai, B.giamGT, (l, v) => { B.giamLoai = l; B.giamGT = v; B.sua = true; veBill(); }); };
HANH.ghiChuBill = () => { hop('Ghi chú hóa đơn', `<label for="gc">Ghi chú</label><textarea id="gc" autofocus>${esc(B.ghiChu)}</textarea>`, [['Lưu', 'chinh', p => { B.ghiChu = $('#gc', p).value.trim(); B.sua = true; veBill(); }]]); };
HANH.chonKhach = () => {
  const p = hop('Khách hàng', `<label for="kq">Tìm theo tên hoặc số điện thoại</label><input id="kq" autofocus autocomplete="off"><div class="the ds" id="kd" style="margin-top:10px"></div><h3>Khách mới</h3><div class="o2"><div><label for="ks">Số điện thoại</label><input id="ks" inputmode="tel"></div><div><label for="kt">Tên</label><input id="kt"></div></div>`, [['Khách vãng lai', '', () => { B.khach = {}; B.sua = true; veBill(); }], ['Dùng khách mới', 'chinh', p => { const s = $('#ks', p).value.replace(/\D/g, ''), t = $('#kt', p).value.trim(); if (s && !/^0\d{9}$/.test(s)) throw Error('Số điện thoại phải đủ 10 số, bắt đầu bằng 0'); if (!s && !t) throw Error('Nhập số điện thoại hoặc tên khách'); B.khach = { sdt: s, ten: t }; B.sua = true; veBill(); }]]);
  let t, ds = []; const tim = async () => { try { ds = (await goi('khach', { q: $('#kq', p).value })).ds.slice(0, 8); $('#kd', p).innerHTML = ds.map((k, i) => `<button data-k="${i}"><span class="gian"><b>${esc(k.ten)}</b><br><span class="mo nho so">${esc(k.sdt)}</span></span><span class="mo nho phai">${k.lan} lần${k.cuoi ? '<br>gần nhất ' + ngayGon(k.cuoi) : ''}</span></button>`).join('') || '<div class="trong">Không thấy khách, nhập khách mới bên dưới.</div>'; const s = $('#kq', p).value.replace(/\D/g, ''); if (!ds.length && s.length === 10) $('#ks', p).value = s; } catch (e) { bao(e.message, true); } };
  $('#kq', p).oninput = () => { clearTimeout(t); t = setTimeout(tim, 250); }; tim();
  p.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { const k = ds[b.dataset.k]; B.khach = { id: k.id, ten: k.ten, sdt: k.sdt }; B.sua = true; veBill(); p.dong(); if (k.ghiChu) bao('Lưu ý khách: ' + k.ghiChu); } });
};
const TREO_Q = () => ['hoaDon', { tu: DM.homNay, kemTreo: true, trangThai: 'CHUA_TT' }];
const guiBill = () => ['luuHoaDon', { id: B.id, khoa: B.moi ? 1 : undefined, pb: B.moi ? undefined : B.pb, khach: B.khach, dong: B.dong.map(d => ({ id: d.id, dvId: d.dvId, nvId: d.nvId, giamLoai: d.giamLoai, giamGT: d.giamGT, suaTay: d.suaTay, tyLe: d.tyLe })), giamLoai: B.giamLoai, giamGT: B.giamGT, ghiChu: B.ghiChu, lichHenId: B.lichHenId }];
/** Lưu hóa đơn (nếu có sửa) rồi làm thêm các việc khác trong cùng 1 lần gọi */
async function luuBill(...them) { const b0 = B, can = B.moi || B.sua; let r; if (!can && !them.length) return []; document.body.classList.add('dang-luu'); try { r = await nhieu(...(can ? [guiBill()] : []), ...them); } catch (e) { if (can && B === b0 && e.truoc && e.truoc[0]) B = tuHD(e.truoc[0]); throw e; } finally { document.body.classList.remove('dang-luu'); } if (can) { const h = r.shift(); if (B === b0) B = tuHD(h); } return r; }
HANH.luuBill = async () => { [sanTreo] = await luuBill(TREO_Q()); bao('Đã lưu ' + B.ma); await veQ(); };
HANH.inTam = async () => { await luuBill(); await inHD(await goi('hoaDon1', { id: B.id })); veBill(); };
HANH.huyBill = () => huyHD(B).then(r => { if (r) { B = billMoi(); return veQ(); } });
window.moHD = h => { B = tuHD(h); $$('.phu').forEach(p => p.dong && p.dong()); tQ = 'ban'; veQ(); };
window.moHDTuLich = async l => {
  if (!await boBill()) return false;
  if (l.hoaDonId) { const h = await goi('hoaDon1', { id: l.hoaDonId }); if (h.trangThai === 'CHUA_TT') { B = tuHD(h); tQ = 'ban'; return veQ(); } }
  B = billMoi(); B.sua = true; B.lichHenId = l.id; B.khach = { id: l.khachId, ten: l.tenKhach, sdt: l.sdt }; B.ghiChu = l.ghiChu;
  for (let i = 0; i < Number(l.soKhach); i++) l.dichVu.forEach(id => { const x = dv(id); if (x) B.dong.push({ dvId: x.id, ten: x.ten, gia: x.gia, nvId: i === 0 && x.canNV ? l.nvId : '', giamLoai: 'TIEN', giamGT: 0 }); });
  tQ = 'ban'; await veQ();
};
HANH.thu = async () => {
  let tong = tinhBill().tong, boTrung = false, boThieu = false;
  // mở hộp thu tiền ngay, lưu và kiểm tra trùng chạy ngầm; nút thu tiền chờ kiểm tra xong mới gửi
  const luu = luuBill(['kiemTraHD', { id: B.id }]);
  const lam = [...new Set(B.dong.map(d => d.nvId).filter(Boolean))], nvTip = lam.length ? lam : DM.nhanVien.map(n => n.id); let kieu = 'tienMat';
  const p = hop('Thu tiền ' + (B.ma || ''), `<div class="ttoan"><div><div class="dong"><span class="mo">Khách</span><b>${esc(B.khach.ten)}</b></div><div class="dong"><span class="mo">Tiền dịch vụ</span><b class="so" id="td2">${tien(tong)}</b></div><h3 style="margin-top:12px">Tip cho nhân viên</h3>${nvTip.map(i => `<div class="hang" style="margin-top:8px"><span class="gian">${esc(tenNV(i))}</span><input data-tien data-tip="${i}" inputmode="numeric" placeholder="0" style="width:140px" aria-label="Tip ${esc(tenNV(i))}"></div>`).join('')}<div class="dong tong" style="margin-top:14px"><span>Khách trả</span><span class="so" id="kp"></span></div></div><div><h3>Hình thức</h3><div class="chon" id="ht" style="flex-wrap:wrap">${HT.map(t => `<button data-h="${t[0]}">${t[1]}</button>`).join('')}<button data-h="chia">Chia nhiều cách</button></div><div id="hc"></div></div></div>`, [['Thu tiền, không in', '', () => xong(false)], ['Thu tiền và in', 'chinh', () => xong(true)]], { rong: true, giu: true, khiDong: () => { luu.catch(() => { }).then(() => veQ()); } });
  const tip = () => $$('[data-tip]', p).map(x => ({ nvId: x.dataset.tip, soTien: docSo(x.value) })).filter(x => x.soTien), phai = () => tong + tip().reduce((t, x) => t + x.soTien, 0);
  const ve1 = dl => { $('#kp', p).textContent = tien(phai()); if (dl) { $$('[data-h]', p).forEach(b => b.classList.toggle('on', b.dataset.h === kieu)); $('#hc', p).innerHTML = kieu === 'chia' ? HT.map(t => `<label for="c${t[0]}">${t[1]}</label><input id="c${t[0]}" data-tien inputmode="numeric">`).join('') + '<p class="nho" id="con" style="margin-top:8px"></p>' : kieu === 'tienMat' ? `<label for="kd2">Khách đưa</label><input id="kd2" data-tien inputmode="numeric"><div class="chon" style="padding-top:8px">${[...new Set([phai(), Math.ceil(phai() / 5e4) * 5e4, Math.ceil(phai() / 1e5) * 1e5, 5e5].filter(n => n >= phai()))].map(n => `<button data-dua="${n}">${tien(n)}</button>`).join('')}</div><div class="dong"><span>Tiền thừa trả khách</span><b class="so" id="thua">0đ</b></div>` : '<p class="mo">Kiểm tra máy đã nhận đủ tiền rồi bấm thu tiền.</p>'; } if (kieu === 'chia') { const c = phai() - HT.reduce((t, x) => t + docSo($('#c' + x[0], p).value), 0); $('#con', p).innerHTML = c ? `<span class="do">${c > 0 ? 'Còn thiếu ' : 'Dư '}${tien(Math.abs(c))}</span>` : '<span class="xanh">Đã đủ tiền</span>'; } if (kieu === 'tienMat') { const d = docSo($('#kd2', p).value); $('#thua', p).textContent = tien(d > phai() ? d - phai() : 0); } };
  p.addEventListener('click', e => { const h = e.target.closest('[data-h]'), d = e.target.closest('[data-dua]'); if (h) { kieu = h.dataset.h; ve1(true); } if (d) { $('#kd2', p).value = Number(d.dataset.dua).toLocaleString('vi-VN'); ve1(); } });
  p.addEventListener('input', e => setTimeout(() => ve1(e.target.dataset.tip && kieu === 'tienMat'))); ve1(true);
  const kiem = (async () => {
    const [k] = await luu; if (!p.isConnected) return false;
    veBill(); $('h2', p).textContent = 'Thu tiền ' + B.ma;
    if (tinhBill().tong !== tong) { tong = tinhBill().tong; $('#td2', p).textContent = tien(tong); ve1(true); bao('Tổng tiền vừa được cập nhật'); }
    const hoiThem = async () => {
      if (k.trung.length) { if (!await hoi('Có thể bị thu 2 lần', `${B.khach.ten} hôm nay đã có hóa đơn cùng dịch vụ: ${k.trung.map(x => x.ma + ' lúc ' + x.gio).join(', ')}. Đây có phải lượt khác không?`, 'Đúng, lượt khác')) return false; boTrung = true; }
      if (k.thieuNV.length) { if (!await hoi('Chưa xếp nhân viên', `Chưa chọn người làm cho: ${k.thieuNV.join(', ')}. Thu tiền luôn thì không ai được tính hoa hồng.`, 'Vẫn thu tiền', 'xoa')) return false; boThieu = true; }
      return true;
    };
    if (await hoiThem()) return true;
    p.dong(); return false;
  })();
  kiem.catch(e => { if (p.isConnected) { p.dong(); bao(e.message, true); } });
  async function xong(coIn) {
    if (!await kiem) return false;
    const g = { tienMat: 0, chuyenKhoan: 0, quetThe: 0 }; if (kieu === 'chia') HT.forEach(t => g[t[0]] = docSo($('#c' + t[0], p).value)); else g[kieu] = phai();
    if (kieu === 'tienMat') { const d = docSo($('#kd2', p).value); if (d && d < phai()) throw Error('Khách đưa còn thiếu ' + tien(phai() - d)); }
    const [h, tr] = await nhieu(['thanhToan', Object.assign({ id: B.id, pb: B.pb, tips: tip(), boQuaTrung: boTrung, boQuaThieu: boThieu }, g)], TREO_Q()); sanTreo = tr; B = billMoi(); bao('Đã thu ' + tien(Number(h.tong) + Number(h.tip)) + ' cho ' + h.ma); if (coIn && co('inHD')) await inHD(h);
  }
};

// ===== Các mục khác =====
HANH.ky = d => { kyQ = d.k; return veQ(); };
HANH.ngayQ = d => { ngayL = d.n === '0' ? DM.homNay : congNgay(ngayL, Number(d.n)); return veQ(); };
async function veLich() {
  const ds = await taiLich({ tu: ngayL }), cot = [...DM.nhanVien, ...(DM.nhanVienCu || []).map(n => ({ id: n.id, ten: n.ten + ' (đã nghỉ)' })), { id: '', ten: 'Chưa xếp' }];
  return `<div class="hang" style="margin-bottom:14px"><button class="nut be" data-a="ngayQ" data-n="-1" aria-label="Ngày trước">${ic('trai')}</button><h2>${thu(ngayL)}, ${ngayVN(ngayL)}</h2><button class="nut be" data-a="ngayQ" data-n="1" aria-label="Ngày sau">${ic('phai')}</button><button class="nut be" data-a="ngayQ" data-n="0">Hôm nay</button><span class="gian"></span>${co('suaLich') ? '<button class="nut chinh" data-a="themLich">+ Đặt lịch</button>' : ''}</div>${ds.length ? cot.map(c => { const x = ds.filter(l => (l.nvId || '') === c.id); return x.length ? `<h3 style="margin:14px 2px 6px">${esc(c.ten)} · ${x.length} lịch</h3><div class="the ds">${x.map(dongLich).join('')}</div>` : ''; }).join('') : '<div class="the trong">Ngày này chưa có lịch hẹn.</div>'}`;
}
async function veHD() {
  const ds = await goi('hoaDon', khoang(kyQ)), tt = ds.filter(h => h.trangThai === 'DA_TT'), s = k => tt.reduce((t, h) => t + Number(h[k]), 0);
  return `${chonKy(kyQ)}<div class="o3"><div class="the chiso"><span class="mo nho">Tiền mặt</span><b class="so">${tien(s('tienMat'))}</b></div><div class="the chiso"><span class="mo nho">Chuyển khoản</span><b class="so">${tien(s('chuyenKhoan'))}</b></div><div class="the chiso"><span class="mo nho">Quẹt thẻ</span><b class="so">${tien(s('quetThe'))}</b></div></div><p class="mo nho" style="margin:-4px 2px 6px">${tt.length} hóa đơn đã thu, số trên gồm cả ${tien(s('tip'))} tip.</p>${theoNgay(ds, dongHD) || '<div class="the trong">Chưa có hóa đơn.</div>'}`;
}
async function veTC() {
  const ds = await goi('thuChi', khoang(kyQ)), s = l => ds.filter(x => x.loai === l).reduce((t, x) => t + Number(x.soTien), 0);
  return `${chonKy(kyQ)}<div class="o2"><div class="the chiso"><span class="mo nho">Thu khác</span><b class="so xanh">${tien(s('THU'))}</b></div><div class="the chiso"><span class="mo nho">Chi</span><b class="so do">${tien(s('CHI'))}</b></div></div><div class="hang" style="margin-bottom:12px"><button class="nut chinh" data-a="phieu" data-l="CHI">+ Phiếu chi</button><button class="nut" data-a="phieu" data-l="THU">+ Phiếu thu</button></div>${theoNgay(ds, x => `<div><span class="gian"><b>${esc(x.noiDung)}</b><br><span class="mo nho">${esc(x.danhMuc)} · ${x.gio} · ${x.hinhThuc === 'CK' ? 'Chuyển khoản' : 'Tiền mặt'}</span></span><b class="so ${x.loai === 'CHI' ? 'do' : 'xanh'}">${x.loai === 'CHI' ? '-' : '+'}${tien(x.soTien)}</b></div>`) || '<div class="the trong">Chưa có phiếu thu, chi.</div>'}`;
}
async function veSoat() { return `<h2 style="margin-bottom:10px">Hóa đơn cần xem lại, 7 ngày gần nhất</h2>${htmlSoat(await goi('soat', { tu: congNgay(DM.homNay, -6), den: DM.homNay }))}`; }
