/* Lõi tính: công thức, hao phí, đơn giá. Dùng chung cho trang web, file Excel và bài kiểm. Không phụ thuộc giao diện. */
(function (root) {
  const FN = { max: Math.max, min: Math.min, round: Math.round, ceil: Math.ceil, abs: Math.abs, sqrt: Math.sqrt };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), cache = new Map();
  const TK = /\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*/(),]|\S/g;
  /* Biên dịch công thức chữ thành hàm: + - * / ( ) và các hàm trong FN. Không dùng eval. */
  function compile(src) {
    src = String(src == null ? '' : src).trim();
    if (cache.has(src)) return cache.get(src);
    const tk = src.match(TK) || []; let i = 0;
    const need = c => { if (tk[i++] !== c) throw Error('Thiếu dấu ' + c); };
    const bin = (sub, ops) => () => { let a = sub(); while (has(ops, tk[i])) { const f = ops[tk[i++]], l = a, r = sub(); a = e => f(l(e), r(e)); } return a; };
    function atom() {
      const t = tk[i++];
      if (t === undefined) throw Error('Công thức chưa đủ');
      if (t === '(') { const v = add(); need(')'); return v; }
      if (t === '-') { const v = atom(); return e => -v(e); }
      if (/^\d/.test(t)) { const v = +t; return () => v; }
      if (/^[A-Za-z_]/.test(t)) {
        if (tk[i] === '(') {
          if (!has(FN, t)) throw Error('Không có hàm ' + t);
          i++; const a = [add()]; while (tk[i] === ',') { i++; a.push(add()); }
          need(')'); return e => FN[t](...a.map(f => f(e)));
        }
        return e => { if (!has(e, t)) throw Error('Chưa có thông số ' + t); return e[t]; };
      }
      throw Error('Không hiểu "' + t + '"');
    }
    const mul = bin(atom, { '*': (a, b) => a * b, '/': (a, b) => { if (!b) throw Error('Chia cho 0'); return a / b; } });
    const add = bin(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b });
    const f = add(); if (i < tk.length) throw Error('Thừa "' + tk[i] + '"');
    cache.set(src, f); return f;
  }
  const bien = src => [...new Set((String(src).match(/[A-Za-z_]\w*/g) || []).filter(t => !has(FN, t)))];
  const so = (v, d) => { v = v === '' || v == null ? NaN : +v; return Number.isFinite(v) ? v : (d || 0); };
  const tach = o => { const i = o.indexOf('@'); return i < 0 ? [o, ''] : [o.slice(0, i), o.slice(i + 1)]; };
  const NHOM = ['VL', 'NC', 'M', 'TG'];

  /* ctx: { DM: {mã: định mức}, NL: {mã: nguồn lực, đã gộp giá mới}, K: {mã: {VL, NC, M}} } */
  function vatTu(id, q, ctx, hp, them) {
    const m = ctx.DM[id];
    if (m && m.mix) { for (const [a, b] of m.hp) vatTu(a, q * b, ctx, hp, { ...them, trong: id }); return; }
    const r = ctx.NL[id], g = r && r.gia != null && r.gia !== '' ? +r.gia : null;
    hp.push({ id, q, g, k: r ? r.k : 'VL', tien: q * (g || 0), ...them });
  }
  /* Một dòng công tác: lượng q ĐVT định mức cho 1 ĐVT cấu kiện */
  function dong(d, p, ctx) {
    const [ma, vt] = tach(d.o), o = { ma, vt, q: 0, hp: [], VL: 0, NC: 0, M: 0, TG: 0, T: 0, thieu: [], loi: '' };
    try { o.q = compile(d.q)(p); if (!(o.q >= 0) || !Number.isFinite(o.q)) throw Error('Khối lượng âm hoặc không xác định'); } catch (x) { o.loi = x.message; o.q = 0; return o; }
    if (ma === 'X.VT' || ma === 'X.TG') vatTu(vt, o.q, ctx, o.hp, { chinh: 1 });
    else {
      const m = ctx.DM[ma]; if (!m) { o.loi = 'Chưa có định mức ' + ma; return o; }
      const K = ctx.K && ctx.K[ma] || {}, hs = d.hs || {};
      for (const [id0, q0] of m.hp) {
        const ch = id0 === '$', id = ch ? vt || m.mac : id0, r = ctx.NL[id], k = r ? r.k : 'VL';
        vatTu(id, o.q * q0 / m.per * so(K[k], 1) * (ch ? 1 : so(hs[k === 'VL' ? 'P' : k], 1)), ctx, o.hp, ch ? { chinh: 1 } : {});
      }
      o.vk = m.vk || 0; o.mk = m.mk || 0;
    }
    for (const h of o.hp) { o[h.k] += h.tien; if (h.g == null && h.q > 0) o.thieu.push(h.id); }
    o.vlk = o.VL * (o.vk || 0) / 100; o.mkk = o.M * (o.mk || 0) / 100; o.VL += o.vlk; o.M += o.mkk;
    o.T = o.VL + o.NC + o.M + o.TG; return o;
  }
  /* Gộp cấu kiện gốc với phần đã sửa: sua = {ts:{}, ct:{chỉ số: {o,q,bo}}, them:[dòng]} */
  function gop(ck, sua) {
    sua = sua || {};
    const ct = (ck.ct || []).map((d, i) => { const s = sua.ct && sua.ct[i] || {}; return { ...d, i, dm0: d.o[0], q0: d.q, o: s.o || d.o[0], opt: d.o, q: s.q != null && s.q !== '' ? s.q : d.q, bo: !!s.bo }; });
    for (const [i, d] of (sua.them || []).entries()) ct.push({ ...d, i: 't' + i, opt: [d.o], them: 1 });
    return { ts: { ...ck.ts, ...(sua.ts || {}) }, ct };
  }
  function tinh(ck, sua, ctx) {
    const g = gop(ck, sua), o = { VL: 0, NC: 0, M: 0, TG: 0, T: 0, ct: [], thieu: new Set(), loi: [] };
    for (const d of g.ct) {
      const r = d.bo ? { q: 0, hp: [], T: 0, VL: 0, NC: 0, M: 0, TG: 0, thieu: [], loi: '', ma: tach(d.o)[0], vt: tach(d.o)[1] } : dong(d, g.ts, ctx);
      o.ct.push({ d, r }); if (r.loi) o.loi.push(r.loi); r.thieu.forEach(x => o.thieu.add(x));
      for (const k of [...NHOM, 'T']) o[k] += r[k];
    }
    o.ts = g.ts; o.du = !o.thieu.size && !o.loi.length && o.T > 0; return o;
  }
  /* Tổng hao phí theo nguồn lực cho 1 ĐVT cấu kiện */
  function gomNguonLuc(o) {
    const m = new Map();
    for (const c of o.ct) for (const h of c.r.hp) { const x = m.get(h.id) || { id: h.id, k: h.k, q: 0, g: h.g, tien: 0 }; x.q += h.q; x.tien += h.tien; m.set(h.id, x); }
    return [...m.values()].filter(x => x.q > 0).sort((a, b) => NHOM.indexOf(a.k) - NHOM.indexOf(b.k) || b.tien - a.tien);
  }
  /* Giá trực tiếp -> quản lý, dự phòng -> lợi nhuận -> VAT */
  function ban(T, p) {
    const ql = T * so(p.ql) / 100, dp = T * so(p.dp) / 100, von = T + ql + dp, ln = von * so(p.ln) / 100, truoc = von + ln, vat = truoc * so(p.vat) / 100;
    return { T, ql, dp, von, ln, truoc, vat, sau: truoc + vat };
  }
  /* Hệ số K từ nhật ký: tổng thực dùng / tổng theo định mức gốc, tách VL, NC, máy */
  function heSoK(nk, DM) {
    const a = {};
    for (const n of nk) {
      const m = DM[n.ma]; if (!m || !(+n.kl > 0) || n.tt === undefined) continue;
      const h = m.hp.find(x => x[0] === n.nl); if (!h) continue;
      const k = n.k || 'NC', dm = +n.kl * h[1] / m.per; if (!(dm > 0) || !(+n.tt > 0)) continue;
      const b = ((a[n.ma] ||= {})[k] ||= { dm: 0, tt: 0, n: 0, da: new Set() }); b.dm += dm; b.tt += +n.tt; b.n++; b.da.add(n.da || '');
    }
    for (const x of Object.values(a)) for (const b of Object.values(x)) b.K = b.tt / b.dm;
    return a;
  }
  root.LOI = { compile, bien, so, tach, dong, gop, tinh, gomNguonLuc, ban, heSoK, NHOM, TK, FN };
})(typeof window === 'undefined' ? globalThis : window);
