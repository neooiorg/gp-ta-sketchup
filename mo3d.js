/* Đọc mô hình 3D: tệp .json từ extension SketchUp, tệp .ifc từ Revit. Đổi thành cấu kiện của app. Không phụ thuộc giao diện. */
(function (root) {
  const LOAI = [
    ['bo-qua', 'Không tính', /khong tinh|noi that|furniture|cay xanh|cot thep|lat san|san go|gach lat|lat nen/], ['da-kieng', 'Đà kiềng, giằng móng', /da kieng|giang mong|dam mong/], ['co-cot', 'Cổ cột', /\bco cot\b/], ['dai-coc', 'Đài cọc', /dai coc|dai mong|pile cap/], ['mong-bang', 'Móng băng', /mong bang|strip footing/], ['mong-don', 'Móng đơn', /\bmong\b|footing/], ['ep-coc', 'Cọc ép', /\bcoc\b|\bpile\b/], ['nen-tret', 'Nền trệt BTCT', /nen tret|nen btct/], ['lanh-to', 'Lanh tô', /lanh to|lintel/],
    ['cua-nhom', 'Cửa sổ, cửa nhôm kính', /cua so|cua nhom|vach kinh|cua kinh|window/], ['cua-cuon', 'Cửa cuốn', /cua cuon|rolling/], ['cua-wc', 'Cửa WC', /cua wc|cua ve sinh|cua nha ve sinh/], ['cua-thep', 'Cửa thép, cửa cổng', /cua cong|cua thep|cua sat|gate/], ['cua-phong', 'Cửa phòng', /\bcua\b|\bdoor\b/], ['vach-btct', 'Vách, tường BTCT', /vach btct|vach be tong|tuong btct|tuong be tong|shear wall/], ['cau-thang', 'Cầu thang', /cau thang|\bstairs?\b/], ['se-no', 'Sê nô, mái đua', /se no|mai dua/], ['mai-ton', 'Mái tôn', /mai ton/], ['lan-can', 'Lan can', /lan can|railing/],
    ['cot', 'Cột BTCT', /\bcot\b|column/], ['dam', 'Dầm BTCT', /\bdam\b|\bbeam\b/], ['san', 'Sàn BTCT', /\bsan\b(?! (thuong|vuon|truoc|sau))|\bslab\b/], ['tuong', 'Tường xây', /\btuong\b|\bwall\b/]
  ];
  const TEN = Object.fromEntries(LOAI.map(x => [x[0], x[1]]));
  const boDau = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/sân/g, 'ngoai troi').replace(/cốt/g, 'cot thep').replace(/đầm/g, 'may lu').replace(/cổng/g, 'cua cong').normalize('NFD').replace(/\p{Mn}/gu, '').replace(/đ/g, 'd').replace(/[_\-.#]+/g, ' ').replace(/([a-z])(\d)/g, '$1 $2').replace(/\s+/g, ' ').trim();
  const doan = s => { s = boDau(s); return s ? LOAI.find(x => x[2].test(s))?.[0] : undefined; };
  const tron = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d, cm = v => tron(v, 2), sum = l => l.reduce((a, b) => a + b, 0);

  /* ---------- hình học ---------- */
  function bao(pts) { // chữ nhật nhỏ nhất ôm hình chiếu bằng
    const p = [...new Map(pts.map(q => [q[0].toFixed(4) + ',' + q[1].toFixed(4), q])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 2) return { L: 0, b: 0, u: [1, 0] };
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), nua = l => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
    const h = [...nua(p), ...nua([...p].reverse())]; let best = null;
    h.forEach((a, i) => { const b = h[(i + 1) % h.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-6) return; const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], s = h.map(q => q[0] * u[0] + q[1] * u[1]), t = h.map(q => -q[0] * u[1] + q[1] * u[0]), W = Math.max(...s) - Math.min(...s), H = Math.max(...t) - Math.min(...t); if (!best || W * H < best.S - 1e-9) best = { S: W * H, L: Math.max(W, H), b: Math.min(W, H), u: W >= H ? u : [-u[1], u[0]] }; });
    return best || { L: 0, b: 0, u: [1, 0] };
  }
  function mat(loops) { // diện tích và pháp tuyến của một mặt, trừ lỗ
    let S = 0, n = null; loops.forEach((l, k) => { const v = [0, 0, 0]; l.forEach((a, i) => { const b = l[(i + 1) % l.length]; v[0] += (a[1] - b[1]) * (a[2] + b[2]); v[1] += (a[2] - b[2]) * (a[0] + b[0]); v[2] += (a[0] - b[0]) * (a[1] + b[1]); }); const m = Math.hypot(...v); if (!k) { S = m / 2; n = m ? v.map(x => x / m) : [0, 0, 1]; } else S -= m / 2; }); return { S, n, loops };
  }
  function vien(ms) { // chu vi và số vòng của một nhóm mặt đồng phẳng, bỏ cạnh chung
    const e = new Map(), k = p => p.map(v => v.toFixed(3)).join(); for (const m of ms) for (const l of m.loops) l.forEach((a, i) => { const b = l[(i + 1) % l.length], x = k(a), y = k(b), q = x < y ? x + '|' + y : y + '|' + x; if (e.has(q)) e.delete(q); else e.set(q, [x, y, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])]); });
    const cha = {}, goc = x => { while (cha[x] !== x) x = cha[x]; return x; }; let P = 0; for (const [x, y, d] of e.values()) { cha[x] ??= x; cha[y] ??= y; cha[goc(x)] = goc(y); P += d; } return { P, vong: new Set(Object.keys(cha).map(goc)).size };
  }
  const muc = pts => { const z = pts.map(p => p[2]).sort((a, b) => a - b), o = []; for (const v of z) if (!o.length || v - o[o.length - 1] > 0.015) o.push(v); return o; };

  function doKichThuoc(o) {
    const ms = (o.f || []).filter(f => f[0]?.length > 2).map(mat), pts = o.bao || (o.f || []).flat(2), g = { id: String(o.id), loai: o.loai, nhom: o.nhom || TEN[o.loai] || '', ten: o.ten || '', tang: o.tang || '', ghi: [] }; if (!pts.length) return null;
    let z0 = Infinity, z1 = -Infinity; for (const p of pts) { if (p[2] < z0) z0 = p[2]; if (p[2] > z1) z1 = p[2]; } const H = z1 - z0, R = bao(pts); Object.assign(g, { z0, z1, H, L: R.L, b: R.b });
    const ngang = z => ms.filter(m => Math.abs(m.n[2]) > 0.98 && m.loops[0].every(p => Math.abs(p[2] - z) < 0.01)), tr = ngang(z1), du = ngang(z0), St = sum(tr.map(m => m.S)), Sd = sum(du.map(m => m.S)), D = St >= Sd * 0.98 ? tr : du, A = Math.max(St, Sd), kin = R.L * R.b ? A / (R.L * R.b) : 0; g.kin = kin; g.A = A; g.v = o.v;
    if (A > 0 && kin < 0.9 && kin > 0) { const { P, vong } = vien(D), q = P / 2, d = q * q - 4 * A; g.dai = vong > 1 ? { t: 2 * A / P, L: P / 2 } : d >= 0 ? { t: (q - Math.sqrt(d)) / 2, L: (q + Math.sqrt(d)) / 2 } : null; }
    g.S = sum(ms.filter(m => Math.abs(m.n[2]) > 0.5).map(m => m.S)) / (H < 0.005 ? 1 : 2);
    if (!g.S && o.bao) g.S = R.L * R.b;
    g.hong = sum(ms.filter(m => Math.abs(m.n[0] * -R.u[1] + m.n[1] * R.u[0]) > 0.9).map(m => m.S)) / 2; g.dinh = pts; g.canh = D[0]?.loops[0].length || 0; g.P = D.length ? vien(D).P : 0;
    return g;
  }
  /* Từ hình đo được, tính kích thước theo loại. d: kích thước, ghi: điều cần xem lại */
  function kichThuoc(g, loai) {
    if (g.san) return g.san(loai); const G = [], H = g.H, d = {}; let { L, b } = g;
    const dai = () => { if (g.dai && g.kin < 0.9) { L = g.dai.L; b = g.dai.t; return true; } return false; };
    if (loai === 'cot' || loai === 'co-cot') { if (g.canh >= 10 && Math.abs(g.kin - 0.785) < 0.04 && L / b < 1.05) return { d: { D: L, h: H }, G }; if (g.kin && g.kin < 0.8) { b = g.A / L; G.push('tiết diện không phải chữ nhật, đã quy đổi theo diện tích'); } if (H < 1 && loai === 'cot') G.push('cột cao dưới 1 m'); Object.assign(d, { a: L, b, h: H }); }
    else if (loai === 'tuong' || loai === 'vach-btct') { const gap = dai(), kh = L * H; let net = g.v ? g.v / b : gap ? null : g.hong || null; if (net == null) { net = kh; G.push('không phải khối đặc, chưa trừ được ô cửa'); } else if (!g.v) G.push('không phải khối đặc, diện tích đo theo mặt'); let tru = Math.max(0, kh - net); if (tru < 0.05) tru = 0; if (b > 0.26 || b < 0.05) G.push('chiều dày ' + tron(b * 1000, 0) + ' mm khác thường'); Object.assign(d, { L, h: H, t: b, tru }); }
    else if (/^(dam|da-kieng|lanh-to|se-no|lan-can)$/.test(loai)) { dai(); if (loai === 'dam' && H > 1.2) G.push('cao trên 1,2 m, có thể dầm nghiêng'); Object.assign(d, { L, b, h: H }); }
    else if (/^(san|nen-tret|mai-ton)$/.test(loai)) { let t = g.v && g.S ? g.v / g.S : H; if (loai !== 'mai-ton' && H > t * 1.6 && H > 0.3) G.push('mặt nghiêng hoặc nhiều cao độ'); if (loai !== 'mai-ton' && t > 0.4) G.push('dày trên 400 mm'); if (t < 0.03) t = null; Object.assign(d, { S: g.S, t }); }
    else if (loai === 'mong-don') { const z = muc(g.dinh); d.a = L; d.b = b; d.h = z.length > 1 ? z[1] - z[0] : H; if (z.length > 2) { const r = bao(g.dinh.filter(p => Math.abs(p[2] - z[2]) < 0.015)); d.h2 = z[2] - z[1]; d.a1 = r.L; d.b1 = r.b; if (d.h2 > 0.6) { d.h2 = 0; G.push('có phần cổ cột vẽ liền, chưa tính'); } } else d.h2 = 0; }
    else if (loai === 'dai-coc') Object.assign(d, { a: L, b, h: H });
    else if (loai === 'mong-bang') { const z = muc(g.dinh), z2 = z.length > 1 ? z[1] : g.z1, tren = g.dinh.filter(p => p[2] > z2 + 0.02); Object.assign(d, { L, b, h: z2 - z[0], hs: g.z1 - z2, bs: tren.length ? bao(tren).b : 0 }); if (L / b < 2) G.push('dài/rộng nhỏ hơn 2'); }
    else if (loai === 'ep-coc') Object.assign(d, { L: H, a: L }); else if (/^cua-/.test(loai)) Object.assign(d, { b: L, h: H });
    return { d, G };
  }

  /* ---------- IFC ---------- */
  function docIFC(txt) {
    if (!/^\s*ISO-10303-21/.test(txt)) throw Error('Tệp IFC không đúng định dạng');
    const E = new Map(), theo = {}; for (const s of txt.split(/;\s*[\r\n]+/)) { const m = s.match(/^\s*(?:\/\*.*?\*\/\s*)?#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(/i); if (m) { const t = m[2].toUpperCase(); E.set(+m[1], { t, s: s.slice(m[0].length - 1) }); (theo[t] ??= []).push(+m[1]); } }
    const chu = s => s.replace(/''/g, "'").replace(/\\X2\\([0-9A-F]+?)\\X0\\/gi, (_, h) => h.match(/.{4}/g).map(x => String.fromCharCode(parseInt(x, 16))).join('')).replace(/\\X\\([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\S\\(.)/g, (_, c) => String.fromCharCode(c.charCodeAt(0) + 128));
    const tach = s => { let i = 0; const doc = () => { while (/\s/.test(s[i])) i++; const c = s[i]; if (c === '(') { i++; const o = []; for (; ;) { while (/[\s,]/.test(s[i])) i++; if (i >= s.length) return o; if (s[i] === ')') { i++; return o; } o.push(doc()); } } if (c === "'") { let j = i + 1; while (j < s.length) { if (s[j] === "'") { if (s[j + 1] === "'") j += 2; else break; } else j++; } const v = chu(s.slice(i + 1, j)); i = j + 1; return { c: v }; } let j = i; while (j < s.length && !/[,()\s]/.test(s[j])) j++; const w = s.slice(i, j); i = j; if (s[i] === '(' && /^[A-Z]/i.test(w)) return doc()[0]; if (w[0] === '#') return { r: +w.slice(1) }; if (w[0] === '.') return w; const n = parseFloat(w); return w === '$' || w === '*' || !Number.isFinite(n) ? null : n; }; return doc(); };
    const X = r => { const e = r && E.get(r.r ?? r); if (!e) return null; e.a ??= tach(e.s); return e; }, tat = (...t) => t.flatMap(k => theo[k] || []), T = v => v?.c ?? '';
    // đơn vị
    const hs = { LENGTHUNIT: 1, AREAUNIT: 1, VOLUMEUNIT: 1 }, tien = { '.MILLI.': 1e-3, '.CENTI.': 1e-2, '.DECI.': 0.1 }, ua = X(tat('IFCUNITASSIGNMENT')[0]);
    for (const r of ua?.a[0] || []) { const u = X(r); if (!u) continue; const k = String(u.a[1]).replace(/\./g, ''); if (!(k in hs)) continue; const mu = { LENGTHUNIT: 1, AREAUNIT: 2, VOLUMEUNIT: 3 }[k]; if (u.t === 'IFCSIUNIT') hs[k] = (tien[u.a[2]] || 1) ** mu; else if (u.t === 'IFCCONVERSIONBASEDUNIT') hs[k] = (/inch/i.test(T(u.a[2])) ? 0.0254 : 0.3048) ** mu; }
    const l = hs.LENGTHUNIT;
    const Q = {}; for (const i of tat('IFCRELDEFINESBYPROPERTIES')) { const e = X(i), q = X(e.a[5]); if (q?.t !== 'IFCELEMENTQUANTITY') continue; const o = {}; for (const r of q.a[5] || []) { const v = X(r); if (!v) continue; const k = { IFCQUANTITYLENGTH: 'LENGTHUNIT', IFCQUANTITYAREA: 'AREAUNIT', IFCQUANTITYVOLUME: 'VOLUMEUNIT' }[v.t]; if (k && v.a[3] > 0) o[T(v.a[0])] = v.a[3] * hs[k]; } for (const r of e.a[4] || []) Object.assign(Q[r.r] ??= {}, o); }
    const tang = {}, cao = []; for (const i of tat('IFCBUILDINGSTOREY')) { const a = X(i).a; cao.push({ ten: T(a[2]), z: (a[9] || 0) * l }); } for (const i of tat('IFCRELCONTAINEDINSPATIALSTRUCTURE')) { const e = X(i), s = X(e.a[5]); if (s?.t === 'IFCBUILDINGSTOREY') for (const r of e.a[4] || []) tang[r.r] = { ten: T(s.a[2]), z: (s.a[9] || 0) * l }; }
    for (const i of tat('IFCRELAGGREGATES')) { const e = X(i), c = e.a[4]?.r; for (const r of e.a[5] || []) if (tang[c] && !tang[r.r]) tang[r.r] = tang[c]; }
    const duong = r => { const c = X(r); if (!c) return []; if (c.t === 'IFCPOLYLINE') return (c.a[0] || []).map(p => X(p).a[0].map(v => v * l)); if (c.t === 'IFCINDEXEDPOLYCURVE') return (X(c.a[0])?.a[0] || []).map(p => p.map(v => v * l)); if (c.t === 'IFCCOMPOSITECURVE') return (c.a[0] || []).flatMap(s => duong(X(s)?.a[2])); return []; };
    const S2 = p => Math.abs(sum(p.map((a, i) => { const b = p[(i + 1) % p.length]; return a[0] * b[1] - a[1] * b[0]; }))) / 2;
    const tietdien = r => { const p = X(r); if (!p) return null; const a = p.a; if (/^IFCRECTANGLE|^IFCROUNDEDRECT/.test(p.t)) return { x: Math.max(a[3], a[4]) * l, y: Math.min(a[3], a[4]) * l, S: a[3] * a[4] * l * l }; if (/^IFCCIRCLE/.test(p.t)) return { D: 2 * a[3] * l, S: Math.PI * (a[3] * l) ** 2 }; if (/^IFCARBITRARY/.test(p.t)) { const q = duong(a[2]); if (q.length < 3) return null; const R = bao(q), S = S2(q) - sum((a[3] || []).map(z => z?.r ? S2(duong(z)) : 0)), P = sum(q.map((c, i) => { const d = q[(i + 1) % q.length]; return Math.hypot(c[0] - d[0], c[1] - d[1]); })); return { x: R.L, y: R.b, S, P }; } return null; };
    const khoi = (r, sau = 0) => { const s = X(r); if (!s || sau > 6) return []; if (s.t === 'IFCEXTRUDEDAREASOLID') { const p = tietdien(s.a[0]); return p ? [{ ...p, dai: s.a[3] * l }] : []; } if (/^IFCBOOLEAN/.test(s.t)) return khoi(s.a[1], sau + 1); if (s.t === 'IFCMAPPEDITEM') return (X(X(s.a[0])?.a[1])?.a[3] || []).flatMap(q => khoi(q, sau + 1)); const pts = []; if (/BREP$/.test(s.t)) for (const f of X(s.a[0])?.a[0] || []) for (const b of X(f)?.a[0] || []) for (const p of X(X(b)?.a[0])?.a[0] || []) pts.push(X(p).a[0].map(v => v * l)); else if (/FACESET$/.test(s.t)) for (const p of X(s.a[0])?.a[0] || []) pts.push(p.map(v => v * l)); if (pts.length < 4) return []; return [{ pts }]; };
    const hinh = e => { const o = []; for (const r of X(e.a[6])?.a[2] || []) { const s = X(r); if (s && (T(s.a[1]) === 'Body' || !s.a[1])) for (const i of s.a[3] || []) o.push(...khoi(i)); } if (!o.length) return null; if (o.every(x => x.pts)) { const p = o.flatMap(x => x.pts), R = bao(p), z = p.map(q => q[2]); let a = Infinity, b = -Infinity; for (const v of z) { if (v < a) a = v; if (v > b) b = v; } return { x: R.L, y: R.b, dai: b - a, luoi: true }; } return o.find(x => !x.pts); };
    const lo = {}; const nhoi = {}; for (const i of tat('IFCRELFILLSELEMENT')) { const e = X(i); nhoi[e.a[4]?.r] = e.a[5]?.r; } for (const i of tat('IFCRELVOIDSELEMENT')) { const e = X(i), op = e.a[5]?.r, c = X(nhoi[op]), S = c && c.a[8] > 0 && c.a[9] > 0 ? c.a[8] * c.a[9] * l * l : (h => h && !h.luoi ? h.S : 0)(X(op) && hinh(X(op))); lo[e.a[4]?.r] = (lo[e.a[4]?.r] || 0) + (S || 0); }
    const LOP = { IFCCOLUMN: 'cot', IFCCOLUMNSTANDARDCASE: 'cot', IFCBEAM: 'dam', IFCBEAMSTANDARDCASE: 'dam', IFCSLAB: 'san', IFCSLABSTANDARDCASE: 'san', IFCWALL: 'tuong', IFCWALLSTANDARDCASE: 'tuong', IFCFOOTING: 'mong-don', IFCPILE: 'ep-coc', IFCDOOR: 'cua-phong', IFCWINDOW: 'cua-nhom', IFCSTAIR: 'cau-thang', IFCRAILING: 'lan-can' };
    const HOP = { cot: /^(cot|co-cot)$/, dam: /^(dam|da-kieng|lanh-to|se-no)$/, san: /^(san|nen-tret|mai-ton)$/, tuong: /^(tuong|vach-btct)$/, 'mong-don': /^(mong|dai)/, 'cua-phong': /^cua/, 'cua-nhom': /^cua/ };
    const ds = []; for (const lop in LOP) for (const i of theo[lop] || []) {
      const e = X(i), a = e.a, q = Q[i] || {}, h = hinh(e), full = T(a[2]) || T(a[4]) || lop, nhom = full.replace(/:\d+$/, '').replace(/:/g, ', ') || full, dn = doan(full), goc = LOP[lop], t = tang[i] || { ten: '', z: 0 };
      const mm = full.match(/(\d{2,4})\s*[x×*]\s*(\d{2,4})/i), ten2 = mm && (l => l.every(v => v >= 0.05 && v <= 6) ? l.sort((x, y) => y - x) : null)([mm[1] * (mm[1] < 100 && mm[2] < 100 ? 0.01 : 0.001), mm[2] * (mm[1] < 100 && mm[2] < 100 ? 0.01 : 0.001)]);
      const san = loai => { const G = [], d = {}, can = (k, v) => { if (v > 0) d[k] = v; else G.push('thiếu ' + ({ L: 'chiều dài', h: 'chiều cao', b: 'bề rộng', a: 'cạnh dài', S: 'diện tích', t: 'chiều dày' }[k] || k)); };
        if (loai === 'cot' || loai === 'co-cot') { if (h?.D) { d.D = h.D; can('h', q.Length || h.dai); } else { const s = h && !h.luoi && h.x < 3 ? [h.x, h.y] : ten2 || (h ? [h.x, h.y] : []); can('a', s[0]); can('b', s[1]); can('h', q.Length || q.Height || h?.dai); } }
        else if (/^(dam|da-kieng|lanh-to|se-no)$/.test(loai)) { const s = ten2 || (h && !h.luoi && h.x < 2 ? [h.x, h.y] : h?.luoi ? [h.dai, h.y] : []); can('h', s[0]); can('b', s[1]); can('L', q.Length || (h?.luoi ? h.x : h?.dai)); if (!q.Length) G.push('IFC không có khối lượng gốc, dài lấy theo hình'); }
        else if (/^(tuong|vach-btct)$/.test(loai)) { can('L', q.Length || h?.x); can('h', q.Height || h?.dai); can('t', q.Width || h?.y); d.tru = q.GrossSideArea && q.NetSideArea ? Math.max(0, q.GrossSideArea - q.NetSideArea) : lo[i] || 0; }
        else if (/^(san|nen-tret|mai-ton)$/.test(loai)) { can('S', q.NetArea || q.GrossArea || (h?.luoi ? h.x * h.y : h?.S)); can('t', q.Width || q.Depth || h?.dai); if (!q.NetArea && !q.GrossArea && h?.luoi) G.push('diện tích lấy theo khung bao'); }
        else if (loai === 'mong-don' || loai === 'dai-coc') { can('a', q.Length || h?.x || ten2?.[0]); can('b', q.Width || h?.y || ten2?.[1]); can('h', q.Height || h?.dai); d.h2 = 0; } else if (loai === 'mong-bang') { can('L', q.Length || h?.x); can('b', q.Width || h?.y); can('h', q.Height || h?.dai); d.hs = d.bs = 0; }
        else if (/^cua-/.test(loai)) { can('b', a[9] * l); can('h', a[8] * l); } else if (loai === 'ep-coc') { can('L', q.Length || h?.dai); d.a = h?.D || h?.x; } else if (loai === 'lan-can') can('L', q.Length || h?.x); return { d, G }; };
      let lo2 = dn === 'bo-qua' ? dn : HOP[goc]?.test(dn || '') ? dn : goc; if (lo2 === 'mong-don' && dn !== 'mong-don') { const s = san('mong-don').d; if (s.a / s.b > 4) lo2 = 'mong-bang'; } if (lop.startsWith('IFCSLAB') && a[8] === '.BASESLAB.') lo2 = 'nen-tret';
      ds.push({ id: T(a[0]) || String(i), loai: lo2, nhom, ten: full, tang: '', tangIfc: t.ten, z0: t.z, z1: t.z, ghi: [], san });
    }
    return { nguon: 'ifc', ds, cao: cao.sort((x, y) => x.z - y.z), coSoLuong: Object.keys(Q).length > 0 };
  }
  function docTep(ten, txt) {
    if (/\.ifc$/i.test(ten) || /^\s*ISO-10303-21/.test(txt)) { const r = docIFC(txt); if (!r.ds.length) throw Error('Tệp IFC không có cột, dầm, sàn, tường, móng hay cửa'); return { ...r, ten }; }
    let j; try { j = JSON.parse(txt.replace(/^\uFEFF/, '')); } catch { throw Error('Không đọc được tệp. Chọn tệp .json xuất từ extension SketchUp hoặc tệp .ifc xuất từ Revit.'); }
    if (j?.dinhdang !== 'gia-phu-bkl' || !Array.isArray(j.ds)) throw Error('Tệp này không phải tệp cấu kiện xuất từ extension SketchUp'); if (j.ban > 1) throw Error('Tệp xuất từ bản extension mới hơn app');
    return { nguon: 'sketchup', ten, ds: j.ds.map(doKichThuoc).filter(Boolean), cao: [] };
  }

  /* ---------- xếp tầng, gom dòng ---------- */
  const LEN = /^(dam|san|se-no)$/, DUOI = /^(mong|dai-coc|ep-coc|co-cot|da-kieng|nen-tret)/;
  /* Cao độ sàn N tầng và đỉnh tầng cuối */
  function doanCaoDo(m, T) {
    const N = T.length, theoCao = z => { const o = [z]; for (const t of T) o.push(o[o.length - 1] + t.h); return o.map(cm); }; if (!N) return [];
    let c; if (m.cao.length) c = m.cao.filter(x => !/mong|foundation|footing/.test(boDau(x.ten)) && x.z > -0.6).map(x => x.z); else { c = []; for (const z of m.ds.filter(x => /^(san|nen-tret)$/.test(x.loai) && x.S > 4).map(x => x.z1).sort((a, b) => a - b)) if (!c.length || z - c[c.length - 1] > 1) c.push(z); }
    const day = m.ds.filter(x => /^(tuong|cot)$/.test(x.loai)).map(x => x.z0).sort((a, b) => a - b), t0 = m.ds.filter(x => x.loai === 'tuong').map(x => x.z0).sort((a, b) => a - b), z0 = m.cao.length ? c[0] ?? 0 : t0[0] ?? day[0] ?? 0;
    if (c.length > N) return c.slice(0, N + 1).map(cm); if (c.length === N) return (m.cao.length ? [...c, c[N - 1] + T[N - 1].h] : c[0] - z0 > 1 ? [z0, ...c] : [...c, c[N - 1] + T[N - 1].h]).map(cm); return theoCao(z0);
  }
  function xepTang(m, o) { // o: {T, mong, mai, cao, loai:{nhom:loai}, nhan:{nhan:kv}, kv}
    const { T, cao } = o, N = T.length, ra = [], kv = o.kv, khop = s => { const q = boDau(s).replace(/^bkl /, ''); return q && kv.find(k => boDau(k.ten) === q)?.id; };
    const san = z => { let i = 0; for (let k = 0; k < N; k++) if (cao[k] <= z + 0.4) i = k; return i; };
    for (const g of m.ds) {
      let loai = o.loai[g.nhom] || g.loai; if (loai === 'bo-qua') continue; const { d, G } = kichThuoc(g, loai), x = { id: g.id, nhom: g.nhom, ten: g.ten, loai, d, G: [...G], kv: '' };
      const nhan = g.tang && (o.nhan[g.tang] || khop(g.tang));
      if (LEN.test(loai)) { let j = 0, b = Infinity; cao.forEach((z, k) => { if (Math.abs(z - g.z1) < b) { b = Math.abs(z - g.z1); j = k; } }); if (b > 1.2) x.G.push('cao độ không trùng sàn tầng nào'); if (!j && !nhan && loai !== 'se-no') { x.loai = loai === 'dam' ? 'da-kieng' : 'nen-tret'; x.kv = o.mong; } else x.kv = nhan || (j >= N ? o.mai : T[Math.max(0, j - 1)]?.kv.id); }
      else if (DUOI.test(loai)) x.kv = o.mong; else if (loai === 'mai-ton') x.kv = o.mai; else x.kv = nhan || (g.z0 > cao[N] - 0.4 && N ? o.mai : T[san(g.z0)]?.kv.id);
      // cột vẽ suốt nhiều tầng: cắt theo sàn, phần dưới sàn trệt là cổ cột
      if (loai === 'cot' && !g.san && !nhan && d.a) { const c = []; if (g.z0 < cao[0] - 0.3) c.push(['co-cot', o.mong, Math.min(g.z1, cao[0]) - g.z0]); for (let k = 0; k < N; k++) { const h = Math.min(g.z1, cao[k + 1]) - Math.max(g.z0, cao[k]); if (h > 0.3) c.push(['cot', T[k].kv.id, h]); } if (c.length > 1) { c.forEach(([l, v, h], k) => ra.push({ ...x, id: g.id + '#' + k, loai: l, kv: v, d: { ...d, h } })); continue; } if (c.length === 1 && c[0][0] === 'co-cot') { x.loai = 'co-cot'; x.kv = o.mong; } }
      if (g.san && loai === 'cot' && N > 1 && d.h > 1.6 * T[san(g.z0)].h) x.G.push('cột cao hơn một tầng, chưa cắt theo tầng');
      ra.push(x);
    }
    return ra;
  }
  const CUA = /^cua-/, f2 = v => String(tron(v * 1000, 0));
  root.MH={boDau,docTep,doanCaoDo,xepTang};
})(typeof window === 'undefined' ? globalThis : window);
