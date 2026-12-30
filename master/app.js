{
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NH = { VL: 'Vật liệu', NC: 'Nhân công', M: 'Máy', TG: 'Trọn gói' };
const NHOM = { FND: 'Nền móng', STR: 'Kết cấu bê tông', STL: 'Kết cấu thép', ARC: 'Kiến trúc bao che', FIN: 'Hoàn thiện và mái', ELE: 'Điện và điện nhẹ', PLB: 'Cấp thoát nước', MEP: 'HVAC và PCCC', INF: 'Hạ tầng và sân bãi', INT: 'Nội thất và công nghệ' };
const CS = { d: 'Đúng mã', v: 'Vận dụng', b: 'Báo giá trọn gói', n: 'Vật tư theo thiết kế', r: 'Tự thêm' };
const NG = { q: 'theo quy cách V1', k: 'theo webapp Bóc khối lượng, chờ duyệt', g: 'giả định, chờ Hải chốt', s: 'tự thêm' };
const TT = { mua: 'Giá mua thật', xn: 'Đã xác nhận', baogia: 'Báo giá', ref: 'Tham khảo, chưa xác nhận', thieu: 'Chưa có giá' }, CHAC = new Set(['mua', 'xn', 'baogia']);
const PG0 = { ql: 8, dp: 5, ln: 15, vat: 8 }, PDF = { II: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/38.2026.tt-bxd-pl2dmdtxaydung_signed1.pdf', III: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/38.2026.tt-bxd-pl3dmdtlapdathtkt_signed1.pdf' };
const L = window.LOI, f0 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }), f4 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 }), f5 = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 4 });
const tien = x => f0.format(Math.round(x)), so = x => Math.abs(x) >= 100 ? f0.format(x) : Math.abs(x) >= .1 || !x ? f4.format(x) : f5.format(x), pct = x => f4.format(Math.round(x * 10) / 10) + '%';
/* đọc số kiểu Việt: 1.234,5 hoặc 0.25 */
const doc = s => { s = String(s ?? '').trim().replace(/\s|đ/g, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const n = Number(s); return Number.isFinite(n) ? n : NaN; };
const hom = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, ngayVN = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s || '';
const khoaDm = ma => ma.replace(/\./g, '_'), boDau = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

let B = null, db = null, user = null, uid = '', docDuoc = true, san = false, choVe = 0;
const K = { ck: {}, dm: {}, gia: {}, nk: {}, cauhinh: {} }; /* bản đang sống của kho */
let S = null, KQ = new Map(), CK = [], DEM = {};
let st = { mau: 'GPTA-STR-061', loc: { q: '', g: '', t: '' }, dm: { q: '', t: '' }, nl: { q: '', t: 'thieu', k: '' }, n: 60, f: {}, mo: {} };
const nhac = (m, lau = 4000) => { $('#nhac').textContent = m; clearTimeout(nhac.t); nhac.t = setTimeout(() => $('#nhac').textContent = '', lau); };

/* ---------- gộp dữ liệu gốc với phần đã sửa rồi tính cả thư viện ---------- */
function dung() {
  const DM = { ...B.DM }, NL = { ...B.NL }, KK = {}, sua = {}, duyet = {}; CK = B.CK.slice();
  for (const [id, x] of Object.entries(K.gia)) { const b = NL[id] || (x.moi ? { id, k: x.moi.k, ten: x.moi.ten, dv: x.moi.dv, r: 'GP-' + id } : null); if (b) NL[id] = { ...b, gia: x.gia ?? null, tt: x.gia == null ? 'thieu' : x.tt || 'ref', ng: x.ng || '', ngay: x.ngay || '', rieng: x.moi ? 1 : 0, sua: 1 }; }
  for (const x of Object.values(K.dm)) { if (x.moi && x.ma) DM[x.ma] = { ...x.moi, ma: x.ma, rieng: 1 }; if (x.K && x.ma) KK[x.ma] = x.K; }
  for (const [id, x] of Object.entries(K.ck)) { if (x.moi) CK.push({ id, f: x.moi.f || 'F-RIENG', g: x.moi.g, ten: x.moi.ten, qc: x.moi.qc, dv: x.moi.dv, ts: x.moi.ts || {}, ct: x.moi.ct || [], tsm: x.moi.tsm || [], rieng: 1 }); sua[id] = { ts: x.ts, ct: x.ct, them: x.them }; if (x.duyet) duyet[id] = ngayVN(x.duyet.t); }
  S = { DM, NL, K: KK, sua, duyet, pg: { ...PG0, ...(K.cauhinh.gia || {}) }, nk: Object.entries(K.nk).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.ngay || '').localeCompare(a.ngay || '')) };
  KQ = new Map(); const thieu = {}, mot = {}, dungNL = {}, dungDM = {}, nh = {}; DEM = { du: 0, cs: { d: 0, v: 0, b: 0, n: 0, r: 0 }, gd: 0, duyet: Object.keys(duyet).length };
  for (const c of CK) {
    const h = B.HO[c.f] || { ten: c.ten || 'Tự thêm', g: c.g, ts: [] }, r = L.tinh(c, sua[c.id], S), o = { c, h: { ...h, ts: [...h.ts, ...(c.tsm || [])] }, r, g: h.g || c.g };
    o.ten = h.ten; o.tim = boDau(c.id + ' ' + h.ten + ' ' + c.qc + ' ' + r.ct.map(x => x.d.o).join(' ')); o.cs = new Set(r.ct.filter(x => !x.d.bo).map(x => x.d.cs)); o.gd = o.h.ts.some(t => t.ng === 'g' && !(sua[c.id]?.ts && t.k in sua[c.id].ts)); o.ban = L.ban(r.T, S.pg);
    let chac = 0, tong = 0; for (const x of r.ct) for (const p of x.r.hp) { tong += p.tien; if (CHAC.has(S.NL[p.id]?.tt)) chac += p.tien; } o.chac = tong ? chac / tong : 0;
    KQ.set(c.id, o); if (r.du) DEM.du++; if (o.gd) DEM.gd++;
    const n = nh[o.g] ||= { n: 0, du: 0, d: 0, v: 0, b: 0, k: 0 }; n.n++; if (r.du) n.du++;
    for (const x of r.ct) if (!x.d.bo) { DEM.cs[x.d.cs] = (DEM.cs[x.d.cs] || 0) + 1; n[x.d.cs === 'd' ? 'd' : x.d.cs === 'v' ? 'v' : x.d.cs === 'b' ? 'b' : 'k']++; }
    for (const t of r.thieu) (thieu[t] ||= []).push(c.id); if (r.thieu.size === 1) { const t = [...r.thieu][0]; mot[t] = (mot[t] || 0) + 1; }
    for (const id of new Set(r.ct.flatMap(x => x.r.hp.map(p => p.id)))) dungNL[id] = (dungNL[id] || 0) + 1;
    for (const m of new Set(r.ct.map(x => x.r.ma))) (dungDM[m] ||= []).push(c.id);
  }
  Object.assign(DEM, { thieu, mot, dungNL, dungDM, nh, xep: Object.keys(thieu).sort((a, b) => thieu[b].length - thieu[a].length || (mot[b] || 0) - (mot[a] || 0)), ref: Object.values(NL).filter(n => n.tt === 'ref').length });
}
const tenVT = id => S.NL[id]?.ten || S.DM[id]?.ten || id;
const ttCK = o => S.duyet[o.c.id] ? '<span class="tt du">Đã duyệt</span>' : o.r.loi.length ? '<span class="tt th">Lỗi công thức</span>' : o.r.du ? '<span class="tt">Đủ giá</span>' : `<span class="tt th">Thiếu ${o.r.thieu.size} giá</span>`;
const lkCK = id => `#ck-${encodeURIComponent(id)}`;

/* ---------- thang đo giá ---------- */
function thang(o) {
  const r = o.r, b = o.ban, du = r.du, ph = [...L.NHOM.map(k => [k, NH[k], r[k]]), ...(du ? [['g1', 'Quản lý và dự phòng', b.ql + b.dp], ['g2', 'Lợi nhuận', b.ln], ['g3', 'VAT', b.vat]] : [])].filter(x => x[2] > 0), max = du ? b.sau : r.T || 1;
  const m = du ? [[r.T / max, 'Trực tiếp ' + tien(r.T)]] : [];
  return `<div class="doc"><div><div class="so">${r.T ? tien(du ? b.truoc : r.T) : '–'} <small>đ/${esc(o.c.dv)}</small></div><p class="mut">${du ? `giá bán trước thuế; có VAT là ${tien(b.sau)} đ` : `mới có phần trực tiếp đã biết giá, còn thiếu ${r.thieu.size} giá nên chưa ra giá bán`}</p></div>
  <p class="mut sm" style="max-width:34ch">${du ? `${pct(o.chac * 100)} giá trị trực tiếp dựa trên giá mua thật, báo giá hoặc giá đã xác nhận. Phần còn lại là giá tham khảo.` : 'Còn thiếu: ' + esc([...r.thieu].slice(0, 4).map(tenVT).join('; ')) + (r.thieu.size > 4 ? '…' : '')}</p></div>
  <div class="thang" role="img" aria-label="${esc(ph.map(x => x[1] + ' ' + tien(x[2])).join(', '))}"><div class="thanh">${ph.map(x => `<i class="${x[0]}" style="flex:${x[2] / max} 0 0" title="${esc(x[1])}: ${tien(x[2])} đ, ${pct(x[2] / max * 100)}"></i>`).join('')}</div><div class="vach"></div>${m.map(([p, t]) => `<div class="moc ${p < .35 ? 'tr' : ''}" style="left:${p * 100}%"><b>${t}</b></div>`).join('')}</div>
  <ul class="phan">${ph.map(x => `<li><span><i class="o ${x[0]}"></i>${x[1]}</span><b>${tien(x[2])}</b>${pct(x[2] / max * 100)}</li>`).join('')}</ul>`;
}

