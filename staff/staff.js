'use strict';
// CAMI Staff: nhân viên xem thu nhập của chính mình ở bất cứ đâu. Chỉ ĐỌC số liệu, không có chức năng nào khác của tiệm.
// Máy chủ chỉ trả số của đúng người đăng nhập, trang này không giữ bảng lương nào trên máy.
(() => {
  const $ = q => document.querySelector(q), app = $('#app'), KHOA = 'cami-staff';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tien = n => (n < 0 ? '-' : '') + String(Math.abs(Math.round(n || 0))).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ', ngay = g => g.slice(8, 10) + '/' + g.slice(5, 7) + '/' + g.slice(0, 4);
  const thu = g => ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][new Date(g + 'T00:00:00Z').getUTCDay()];
  const homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);   // giờ Việt Nam, dù điện thoại đang ở múi giờ nào
  const congThang = (t, n) => { const d = new Date(t + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  let tam = null, TOI = null, thang = '', luot = 0;
  const token = { get: () => { try { return localStorage.getItem(KHOA) || tam; } catch (e) { return tam; } }, set: v => { tam = v; try { v ? localStorage.setItem(KHOA, v) : localStorage.removeItem(KHOA); } catch (e) { } } };

  async function goi(viec, p) {
    let r; try { const q = await fetch(window.CAMI_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ viec: viec, token: token.get() }, p)) }); r = await q.json(); }
    catch (e) { throw new Error('Mất kết nối. Kiểm tra mạng rồi bấm lại.'); }
    if (!r.ok) { const e = new Error(r.loi); if (r.ma === 'DANG_NHAP' && viec !== 'dangNhap') { token.set(null); TOI = null; vao(r.loi); e.xong = true; } throw e; }
    return r.data;
  }
  const oMK = (id, chu, tuDien) => `<label for="${id}">${chu}</label><div class="mk"><input id="${id}" type="password" autocomplete="${tuDien}" autocapitalize="none" spellcheck="false" required><button type="button" data-hien="${id}">Hiện</button></div>`;
  /** Bấm gửi: khóa nút trong lúc chờ, lỗi hiện ngay dưới ô nhập */
  function gui(form, lam) {
    form.addEventListener('submit', async e => { e.preventDefault(); const b = form.querySelector('.chinh'), l = form.querySelector('.loi'), c = b.textContent; b.disabled = true; b.textContent = 'Đang gửi…'; l.textContent = ''; try { await lam(); } catch (x) { l.textContent = x.message; } finally { b.disabled = false; b.textContent = c; } });
  }

  function vao(tin) {
    luot++; app.innerHTML = `<div class="vao"><img src="/staff/icon.png" alt=""><h1>CAMI Staff</h1><p class="mo">Xem thu nhập của bạn</p><form class="the"><label for="dn">Tên đăng nhập</label><input id="dn" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>${oMK('mk', 'Mật khẩu', 'current-password')}<p class="loi" role="alert">${esc(tin)}</p><button class="nut chinh">Đăng nhập</button></form><p class="mo nho">Dùng đúng tên và mật khẩu như app ở tiệm.<br>Quên mật khẩu thì nhắn chủ tiệm đặt lại.</p></div>`;
    gui($('form'), async () => {
      const r = await goi('dangNhap', { dangNhap: $('#dn').value, pin: $('#mk').value, app: 'staff' });
      token.set(r.token);
      if (!laNV(r.toi)) return raNgoai();
      TOI = r.toi; thang = homNay().slice(0, 7); await xem();
    });
  }
  const laNV = t => t && t.vaiTro === 'NV';
  async function raNgoai() { try { await goi('dangXuat'); } catch (e) { } token.set(null); vao('Trang này chỉ dành cho nhân viên. Chủ tiệm xem lương ở app CAMI Boss.'); }

  const dong = (a, b, ghi) => `<div class="dong"><span>${a}${ghi ? `<br><span class="mo nho">${ghi}</span>` : ''}</span><span class="so">${b}</span></div>`, tru = n => n ? '-' + tien(n) : '0đ';
  const LOAI = { NGHI: 'Nghỉ', THUONG: 'Thưởng', PHAT: 'Phạt', TAMUNG: 'Tạm ứng', TIPDUA: 'Đã nhận tip', LCUNG: 'Lương cứng', DATRA: 'Đã trả lương', TROCAP: 'Trợ cấp', CHUYENCAN: 'Chuyên cần' };

  async function xem() {
    const lan = ++luot; app.classList.add('tai'); let r;
    try { r = await goi('bangLuong', { thang: thang }); }
    catch (e) { if (!e.xong && lan === luot) app.innerHTML = `<div class="vao"><p class="do">${esc(e.message)}</p><button class="nut chinh" data-lai>Tải lại</button></div>`; return; }
    finally { app.classList.remove('tai'); }
    if (lan !== luot) return;
    const nay = homNay(), T = nay.slice(0, 7), hn = thang === T && r.tungNgay.find(x => x.ngay === nay), den = r.denNgay < nay ? r.denNgay : nay;
    const cuoi = r.troCap + r.chuyenCan + (r.luongCungCuoi ? r.luongCung : 0), sau = r.daHetThang ? '' : 'tính vào cuối tháng';
    app.innerHTML = `<header><div><img src="/staff/icon.png" alt=""><span class="gian"><h1>${esc(TOI.ten)}</h1><span class="nho">CAMI Staff</span></span><button data-ra>Đăng xuất</button></div></header><main>
<div class="thang"><button class="nut" data-th="-1" aria-label="Tháng trước">‹</button><b>Tháng ${thang.slice(5)}/${thang.slice(0, 4)}</b><button class="nut" data-th="1" aria-label="Tháng sau" ${thang >= T ? 'disabled' : ''}>›</button></div>
${hn ? `<div class="the"><span class="mo nho">Thu nhập hôm nay, ${thu(nay)} ${ngay(nay)}</span><div class="to so">${tien(hn.cong)}</div><span class="mo nho">${hn.luongCung ? `Lương cứng ${tien(hn.luongCung)} · ` : ''}Hoa hồng ${tien(hn.hoaHong)} · Tip ${tien(hn.tip)}</span></div>` : ''}
<div class="the"><span class="mo nho">${r.daHetThang ? 'Lương thực nhận cả tháng' : 'Thu nhập tháng này, tạm tính tới hôm nay'}</span><div class="to so">${tien(r.daHetThang ? r.cuoiThang : r.tamTinh)}</div><span class="mo nho">${den < r.tuNgay ? '' : `Từ ${ngay(r.tuNgay)} đến ${ngay(den)}`}</span>${!r.daHetThang && cuoi ? `<div class="mo nho">Cuối tháng cộng thêm ${tien(cuoi)}</div>` : ''}${r.chuaChot ? `<div class="mo nho">${r.daHetThang ? 'Chưa gồm trợ cấp, chuyên cần: chủ tiệm chưa chốt' : 'Trợ cấp, chuyên cần: chủ tiệm chốt sau khi hết tháng'}</div>` : ''}${r.daTra ? `<div class="nho">Đã trả ${tien(r.daTra)}, còn lại <b>${tien(r.conLai)}</b></div>` : ''}</div>
<div class="o3"><div class="the"><span class="mo nho">Ngày công</span><b>${r.cong}</b></div><div class="the"><span class="mo nho">Đã nghỉ</span><b>${r.nghi}</b></div><div class="the"><span class="mo nho">Lượt làm</span><b>${r.luot}</b></div></div>
<h2>Cách tính</h2><div class="the">${r.luongCungThang || r.luongCungSua ? dong('Lương cứng', tien(r.luongCung), r.luongCungCuoi ? sau : '') : ''}${dong('Hoa hồng dịch vụ', tien(r.hoaHong), r.luot + ' lượt' + (r.luotTangCa ? ', ' + r.luotTangCa + ' lượt tăng ca' : ''))}${dong('Tip tiệm đang giữ hộ', tien(r.tipCon), `khách cho ${tien(r.tip)}, đã nhận ${tien(r.tipDua)}`)}${r.thuong ? dong('Thưởng', tien(r.thuong)) : ''}${r.phat ? dong('Phạt', tru(r.phat)) : ''}${r.tamUng ? dong('Tạm ứng', tru(r.tamUng)) : ''}${r.troCap ? dong('Trợ cấp', tien(r.troCap), sau) : ''}${r.chuyenCan ? dong('Chuyên cần', tien(r.chuyenCan), sau) : ''}</div>
<h2>Từng ngày</h2>${r.tungNgay.length ? `<div class="the ds">${r.tungNgay.map(x => `<button data-ng="${x.ngay}" aria-expanded="false"><span class="gian"><b>${thu(x.ngay)}, ${ngay(x.ngay)}</b><br><span class="mo nho">${x.nghi >= 1 ? 'Nghỉ' : x.luot + ' lượt' + (x.nghi ? ', nghỉ ' + String(x.nghi).replace('.', ',') + ' ngày' : '') + (x.tip ? ', tip ' + tien(x.tip) : '')}</span></span><b class="so">${tien(x.cong)}</b><i class="mui"></i></button>`).join('')}</div>` : '<div class="the mo">Tháng này chưa có ngày làm.</div>'}
${r.chiTiet.length ? `<h2>Nghỉ, thưởng, phạt, tạm ứng, trả lương</h2><div class="the ds">${r.chiTiet.map(x => `<div class="r"><span class="gian"><b>${LOAI[x.loai] || ''}</b><br><span class="mo nho">${ngay(x.ngay)}${x.ghiChu ? ' · ' + esc(x.ghiChu) : ''}</span></span><b class="so">${x.loai === 'NGHI' ? String(x.soLuong).replace('.', ',') + ' ngày' : tien(x.soTien)}</b></div>`).join('')}</div>` : ''}
<h2>Tài khoản</h2><div class="the" id="tk"><button class="nut" data-doi>Đổi mật khẩu</button></div><p class="mo nho">Đây là số liệu riêng của bạn. Xem trên máy người khác thì nhớ bấm Đăng xuất.</p></main>`;
  }
  async function moNgay(b) {
    const mo = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', String(!mo)); if (mo) { b.nextElementSibling.remove(); return; }
    const h = document.createElement('div'); h.className = 'ct'; h.innerHTML = '<span class="mo">Đang tải…</span>'; b.after(h);
    try { const r = await goi('nangSuat', { tu: b.dataset.ng, den: b.dataset.ng }); h.innerHTML = r.ds.map(x => dong(x.dv.map(d => `${esc(d.ten)} <span class="mo nho">${String(d.tyLe).replace('.', ',')}%${d.tangCa ? ', tăng ca' : ''}</span>`).join('<br>'), `<b class="xanh">+${tien(x.hoaHong)}</b>${x.tip ? `<br><span class="mo nho">tip ${tien(x.tip)}</span>` : ''}`, x.gio + ' · ' + esc(x.ma))).join('') || '<span class="mo">Không có lượt phục vụ.</span>'; }
    catch (e) { h.textContent = e.message; }
  }
  function doiMK() {
    $('#tk').innerHTML = `<form><input type="text" autocomplete="username" value="${esc(TOI.dangNhap)}" hidden>${oMK('m1', 'Mật khẩu đang dùng', 'current-password')}${oMK('m2', 'Mật khẩu mới', 'new-password')}<p class="loi" role="alert"></p><button class="nut chinh">Lưu mật khẩu mới</button></form>`; $('#m1').focus();
    gui($('#tk form'), async () => { await goi('doiPin', { cu: $('#m1').value, moi: $('#m2').value }); $('#tk').innerHTML = '<b class="xanh">Đã đổi mật khẩu.</b><br><span class="mo nho">Lần sau vào app ở tiệm cũng dùng mật khẩu mới này.</span>'; });
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.hien) { const i = $('#' + d.hien), h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.textContent = h ? 'Ẩn' : 'Hiện'; }
    else if (d.th) { thang = congThang(thang, Number(d.th)); xem(); }
    else if (d.ng) moNgay(b);
    else if (d.doi !== undefined) doiMK();
    else if (d.lai !== undefined) mo();
    else if (d.ra !== undefined) { const p = goi('dangXuat').catch(() => 0); p.then(() => { token.set(null); TOI = null; vao(''); }); }
  });
  async function mo() {
    if (!token.get()) return vao('');
    try { if (!TOI) TOI = await goi('toi'); if (!laNV(TOI)) return raNgoai(); thang = thang || homNay().slice(0, 7); await xem(); }
    catch (e) { if (!e.xong) app.innerHTML = `<div class="vao"><p class="do">${esc(e.message)}</p><button class="nut chinh" data-lai>Tải lại</button></div>`; }
  }
  // mở lại sau khi để lâu thì lấy số mới
  let an = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) an = Date.now(); else if (TOI && an && Date.now() - an > 3e5 && !$('form')) xem(); });
  mo();
})();
