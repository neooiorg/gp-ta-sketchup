/* Dựng file Excel "GP Master Library V2" từ dữ liệu đang có. Dùng chung cho nút Xuất Excel và file bàn giao.
   Giữ nguyên các bảng và mã của V1, điền tiếp phần còn trống, thêm các bảng tính có công thức sống. */
(function (root) {
  const L = root.LOI, VB = '38/2026/TT-BXD';
  const cot = n => { let s = ''; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = (n - 1 - (n - 1) % 26) / 26; } return s; };
  const CS = { d: 'Đúng mã', v: 'Vận dụng', b: 'Báo giá trọn gói', n: 'Vật tư theo thiết kế' };
  const CSV1 = { d: 'Mã có nguồn; chờ điều kiện', v: 'Vận dụng; chờ QS', b: 'Báo giá trọn gói; không có mã', n: 'Vật tư theo thiết kế' };
  const NG = { q: 'Theo quy cách V1', k: 'Theo webapp Bóc khối lượng, chờ duyệt', g: 'Giả định, chờ Hải chốt', s: 'Đã sửa trong webapp' };
  const TT = { mua: 'Giá mua thật', baogia: 'Báo giá', ref: 'Tham khảo, chưa xác nhận', thieu: 'Chưa có giá', xn: 'Đã xác nhận' };
  const F = 'Arial', DAU = 'FF233B50', VANG = 'FFFFF6C8';
  const vien = { style: 'hair', color: { argb: 'FFB8C2CB' } };

  function lap(ExcelJS, D, S) {
    /* D: {CK, HO, DM, CV, v1}; S: {NL, sua, duyet, K, pg, nk, ngay} */
    const wb = new ExcelJS.Workbook(); wb.creator = 'Gia Phú'; wb.calcProperties = { fullCalcOnLoad: true };
    const ctx = { DM: D.DM, NL: S.NL, K: S.K || {} }, HO = Object.fromEntries(D.HO.map(h => [h.id, h])), CV = Object.fromEntries(D.CV.map(c => [c.id, c]));
    const v1 = {}; for (const x of D.v1) if (x.h) v1[x.s] = { ...x, rows: [] }; else v1[x.s].rows.push(x.r);
    const ws = {};
    /* cột: [tên, rộng, kiểu]; kiểu: i nhập, t tiền, n số, p %, '' chữ, x liên kết bảng khác */
    const FMT = { t: '#,##0;(#,##0);-', n: '#,##0.####;-#,##0.####;-', q: '0.######', p: '0.0%', it: '#,##0', in: '0.####', ip: '0.0%', i: '@', c: '0' };
    function bang(ten, tieu, cots, rows, opt = {}) {
      const s = ws[ten] = wb.addWorksheet(ten, { views: [{ state: 'frozen', xSplit: opt.x ?? 2, ySplit: 5, showGridLines: false }] });
      s.getColumn(1).width = 2; s.getCell('B2').value = tieu; s.getCell('B2').font = { name: F, size: 14, bold: true, color: { argb: DAU } };
      if (opt.note) { s.getCell('B3').value = opt.note; s.getCell('B3').font = { name: F, size: 10, italic: true, color: { argb: 'FF5B6770' } }; }
      const h = s.getRow(5); h.height = 30;
      cots.forEach((c, i) => { s.getColumn(i + 2).width = Math.min(c[1] || 12, 60); const e = h.getCell(i + 2); e.value = c[0]; e.font = { name: F, size: 10, bold: true, color: { argb: 'FFFFFFFF' } }; e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAU } }; e.alignment = { vertical: 'middle', wrapText: true }; });
      const ST = cots.map(c => { const k = c[2] || '', nhap = k[0] === 'i'; return { font: { name: F, size: 10, color: { argb: nhap ? 'FF0000FF' : k[0] === 'x' ? 'FF008000' : 'FF000000' } }, ...(nhap ? { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: VANG } } } : {}), ...(FMT[k.replace(/^x/, '')] ? { numFmt: FMT[k.replace(/^x/, '')] } : {}), border: { bottom: vien }, alignment: { vertical: 'top', wrapText: !!c[3] } }; });
      rows.forEach((r, i) => { const o = s.getRow(6 + i); for (let j = 0; j < cots.length; j++) { const e = o.getCell(j + 2), v = r[j]; if (v !== undefined && v !== null && v !== '') e.value = v; e.style = ST[j]; } });
      if (rows.length && !opt.kl) s.autoFilter = { from: { row: 5, column: 2 }, to: { row: 5 + rows.length, column: cots.length + 1 } };
      s.cuoi = 5 + rows.length; return s;
    }
    const V = (ten, them = [], note) => ({ c: v1[ten].h.map((h, i) => [h, v1[ten].w && v1[ten].w[i] || 14]).concat(them), t: v1[ten].t, note });
    const fx = (formula, result) => result === undefined ? { formula } : { formula, result };

    /* ---- xếp thứ tự trước để biết số dòng ---- */
    const maV1 = v1.Dinh_muc.rows.map(r => r[0]), dms = [...maV1, ...Object.keys(D.DM).filter(m => !D.DM[m].mix && !maV1.includes(m)).sort()];
    const rDM = Object.fromEntries(dms.map((m, i) => [m, 6 + i])), mixes = Object.values(D.DM).filter(m => m.mix);
    const nlV1 = v1.Nguon_luc.rows, byR = Object.fromEntries(Object.values(S.NL).map(n => [n.r, n])), nls = [];
    for (const r of nlV1) nls.push({ v: r, n: byR[r[0]] });
    const trongV1 = new Set(nlV1.map(r => r[0]));
    for (const n of Object.values(S.NL).filter(n => !trongV1.has(n.r)).sort((a, b) => String(a.r).localeCompare(String(b.r), 'en', { numeric: true }))) nls.push({ n });
    for (const m of mixes) nls.push({ m });
    const rNL = {}; nls.forEach((x, i) => { const id = x.n ? x.n.id : x.m ? x.m.ma : ''; if (id) rNL[id] = 6 + i; });
    const eNL = 5 + nls.length, eDM = 5 + dms.length, tenNL = id => S.NL[id] ? S.NL[id].ten : D.DM[id] ? D.DM[id].ten : id;
    const ridNL = id => S.NL[id] ? S.NL[id].r || id : 'CP-' + id;

    /* ---- tính sẵn mọi cấu kiện ---- */
    const kq = D.CK.map(ck => ({ ck, h: HO[ck.f] || { ten: ck.ten || '', g: ck.g || '', ts: [] }, r: L.tinh(ck, S.sua && S.sua[ck.id], ctx) }));
    const dung = {}, motMinh = {}; for (const k of kq) { for (const id of new Set(k.r.ct.flatMap(c => c.r.hp.map(h => h.id)))) dung[id] = (dung[id] || 0) + 1; if (k.r.thieu.size === 1) { const t = [...k.r.thieu][0]; motMinh[t] = (motMinh[t] || 0) + 1; } }

    /* ---- hướng dẫn ---- */
    const hd = wb.addWorksheet('Huong_dan', { views: [{ showGridLines: false }] }); ws.Huong_dan = hd;
    hd.getColumn(1).width = 2; hd.getColumn(2).width = 24; hd.getColumn(3).width = 110;
    const HD = [['Thư viện cấu kiện và định mức sử dụng Gia Phú, bản V2', '', 't'], ['Lập ngày ' + S.ngay + '. Dựa trên GP_TA_Master_Library_V1, giữ nguyên type_id, map_id, resource_id.', '', 'i'], ['', ''],
      ['Ô cần nhập', 'Nền vàng, chữ xanh dương. Các ô khác là công thức hoặc dữ liệu tra cứu, không gõ đè.', 'v'],
      ['Nguon_luc, cột Đơn giá', 'Nhập giá mua, giá công, giá ca máy chưa VAT. Dòng để trống là chưa có giá; cấu kiện dùng nó sẽ không ra giá bán.'],
      ['Thong_so, cột Giá trị', 'Kích thước, hàm lượng thép, giả định của từng cấu kiện. Đổi số thì lượng ở Gan_dinh_muc và giá ở Don_gia đổi theo.'],
      ['He_so_gia', 'Quản lý, dự phòng, lợi nhuận, VAT.'], ['Dinh_muc, cột K', 'Hệ số thực tế Gia Phú so với TT38, mặc định 1. Lấy từ bảng Nhat_ky_K khi đã đủ số liệu.'], ['Nhat_ky_K', 'Ghi khối lượng làm được và lượng thực dùng. Ví dụ: 30/12/2026 | Nhà mẫu | AF.32210 | N2 | NC | 12,5 | 26.'], ['', ''],
      ['Cách ra đơn giá', '', 'v'], ['1. Cấu kiện', 'Cau_kien: 500 loại theo type_id của V1.'], ['2. Công tác', 'Lien_ket: mỗi cấu kiện gồm những công tác nào.'], ['3. Định mức và lượng', 'Gan_dinh_muc: mỗi công tác dùng mã định mức nào, bao nhiêu đơn vị cho 1 đơn vị cấu kiện.'], ['4. Hao phí', 'Dinh_muc_su_dung: vật liệu, nhân công, máy cho 1 đơn vị cấu kiện.'], ['5. Giá trực tiếp', 'Don_gia: hao phí nhân đơn giá Nguon_luc, cộng tỷ lệ vật liệu khác và máy khác.'], ['6. Giá bán', 'Giá bán = trực tiếp × (1 + quản lý + dự phòng) × (1 + lợi nhuận), rồi cộng VAT.'], ['', ''],
      ['Mức phù hợp của mã', '', 'v'], ['Đúng mã', 'Bảng TT38 có đúng công tác và quy cách.'], ['Vận dụng', 'Bảng không có quy cách này, lấy mức gần nhất. Cần QS duyệt trước khi dùng.'], ['Vật tư theo thiết kế', 'Vật tư tính riêng, công lắp ở dòng khác.'], ['Báo giá trọn gói', 'TT38 không có mã trực tiếp. Lấy báo giá nhà cung cấp hoặc BOM xưởng.'], ['', ''],
      ['Giới hạn', '', 'v'], ['Đổi mã định mức', 'Đổi trong webapp rồi xuất lại, vì bảng Dinh_muc_su_dung được trải theo mã đang chọn.'], ['TT85/2026', 'Hiệu lực 15/01/2027. Bảng TT85 liệt kê mã trong thư viện cần soát lại.'], ['Đủ giá', 'Nghĩa là mọi ô giá đã có số, kể cả giá tham khảo chưa xác nhận. Xem cột Tình trạng giá ở Nguon_luc.'], ['Phê duyệt', 'Mọi dòng là đề xuất. Chỉ dùng phát hành khi QS đã duyệt.']];
    HD.forEach(([a, b, k], i) => { const x = hd.getCell(2 + i, 2), y = hd.getCell(2 + i, 3); x.value = a; y.value = b; x.font = { name: F, size: k === 't' ? 16 : 10, bold: k === 't' || k === 'v', italic: k === 'i', color: { argb: k === 't' || k === 'v' ? DAU : 'FF000000' } }; y.font = { name: F, size: 10 }; y.alignment = { wrapText: true, vertical: 'top' }; x.alignment = { vertical: 'top' }; });
    hd.getCell('B5').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VANG } }; hd.getCell('B5').font = { name: F, size: 10, bold: true, color: { argb: 'FF0000FF' } };

    /* ---- tổng quan: điền sau khi biết phạm vi ---- */
    const tq = v1.Tong_quan; ws.Tong_quan = null;
    const tqCho = () => {
      const doi = s => typeof s === 'string' && s[0] === '=' ? fx(s.slice(1).replace('Dinh_muc!B6:B43', 'Dinh_muc!B6:B' + eDM).replace('Hao_phi!B6:B189', 'Hao_phi!B6:B' + ws.Hao_phi.cuoi).replace('Cau_kien!B6:B505', 'Cau_kien!B6:B' + ws.Cau_kien.cuoi).replace('Ho_cau_kien!B6:B105', 'Ho_cau_kien!B6:B' + ws.Ho_cau_kien.cuoi)) : s;
      const g = c => `Gan_dinh_muc!${c}6:${c}${ws.Gan_dinh_muc.cuoi}`, dg = c => `Don_gia!${c}6:${c}${ws.Don_gia.cuoi}`;
      const rows = tq.rows.flatMap(r => r[1] === 'Số loại' || r[0] === 'Ngày rà nguồn' ? [[], r.map(doi)] : [r.map(doi)]).concat([[], ['Bổ sung ở V2', 'Số lượng', 'Diễn giải'],
        ['Dòng gán định mức', fx(`COUNTA(${g('C')})`), 'Một liên kết có thể tách nhiều dòng, ví dụ thép D≤10, D≤18, D>18'], ['Dòng đúng mã TT38', fx(`COUNTIF(${g('W')},"${CS.d}")`), CS.d], ['Dòng vận dụng', fx(`COUNTIF(${g('W')},"${CS.v}")`), 'Cần QS duyệt'], ['Dòng vật tư theo thiết kế', fx(`COUNTIF(${g('W')},"${CS.n}")`), 'Công lắp ở dòng khác'], ['Dòng báo giá trọn gói', fx(`COUNTIF(${g('W')},"${CS.b}")`), 'TT38 không có mã trực tiếp'],
        ['Dòng định mức sử dụng', fx(`COUNTA(Dinh_muc_su_dung!B6:B${ws.Dinh_muc_su_dung.cuoi})`), 'Cấu kiện × công tác × nguồn lực'], ['Cấu kiện đã đủ giá', fx(`COUNTIF(${dg('U')},"Đủ giá")`), 'Ra được giá bán'], ['Cấu kiện còn thiếu giá', fx(`COUNTIF(${dg('U')},"Thiếu*")`), 'Xem bảng Thieu_gia'], ['Nguồn lực chưa có giá', fx(`COUNTA(Nguon_luc!H6:H${eNL})-COUNT(Nguon_luc!I6:I${eNL})`), 'Đếm theo mã ngắn']]);
      rows.forEach((r, i) => r.forEach((v, j) => { const e = ws.Tong_quan.getCell(6 + i, 2 + j); if (v != null) e.value = v; const dau = r[1] === 'Số loại' || r[1] === 'Số lượng'; e.font = { name: F, size: 10, bold: dau }; e.border = { bottom: vien }; e.alignment = { horizontal: j === 1 ? 'right' : 'left', vertical: 'top', wrapText: j === 2 }; }));
    };
    bang('Tong_quan', tq.t || 'Tổng quan', [['Chỉ số', 44], ['Số lượng', 14, 'c'], ['Diễn giải', 60]], [], { kl: 1, x: 0 });

    /* ---- danh mục V1 ---- */
    const ckV1 = Object.fromEntries(v1.Cau_kien.rows.map(r => [r[0], r])); let vv = V('Cau_kien');
    bang('Cau_kien', vv.t, vv.c, D.CK.map(ck => { const r = ckV1[ck.id], h = HO[ck.f] || {}, d = S.duyet && S.duyet[ck.id]; const tt = d ? 'Đã duyệt ' + d : 'Chờ QS duyệt'; if (r) return [...r.slice(0, 15), tt]; return [ck.id, ck.f, h.g || ck.g, D.NHOM[h.g || ck.g] || '', h.ten || ck.ten || '', ck.qc, ck.pv || 'Cả hai', h.rule || '', ck.dv, ck.bt || '', '', '', '', 'GP_TYPE_ID=' + ck.id, 'V2.0', tt]; }));
    vv = V('Ho_cau_kien'); const hoV1 = new Set(v1.Ho_cau_kien.rows.map(r => r[0]));
    bang('Ho_cau_kien', vv.t, vv.c, v1.Ho_cau_kien.rows.concat(D.HO.filter(h => !hoV1.has(h.id)).map(h => [h.id, h.g, h.ten, h.rule || '', 'Cả hai'])));
    vv = V('Cong_tac'); bang('Cong_tac', vv.t, vv.c, v1.Cong_tac.rows);
    const theoMap = {}; for (const k of kq) for (const c of k.r.ct) if (c.d.m) (theoMap[c.d.m] ||= []).push(c);
    vv = V('Lien_ket', [['Mã đang dùng', 30], ['Mức phù hợp', 20]]);
    const dvDM = m => { const x = D.DM[m]; return x.dv === 'kg' && x.per === 1000 ? 'tấn' : x.per === 1 ? x.dv : x.per + ' ' + x.dv; }, coSo = m => D.DM[m].dv === 'kg' && D.DM[m].per === 1000 ? 1 : D.DM[m].per;
    bang('Lien_ket', vv.t, vv.c, v1.Lien_ket.rows.map(r => {
      const cs = theoMap[r[0]] || [], o = r.slice(), ma = [...new Set(cs.map(c => L.tach(c.d.o)[0]).filter(m => m[0] !== 'X'))], te = ['b', 'v', 'n', 'd'].find(t => cs.some(c => c.d.cs === t && (t !== 'n' || cs.length === 1))) || 'd';
      if (!o[10] && ma.length) { o[10] = ma.join(' / '); o[11] = CSV1[te]; if (ma.length === 1) { o[12] = dvDM(ma[0]); o[13] = coSo(ma[0]); } } else if (!o[10]) o[11] = CSV1[te];
      return [...o, cs.map(c => c.d.o).join(' + '), CS[te]];
    }));

    /* ---- hệ số giá ---- */
    const pg = S.pg; bang('He_so_gia', 'Hệ số hình thành giá bán', [['Khoản', 34], ['Tỷ lệ', 12, 'ip'], ['Cách tính', 60]], [['Quản lý', pg.ql / 100, 'Trên chi phí trực tiếp'], ['Dự phòng', pg.dp / 100, 'Trên chi phí trực tiếp'], ['Lợi nhuận', pg.ln / 100, 'Trên trực tiếp + quản lý + dự phòng'], ['VAT', pg.vat / 100, 'Trên giá trước thuế']], { kl: 1 });

    /* ---- nguồn lực, cấp phối ---- */
    const cp = []; for (const m of mixes) for (const [a, q] of m.hp) cp.push([m.id || m.ma, m.ten, a, tenNL(a), S.NL[a].dv, q, null, null]);
    cp.forEach((r, i) => { const n = 6 + i; r[6] = fx(`Nguon_luc!$I$${rNL[r[2]]}`); r[7] = fx(`G${n}*H${n}`); });
    vv = V('Nguon_luc', [['Mã ngắn', 12], ['Đơn giá chưa VAT (đ)', 16, 'it'], ['Tình trạng giá', 22], ['Nguồn giá', 34], ['Ngày giá', 12], ['Số cấu kiện dùng', 12, 'c']], 'Nhập giá vào cột Đơn giá. Để trống là chưa có giá.');
    const sNL = bang('Nguon_luc', vv.t, vv.c, nls.map(({ v, n, m }) => {
      const c0 = m ? ['CP-' + m.ma, 'VL', m.ten, 'm³', 'Cấp phối TT38, mã ' + (m.goc || ''), ''] : v ? v.slice(0, 6) : [n.r, n.k, n.ten, n.dv, n.ghi || '', ''];
      while (c0.length < 6) c0.push('');
      if (v && !n) c0[4] = 'Tên chung của V1; giá theo vật tư chính ở Dinh_muc';
      if (m) return [...c0, m.ma, fx(`SUMIFS(Cap_phoi!$I$6:$I$${5 + cp.length},Cap_phoi!$B$6:$B$${5 + cp.length},"${m.ma}")`), 'Tính từ cấp phối', '', '', dung[m.ma]];
      if (!n) return [...c0, '', null, '', '', '', null];
      return [...c0, n.id, n.gia == null || n.gia === '' ? null : +n.gia, TT[n.tt] || n.tt, n.ng || '', n.ngay || '', dung[n.id] || 0];
    }), { note: vv.note });
    nls.forEach((x, i) => { if (!x.n) { const e = sNL.getCell(6 + i, 9); e.style = { ...e.style, font: { name: F, size: 10 }, fill: { type: 'pattern', pattern: 'none' } }; } });
    bang('Cap_phoi', 'Cấp phối vữa và bê tông trộn tại chỗ', [['Mã cấp phối', 14], ['Tên', 40], ['Mã nguồn lực', 14], ['Tên nguồn lực', 30], ['ĐVT', 8], ['Lượng cho 1 m³', 14, 'n'], ['Đơn giá', 14, 'xt'], ['Thành tiền', 14, 't']], cp);

    /* ---- hao phí ---- */
    const hpV1 = {}; for (const r of v1.Hao_phi.rows) (hpV1[r[0]] ||= []).push(r);
    const hp = [], rHP = {}; const them = (ma, i, r, dau) => {
      const m = D.DM[ma], n = 6 + hp.length; let vai, id = '';
      if (i === 'vk' || i === 'mk') vai = 'tỷ lệ'; else { const [a] = m.hp[i]; vai = a === '$' ? 'chính' : 'phụ'; id = a === '$' ? m.mac : a; rHP[ma + '#' + i] = n; }
      const c0 = dau || [ma, id ? ridNL(id) : i === 'vk' ? 'R-002' : 'R-006', id ? (S.NL[id] || { k: 'VL' }).k : i === 'vk' ? 'VL' : 'M', id ? tenNL(id) : i === 'vk' ? 'Vật liệu khác' : 'Máy khác', id ? (S.NL[id] || { dv: 'm³' }).dv : '%', id ? m.hp[i][1] : m[i], id ? 'Theo đơn vị định mức' : i === 'vk' ? 'Trên chi phí vật liệu' : 'Trên chi phí máy', VB, m.pl, m.tr];
      hp.push([...c0, id, vai, id ? fx(`G${n}/${m.per}`) : null, id ? fx(`IF(COUNT(INDEX(Nguon_luc!$I$6:$I$${eNL},MATCH(L${n},Nguon_luc!$H$6:$H$${eNL},0)))=0,"",INDEX(Nguon_luc!$I$6:$I$${eNL},MATCH(L${n},Nguon_luc!$H$6:$H$${eNL},0)))`) : null, id ? fx(`IF(O${n}="",0,N${n}*O${n})`) : null, id ? fx(`IF(O${n}="",1,0)`) : null]);
    };
    const lech = [];
    for (const ma of dms) {
      const m = D.DM[ma], v = hpV1[ma];
      if (!v) { m.hp.forEach((_, i) => them(ma, i)); if (m.vk) them(ma, 'vk'); if (m.mk) them(ma, 'mk'); continue; }
      const con = m.hp.map((_, i) => i);
      for (const r of v) {
        if (r[4] === '%') { const k = r[2] === 'M' ? 'mk' : 'vk'; if (+r[5] !== m[k]) lech.push([ma, r[3], r[5], m[k]]); them(ma, k, 0, r); continue; }
        const j = con.findIndex(i => Math.abs(m.hp[i][1] - r[5]) < 1e-9 && ((S.NL[m.hp[i][0] === '$' ? m.mac : m.hp[i][0]] || { k: 'VL' }).k === r[2]));
        if (j < 0) { lech.push([ma, r[3], r[5], '?']); continue; }
        them(ma, con.splice(j, 1)[0], 0, r);
      }
      for (const i of con) { lech.push([ma, m.hp[i][0], 'V1 thiếu', m.hp[i][1]]); them(ma, i); }
    }
    vv = V('Hao_phi', [['Mã ngắn', 12], ['Vai trò', 10], ['Hao phí / 1 ĐVT gốc', 14, 'q'], ['Đơn giá', 14, 'xt'], ['Thành tiền', 14, 't'], ['Thiếu giá', 9, 'c']]);
    vv.c[5][2] = 'n'; bang('Hao_phi', vv.t, vv.c, hp); const eHP = 5 + hp.length, H = c => `Hao_phi!$${c}$6:$${c}$${eHP}`;

    /* ---- định mức ---- */
    const dmV1 = Object.fromEntries(v1.Dinh_muc.rows.map(r => [r[0], r])), url = { II: v1.Dinh_muc.rows.find(r => r[7] === 'II')[9], III: v1.Dinh_muc.rows.find(r => r[7] === 'III')[9] }, wCua = {};
    for (const k of kq) for (const c of k.r.ct) for (const o of c.d.opt || []) wCua[L.tach(o)[0]] ||= c.d.w;
    vv = V('Dinh_muc', [['ĐVT gốc', 9], ['Vật tư chính mặc định', 14], ['Lượng vật tư chính', 12, 'q'], ['Vật liệu phụ (đ)', 13, 't'], ['Vật liệu khác', 9, 'p'], ['Nhân công (đ)', 13, 't'], ['Máy (đ)', 13, 't'], ['Máy khác', 9, 'p'], ['K vật liệu', 9, 'in'], ['K nhân công', 9, 'in'], ['K máy', 9, 'in'], ['Số nguồn lực phụ thiếu giá', 12, 'c'], ['TT85 cần soát', 40], ['Ghi chú', 50]]);
    bang('Dinh_muc', 'Định mức đã đối chiếu bảng gốc và đơn giá theo 1 đơn vị', vv.c, dms.map(ma => {
      const m = D.DM[ma], n = rDM[ma], K = S.K && S.K[ma] || {}, v = dmV1[ma], ch = m.hp.findIndex(h => h[0] === '$');
      const c0 = v || [ma, wCua[ma] || '', m.ten, '', dvDM(ma), coSo(ma), m.rieng ? 'Nội bộ' : VB, m.rieng ? '' : m.pl, m.tr, m.rieng ? '' : url[m.pl], m.rieng ? 'Định mức riêng của Gia Phú' : 'Đã đối chiếu bảng', 'Chưa phê duyệt áp dụng', '01/07/2026', 'Kiểm tra TT85 từ 15/01/2027'];
      const sum = (c, k) => `SUMIFS(${H(c)},${H('B')},B${n},${H('D')},"${k}",${H('M')},"phụ")`;
      return [...c0, m.dv, m.mac, ch < 0 ? 0 : fx(`Hao_phi!N${rHP[ma + '#' + ch]}`), fx(sum('P', 'VL')), m.vk / 100, fx(sum('P', 'NC')), fx(sum('P', 'M')), m.mk / 100, L.so(K.VL, 1), L.so(K.NC, 1), L.so(K.M, 1), fx(`SUMIFS(${H('Q')},${H('B')},B${n},${H('M')},"phụ")`), m.t85 || '', m.ng || ''];
    }), { note: 'Cột K: 1 là đúng TT38; dưới 1 là Gia Phú dùng ít hơn. Đơn giá tính cho 1 đơn vị gốc, chưa gồm vật tư chính.' });

    /* ---- thông số ---- */
    const ts = [], rTS = {}; for (const k of kq) for (const [ky, gt] of Object.entries(k.r.ts)) { const t = (k.h.ts || []).find(t => t.k === ky) || (k.ck.tsm || []).find(t => t.k === ky) || { ten: ky, dv: '', ng: 's' }; rTS[k.ck.id + '#' + ky] = 6 + ts.length; ts.push([k.ck.id, k.h.ten, k.ck.qc, ky, t.ten, L.so(gt), t.dv, S.sua && S.sua[k.ck.id] && S.sua[k.ck.id].ts && ky in S.sua[k.ck.id].ts ? NG.s : NG[t.ng] || t.ng]); }
    bang('Thong_so', 'Thông số hình học, hàm lượng, giả định', [['type_id', 16], ['Họ cấu kiện', 28], ['Quy cách', 18], ['Ký hiệu', 9], ['Thông số', 34], ['Giá trị', 11, 'in'], ['ĐVT', 9], ['Nguồn', 36]], ts, { note: 'Đổi cột Giá trị, các bảng sau tính lại.' });
    const FX = { max: 'MAX', min: 'MIN', abs: 'ABS', sqrt: 'SQRT' };
    const sang = (q, id) => { /* công thức chữ -> công thức Excel */
      const tk = String(q).match(L.TK) || []; let o = '', mo = []; for (let i = 0; i < tk.length; i++) { const t = tk[i]; if (t === '(') { if (mo.cho) { mo.push(mo.cho); mo.cho = 0; } else mo.push(''); o += '('; } else if (t === ')') { o += (mo.pop() || '') + ')'; } else if (/^[A-Za-z_]/.test(t)) { if (tk[i + 1] === '(') { if (FX[t]) o += FX[t]; else { o += t === 'round' ? 'ROUND' : 'ROUNDUP'; mo.cho = ',0'; } } else o += 'Thong_so!$G$' + rTS[id + '#' + t]; } else o += t; } return o; };

    /* ---- gán định mức và định mức sử dụng ---- */
    const gan = [], sd = []; let rg = 6;
    for (const k of kq) for (const { d, r } of k.r.ct) {
      if (d.bo) continue; const n = rg++, [ma, vt] = L.tach(d.o), m = D.DM[ma], hs = d.hs || {}, chinh = vt || m && m.mac || '';
      const gia = `Nguon_luc!$I$${rNL[chinh]}`, dm = c => `Dinh_muc!$${c}$${rDM[ma]}`, coGia = chinh ? `IF(COUNT(${gia})=0,1,0)` : '0';
      const xong = !r.loi, res = v => xong ? v : 0, TG = ma === 'X.TG' || (S.NL[chinh] && S.NL[chinh].k === 'TG');
      gan.push([d.m || '', k.ck.id, k.h.ten, k.ck.qc, k.ck.dv, (CV[d.w] || { ten: d.w }).ten, ma, m ? m.ten : ma === 'X.TG' ? 'Báo giá trọn gói: ' + tenNL(chinh) : 'Vật tư: ' + tenNL(chinh), m ? m.dv : (S.NL[chinh] || {}).dv, chinh, d.q, r.loi ? 0 : fx(sang(d.q, k.ck.id), r.q), L.so(hs.P, 1), L.so(hs.NC, 1), L.so(hs.M, 1),
        !m ? (TG ? 0 : fx(`M${n}*N(${gia})`, res(r.VL))) : fx(`M${n}*${dm('X')}*(${chinh ? `${dm('R')}*N(${gia})+` : ''}${dm('S')}*N${n})*(1+${dm('T')})`, res(r.VL)), m ? fx(`M${n}*${dm('U')}*${dm('Y')}*O${n}`, r.NC) : 0, m ? fx(`M${n}*${dm('V')}*${dm('Z')}*P${n}*(1+${dm('W')})`, r.M) : 0, TG ? fx(`M${n}*N(${gia})`, r.TG) : 0, fx(`SUM(Q${n}:T${n})`, r.T), fx(m ? `IF(M${n}>0,${coGia}+${dm('AA')},0)` : `IF(M${n}>0,${coGia},0)`), CS[d.cs] || d.cs || '', (d.opt || []).filter(o => o !== d.o).join(', '), d.g || '']);
      const sx = (id, tu, q) => { const nn = 6 + sd.length, x = S.NL[id] || {}; sd.push([k.ck.id, k.h.ten, k.ck.qc, k.ck.dv, (CV[d.w] || { ten: d.w }).ten, d.o, x.r || '', id, x.ten || id, x.k, x.dv, fx(tu, q), fx(`IF(COUNT(Nguon_luc!$I$${rNL[id]})=0,"",Nguon_luc!$I$${rNL[id]})`, x.gia == null || x.gia === '' ? '' : +x.gia), fx(`IF(N${nn}="",0,M${nn}*N${nn})`, q * (+x.gia || 0))]); };
      const mo = (id, tu, q) => { const mx = D.DM[id] && D.DM[id].mix ? D.DM[id] : null; if (!mx) return sx(id, tu, q); mx.hp.forEach(([a, b]) => { const j = cp.findIndex(c => c[0] === mx.ma && c[2] === a); sx(a, `${tu}*Cap_phoi!$G$${6 + j}`, q * b); }); };
      if (!m) mo(chinh, `Gan_dinh_muc!$M$${n}`, r.q);
      else m.hp.forEach(([a, q0], i) => { const id = a === '$' ? chinh : a, kk = (S.NL[id] || { k: 'VL' }).k, K = S.K && S.K[ma] || {}, c = kk === 'NC' ? ['Y', 'O', 'NC'] : kk === 'M' ? ['Z', 'P', 'M'] : ['X', 'N', 'P'], h = a === '$' ? '' : `*Gan_dinh_muc!$${c[1]}$${n}`; mo(id, `Gan_dinh_muc!$M$${n}*Hao_phi!$N$${rHP[ma + '#' + i]}*Dinh_muc!$${c[0]}$${rDM[ma]}${h}`, r.q * q0 / m.per * L.so(K[kk], 1) * (a === '$' ? 1 : L.so(hs[c[2]], 1))); });
    }
    bang('Gan_dinh_muc', 'Gán định mức cho 1 đơn vị cấu kiện', [['map_id', 11], ['type_id', 16], ['Họ cấu kiện', 26], ['Quy cách', 16], ['ĐVT cấu kiện', 9], ['Công tác', 28], ['Mã định mức', 13], ['Tên định mức', 44], ['ĐVT ĐM', 8], ['Vật tư chính', 12], ['Công thức lượng', 28], ['Lượng / 1 ĐVT cấu kiện', 13, 'xn'], ['Hệ số vật liệu phụ', 9, 'n'], ['Hệ số NC', 8, 'n'], ['Hệ số máy', 8, 'n'], ['Vật liệu', 13, 'xt'], ['Nhân công', 13, 'xt'], ['Máy', 12, 'xt'], ['Trọn gói', 13, 'xt'], ['Cộng', 14, 't'], ['Số nguồn lực thiếu giá', 10, 'c'], ['Mức phù hợp', 18], ['Mã thay thế', 30], ['Ghi chú', 60]], gan, { x: 3 });
    bang('Dinh_muc_su_dung', 'Định mức sử dụng: hao phí cho 1 đơn vị cấu kiện', [['type_id', 16], ['Họ cấu kiện', 26], ['Quy cách', 16], ['ĐVT cấu kiện', 9], ['Công tác', 28], ['Mã định mức', 18], ['resource_id', 11], ['Mã ngắn', 11], ['Nguồn lực', 36], ['Loại', 6], ['ĐVT', 7], ['Định mức sử dụng', 14, 'xn'], ['Đơn giá', 13, 'xt'], ['Thành tiền', 13, 't']], sd, { x: 2, note: 'Tỷ lệ vật liệu khác, máy khác tính theo tiền nên không có dòng ở đây; xem Gan_dinh_muc.' });

    /* ---- đơn giá ---- */
    const eG = 5 + gan.length, G = c => `Gan_dinh_muc!$${c}$6:$${c}$${eG}`;
    bang('Don_gia', 'Đơn giá cấu kiện cho 1 đơn vị (đồng)', [['type_id', 16], ['Nhóm', 20], ['Họ cấu kiện', 28], ['Quy cách', 18], ['ĐVT', 7], ['Vật liệu', 13, 'xt'], ['Nhân công', 13, 'xt'], ['Máy', 12, 'xt'], ['Trọn gói', 13, 'xt'], ['Trực tiếp', 14, 't'], ['Quản lý', 12, 'xt'], ['Dự phòng', 12, 'xt'], ['Giá thành đầy đủ', 14, 't'], ['Lợi nhuận', 13, 'xt'], ['Giá bán trước thuế', 15, 't'], ['VAT', 12, 'xt'], ['Giá bán sau thuế', 15, 't'], ['Số nguồn lực thiếu giá', 10, 'xc'], ['Phê duyệt', 18], ['Tình trạng', 16]].slice(0, 20), kq.map((k, i) => {
      const n = 6 + i, r = k.r, b = L.ban(r.T, pg), du = r.du, x = (f, v) => fx(`IF(S${n}>0,"",${f})`, du ? v : ''), s = c => `SUMIFS(${G(c)},${G('C')},B${n})`, d = S.duyet && S.duyet[k.ck.id];
      return [k.ck.id, D.NHOM[k.h.g] || k.h.g, k.h.ten, k.ck.qc, k.ck.dv, fx(s('Q'), r.VL), fx(s('R'), r.NC), fx(s('S'), r.M), fx(s('T'), r.TG), fx(`SUM(G${n}:J${n})`, r.T), x(`K${n}*He_so_gia!$C$6`, b.ql), x(`K${n}*He_so_gia!$C$7`, b.dp), x(`SUM(K${n}:M${n})`, b.von), x(`N${n}*He_so_gia!$C$8`, b.ln), x(`N${n}+O${n}`, b.truoc), x(`P${n}*He_so_gia!$C$9`, b.vat), x(`P${n}+Q${n}`, b.sau), fx(s('V')), d ? 'Đã duyệt ' + d : 'Chờ duyệt', fx(`IF(S${n}>0,"Thiếu "&S${n}&" giá",IF(K${n}>0,"Đủ giá","Chưa có lượng"))`, du ? 'Đủ giá' : 'Thiếu')];
    }), { x: 5, note: 'Cấu kiện còn thiếu giá chỉ hiện phần trực tiếp đã có, không ra giá bán.' });

    /* ---- thiếu giá, nhật ký K, TT85 ---- */
    const tg = {}; for (const k of kq) for (const t of k.r.thieu) (tg[t] ||= []).push(k.ck.id);
    bang('Thieu_gia', 'Nguồn lực chưa có giá, xếp theo số cấu kiện đang chờ', [['resource_id', 12], ['Mã ngắn', 12], ['Nguồn lực', 44], ['Loại', 7], ['ĐVT', 9], ['Số cấu kiện đang chờ', 14, 'c'], ['Cấu kiện chỉ còn thiếu giá này', 16, 'c'], ['Ví dụ type_id', 50]], Object.entries(tg).sort((a, b) => b[1].length - a[1].length || (motMinh[b[0]] || 0) - (motMinh[a[0]] || 0)).map(([id, c]) => [(S.NL[id] || {}).r, id, tenNL(id), (S.NL[id] || {}).k, (S.NL[id] || {}).dv, c.length, motMinh[id] || 0, c.slice(0, 3).join(', ')]), { note: 'Danh sách tại lúc xuất file. Nhập giá ở bảng Nguon_luc.' });
    const nk = (S.nk || []).map(x => [x.ngay || '', x.da || '', x.ma, x.nl, x.k, +x.kl, +x.tt]); while (nk.length < 40 || nk.length < (S.nk || []).length + 20) nk.push(['', '', '', '', '', null, null]); const eK = 5 + nk.length;
    bang('Nhat_ky_K', 'Nhật ký thực tế và hệ số K Gia Phú', [['Ngày', 12, 'i'], ['Công trình', 26, 'i'], ['Mã định mức', 14, 'i'], ['Mã nguồn lực', 13, 'i'], ['Loại VL/NC/M', 11, 'i'], ['Khối lượng làm được', 14, 'in'], ['Lượng thực dùng', 14, 'in'], ['Lượng theo TT38', 14, 'xn'], ['K của dòng', 10, 'n'], ['K gộp theo mã và loại', 14, 'n']], nk.map((r, i) => { const n = 6 + i; return [...r, fx(`IF(OR(D${n}="",G${n}=""),"",G${n}*SUMIFS(${H('N')},${H('B')},D${n},${H('L')},E${n}))`), fx(`IF(I${n}="","",IF(I${n}=0,"",H${n}/I${n}))`), fx(`IF(J${n}="","",SUMIFS($H$6:$H$${eK},$D$6:$D$${eK},D${n},$F$6:$F$${eK},F${n})/SUMIFS($I$6:$I$${eK},$D$6:$D$${eK},D${n},$F$6:$F$${eK},F${n}))`)]; }), { note: 'K = thực dùng ÷ theo TT38. Đủ ít nhất 3 lần ghi rồi mới đưa K vào bảng Dinh_muc.' });
    const t85 = []; for (const m of Object.values(D.DM)) if (m.t85) { const c = kq.filter(k => k.r.ct.some(x => { const [a, b] = L.tach(x.d.o); const mm = D.DM[a]; return a === m.ma || (m.mix && (b === m.ma || mm && ((!b && mm.mac === m.ma) || mm.hp.some(h => h[0] === m.ma)))); })); t85.push([m.ma, m.ten, m.t85, c.length, c.slice(0, 3).map(k => k.ck.id).join(', ')]); }
    bang('TT85', 'Mã trong thư viện chịu ảnh hưởng của TT85/2026/TT-BXD (hiệu lực 15/01/2027)', [['Mã', 14], ['Tên', 50], ['Nội dung sửa', 60, '', 1], ['Số cấu kiện đang dùng', 14, 'c'], ['Ví dụ type_id', 50]], t85, { note: 'Các phần khác của TT85 (AG.52100, AL.19300, AF.88410, AC.12400, AC.43200, AD.326–344) không có trong thư viện.' });

    /* ---- QTO và phần còn lại của V1 ---- */
    const Q = v1.QTO, SUA = s => s.replace(/Dinh_muc!\$G\$6:\$G\$43/g, `Dinh_muc!$G$6:$G$${eDM}`).replace(/Dinh_muc!\$B\$6:\$B\$43/g, `Dinh_muc!$B$6:$B$${eDM}`), lk = Object.fromEntries(v1.Lien_ket.rows.map(r => [r[0], r]));
    vv = V('QTO'); const cq = vv.c.map((c, i) => [c[0], c[1], [8, 9, 10, 11, 12, 13, 14].includes(i) ? 'in' : i === 16 ? 'i' : [15, 19].includes(i) ? 'n' : '']);
    const DEM = new Set(['cái', 'bộ', 'hộp', 'máy', 'bể', 'tủ', 'thiết bị', 'đầu', 'nút', 'chuông', 'cấu kiện']);
    bang('QTO', vv.t, cq, Q.rows.map((r, i) => {
      const n = 6 + i, o = r.map(c => c && typeof c === 'object' ? fx(SUA(Q.mau[c.f]).slice(1).replace(/(?<![$\w])([A-Z])#/g, '$1' + n)) : c), l = lk[r[3]], cs = theoMap[r[3]] || [];
      if (!o[16] && l && cs.length === 1) { const ma = L.tach(cs[0].d.o)[0], m = D.DM[ma]; if (m && (l[6] === 'tấn' ? m.dv === 'kg' : l[6] === m.dv || DEM.has(l[6]) && DEM.has(m.dv))) o[16] = ma; } return o;
    }), { x: 7 });
    for (const t of ['Tich_hop', 'Nguon']) { vv = V(t); bang(t, vv.t, vv.c, v1[t].rows); }
    const sh = v1['START.HERE']; bang('START.HERE', 'Hướng dẫn gốc của V1', sh.h.map((h, i) => [h, [8, 26, 20, 90][i], '', 1]), sh.rows, { kl: 1, x: 0 });
    tqCho(); for (const s of wb.worksheets) { s.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }; }
    return { wb, lech, dem: { gan: gan.length, sd: sd.length, hp: hp.length, dm: dms.length, nl: nls.length, ts: ts.length, du: kq.filter(k => k.r.du).length }, kq };
  }
  root.XUAT = { lap };
})(typeof window === 'undefined' ? globalThis : window);