/* ---------- các màn hình ---------- */
const V = {};
V['tong-quan'] = () => {
  const o = KQ.get(st.mau) || KQ.values().next().value, mx = Math.max(...o.r.ct.map(x => x.r.T), 1), ds = CK.map(c => KQ.get(c.id)), con = Math.ceil((new Date(2027, 0, 15) - new Date(new Date().setHours(0, 0, 0, 0))) / 864e5);
  return `<div class="w" style="padding-block:28px 22px;display:grid;gap:10px"><h1>Thư viện cấu kiện và định mức</h1><p>${f0.format(CK.length)} cấu kiện đã gắn đủ công tác, định mức và công thức lượng. ${f0.format(DEM.du)} cấu kiện ra được giá bán; ${f0.format(CK.length - DEM.du)} cấu kiện đang chờ giá nguồn lực.</p><p><button class="ch chi" data-a="xuat">Xuất Excel</button></p></div>
  <div class="may"><div class="w"><label style="max-width:560px"><span class="mut">Xem cách ra giá của</span><select id="mau" data-c="mau">${Object.entries(NHOM).map(([g, t]) => `<optgroup label="${t}">${ds.filter(x => x.g === g).map(x => `<option value="${esc(x.c.id)}" ${x === o ? 'selected' : ''}>${esc(x.ten)} ${esc(x.c.qc)}</option>`).join('')}</optgroup>`).join('')}</select></label>${thang(o)}</div></div>
  <main class="w"><section><div class="dau"><h2>${esc(o.ten)} ${esc(o.c.qc)}: ${o.r.ct.length} dòng công tác tạo nên giá</h2><a class="nut" href="${lkCK(o.c.id)}">Mở và chỉnh</a></div>
  <table class="stack"><thead><tr><th>Công tác</th><th>Định mức</th><th class="r">Lượng cho 1 ${esc(o.c.dv)}</th><th class="r">Thành tiền</th><th style="width:26%">Phần</th></tr></thead><tbody>${o.r.ct.map(({ d, r }) => `<tr><td>${esc(B.CV[d.w]?.ten || d.w)}</td><td>${esc(tenDong(d))}</td><td class="r">${so(r.q)} ${esc(dvDong(d))}</td><td class="r">${r.thieu.length ? '<span class="tt th">Thiếu giá</span>' : tien(r.T)}</td><td><div class="bar" style="background:none" title="${esc(L.NHOM.filter(k => r[k]).map(k => NH[k] + ' ' + tien(r[k])).join(', '))}">${L.NHOM.map(k => r[k] ? `<i class="${k}" style="width:${r[k] / mx * 100}%"></i>` : '').join('')}</div></td></tr>`).join('')}</tbody></table></section>
  <section><h2>Mười nhóm chuyên môn</h2><p class="sm mut"><i class="o b1"></i>Đủ giá, đúng mã&ensp;<i class="o b2"></i>Vận dụng&ensp;<i class="o b3"></i>Báo giá trọn gói&ensp;<i class="o b4"></i>Vật tư theo thiết kế, tự thêm</p><div class="to nhom"><span class="dn mut sm">Nhóm</span><span class="dn mut sm">Cấu kiện đã đủ giá</span><span class="dn mut sm">Nguồn của định mức đang dùng</span>${Object.entries(NHOM).filter(([g]) => DEM.nh[g]).map(([g, t]) => { const n = DEM.nh[g], s = n.d + n.v + n.b + n.k || 1; return `<a href="#cau-kien" data-a="nhom" data-g="${g}">${t}</a><div class="h"><div class="bar"><i class="b1" style="width:${n.du / n.n * 100}%"></i></div>${n.du} trên ${n.n} cấu kiện</div><div class="h"><div class="bar">${[['b1', n.d], ['b2', n.v], ['b3', n.b], ['b4', n.k]].map(([c, v]) => v ? `<i class="${c}" style="width:${v / s * 100}%"></i>` : '').join('')}</div>${n.d} đúng mã, ${n.v} vận dụng, ${n.b} báo giá</div>`; }).join('')}</div></section>
  <div class="hai"><section><div class="dau"><h2>Nhập giá nào trước</h2><a href="#nguon-luc">Xem cả ${DEM.xep.length} giá còn thiếu</a></div><p class="mut sm">Xếp theo số cấu kiện đang chờ giá đó.</p><table class="stack"><thead><tr><th>Nguồn lực</th><th>ĐVT</th><th class="r">Cấu kiện đang chờ</th><th style="width:170px">Giá chưa VAT (đ)</th></tr></thead><tbody>${DEM.xep.slice(0, 10).map(id => `<tr><td>${esc(tenVT(id))}</td><td>${esc(S.NL[id]?.dv)}</td><td class="r">${DEM.thieu[id].length}</td><td>${oGia(id)}</td></tr>`).join('')}</tbody></table></section>
  <section><h2>Cần chốt trước khi phát hành</h2><ul class="viec"><li><b>${DEM.cs.v}</b><span>dòng vận dụng vì TT38 không có đúng quy cách. <a href="#cau-kien" data-a="loc" data-t="v">Xem cấu kiện</a></span></li><li><b>${DEM.gd}</b><span>cấu kiện có thông số giả định: kích thước, hàm lượng thép, chiều dày quy đổi. <a href="#cau-kien" data-a="loc" data-t="g">Xem cấu kiện</a></span></li><li><b>${DEM.ref}</b><span>giá đang là giá tham khảo, chưa xác nhận. <a href="#nguon-luc" data-a="locgia" data-t="ref">Xem giá</a></span></li><li><b>${CK.length - DEM.duyet}</b><span>cấu kiện chưa được duyệt. <a href="#cau-kien" data-a="loc" data-t="cd">Xem cấu kiện</a></span></li>${con > 0 ? `<li><b>${con}</b><span>ngày nữa TT85/2026 có hiệu lực (15/01/2027), sửa cấp phối bê tông và một số mã. <a href="#quy-tac">Xem mã phải soát</a></span></li>` : `<li><b>TT85</b><span>đã có hiệu lực từ 15/01/2027. <a href="#quy-tac">Xem mã phải soát</a></span></li>`}</ul></section></div></main>`;
};
const tenDong = d => { const [ma, vt] = L.tach(d.o); if (ma === 'X.TG') return 'Báo giá: ' + tenVT(vt); if (ma === 'X.VT') return 'Vật tư: ' + tenVT(vt); const m = S.DM[ma]; return ma + (m ? ' ' + m.ten : ''); };
const dvDong = d => { const [ma, vt] = L.tach(d.o); return ma[0] === 'X' && ma[1] === '.' ? S.NL[vt]?.dv || '' : S.DM[ma]?.dv || ''; };
const kho = () => docDuoc ? '' : 'disabled';
const oGia = id => `<input id="gia-${esc(id)}" inputmode="decimal" aria-label="Giá ${esc(tenVT(id))}" data-c="gia" data-id="${esc(id)}" value="${S.NL[id]?.gia == null ? '' : so(S.NL[id].gia)}" placeholder="chưa có" ${kho()}>`;
const LOC = { '': 'Tất cả tình trạng', du: 'Đủ giá', th: 'Thiếu giá', v: 'Có dòng vận dụng', b: 'Có báo giá trọn gói', g: 'Có thông số giả định', cd: 'Chưa duyệt', dd: 'Đã duyệt', r: 'Tự thêm' };
const hopLoc = o => { const t = st.loc.t; return (!st.loc.g || o.g === st.loc.g) && (!st.loc.q || boDau(st.loc.q).split(/\s+/).every(w => o.tim.includes(w))) && (!t || (t === 'du' ? o.r.du : t === 'th' ? !o.r.du : t === 'v' || t === 'b' ? o.cs.has(t) : t === 'g' ? o.gd : t === 'cd' ? !S.duyet[o.c.id] : t === 'dd' ? !!S.duyet[o.c.id] : !!o.c.rieng)); };
V['cau-kien'] = () => `<main class="w"><div class="dau"><h1>Cấu kiện</h1><button data-a="themck" ${kho()}>Thêm cấu kiện</button></div>
  <div class="hang"><label>Tìm theo tên, quy cách, mã<input id="ck-q" type="search" data-i="ckq" value="${esc(st.loc.q)}" placeholder="dầm 200x350, AF.32310"></label><label>Nhóm<select id="ck-g" data-c="ckg"><option value="">Tất cả nhóm</option>${Object.entries(NHOM).map(([g, t]) => `<option value="${g}" ${st.loc.g === g ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Tình trạng<select id="ck-t" data-c="ckt">${Object.entries(LOC).map(([k, t]) => `<option value="${k}" ${st.loc.t === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div><div id="ds">${dsCK()}</div></main>`;
const them = n => n > st.n ? `<p><button data-a="nua">Xem thêm ${Math.min(60, n - st.n)} dòng</button></p>` : '';
function dsCK() {
  const a = CK.map(c => KQ.get(c.id)).filter(hopLoc);
  return `<p class="mut sm" style="margin-bottom:8px">${a.length} cấu kiện. Giá cho 1 đơn vị, chưa VAT.</p><table class="stack"><thead><tr><th>Cấu kiện</th><th>Quy cách</th><th>Mã</th><th class="r">Dòng công tác</th><th class="r">Trực tiếp</th><th class="r">Giá bán</th><th>Tình trạng</th><th>Công trình</th></tr></thead><tbody>${a.slice(0, st.n).map(o => `<tr data-go="${lkCK(o.c.id)}"><td><a href="${lkCK(o.c.id)}">${esc(o.ten)}</a></td><td>${esc(o.c.qc)}</td><td class="sm">${esc(o.c.id)}</td><td class="r">${o.r.ct.length}</td><td class="r">${o.r.T ? (o.r.du ? '' : 'mới có ') + tien(o.r.T) + ' đ/' + esc(o.c.dv) : 'chưa có'}</td><td class="r">${o.r.du ? tien(o.ban.truoc) : ''}</td><td>${ttCK(o)}</td><td><button type="button" data-action="add" data-row="${esc(o.c.id)}">Thêm vào bảng</button></td></tr>`).join('')}</tbody></table>${a.length ? them(a.length) : '<p>Không có cấu kiện nào khớp. Thử bỏ bớt điều kiện lọc.</p>'}`;
}
function tuyVT(d) { /* vật tư chính có thể đổi: cùng đơn vị, loại vật liệu */
  const [ma, vt] = L.tach(d.o), m = S.DM[ma]; if (!m || !m.mac) return ''; const nay = vt || m.mac, dv = S.NL[nay]?.dv || 'm³', bt = /^AF|LEAN/.test(ma), vua = S.DM[nay]?.mix && !bt;
  let a = Object.values(S.NL).filter(n => n.k === 'VL' && n.dv === dv && (!bt || /[Bb]ê tông/.test(n.ten))); if (bt || vua) a = a.filter(n => bt || /[Vv]ữa/.test(n.ten)).concat(Object.values(S.DM).filter(x => x.mix && (bt ? /Bê tông/.test(x.ten) : /Vữa/.test(x.ten))).map(x => ({ id: x.ma, ten: x.ten + ' (trộn tại chỗ)' })));
  a.sort((x, y) => x.ten.localeCompare(y.ten, 'vi')); if (!a.some(x => x.id === nay)) a.unshift({ id: nay, ten: tenVT(nay) });
  return `<label class="sm">Vật tư chính<select id="vt-${d.i}" data-c="vt" data-i="${d.i}" ${kho()}>${a.map(x => `<option value="${esc(x.id)}" ${x.id === nay ? 'selected' : ''}>${esc(x.ten)}</option>`).join('')}</select></label>`;
}
function trangCK(id) {
  const o = KQ.get(id); if (!o) return `<main class="w"><h1>Không thấy cấu kiện này</h1><p><a href="#cau-kien">Về danh sách cấu kiện</a></p></main>`;
  const { c, r, h, ban: b } = o, k = K.ck[id] || {}, mx = Math.max(...r.ct.map(x => x.r.T), 1), gom = L.gomNguonLuc(r), i = CK.indexOf(c), dc = r.ct.filter(x => x.r.vlk || x.r.mkk), vlk = dc.reduce((s, x) => s + x.r.vlk, 0), mkk = dc.reduce((s, x) => s + x.r.mkk, 0);
  return `<div class="w" style="padding-block:22px 20px;display:grid;gap:8px"><p class="sm"><a href="#cau-kien">Cấu kiện</a> / ${esc(NHOM[o.g] || o.g)} / ${esc(c.id)}</p><div class="dau"><h1>${esc(o.ten)} ${esc(c.qc)}</h1><div class="hang" style="align-items:center">${ttCK(o)}<button data-a="saochep" ${kho()}>Sao chép</button>${S.duyet[id] ? `<button data-a="boduyet" ${kho()}>Bỏ duyệt</button>` : `<button class="ch" data-a="duyet" ${kho()}>Duyệt</button>`}</div></div>${S.duyet[id] ? `<p class="mut sm" id="ai">Duyệt ngày ${esc(S.duyet[id])}. Sửa bất kỳ dòng nào thì phải duyệt lại.</p>` : ''}</div>
  <div class="may"><div class="w">${thang(o)}</div></div>
  <main class="w">${r.loi.length ? `<p class="bao">${esc(r.loi.join('. '))}. Kiểm tra công thức lượng và thông số bên dưới.</p>` : ''}
  <section><div class="dau"><h2>Thông số</h2>${c.rieng ? `<button data-a="themts" ${kho()}>Thêm thông số</button>` : ''}</div>${h.ts.length ? `<div class="to ts">${h.ts.map(t => { const d = k.ts && t.k in k.ts; return `<label><span class="mut sm">${esc(t.ten)} <b style="font-weight:500">(${esc(t.k)})</b></span><input id="ts-${esc(t.k)}" inputmode="decimal" data-c="ts" data-k="${esc(t.k)}" value="${esc(so(r.ts[t.k] ?? 0))}" ${kho()}><small>${esc(t.dv)}${t.dv ? ', ' : ''}${d ? `đã sửa, gốc ${so(c.ts[t.k] ?? 0)}` : NG[t.ng] || ''}</small></label>`; }).join('')}</div>` : '<p class="mut">Cấu kiện này tính thẳng theo đơn vị, không cần thông số.</p>'}${motCK(o)}</section>
  <section><div class="dau"><h2>Công tác và định mức cho 1 ${esc(c.dv)}</h2><button data-a="themdong" ${kho()}>Thêm dòng công tác</button></div><div>${r.ct.map(({ d, r: x }) => dongCK(d, x, mx)).join('') || '<p>Chưa có dòng công tác nào.</p>'}</div></section>
  <section><h2>Định mức sử dụng của 1 ${esc(c.dv)}</h2><table class="stack"><thead><tr><th>Nguồn lực</th><th>Loại</th><th class="r">Lượng dùng</th><th style="width:150px">Giá chưa VAT (đ)</th><th>Tình trạng giá</th><th class="r">Thành tiền</th></tr></thead><tbody>${gom.map(g => `<tr><td>${esc(tenVT(g.id))}</td><td>${NH[g.k]}</td><td class="r">${so(g.q)} ${esc(S.NL[g.id]?.dv)}</td><td>${oGia(g.id)}</td><td class="sm">${TT[S.NL[g.id]?.tt] || ''}</td><td class="r">${g.g == null ? '' : tien(g.tien)}</td></tr>`).join('')}${vlk ? `<tr><td>Vật liệu khác</td><td>Vật liệu</td><td class="r">theo tỷ lệ</td><td></td><td></td><td class="r">${tien(vlk)}</td></tr>` : ''}${mkk ? `<tr><td>Máy khác</td><td>Máy</td><td class="r">theo tỷ lệ</td><td></td><td></td><td class="r">${tien(mkk)}</td></tr>` : ''}<tr class="tong"><td>${r.du ? 'Trực tiếp' : 'Phần trực tiếp đã có giá'}</td><td></td><td></td><td></td><td></td><td class="r">${tien(r.T)}</td></tr></tbody></table></section>
  ${r.du ? `<section style="max-width:560px"><h2>Từ trực tiếp ra giá bán</h2><table><tbody>${[['Trực tiếp', b.T], [`Quản lý ${so(S.pg.ql)}%`, b.ql], [`Dự phòng ${so(S.pg.dp)}%`, b.dp], [`Lợi nhuận ${so(S.pg.ln)}% trên giá thành đầy đủ`, b.ln], ['Giá bán trước thuế', b.truoc, 1], [`VAT ${so(S.pg.vat)}%`, b.vat], ['Giá bán sau thuế', b.sau, 1]].map(([t, v, m]) => `<tr ${m ? 'style="font-weight:500"' : ''}><td>${t}</td><td class="r">${tien(v)}</td></tr>`).join('')}</tbody></table></section>` : ''}
  <div class="hang">${i > 0 ? `<a class="nut" href="${lkCK(CK[i - 1].id)}">Cấu kiện trước</a>` : ''}${i < CK.length - 1 ? `<a class="nut" href="${lkCK(CK[i + 1].id)}">Cấu kiện sau</a>` : ''}${K.ck[id] && (k.ts || k.ct || k.them) && !c.rieng ? `<button data-a="vegoc" ${kho()}>Trả về bản gốc</button>` : ''}${c.rieng ? `<button data-a="xoack" ${kho()}>Xoá cấu kiện này</button>` : ''}</div></main>`;
}
function motCK(o) { /* khối lượng và giá của một cấu kiện theo thông số */
  const kl = B.HO[o.c.f]?.kl; if (!kl || kl === '1') return ''; let v; try { v = L.compile(kl)(o.r.ts); } catch { return ''; }
  const ten = kl === 'h' ? '1 m² bề mặt' : /\*l$/.test(kl) && o.r.ts.l === 1 ? '1 m dài' : '1 cấu kiện'; return `<p>Theo thông số này, ${ten} có ${so(v)} ${esc(o.c.dv)}${o.r.du ? `, giá bán trước thuế ${tien(v * o.ban.truoc)} đ` : ''}.</p>`;
}
function dongCK(d, x, mx) {
  const [ma] = L.tach(d.o), m = S.DM[ma], opt = [...new Set([d.o, ...(d.opt || [])])], gan = o => L.tach(o)[0], KK = S.K[ma];
  return `<div class="cv ${d.bo ? 'bo' : ''}"><div class="d"><div><b style="font-weight:500">${esc(B.CV[d.w]?.ten || d.w)}</b><br><span class="tt ${d.cs === 'v' ? 'vd' : ''}">${CS[d.cs] || ''}</span></div>
  <div style="display:grid;gap:8px"><label class="sm">Mã định mức<select id="dm-${d.i}" data-c="dm" data-i="${d.i}" ${kho()}>${opt.filter((o, i) => i === 0 || gan(o) !== gan(opt[0]) || ma[0] === 'X').map(o => `<option value="${esc(o)}" ${o === d.o ? 'selected' : ''}>${esc(tenDong({ o }))}</option>`).join('')}<option value="?">Chọn mã khác trong thư viện…</option></select></label>${tuyVT(d)}</div>
  <div style="display:grid;gap:8px"><label class="sm">Công thức lượng<input id="q-${d.i}" data-c="q" data-i="${d.i}" value="${esc(d.q)}" spellcheck="false" autocapitalize="off" ${kho()}></label><span class="sm">= ${so(x.q)} ${esc(dvDong(d))}</span></div>
  <div class="tien"><b>${x.thieu.length && !x.T ? '' : tien(x.T)}</b>${x.thieu.length ? `<br><span class="tt th">Thiếu ${x.thieu.length} giá</span>` : ''}<div class="vach2">${L.NHOM.map(k => x[k] ? `<i class="${k}" style="width:${x[k] / mx * 100}%" title="${NH[k]} ${tien(x[k])}"></i>` : '').join('')}</div></div></div>
  ${d.g ? `<p class="sm mut">${esc(d.g)}</p>` : ''}
  <details data-mo="cv${d.i}" ${st.mo['cv' + d.i] ? 'open' : ''}><summary>Hao phí của dòng này</summary>${hpBang(d, x)}<div class="hang" style="align-items:center;margin-top:8px">${m && m.tr ? nguonDM(m) : ''}${KK ? `<span class="sm">Hệ số K Gia Phú: ${Object.entries(KK).map(([k, v]) => NH[k] + ' ' + so(v)).join(', ')}</span>` : ''}${m?.t85 ? `<span class="sm">TT85: ${esc(m.t85)}</span>` : ''}<button class="lk" data-a="${d.them ? 'xoadong' : 'bodong'}" data-i="${d.i}" ${kho()}>${d.them ? 'Xoá dòng' : d.bo ? 'Dùng lại dòng này' : 'Bỏ dòng này'}</button></div></details></div>`;
}
const nguonDM = m => m.rieng ? '<span class="sm">Định mức riêng của Gia Phú</span>' : m.tr ? `<a class="sm" href="${PDF[m.pl]}#page=${m.tr}" target="_blank" rel="noopener">TT38, phụ lục ${m.pl}, trang PDF ${m.tr}</a>` : '';
function hpBang(d, x) {
  if (!x.hp.length) return '<p class="sm">Chưa có hao phí.</p>'; const m = S.DM[x.ma];
  return `<table class="stack"><thead><tr><th>Nguồn lực</th><th class="r">Định mức gốc</th><th class="r">Lượng cho 1 đơn vị cấu kiện</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead><tbody>${x.hp.map(h => { const g = m && !h.trong ? m.hp.find(y => (y[0] === '$' ? h.chinh : y[0] === h.id)) : null; return `<tr><td><i class="o ${h.k}"></i>${esc(tenVT(h.id))}${h.trong ? `<span class="mut sm"> trong ${esc(tenVT(h.trong))}</span>` : ''}</td><td class="r">${g ? so(g[1]) + ' ' + esc(S.NL[h.id]?.dv || '') + ' / ' + (m.per > 1 ? f0.format(m.per) + ' ' : '') + esc(m.dv) : ''}</td><td class="r">${so(h.q)} ${esc(S.NL[h.id]?.dv)}</td><td class="r">${h.g == null ? '<span class="tt th">Chưa có giá</span>' : tien(h.g)}</td><td class="r">${h.g == null ? '' : tien(h.tien)}</td></tr>`; }).join('')}${x.vlk ? `<tr><td>Vật liệu khác</td><td class="r">${so(x.vk)}% vật liệu</td><td></td><td></td><td class="r">${tien(x.vlk)}</td></tr>` : ''}${x.mkk ? `<tr><td>Máy khác</td><td class="r">${so(x.mk)}% máy</td><td></td><td></td><td class="r">${tien(x.mkk)}</td></tr>` : ''}</tbody></table>`;
}
V['dinh-muc'] = () => `<main class="w"><div class="dau"><h1>Định mức</h1><button data-a="themdm" ${kho()}>Thêm định mức riêng</button></div><p>Mỗi mã ghi đúng số trong bảng TT38 và mở được tới trang gốc. Hệ số K so mức dùng thật của Gia Phú với TT38: 1 là bằng nhau, dưới 1 là dùng ít hơn.</p>
  <div class="hang"><label>Tìm theo mã, tên<input id="dm-q" type="search" data-i="dmq" value="${esc(st.dm.q)}" placeholder="AF.323, cốt thép dầm"></label><label>Lọc<select id="dm-t" data-c="dmt">${Object.entries({ '': 'Tất cả định mức', dung: 'Đang dùng', K: 'Đã có hệ số K', t85: 'TT85 phải soát', rieng: 'Định mức riêng', mix: 'Cấp phối vữa, bê tông' }).map(([k, t]) => `<option value="${k}" ${st.dm.t === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div><div id="ds">${dsDM()}</div></main>`;
function dsDM() {
  const q = boDau(st.dm.q).split(/\s+/), t = st.dm.t, a = Object.values(S.DM).filter(m => q.every(w => boDau(m.ma + ' ' + m.ten).includes(w)) && (!t || (t === 'dung' ? DEM.dungDM[m.ma] : t === 'K' ? S.K[m.ma] : t === 't85' ? m.t85 : t === 'rieng' ? m.rieng : m.mix))).sort((x, y) => x.ma.localeCompare(y.ma));
  return `<p class="mut sm">${a.length} định mức.</p>${a.slice(0, st.n).map(m => { const k = S.K[m.ma] || {}, d = DEM.dungDM[m.ma] || [], loai = new Set(m.hp.map(h => S.NL[h[0] === '$' ? m.mac : h[0]]?.k || 'VL')); return `<details class="cv" data-mo="dm${esc(m.ma)}" ${st.mo['dm' + m.ma] ? 'open' : ''}><summary><span><b style="font-weight:500">${esc(m.ma)}</b> ${esc(m.ten)}</span></summary><div style="display:grid;gap:12px"><table class="stack"><thead><tr><th>Nguồn lực</th><th>Loại</th><th class="r">Hao phí cho ${m.per > 1 ? f0.format(m.per) + ' ' : '1 '}${esc(m.dv)}</th></tr></thead><tbody>${m.hp.map(([id, v]) => { const n = id === '$' ? m.mac : id; return `<tr><td>${esc(tenVT(n))}${id === '$' ? '<span class="mut sm"> (vật tư chính, đổi được theo cấu kiện)</span>' : ''}</td><td>${NH[S.NL[n]?.k || 'VL']}</td><td class="r">${so(v)} ${esc(S.NL[n]?.dv || 'm³')}</td></tr>`; }).join('')}${m.vk ? `<tr><td>Vật liệu khác</td><td>Vật liệu</td><td class="r">${so(m.vk)}%</td></tr>` : ''}${m.mk ? `<tr><td>Máy khác</td><td>Máy</td><td class="r">${so(m.mk)}%</td></tr>` : ''}</tbody></table>
  ${m.ng ? `<p class="sm">${esc(m.ng)}</p>` : ''}${m.t85 ? `<p class="sm">TT85: ${esc(m.t85)}</p>` : ''}${m.mix ? '' : `<div class="hang">${['VL', 'NC', 'M'].filter(x => loai.has(x)).map(x => `<label style="flex:0 1 150px">K ${NH[x].toLowerCase()}<input id="k-${khoaDm(m.ma)}-${x}" inputmode="decimal" data-c="k" data-ma="${esc(m.ma)}" data-k="${x}" value="${so(k[x] ?? 1)}" ${kho()}></label>`).join('')}</div>`}
  <div class="hang" style="align-items:center">${nguonDM(m)}<span class="sm">${d.length ? `Dùng ở ${d.length} cấu kiện: ${d.slice(0, 5).map(i => `<a href="${lkCK(i)}">${esc(KQ.get(i).ten + ' ' + KQ.get(i).c.qc)}</a>`).join(', ')}${d.length > 5 ? '…' : ''}` : 'Đang để dành làm mã thay thế.'}</span>${m.rieng ? `<button class="lk" data-a="xoadm" data-ma="${esc(m.ma)}" ${kho()}>Xoá</button>` : ''}</div></div></details>`; }).join('')}${them(a.length)}`;
}
V['nguon-luc'] = () => `<main class="w"><div class="dau"><h1>Giá nguồn lực</h1><button data-a="themnl" ${kho()}>Thêm nguồn lực</button></div><p>Nhập giá chưa VAT. Mọi cấu kiện dùng nguồn lực đó tính lại ngay.</p>
  <div class="hang"><label>Tìm<input id="nl-q" type="search" data-i="nlq" value="${esc(st.nl.q)}" placeholder="xi măng, thép, cần cẩu"></label><label>Tình trạng<select id="nl-t" data-c="nlt"><option value="">Tất cả giá</option>${Object.entries(TT).map(([k, t]) => `<option value="${k}" ${st.nl.t === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Loại<select id="nl-k" data-c="nlk"><option value="">Tất cả loại</option>${Object.entries(NH).map(([k, t]) => `<option value="${k}" ${st.nl.k === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <details data-mo="nhap" ${st.mo.nhap ? 'open' : ''}><summary>Nhập giá hàng loạt từ file Excel</summary><div class="to" style="display:grid;gap:12px"><p>Bấm Xuất Excel, điền cột Đơn giá ở bảng Nguon_luc, rồi chọn lại file đó ở đây.</p><input type="file" id="tep" accept=".xlsx" data-c="tep" ${kho()}><div id="tep-kq">${tepKQ()}</div></div></details><div id="ds">${dsNL()}</div></main>`;
function dsNL() {
  const q = boDau(st.nl.q).split(/\s+/), a = Object.values(S.NL).filter(n => (!st.nl.t || (n.tt || 'thieu') === st.nl.t) && (!st.nl.k || n.k === st.nl.k) && q.every(w => boDau(n.id + ' ' + n.ten).includes(w))).sort((x, y) => (DEM.dungNL[y.id] || 0) - (DEM.dungNL[x.id] || 0));
  return `<p class="mut sm" style="margin-bottom:8px">${a.length} nguồn lực, xếp theo số cấu kiện đang dùng.</p><table class="stack"><thead><tr><th>Nguồn lực</th><th>Loại</th><th>ĐVT</th><th class="r">Cấu kiện dùng</th><th style="width:160px">Giá chưa VAT (đ)</th><th style="width:230px">Tình trạng</th><th>Nguồn, ngày</th></tr></thead><tbody>${a.slice(0, st.n).map(n => `<tr><td>${esc(n.ten)}${n.ghi ? `<br><span class="sm mut">${esc(n.ghi)}</span>` : ''}</td><td>${NH[n.k]}</td><td>${esc(n.dv)}</td><td class="r">${DEM.dungNL[n.id] || 0}</td><td>${oGia(n.id)}</td><td>${n.gia == null ? 'Chưa có giá' : `<select id="tt-${esc(n.id)}" aria-label="Tình trạng giá ${esc(n.ten)}" data-c="tt" data-id="${esc(n.id)}" ${kho()}>${Object.entries(TT).filter(([k]) => k !== 'thieu').map(([k, t]) => `<option value="${k}" ${n.tt === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`}</td><td class="sm">${esc([n.ng, ngayVN(n.ngay)].filter(Boolean).join(', '))}${n.rieng && !DEM.dungNL[n.id] ? ` <button class="lk" data-a="xoanl" data-id="${esc(n.id)}" ${kho()}>Xoá</button>` : ''}</td></tr>`).join('')}</tbody></table>${a.length ? them(a.length) : '<p>Không có nguồn lực nào khớp.</p>'}`;
}
let tep = null; const tepKQ = () => !tep ? '' : tep.loi ? `<p class="bao">${esc(tep.loi)}</p>` : !tep.ds.length ? '<p>File này không có giá nào khác với giá đang dùng.</p>' : `<p>${tep.ds.length} giá khác với giá đang dùng:</p><div class="scroll" style="max-height:300px"><table><thead><tr><th>Nguồn lực</th><th class="r">Đang dùng</th><th class="r">Trong file</th></tr></thead><tbody>${tep.ds.slice(0, 200).map(x => `<tr><td>${esc(tenVT(x.id))}</td><td class="r">${S.NL[x.id].gia == null ? 'chưa có' : tien(S.NL[x.id].gia)}</td><td class="r">${tien(x.gia)}</td></tr>`).join('')}</tbody></table></div><div class="hang" style="margin-top:12px"><label>Đây là<select id="tep-tt"><option value="xn">Giá đã xác nhận</option><option value="baogia">Báo giá</option><option value="ref">Giá tham khảo</option></select></label><button class="ch" data-a="nhantep">Nhận ${tep.ds.length} giá</button></div>`;
V['nhat-ky'] = () => {
  const F = st.f.nk || {}, m = S.DM[F.ma], a = L.heSoK(S.nk, S.DM);
  return `<main class="w"><h1>Nhật ký và hệ số K</h1><p>Ghi khối lượng làm được và lượng thực dùng ở công trường. K là lượng thực dùng chia lượng theo TT38, tách riêng nhân công, vật liệu và máy.</p>
  <form class="to" data-s="nk" style="display:grid;gap:14px"><div class="hang"><label>Ngày<input type="date" id="nk-ngay" data-f="nk.ngay" value="${esc(F.ngay || hom())}"></label><label>Công trình<input id="nk-da" data-f="nk.da" value="${esc(F.da || '')}" required></label><label>Mã định mức<input id="nk-ma" list="ds-ma" data-f="nk.ma" data-c="nkma" value="${esc(F.ma || '')}" placeholder="AF.32210" required></label><label>Nguồn lực<select id="nk-nl" data-f="nk.nl" required>${m ? m.hp.filter(h => h[0] !== '$').map(([id]) => `<option value="${esc(id)}" ${F.nl === id ? 'selected' : ''}>${esc(tenVT(id))}</option>`).join('') + (m.mac && m.hp.some(h => h[0] === '$') ? `<option value="$" ${F.nl === '$' ? 'selected' : ''}>${esc(tenVT(m.mac))} (vật tư chính)</option>` : '') : '<option value="">Chọn mã trước</option>'}</select></label></div>
  <div class="hang"><label>Khối lượng làm được${m ? ' (' + esc(m.dv) + ')' : ''}<input id="nk-kl" inputmode="decimal" data-f="nk.kl" value="${esc(F.kl || '')}" required></label><label>Lượng thực dùng<input id="nk-tt" inputmode="decimal" data-f="nk.tt" value="${esc(F.tt || '')}" required></label><button class="ch" ${kho()}>Ghi nhật ký</button></div></form><datalist id="ds-ma">${Object.values(S.DM).filter(x => !x.mix).map(x => `<option value="${esc(x.ma)}">${esc(x.ten)}</option>`).join('')}</datalist>
  <section><h2>Hệ số K theo nhật ký</h2>${Object.keys(a).length ? `<table class="stack"><thead><tr><th>Định mức</th><th>Loại</th><th class="r">Số lần ghi</th><th class="r">Theo TT38</th><th class="r">Thực dùng</th><th class="r">K nhật ký</th><th class="r">K đang dùng</th><th></th></tr></thead><tbody>${Object.entries(a).flatMap(([ma, x]) => Object.entries(x).map(([k, v]) => `<tr><td>${esc(ma)} ${esc(S.DM[ma].ten)}</td><td>${NH[k]}</td><td class="r">${v.n}</td><td class="r">${so(v.dm)}</td><td class="r">${so(v.tt)}</td><td class="r">${so(Math.round(v.K * 1000) / 1000)}</td><td class="r">${so(S.K[ma]?.[k] ?? 1)}</td><td>${v.n < 3 ? `<span class="sm mut">Cần thêm ${3 - v.n} lần ghi</span>` : Math.abs((S.K[ma]?.[k] ?? 1) - v.K) < 5e-4 ? '<span class="sm">Đã dùng</span>' : `<button data-a="dungk" data-ma="${esc(ma)}" data-k="${k}" data-v="${v.K}" ${kho()}>Dùng K này</button>`}</td></tr>`)).join('')}</tbody></table><p class="sm mut">Cần ít nhất 3 lần ghi mới đưa K vào đơn giá, để một ngày bất thường không kéo lệch cả bảng.</p>` : '<p class="mut">Chưa có nhật ký nào, nên mọi định mức đang dùng K = 1, tức đúng TT38. Bắt đầu với công nhân đổ bê tông, buộc thép, xây tô vì các công tác này chiếm nhiều tiền công nhất.</p>'}</section>
  ${S.nk.length ? `<section><h2>Các lần đã ghi</h2><table class="stack"><thead><tr><th>Ngày</th><th>Công trình</th><th>Định mức</th><th>Nguồn lực</th><th class="r">Làm được</th><th class="r">Thực dùng</th><th></th></tr></thead><tbody>${S.nk.slice(0, st.n).map(n => `<tr><td>${esc(ngayVN(n.ngay))}</td><td>${esc(n.da)}</td><td>${esc(n.ma)}</td><td>${esc(tenVT(n.nl === '$' ? S.DM[n.ma]?.mac : n.nl))}</td><td class="r">${so(+n.kl)} ${esc(S.DM[n.ma]?.dv)}</td><td class="r">${so(+n.tt)}</td><td><button class="lk" data-a="xoank" data-id="${esc(n.id)}" ${kho()}>Xoá</button></td></tr>`).join('')}</tbody></table>${them(S.nk.length)}</section>` : ''}</main>`;
};
V['quy-tac'] = () => {
  const p = S.pg, t85 = Object.values(S.DM).filter(m => m.t85), v = L.ban(1000000, p);
  return `<main class="w"><h1>Quy tắc giá</h1><section><h2>Hệ số hình thành giá bán</h2><div class="hang" style="max-width:760px">${[['ql', 'Quản lý (%)'], ['dp', 'Dự phòng (%)'], ['ln', 'Lợi nhuận (%)'], ['vat', 'VAT (%)']].map(([k, t]) => `<label style="flex:1 1 130px">${t}<input id="pg-${k}" inputmode="decimal" data-c="pg" data-k="${k}" value="${so(p[k])}" ${kho()}></label>`).join('')}</div><p>Giá bán = trực tiếp × (1 + quản lý + dự phòng) × (1 + lợi nhuận), rồi cộng VAT. Với hệ số này, 1.000.000 đ chi phí trực tiếp thành ${tien(v.truoc)} đ trước thuế và ${tien(v.sau)} đ sau thuế.</p></section>
  <section><h2>Cách thư viện ra một đơn giá</h2><ol style="margin:0;padding-left:22px;display:grid;gap:8px;max-width:75ch"><li><b style="font-weight:500">Thông số.</b> Kích thước, hàm lượng thép, chiều sâu đào của cấu kiện. Số nào là giả định đều có ghi.</li><li><b style="font-weight:500">Công thức lượng.</b> Đổi 1 đơn vị cấu kiện ra lượng công tác. Dầm 200x350 có 1 m³ bê tông thì cần bao nhiêu m² ván khuôn là do công thức này.</li><li><b style="font-weight:500">Định mức.</b> Hao phí vật liệu, nhân công, máy lấy đúng bảng TT38, nhân hệ số K khi Gia Phú đã có số thật.</li><li><b style="font-weight:500">Tỷ lệ vật liệu khác, máy khác.</b> Tính trên tiền của nhóm đó, không nhân thành khối lượng.</li><li><b style="font-weight:500">Giá nguồn lực.</b> Giá chưa VAT. Thiếu một giá thì cấu kiện không ra giá bán.</li><li><b style="font-weight:500">Hệ số giá.</b> Quản lý, dự phòng, lợi nhuận, VAT ở trên.</li></ol></section>
  <section><h2>Mức phù hợp của định mức</h2><table class="stack"><thead><tr><th>Mức</th><th class="r">Số dòng</th><th>Ý nghĩa</th></tr></thead><tbody>${[['d', 'Bảng TT38 có đúng công tác và quy cách.'], ['v', 'Không có đúng quy cách, lấy mức gần nhất. QS phải duyệt trước khi dùng.'], ['n', 'Vật tư tính riêng theo thiết kế; công lắp ở dòng khác.'], ['b', 'TT38 không có mã. Dùng báo giá nhà cung cấp hoặc BOM xưởng.'], ['r', 'Dòng do Gia Phú thêm trong webapp.']].map(([k, t]) => `<tr><td>${CS[k]}</td><td class="r">${DEM.cs[k] || 0}</td><td>${t}</td></tr>`).join('')}</tbody></table></section>
  <section><h2>Mã phải soát khi TT85/2026 có hiệu lực (15/01/2027)</h2><table class="stack"><thead><tr><th>Mã</th><th>Tên</th><th>Nội dung sửa</th><th class="r">Cấu kiện dùng trực tiếp</th></tr></thead><tbody>${t85.map(m => `<tr><td>${esc(m.ma)}</td><td>${esc(m.ten)}</td><td>${esc(m.t85)}</td><td class="r">${m.mix ? CK.filter(c => KQ.get(c.id).r.ct.some(x => x.r.hp.some(h => h.trong === m.ma))).length : (DEM.dungDM[m.ma] || []).length}</td></tr>`).join('')}</tbody></table><p class="sm mut">Số liệu trong thư viện vẫn là TT38. Mộc chưa thay số theo TT85.</p></section></main>`;
};

/* ---------- vẽ ---------- */
const man = () => decodeURIComponent(location.hash.slice(1)) || 'tong-quan';
if(['vat-tu','don-gia','thu-vien','khai-bao'].includes(man()))history.replaceState(null,'',location.search+'#tong-quan');
function ve(giu = true) {
  if (!B) return; const m = man(), a = document.activeElement, id = giu && a && a.id, y = scrollY, sel = id && a.selectionStart != null && a.type !== 'date' ? [a.selectionStart, a.selectionEnd] : null;
  const project=m==='mo-hinh'||m==='boc-khoi-luong'||m==='bao-gia'||m==='soat-sot'||m==='klct';
  $('#xem').hidden=project;$('#nut-xuat').hidden=project;$('#billExport').hidden=m!=='boc-khoi-luong';
  Projects.render(m,{S,KQ,CK,L,esc,so,tien,nhac,st,thang,loadExcel:()=>taiThu(EXJS),task:d=>B.CV[d.w]?.ten||d.w,unit:dvDong});
  $('#xem').innerHTML = project?'':m.startsWith('ck-') ? trangCK(m.slice(3)) : (V[m] || V['tong-quan'])();
  const current=KQ.get(m==='tong-quan'?st.mau:m.slice(3));
  $('#gp-add').hidden=!current||!window.themGP;
  $('#gp-add').onclick=()=>{ if(current)window.themGP(current.c.id) };
  const goc = project?m:m.startsWith('ck-') ? 'cau-kien' : V[m] ? m : 'tong-quan'; for (const x of $$('nav a')) x.hash === '#' + goc ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current');
  document.title = project?(m==='mo-hinh'?'Mô hình 3D':m==='bao-gia'?'Báo giá':m==='soat-sot'?'BoQ mẫu':m==='klct'?'Khối lượng công trình':'KL Model')+' | GP–TA':(m.startsWith('ck-') && KQ.get(m.slice(3)) ? KQ.get(m.slice(3)).ten + ' ' + KQ.get(m.slice(3)).c.qc + ' | ' : '') + 'Thư viện cấu kiện và định mức';
  if (giu) { scrollTo(0, y); const e = id && document.getElementById(id); if (e) { e.focus({ preventScroll: true }); if (sel) try { e.setSelectionRange(...sel); } catch {} } } else { scrollTo(0, 0); ($('nav a[aria-current]')?.closest('details')?.querySelector('summary') || $('nav a[aria-current]'))?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  const d = m.startsWith('ck-') && K.ck[m.slice(3)]?.duyet; if (d && d.u && user) user.profiles([d.u]).then(p => { const e = $('#ai'); if (e && p[d.u]?.name) e.prepend(p[d.u].name + '. '); }).catch(() => {});
}
/* dữ liệu đổi: tính lại; nếu đang gõ dở thì chờ rời ô mới vẽ */
let hen = 0; const doi = () => { clearTimeout(hen); hen = setTimeout(() => { dung(); const a = document.activeElement; if (a && a.matches('#xem input:not([type=checkbox]):not([type=file]),#xem textarea') && a.value !== a.defaultValue) { choVe = 1; return; } ve(); }, 0); };
addEventListener('focusout', () => { if (choVe) { choVe = 0; setTimeout(ve, 0); } });
const libraryNav = document.getElementById('libraryNav');
if (libraryNav) {
  const closeLibrary = () => { libraryNav.open = false; };
  document.addEventListener('click', e => {
    if (libraryNav.open && (!libraryNav.contains(e.target) || e.target.closest('a'))) closeLibrary();
  });
  document.addEventListener('focusin', e => {
    if (libraryNav.open && !libraryNav.contains(e.target)) closeLibrary();
  });
  libraryNav.addEventListener('keydown', e => {
    if (e.key === 'Escape' && libraryNav.open) {
      closeLibrary();
      libraryNav.querySelector('summary').focus();
    }
  });
  addEventListener('hashchange', closeLibrary);
}
addEventListener('hashchange', () => { st.n = 60; st.mo = {}; ve(false); });

/* ---------- ghi kho: mỗi thứ sửa là một tài liệu ---------- */
let ghi = async function (coll, id, data) {
  if (!docDuoc) return; const cu = K[coll][id]; if (data) K[coll][id] = data; else delete K[coll][id]; doi();
  if (!db) return; try { const r = db.doc(coll + '/' + id); if (data) await r.set(JSON.parse(JSON.stringify({ ...data, u: uid || null, t: new Date().toISOString() }))); else await r.delete(); } catch (e) { if (cu) K[coll][id] = cu; else delete K[coll][id]; doi(); nhac('Chưa lưu được. Kiểm tra mạng rồi thử lại.', 8000); }
};
const suaCK = (id, f) => { const x = JSON.parse(JSON.stringify(K.ck[id] || {})); f(x); if (x.duyet) { delete x.duyet; nhac('Cấu kiện đã sửa nên cần duyệt lại.'); } for (const k of ['ts', 'ct']) if (x[k] && !Object.keys(x[k]).length) delete x[k]; if (x.them && !x.them.length) delete x.them; const con = x.moi || x.ts || x.ct || x.them; return ghi('ck', id, con ? x : null); };
const suaDong = (id, i, f) => suaCK(id, x => { if (i[0] === 't') { x.them = (x.them || []).slice(); f(x.them[+i.slice(1)]); } else { (x.ct ||= {}); const d = x.ct[i] ||= {}; f(d); if (!d.o && !d.q && !d.bo) delete x.ct[i]; } });
const luuGia = (id, x) => { const c = K.gia[id] || {}, b = S.NL[id] || {}; return ghi('gia', id, { ...(c.moi ? { moi: c.moi } : {}), gia: b.gia ?? null, tt: b.tt === 'thieu' ? 'ref' : b.tt, ng: b.ng || '', ngay: b.ngay || '', ...x }); };

/* ---------- hộp thoại ---------- */
const hop = (html, xong) => { const h = $('#hop'); h.innerHTML = `<form method="dialog">${html}<p class="bao" hidden></p></form>`; h.xong = xong; h.showModal(); };
const nutHop = (t, khoa) => `<div class="hang"><button class="ch" value="ok" ${khoa || ''}>${t}</button><button type="button" data-a="dong">Đóng</button></div>`;
const hoi = (t, nut, f) => hop(`<h2>${esc(t)}</h2>${nutHop(nut)}`, f);
const chonNhom = g => `<label>Nhóm<select name="g">${Object.entries(NHOM).map(([k, t]) => `<option value="${k}" ${k === g ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const maMoi = g => { let n = 1001; while (KQ.has(`GPTA-${g}-${n}`)) n++; return `GPTA-${g}-${n}`; };
function hopCK(goc) {
  const o = goc && KQ.get(goc);
  hop(`<h2>${o ? 'Sao chép ' + esc(o.ten + ' ' + o.c.qc) : 'Thêm cấu kiện'}</h2>${o ? '<p>Bản mới giữ thông số, công tác, định mức của bản này. Đổi quy cách rồi chỉnh thông số ở trang cấu kiện.</p>' : '<p>Nhanh nhất là mở một cấu kiện gần giống rồi bấm Sao chép. Tạo mới từ đầu thì điền ở đây, sau đó thêm thông số và dòng công tác.</p>'}
  ${o ? '' : chonNhom(st.loc.g || 'STR')}<label>Tên cấu kiện<input name="ten" value="${esc(o ? o.ten : '')}" required></label><label>Quy cách<input name="qc" required placeholder="250x500"></label>${o ? '' : '<label>Đơn vị tính<input name="dv" value="m³" required></label>'}${nutHop('Tạo cấu kiện')}`, async d => {
    const g = o ? o.g : d.g, id = maMoi(g); let moi;
    if (o) { const h = B.HO[o.c.f]; moi = { g, f: d.ten === o.ten ? o.c.f : 'F-RIENG', ten: d.ten, qc: d.qc, dv: o.c.dv, ts: o.r.ts, ct: o.r.ct.filter(x => !x.d.bo).map(({ d: x }) => ({ w: x.w, o: [...new Set([x.o, ...(x.opt || [])])], q: x.q, cs: x.cs, ...(x.g ? { g: x.g } : {}), ...(x.hs ? { hs: x.hs } : {}) })), tsm: d.ten === o.ten ? o.c.tsm || [] : [...(h ? h.ts : []), ...(o.c.tsm || [])] }; }
    else moi = { g, f: 'F-RIENG', ten: d.ten, qc: d.qc, dv: d.dv, ts: {}, ct: [], tsm: [] };
    ghi('ck', id, { moi }); location.hash = 'ck-' + id;
  });
}
const danhMa = () => `<datalist id="hop-ma">${Object.values(S.DM).filter(m => !m.mix).map(m => `<option value="${esc(m.ma)}">${esc(m.ten)}</option>`).join('')}</datalist>`;
const danhNL = (k) => `<datalist id="hop-nl">${Object.values(S.NL).filter(n => !k || n.k === k).map(n => `<option value="${esc(n.ten)}">${esc(n.id + ', ' + n.dv)}</option>`).join('')}</datalist>`;
const timNL = t => { t = t.trim(); return S.NL[t] || Object.values(S.NL).find(n => n.ten === t); };
function hopDong(id) {
  hop(`<h2>Thêm dòng công tác</h2><label>Công tác<select name="w">${Object.values(B.CV).map(w => `<option value="${esc(w.id)}">${esc(w.ten)}</option>`).join('')}</select></label><label>Mã định mức<input name="ma" list="hop-ma" placeholder="AF.61521"></label>${danhMa()}<label>Hoặc vật tư, báo giá tính thẳng<input name="nl" list="hop-nl" placeholder="gõ tên nguồn lực"></label>${danhNL()}<label>Công thức lượng cho 1 đơn vị cấu kiện<input name="q" value="1" required autocapitalize="off"></label><p class="sm mut">Dùng được các ký hiệu: ${esc(Object.keys(KQ.get(id).r.ts).join(', ') || 'chưa có thông số')}; phép + − * / ( ) và max, min, round, ceil, abs, sqrt.</p><label>Ghi chú<input name="ghi"></label>${nutHop('Thêm dòng')}`, d => {
    const n = d.nl && timNL(d.nl), ma = d.ma.trim(); if (!n && !S.DM[ma]) throw Error('Chọn một mã định mức có trong thư viện, hoặc một nguồn lực có trong danh sách.'); kiemCT(d.q, KQ.get(id).r.ts);
    suaCK(id, x => (x.them ||= []).push({ w: d.w, o: n && !S.DM[ma] ? (n.k === 'TG' ? 'X.TG@' : 'X.VT@') + n.id : ma, q: d.q, cs: 'r', g: d.ghi || '' }));
  });
}
const kiemCT = (q, ts) => { const v = L.compile(q)(ts); if (!(v >= 0) || !Number.isFinite(v)) throw Error('Công thức ra số âm hoặc không xác định.'); };
let dongHP = [];
function hopDM() {
  dongHP = [['', '']]; const ve1 = () => dongHP.map((h, i) => `<div class="hang"><label style="flex:3 1 200px">Nguồn lực<input list="hop-nl" data-hp="${i}.0" value="${esc(h[0])}"></label><label style="flex:1 1 100px">Hao phí<input inputmode="decimal" data-hp="${i}.1" value="${esc(h[1])}"></label></div>`).join(''); hopDM.ve = () => $('#hop-hp').innerHTML = ve1();
  hop(`<h2>Thêm định mức riêng</h2><p>Dùng cho công tác TT38 không có, hoặc mức Gia Phú tự đo.</p><div class="hang"><label>Mã<input name="ma" value="GP." required pattern="GP\\.[A-Za-z0-9.]+" title="Bắt đầu bằng GP. rồi chữ hoặc số"></label><label>Đơn vị<input name="dv" value="m²" required></label><label>Tính cho bao nhiêu đơn vị<input name="per" value="1" inputmode="decimal" required></label></div><label>Tên định mức<input name="ten" required></label>${danhNL()}<div id="hop-hp" style="display:grid;gap:10px">${ve1()}</div><button type="button" data-a="thembp">Thêm nguồn lực</button><div class="hang"><label>Vật liệu khác (%)<input name="vk" value="0" inputmode="decimal"></label><label>Máy khác (%)<input name="mk" value="0" inputmode="decimal"></label></div><label>Căn cứ<input name="ng" placeholder="đo ở công trình nào, ngày nào"></label>${nutHop('Lưu định mức')}`, d => {
    if (S.DM[d.ma]) throw Error('Mã ' + d.ma + ' đã có.'); const per = doc(d.per); if (!(per > 0)) throw Error('Số đơn vị phải lớn hơn 0.');
    const hp = dongHP.filter(h => h[0] || h[1]).map(([t, v]) => { const n = timNL(t), x = doc(v); if (!n) throw Error('Không có nguồn lực "' + t + '". Thêm ở trang Giá nguồn lực trước.'); if (!(x > 0)) throw Error('Hao phí của ' + n.ten + ' phải lớn hơn 0.'); return [n.id, x]; }); if (!hp.length) throw Error('Cần ít nhất một nguồn lực.');
    ghi('dm', khoaDm(d.ma), { ma: d.ma, moi: { ten: d.ten, dv: d.dv, per, hp: hp.map(([a, b]) => ({ a, b })), vk: doc(d.vk) || 0, mk: doc(d.mk) || 0, mac: '', pl: '', tr: null, ng: d.ng || '' } }); st.dm = { q: d.ma, t: '' };
  });
}
const hopNL = () => hop(`<h2>Thêm nguồn lực</h2><label>Tên<input name="ten" required></label><div class="hang"><label>Loại<select name="k">${Object.entries(NH).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><label>Đơn vị<input name="dv" required></label><label>Giá chưa VAT (đ)<input name="gia" inputmode="decimal"></label></div><label>Nguồn giá<input name="ng"></label>${nutHop('Lưu nguồn lực')}`, d => {
  const g = doc(d.gia); if (g !== null && !(g >= 0)) throw Error('Giá phải là số.'); if (timNL(d.ten)) throw Error('Đã có nguồn lực tên này.'); let n = 1; while (S.NL['GP' + String(n).padStart(3, '0')]) n++; const id = 'GP' + String(n).padStart(3, '0');
  ghi('gia', id, { moi: { ten: d.ten, k: d.k, dv: d.dv }, gia: g, tt: 'ref', ng: d.ng || '', ngay: hom() }); st.nl = { q: d.ten, t: '', k: '' };
});

/* ---------- thao tác ---------- */
const idNay = () => man().slice(3), taiThu = src => new Promise((ok, loi) => { if (window.ExcelJS) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => loi(Error('Không tải được thư viện Excel.')); document.head.append(s); });
const EXJS = 'vendor/exceljs.min.js';
const A = {
  dong: () => $('#hop').close(), nua: () => { st.n += 60; ve(); }, nhom: e => { st.loc = { q: '', g: e.dataset.g, t: '' }; }, loc: e => { st.loc = { q: '', g: '', t: e.dataset.t }; }, locgia: e => { st.nl = { q: '', t: e.dataset.t, k: '' }; },
  themck: () => hopCK(), saochep: () => hopCK(idNay()), themdong: () => hopDong(idNay()), themdm: hopDM, themnl: hopNL, thembp: () => { dongHP.push(['', '']); hopDM.ve(); },
  duyet: () => { const id = idNay(), o = KQ.get(id); const g = () => ghi('ck', id, { ...(K.ck[id] || {}), duyet: { t: hom(), u: uid || '' } }); const w = [o.r.thieu.size && `còn thiếu ${o.r.thieu.size} giá`, o.cs.has('v') && 'có dòng vận dụng', o.gd && 'có thông số giả định'].filter(Boolean); w.length ? hoi(`Cấu kiện này ${w.join(', ')}. Vẫn duyệt?`, 'Duyệt cấu kiện', g) : g(); },
  boduyet: () => { const id = idNay(), x = { ...K.ck[id] }; delete x.duyet; ghi('ck', id, x.moi || x.ts || x.ct || x.them ? x : null); },
  vegoc: () => { const id = idNay(); hoi('Bỏ mọi chỉnh sửa của cấu kiện này và trả về bản gốc?', 'Trả về bản gốc', () => ghi('ck', id, null)); },
  xoack: () => { const id = idNay(); hoi('Xoá cấu kiện ' + id + '?', 'Xoá cấu kiện', () => { ghi('ck', id, null); location.hash = 'cau-kien'; }); },
  bodong: e => suaDong(idNay(), e.dataset.i, d => { d.bo = !d.bo || undefined; }), xoadong: e => suaCK(idNay(), x => { x.them.splice(+e.dataset.i.slice(1), 1); }),
  themts: () => { const id = idNay(); hop(`<h2>Thêm thông số</h2><div class="hang"><label>Ký hiệu<input name="k" required pattern="[a-z][a-z0-9]*" title="Chữ thường không dấu, ví dụ h hoặc t1" autocapitalize="off"></label><label>Giá trị<input name="v" inputmode="decimal" required></label><label>Đơn vị<input name="dv"></label></div><label>Tên thông số<input name="ten" required></label>${nutHop('Thêm thông số')}`, d => { const v = doc(d.v); if (v === null || Number.isNaN(v)) throw Error('Giá trị phải là số.'); if (d.k in KQ.get(id).r.ts || d.k in L.FN) throw Error('Ký hiệu ' + d.k + ' đã dùng.'); suaCK(id, x => { x.moi.ts = { ...x.moi.ts, [d.k]: v }; (x.moi.tsm ||= []).push({ k: d.k, ten: d.ten, dv: d.dv, ng: 's' }); }); }); },
  dungk: e => { const { ma, k, v } = e.dataset, x = K.dm[khoaDm(ma)] || {}; ghi('dm', khoaDm(ma), { ...x, ma, K: { ...(x.K || {}), [k]: Math.round(v * 1000) / 1000 } }); nhac('Đơn giá các cấu kiện dùng ' + ma + ' đã tính lại.'); },
  xoank: e => { const id = e.dataset.id; hoi('Xoá lần ghi này?', 'Xoá', () => ghi('nk', id, null)); },
  xoadm: e => { const ma = e.dataset.ma; if ((DEM.dungDM[ma] || []).length) return nhac('Còn cấu kiện đang dùng mã này. Đổi mã ở đó trước.'); hoi('Xoá định mức ' + ma + '?', 'Xoá', () => ghi('dm', khoaDm(ma), null)); }, xoanl: e => { const id = e.dataset.id; hoi('Xoá nguồn lực ' + tenVT(id) + '?', 'Xoá', () => ghi('gia', id, null)); },
  nhantep: async () => { const tt = $('#tep-tt').value, ds = tep.ds, ten = tep.ten; tep = null; for (const x of ds) await luuGia(x.id, { gia: x.gia, tt, ng: 'Nhập từ Excel ' + ten, ngay: hom() }); nhac('Đã nhận ' + ds.length + ' giá.'); },
  xuat: async e => {
    const n = $('#nut-xuat'); if (n.disabled) return; n.disabled = true; n.textContent = 'Đang dựng file…';
    try {
      const [v1] = await Promise.all([fetch('master/ban-v1.json').then(r => r.json()), taiThu(EXJS)]); await new Promise(r => setTimeout(r, 30));
      const DM = S.DM, x = window.XUAT.lap(window.ExcelJS, { CK, HO: Object.values(B.HO), DM, CV: Object.values(B.CV), v1, NHOM }, { NL: S.NL, sua: S.sua, duyet: S.duyet, K: S.K, pg: S.pg, ngay: ngayVN(hom()), nk: S.nk.map(k => ({ ...k, nl: k.nl === '$' ? DM[k.ma]?.mac : k.nl, ngay: ngayVN(k.ngay) })) });
      const data = new Blob([await x.wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link=document.createElement('a');link.href=URL.createObjectURL(data);
      link.download='GP_TA_Master_Library_'+hom()+'.xlsx';document.body.append(link);
      link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);nhac('Đã xuất file Excel.');
    } catch (er) { nhac(er?.message?.startsWith('Trang') || er?.message?.startsWith('Không') ? er.message : 'Chưa lưu được file. Thử lại một lần nữa.', 8000); } n.disabled = false; n.textContent = 'Xuất Excel';
  },
};
const C = {
  mau: e => { st.mau = e.value; ve(); }, ckg: e => { st.loc.g = e.value; st.n = 60; ve(); }, ckt: e => { st.loc.t = e.value; st.n = 60; ve(); }, dmt: e => { st.dm.t = e.value; st.n = 60; ve(); }, nlt: e => { st.nl.t = e.value; st.n = 60; ve(); }, nlk: e => { st.nl.k = e.value; st.n = 60; ve(); },
  gia: e => { const id = e.dataset.id, v = doc(e.value); if (v !== null && !(v >= 0)) { nhac('Giá phải là số.'); e.focus(); return; } if (v === (S.NL[id].gia ?? null)) return; const du = DEM.du; luuGia(id, { gia: v, tt: v === null ? 'ref' : 'xn', ng: 'Nhập trong webapp', ngay: hom() }); setTimeout(() => { const t = DEM.du - du; nhac(v === null ? 'Đã bỏ giá.' : t > 0 ? `Đã lưu. Thêm ${t} cấu kiện ra được giá bán.` : 'Đã lưu giá.'); }, 60); },
  tt: e => luuGia(e.dataset.id, { tt: e.value }),
  ts: e => { const k = e.dataset.k, v = doc(e.value), id = idNay(), c = KQ.get(id).c; if (v === null || !Number.isFinite(v) || v < 0) { nhac('Thông số phải là số không âm.'); return ve(); } suaCK(id, x => { (x.ts ||= {}); if (v === c.ts[k]) delete x.ts[k]; else x.ts[k] = v; }); },
  dm: e => { if (e.value === '?') { const i = e.dataset.i, id = idNay(); hop(`<h2>Chọn mã khác</h2><label>Mã định mức<input name="ma" list="hop-ma" required></label>${danhMa()}<p class="sm">Kiểm lại công thức lượng nếu đơn vị của mã mới khác mã cũ.</p>${nutHop('Dùng mã này')}`, d => { if (!S.DM[d.ma.trim()]) throw Error('Không có mã này trong thư viện.'); suaDong(id, i, x => { x.o = d.ma.trim(); }); }); return ve(); } suaDong(idNay(), e.dataset.i, d => { d.o = e.value; }); },
  vt: e => { const i = e.dataset.i, x = KQ.get(idNay()).r.ct.find(y => String(y.d.i) === i); suaDong(idNay(), i, d => { const ma = L.tach(x.d.o)[0]; d.o = ma + (S.DM[ma].mac === e.value ? '' : '@' + e.value); }); },
  q: e => { const id = idNay(), i = e.dataset.i, x = KQ.get(id).r.ct.find(y => String(y.d.i) === i); try { kiemCT(e.value, KQ.get(id).r.ts); } catch (er) { nhac(er.message + '. Công thức cũ được giữ.', 7000); return ve(); } suaDong(id, i, d => { if (e.value === x.d.q0) delete d.q; else d.q = e.value; }); },
  k: e => { const { ma, k } = e.dataset, v = doc(e.value); if (!(v > 0)) { nhac('K phải lớn hơn 0.'); return ve(); } const x = JSON.parse(JSON.stringify(K.dm[khoaDm(ma)] || {})); x.ma = ma; x.K = { ...(x.K || {}), [k]: v }; if (v === 1) delete x.K[k]; if (!Object.keys(x.K).length) delete x.K; ghi('dm', khoaDm(ma), x.K || x.moi ? x : null); },
  pg: e => { const v = doc(e.value); if (v === null || !(v >= 0 && v <= 100)) { nhac('Tỷ lệ từ 0 đến 100.'); return ve(); } ghi('cauhinh', 'gia', { ...S.pg, [e.dataset.k]: v }); },
  nkma: e => { st.f.nk = { ...st.f.nk, ma: e.value.trim(), nl: '' }; if (!S.DM[e.value.trim()] && e.value) nhac('Không có mã này trong thư viện.'); else setTimeout(ve, 0); },
  tep: async e => { const f = e.files[0]; if (!f) return; st.mo.nhap = 1; try { $('#tep-kq').textContent = 'Đang đọc file…'; await taiThu(EXJS); const w = new window.ExcelJS.Workbook(); await w.xlsx.load(await f.arrayBuffer()); const s = w.getWorksheet('Nguon_luc'); if (!s) throw Error('File không có bảng Nguon_luc.'); const h = {}; s.getRow(5).eachCell((c, n) => { h[String(c.value).trim()] = n; }); const ci = h['Mã ngắn'], cg = Object.entries(h).find(([k]) => k.startsWith('Đơn giá'))?.[1]; if (!ci || !cg) throw Error('Bảng Nguon_luc thiếu cột Mã ngắn hoặc Đơn giá.'); const ds = []; s.eachRow((r, n) => { if (n < 6) return; const id = r.getCell(ci).value, v = r.getCell(cg).value; if (v && typeof v === 'object') return; const g = typeof v === 'number' ? v : doc(v); if (S.NL[id] && g != null && g >= 0 && g !== S.NL[id].gia) ds.push({ id, gia: g }); }); tep = { ten: f.name, ds }; } catch (er) { tep = { loi: /^(File|Bảng|Không)/.test(er.message) ? er.message : 'Không đọc được file này. Chọn file .xlsx xuất từ webapp.' }; } ve(); },
};
const I = { ckq: e => { st.loc.q = e.value; st.n = 60; $('#ds').innerHTML = dsCK(); }, dmq: e => { st.dm.q = e.value; st.n = 60; $('#ds').innerHTML = dsDM(); }, nlq: e => { st.nl.q = e.value; st.n = 60; $('#ds').innerHTML = dsNL(); } };
addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { if (b.tagName === 'BUTTON' && b.type !== 'submit' || !b.closest('form')) A[b.dataset.a]?.(b); return; } const t = e.target.closest('tr[data-go]'); if (t && !e.target.closest('a,button,input,select')) location.hash = t.dataset.go; });
addEventListener('change', e => { const f = C[e.target.dataset?.c]; if (f && B) f(e.target); });
addEventListener('input', e => { const t = e.target, d = t.dataset || {}; if (I[d.i] && t.type === 'search') I[d.i](t); if (d.f) { const [a, b] = d.f.split('.'); (st.f[a] ||= {})[b] = t.value; } if (d.hp) { const [i, j] = d.hp.split('.'); dongHP[i][j] = t.value; } });
addEventListener('toggle', e => { const k = e.target.dataset?.mo; if (k) st.mo[k] = e.target.open; }, true);
addEventListener('submit', e => {
  if(e.target.closest('#projectDialog'))return; e.preventDefault(); const f = e.target;
  if (f.dataset.s === 'nk') { const g = i => $('#nk-' + i).value.trim(), ma = g('ma'), kl = doc(g('kl')), tt = doc(g('tt')), nl = g('nl'); if (!S.DM[ma] || !nl) return nhac('Chọn mã định mức có trong thư viện và nguồn lực.'); if (!(kl > 0) || !(tt > 0)) return nhac('Khối lượng và lượng thực dùng phải lớn hơn 0.'); const k = nl === '$' ? 'VL' : S.NL[nl].k; st.f.nk = { ngay: g('ngay'), da: g('da'), ma, nl }; ghi('nk', 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { ngay: g('ngay'), da: g('da'), ma, nl, k, kl, tt }); nhac('Đã ghi nhật ký.'); setTimeout(ve, 0); return; }
  const h = $('#hop'); if (h.contains(f)) Promise.resolve().then(() => h.xong(Object.fromEntries(new FormData(f)))).then(() => h.close()).catch(er => { const p = $('.bao', h); p.textContent = er.message; p.hidden = false; });
});

/* ---------- khởi động ---------- */
const chuanDM = x => x.moi && x.moi.hp ? { ...x, moi: { ...x.moi, hp: x.moi.hp.map(h => Array.isArray(h) ? h : [h.a, h.b]) } } : x;
const ghi0 = ghi; ghi = async (c, id, d) => { if (c !== 'dm' || !d) return ghi0(c, id, d); return ghiDM(id, d); };
async function ghiDM(id, d) { /* kho không nhận mảng lồng mảng: lưu hao phí dạng {a,b} */
  if (!docDuoc) return; const cu = K.dm[id]; K.dm[id] = chuanDM(d); doi(); if (!db) return;
  const luu = d.moi ? { ...d, moi: { ...d.moi, hp: d.moi.hp.map(h => Array.isArray(h) ? { a: h[0], b: h[1] } : h) } } : d;
  try { await db.doc('dm/' + id).set(JSON.parse(JSON.stringify({ ...luu, u: uid || null, t: new Date().toISOString() }))); } catch { if (cu) K.dm[id] = cu; else delete K.dm[id]; doi(); nhac('Chưa lưu được. Kiểm tra mạng rồi thử lại.', 8000); }
}
const baoKho = t => { $('#bao').innerHTML = t ? `<p class="bao" style="margin-top:12px">${esc(t)}</p>` : ''; };
async function moKho() {
  const cham = setTimeout(() => baoKho('Đang nối kho dữ liệu chung. Tra cứu được ngay; phần sửa của mọi người sẽ hiện sau.'), 10000);
  try {
    const store=await openLocalStore({});
    db={doc:path=>store.doc('gpta/'+path),collection:name=>store.collection('gpta/'+name)};
    Projects.connect(store);clearTimeout(cham);
    if (!db) return baoKho('Chưa nối được kho dữ liệu chung. Phần sửa ở lần mở này chỉ giữ trên trang, không lưu lại.');
    baoKho('');uid=store.local?'local':'shared';
    for (const c of Object.keys(K)) db.collection(c).onSnapshot(s => { const m = {}; s.docs.forEach(d => { const x = JSON.parse(JSON.stringify(d.data())); m[d.id] = c === 'dm' ? chuanDM(x) : x; }); if (JSON.stringify(m) === JSON.stringify(K[c])) return; K[c] = m; doi(); }, () => baoKho('Mất kết nối kho dữ liệu chung. Tải lại trang để nối lại.'));
  } catch { clearTimeout(cham); db = null; baoKho('Chưa nối được kho dữ liệu chung. Phần sửa ở lần mở này chỉ giữ trên trang, không lưu lại.'); }
}
async function chay(d) {
  if (d && d.st) st = { ...st, ...d.st };
  try {
    const ten = ['cau-kien', 'ho-cau-kien', 'dinh-muc', 'nguon-luc', 'cong-tac']; let n = 0;
    const [ck, ho, dm, nl, cv] = await Promise.all(ten.map(t => fetch('master/'+t + '.json').then(r => { if (!r.ok) throw Error(t); return r.json(); }).then(x => { $('#tai') && ($('#tai').textContent = `Đang tải dữ liệu thư viện: ${++n} trên ${ten.length} bảng…`); return x; })));
    const m = (a, k = 'id') => Object.fromEntries(a.map(x => [x[k], x])); B = { CK: ck, HO: m(ho), DM: m(dm, 'ma'), NL: m(nl), CV: m(cv) };
  } catch { $('#tai').textContent = 'Không tải được dữ liệu thư viện. Tải lại trang để thử lại.'; return; }
  await moKho();dung(); ve(false);
}
chay({});
}
