/* ThanPos - modulos extendidos: factura Bs, editor, reporte contable, super admin, Excel. */
(function () {
  var TP = window.ThanPos;
  if (!TP) return;
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var moneyBs = function (n) { return 'Bs ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var moneyUsd = function (n) { return '$ ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  function inf() {
    var s = TP.getSettings();
    s.invoice = s.invoice || {};
    return {
      razon: s.invoice.razon || s.razonSocial || 'Bodega',
      rif: s.invoice.rif != null ? s.invoice.rif : (s.rif || ''),
      dir: s.invoice.dir != null ? s.invoice.dir : (s.direccion || ''),
      pie: s.invoice.pie || 'Gracias por su compra',
      papel: s.invoice.papel || s.papel || '58mm',
      campos: s.invoice.campos || { rif: true, direccion: true, cajero: true, cliente: false, fiscal: true, desglose: true, cambio: true },
      colors: s.invoice.colors || { accent: '#4d7cff' }
    };
  }

  // ---------------- Factura impresa SOLO en Bs ----------------
  function facturaBsHTML(v) {
    var i = inf();
    var tasa = Number(v.tasa || 1) || 1;
    var b = function (usd) { return Math.round((Number(usd || 0) * tasa + Number.EPSILON) * 100) / 100; };
    var items = (v.items || []).map(function (it) {
      var tipo = it.tipoFiscal || (it.ivaAplica === false ? 'E' : 'G');
      return '<tr><td>' + esc(it.nombre) + ' <b>(' + tipo + ')</b></td><td class="num">' + esc(it.qty) + ' ' + esc(it.unidad || 'un') + '</td><td class="num">' + moneyBs(b(it.totalUsd)) + '</td></tr>';
    }).join('');
    var sub = b(v.subtotalUsd), exento = b(v.exentoUsd || 0), base = b(v.baseUsd != null ? v.baseUsd : (v.subtotalUsd - (v.exentoUsd || 0)));
    var iva = b(v.ivaUsd), total = b(v.totalUsd), cambio = b(v.vueltoUsd || v.cambioUsd || 0);
    var c = i.campos;
    return '<div class="receipt receipt--bs">' +
      '<div class="receipt__head"><b>' + esc(i.razon) + '</b>' +
      (c.rif && i.rif ? '<div>RIF: ' + esc(i.rif) + '</div>' : '') +
      (c.direccion && i.dir ? '<div>' + esc(i.dir) + '</div>' : '') +
      '<div>CAJA / POS - FACTURA</div><div><b>' + esc(v.factura) + '</b></div>' +
      '<div>' + esc(new Date(v.fecha).toLocaleString('es-VE')) + '</div>' +
      (c.cajero && v.usuarioNombre ? '<div>Cajero: ' + esc(v.usuarioNombre) + '</div>' : '') +
      (c.cliente && v.clienteNombre ? '<div>Cliente: ' + esc(v.clienteNombre) + '</div>' : '') +
      '</div>' +
      '<table><thead><tr><th>Descripción</th><th>Cant</th><th>Bs</th></tr></thead><tbody>' + items + '</tbody></table>' +
      '<div class="receipt__tot">' +
      '<div>SUBTTL <span>' + moneyBs(sub) + '</span></div>' +
      (c.desglose ? '<div>EXENTO (E) <span>' + moneyBs(exento) + '</span></div>' +
        '<div>BI G16,00% <span>' + moneyBs(base) + '</span></div>' +
        '<div>IVA G16,00% <span>' + moneyBs(iva) + '</span></div>' : '') +
      '<div><b>TOTAL <span>' + moneyBs(total) + '</span></b></div>' +
      (c.cambio && cambio > 0 ? '<div>CAMBIO <span>' + moneyBs(cambio) + '</span></div>' : '') +
      '</div>' +
      '<div class="receipt__foot">' + esc(i.pie) + '<br>No es factura fiscal SENIAT. Comprobante interno.</div>' +
      '</div>';
  }
  TP.facturaBsHTML = facturaBsHTML;

  function printFactura(v) {
    var i = inf();
    var ancho = i.papel === '80mm' ? '72mm' : i.papel === 'hoja' ? '180mm' : '48mm';
    var w = window.open('', '_blank', 'width=420,height=900');
    if (!w) { TP.toast && TP.toast('Permite ventanas emergentes para imprimir'); return; }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Factura ' + esc(v.factura) + '</title><style>' +
      '@page{margin:0;size:auto}html,body{margin:0;padding:0;background:#fff;color:#000}' +
      'body{width:' + ancho + ';padding:1mm 2mm;font:700 11px/1.35 "Courier New",monospace;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '*{color:#000!important;background:transparent!important;opacity:1!important}' +
      '.receipt__head{text-align:center;border-bottom:2px solid #000;padding-bottom:4px;margin-bottom:4px}' +
      '.receipt__head b{font-size:14px}table{width:100%;border-collapse:collapse;margin:4px 0}th,td{text-align:left;font-weight:700;padding:1px 0}th:last-child,td:last-child{text-align:right}' +
      '.receipt__tot{border-top:2px solid #000;padding-top:4px}.receipt__tot>div{display:flex;justify-content:space-between}' +
      '.receipt__foot{text-align:center;margin-top:6px;font-size:9px}' +
      '</style></head><body>' + facturaBsHTML(v) + '<script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }
  TP.printFactura = printFactura;

  // ---------------- Editor visual de factura ----------------
  function viewFactura() {
    var i = inf();
    var s = TP.getSettings();
    var f = function (k) { return i.campos[k] ? ' checked' : ''; };
    var previa = TP.lastSale();
    var form = '<div class="grid grid--2"><section class="card"><div class="card__head"><div class="card__title">Encabezado y textos</div></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label>Razón social</label><input id="fv-razon" value="' + esc(i.razon) + '"></div>' +
      '<div class="field"><label>RIF</label><input id="fv-rif" value="' + esc(i.rif) + '"></div>' +
      '<div class="field"><label>Dirección</label><input id="fv-dir" value="' + esc(i.dir) + '"></div>' +
      '<div class="field"><label>Pie de página</label><input id="fv-pie" value="' + esc(i.pie) + '"></div>' +
      '<div class="field"><label>Formato de papel</label><select id="fv-papel">' +
      ['58mm', '80mm', 'hoja'].map(function (p) { return '<option' + (i.papel === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Color de acento</label><input id="fv-color" type="color" value="' + esc(i.colors.accent || '#4d7cff') + '"></div>' +
      '</div><div style="height:12px"></div><div class="card__title">Campos visibles</div><div class="row" style="flex-wrap:wrap;gap:12px;margin-top:8px">' +
      [['rif', 'RIF'], ['direccion', 'Dirección'], ['cajero', 'Cajero'], ['cliente', 'Cliente'], ['fiscal', '(G)/(E)'], ['desglose', 'Desglose'], ['cambio', 'Cambio']]
        .map(function (x) { return '<label class="check"><input type="checkbox" id="fv-c-' + x[0] + '"' + f(x[0]) + '> ' + x[1] + '</label>'; }).join('') +
      '</div><div style="height:16px"></div><button class="btn btn--primary btn--block" id="fv-save">Guardar diseño de factura</button></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Vista previa</div></div>' +
      (previa ? '<div id="fv-preview">' + facturaBsHTML(previa) + '</div>' : '<div class="empty">Haz una venta para ver la vista previa con datos reales.</div>') +
      '</section></div>';
    setTimeout(function () {
      var save = document.getElementById('fv-save');
      if (save) save.onclick = function () {
        var s2 = TP.getSettings();
        s2.invoice = s2.invoice || {};
        s2.invoice.razon = document.getElementById('fv-razon').value;
        s2.invoice.rif = document.getElementById('fv-rif').value;
        s2.invoice.dir = document.getElementById('fv-dir').value;
        s2.invoice.pie = document.getElementById('fv-pie').value;
        s2.invoice.papel = document.getElementById('fv-papel').value;
        s2.invoice.colors = { accent: document.getElementById('fv-color').value };
        s2.invoice.campos = {};
        ['rif', 'direccion', 'cajero', 'cliente', 'fiscal', 'desglose', 'cambio'].forEach(function (k) {
          var el = document.getElementById('fv-c-' + k); s2.invoice.campos[k] = !!(el && el.checked);
        });
        TP.commit();
        if (TP.cloud && TP.cloud.saveInvoiceSettings) TP.cloud.saveInvoiceSettings(s2).catch(function () {});
        TP.toast && TP.toast('Diseño de factura guardado');
      };
    }, 0);
    return '<div class="head"><h1>Editor de factura</h1><p>Configura cómo se imprime el comprobante en Bs. Válido para 58 mm, 80 mm y hoja.</p></div>' + form;
  }

  // ---------------- Reporte contable ----------------
  function viewContable() {
    var s = TP.getSettings();
    var tasa = Number(s.tasa && (s.tasa.modo === 'manual' ? s.tasa.manual : s.tasa.oficial) || 1);
    var ventas = TP.sales().filter(function (v) { return v.estado !== 'Anulada'; });
    var sum = function (k) { return Math.round((ventas.reduce(function (a, v) { return a + Number(v[k] || 0); }, 0) + Number.EPSILON) * 100) / 100; };
    var sub = sum('subtotalUsd'), exento = sum('exentoUsd'), base = sum('baseUsd'), iva = sum('ivaUsd'), total = sum('totalUsd');
    var met = {};
    ventas.forEach(function (v) { (v.pagos || []).forEach(function (p) { var k = p.label || p.id; met[k] = (met[k] || 0) + Number(p.monto || 0); }); });
    var metRows = Object.keys(met).map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="num">' + moneyUsd(met[k]) + '</td></tr>'; }).join('');
    var corRows = ventas.slice(-30).reverse().map(function (v) {
      return '<tr><td>' + esc(v.factura) + '</td><td>' + esc(new Date(v.fecha).toLocaleString('es-VE')) + '</td><td class="num">' + moneyUsd(v.totalUsd) + '</td><td class="num">' + moneyBs(v.totalUsd * tasa) + '</td></tr>';
    }).join('');
    return '<div class="head"><h1>Reporte contable</h1><p>Desglose exacto para entregar a la contable. Montos en USD y su equivalente en Bs según tasa vigente; cada venta conserva su tasa histórica.</p></div>' +
      '<section class="card"><div class="card__head"><div class="card__title">Resumen del periodo (' + ventas.length + ' facturas)</div></div>' +
      '<table><tbody>' +
      '<tr><td>Subtotal</td><td class="num">' + moneyUsd(sub) + '</td><td class="num">' + moneyBs(sub * tasa) + '</td></tr>' +
      '<tr><td>Total Exento (E)</td><td class="num">' + moneyUsd(exento) + '</td><td class="num">' + moneyBs(exento * tasa) + '</td></tr>' +
      '<tr><td>Base Imponible Gravada (G) 16%</td><td class="num">' + moneyUsd(base) + '</td><td class="num">' + moneyBs(base * tasa) + '</td></tr>' +
      '<tr><td>IVA 16% (G)</td><td class="num">' + moneyUsd(iva) + '</td><td class="num">' + moneyBs(iva * tasa) + '</td></tr>' +
      '<tr><td><b>Total General</b></td><td class="num"><b>' + moneyUsd(total) + '</b></td><td class="num"><b>' + moneyBs(total * tasa) + '</b></td></tr>' +
      '</tbody></table></section>' +
      '<div class="grid grid--2" style="margin-top:18px"><section class="card"><div class="card__head"><div class="card__title">Desglose por método de pago</div></div><table><tbody>' + (metRows || '<tr><td colspan="2">Sin pagos</td></tr>') + '</tbody></table></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Correlativos</div></div><div class="tablewrap"><table><thead><tr><th>Factura</th><th>Fecha</th><th>USD</th><th>Bs</th></tr></thead><tbody>' + (corRows || '<tr><td colspan="4">Sin facturas</td></tr>') + '</tbody></table></div></section></div>' +
      '<div class="row" style="margin-top:16px;gap:10px;flex-wrap:wrap"><button class="btn btn--primary" id="ct-xlsx">Exportar Excel ejecutivo</button>' +
      '<button class="btn" id="ct-share">Compartir por WhatsApp</button></div>';
  }

  // ---------------- Super Admin ----------------
  var saUser = null;
  function viewSuperAdmin() {
    if (!TP.cloud || !TP.cloud.isReady()) {
      return '<div class="head"><h1>Super Admin</h1><p>Acceso exclusivo del administrador del sistema.</p></div>' +
        '<section class="card"><div class="card__title">Iniciar sesión</div>' +
        '<div class="field__hint">Usa el correo del Super Admin y la contraseña de tu cuenta de Supabase. Si nunca la creaste, primero abre Supabase → Authentication → Users y asigna una contraseña a abarrios.sincronatech@gmail.com.</div>' +
        '<div class="form-grid" style="margin-top:14px"><div class="field"><label>Correo</label><input id="sa-email" type="email" value="abarrios.sincronatech@gmail.com"></div>' +
        '<div class="field"><label>Contraseña</label><input id="sa-pass" type="password" placeholder="Contraseña de Supabase"></div></div>' +
        '<div style="height:14px"></div><button class="btn btn--primary" id="sa-login">Entrar al panel</button></section>';
    }
    if (!saUser) {
      TP.cloud.isSuperAdmin().then(function (ok) {
        if (ok) { TP.cloud.currentUser().then(function (u) { saUser = u; if (TP.nav) TP.nav('superadmin'); }); }
        else { saUser = null; }
      }).catch(function(){});
      return '<div class="head"><h1>Super Admin</h1><p>Verificando permisos…</p></div><div class="empty">Validando cuenta…</div>';
    }
    setTimeout(function(){ loadSuper(); }, 0);
    return '<div class="head"><h1>Super Admin</h1><p>Monitor de negocios y dispositivos en tiempo real. Sesión: ' + esc(saUser.email) + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="sa-refresh">Actualizar</button><button class="btn btn--bad" id="sa-logout">Salir</button></div></div>' +
      '<div id="sa-body"><div class="empty">Cargando…</div></div>';
  }

  TP.addNav('CONFIGURACIÓN', 'factura', 'print', 'Editor de factura');
  TP.addNav('REPORTES', 'contable', 'chart', 'Reporte contable');
  TP.addNav('CONFIGURACIÓN', 'superadmin', 'shield', 'Super Admin');
  TP.addView('factura', viewFactura);
  TP.addView('contable', viewContable);
  TP.addView('superadmin', viewSuperAdmin);

  // ---------------- Excel ejecutivo + WhatsApp ----------------
  async function buildExcel() {
    if (!window.ExcelJS) { TP.toast && TP.toast('Falta vendor/exceljs.min.js'); return null; }
    var wb = new ExcelJS.Workbook();
    wb.creator = 'ThanPos';
    var s = TP.getSettings(), i = inf();
    var ventas = TP.sales().filter(function (v) { return v.estado !== 'Anulada'; });
    var tasa = Number(s.tasa && (s.tasa.modo === 'manual' ? s.tasa.manual : s.tasa.oficial) || 1);
    var sum = function (k) { return Math.round((ventas.reduce(function (a, v) { return a + Number(v[k] || 0); }, 0) + Number.EPSILON) * 100) / 100; };
    var sub = sum('subtotalUsd'), ex = sum('exentoUsd'), base = sum('baseUsd'), iva = sum('ivaUsd'), tot = sum('totalUsd');
    var accent = (i.colors.accent || '4d7cff').replace('#', '').toUpperCase();
    var fmt = 'Bs #,##0.00';

    var res = wb.addWorksheet('Resumen Ejecutivo', { views: [{ showGridLines: false }] });
    res.mergeCells('A1:D1');
    res.getCell('A1').value = i.razon + ' - Resumen ejecutivo';
    res.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
    res.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + accent } };
    res.getCell('A2').value = 'Generado: ' + new Date().toLocaleString('es-VE');
    var kpis = [['Facturas', ventas.length, '0'], ['Subtotal USD', sub, '"$"#,##0.00'], ['IVA 16% USD', iva, '"$"#,##0.00'], ['Total Bs', tot * tasa, fmt]];
    kpis.forEach(function (k, idx) {
      var r = 4 + idx;
      res.getCell('A' + r).value = k[0];
      res.getCell('B' + r).value = k[1];
      res.getCell('B' + r).numFmt = k[2];
      res.getCell('A' + r).font = { bold: true };
    });
    res.getColumn('A').width = 26; res.getColumn('B').width = 22;
    try {
      var ch = wb.addChart();
      ch.type = 'bar';
      ch.title = 'Totales por día';
      var byDay = {};
      ventas.forEach(function (v) { var d = new Date(v.fecha).toISOString().slice(0, 10); byDay[d] = (byDay[d] || 0) + Number(v.totalUsd || 0); });
      var ds = wb.addWorksheet('DatosGrafico', { state: 'hidden' });
      ds.getCell('A1').value = 'Día'; ds.getCell('B1').value = 'Total USD';
      Object.keys(byDay).forEach(function (d, idx) { ds.getCell('A' + (idx + 2)).value = d; ds.getCell('B' + (idx + 2)).value = byDay[d]; });
      ch.addData(ds.getRow(1), ds.getRows(2, Math.max(1, Object.keys(byDay).length)));
      ch.setCategories(ds.getColumn(1));
      res.addChart(ch, 'D3');
    } catch (e) {}

    var lib = wb.addWorksheet('Libro de Ventas Fiscal');
    lib.columns = [{ header: 'Factura', width: 14 }, { header: 'Fecha', width: 22 }, { header: 'Subtotal Bs', width: 16 }, { header: 'Exento (E) Bs', width: 16 }, { header: 'Base G16 Bs', width: 16 }, { header: 'IVA G16 Bs', width: 16 }, { header: 'Total Bs', width: 16 }];
    ventas.forEach(function (v) {
      lib.addRow([v.factura, new Date(v.fecha).toLocaleString('es-VE'), v.subtotalUsd * tasa, (v.exentoUsd || 0) * tasa, (v.baseUsd || 0) * tasa, v.ivaUsd * tasa, v.totalUsd * tasa]);
    });
    var last = lib.rowCount + 1;
    lib.getCell('A' + last).value = 'TOTALES';
    ['C', 'D', 'E', 'F', 'G'].forEach(function (col) { lib.getCell(col + last).value = { formula: '=SUM(' + col + '2:' + col + (last - 1) + ')' }; lib.getCell(col + last).numFmt = fmt; });
    lib.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    lib.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + accent } };

    var top = wb.addWorksheet('Top Productos');
    var cnt = {};
    ventas.forEach(function (v) { (v.items || []).forEach(function (it) { cnt[it.nombre] = (cnt[it.nombre] || 0) + Number(it.qty || 0); }); });
    top.columns = [{ header: 'Producto', width: 34 }, { header: 'Unidades', width: 14 }];
    Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 20).forEach(function (k) { top.addRow([k, cnt[k]]); });

    var buf = await wb.xlsx.writeBuffer();
    return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  TP.buildExcel = buildExcel;
  async function shareExcel() {
    var blob = await buildExcel(); if (!blob) return;
    var name = (inf().razon || 'ThanPos').replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/g, '_') + '-reporte.xlsx';
    var file = new File([blob], name, { type: blob.type });
    var texto = 'Hola 👋, te paso el reporte contable de ' + inf().razon + '.\nTotal general: ' + moneyBs(sumTotal() * tasaActual()) + '. ¡Gracias!';
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ title: 'Reporte ThanPos', text: texto, files: [file] }); return; } catch (e) {}
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
  }
  function sumTotal() { return TP.sales().filter(function (v) { return v.estado !== 'Anulada'; }).reduce(function (a, v) { return a + Number(v.totalUsd || 0); }, 0); }
  function tasaActual() { var s = TP.getSettings(); return Number(s.tasa && (s.tasa.modo === 'manual' ? s.tasa.manual : s.tasa.oficial) || 1); }
  TP.shareExcel = shareExcel;

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[id]');
    if (!el) return;
    if (el.id === 'ct-xlsx') { buildExcel().then(function (b) { if (!b) return; var u = URL.createObjectURL(b); var a = document.createElement('a'); a.href = u; a.download = 'ThanPos-reporte.xlsx'; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); }); }
    if (el.id === 'ct-share') { shareExcel(); }
    if (el.id === 'sa-refresh') { loadSuper(); }
    if (el.id === 'sa-login') {
      var em = (document.getElementById('sa-email') || {}).value || '';
      var pw = (document.getElementById('sa-pass') || {}).value || '';
      TP.cloud.signIn(em, pw).then(function () {
        return TP.cloud.isSuperAdmin();
      }).then(function (ok) {
        if (!ok) { TP.toast && TP.toast('Esta cuenta no es Super Admin'); return TP.cloud.signOutUser(); }
        return TP.cloud.currentUser().then(function (u) { saUser = u; TP.nav('superadmin'); });
      }).catch(function (err) { TP.toast && TP.toast('Error: ' + err.message); });
    }
    if (el.id === 'sa-logout') {
      TP.cloud.signOutUser().then(function () { saUser = null; TP.nav('superadmin'); });
    }
    if (el.id === 'sa-change-pass') {
      var card = document.getElementById('sa-pass-card');
      if (card) card.style.display = card.style.display === 'none' ? 'block' : 'none';
    }
    if (el.id === 'sa-cancel-pass') {
      var card2 = document.getElementById('sa-pass-card');
      if (card2) card2.style.display = 'none';
    }
    if (el.id === 'sa-save-pass') {
      var p1 = ((document.getElementById('sa-new-pass') || {}).value || '').trim();
      var p2 = ((document.getElementById('sa-new-pass2') || {}).value || '').trim();
      if (!p1 || p1.length < 6) { TP.toast && TP.toast('La contraseña debe tener mínimo 6 caracteres.'); return; }
      if (p1 !== p2) { TP.toast && TP.toast('Las contraseñas no coinciden.'); return; }
      TP.cloud.updatePassword(p1).then(function () {
        TP.toast && TP.toast('Contraseña actualizada.');
        var c = document.getElementById('sa-pass-card'); if (c) c.style.display = 'none';
        var i1=document.getElementById('sa-new-pass'); if(i1) i1.value='';
        var i2=document.getElementById('sa-new-pass2'); if(i2) i2.value='';
      }).catch(function (err) { TP.toast && TP.toast('Error: ' + (err.message || err)); });
    }
  });

  async function loadSuper() {
    if (!TP.cloud || !TP.cloud.isReady()) return;
    var body = document.getElementById('sa-body'); if (!body) return;
    try {
      var [tenants, devices] = await Promise.all([TP.cloud.listTenants(), TP.cloud.listDevices()]);
      var tm = {};
      tenants.forEach(function (t) { tm[t.id] = t.nombre; });
      body.innerHTML = '<section class="card" style="margin-bottom:18px"><div class="card__head"><div class="card__title">Crear cuenta de negocio</div></div>' +
        '<div class="form-grid"><div class="field"><label>Nombre del negocio</label><input id="sa-new-name" placeholder="Ej: Bodega La Esquina"></div>' +
        '<div class="field"><label>RIF (opcional)</label><input id="sa-new-rif" placeholder="J-12345678-9"></div>' +
        '<div class="field"><label>Plan</label><select id="sa-new-plan"><option value="basico">Básico</option><option value="pro">Pro</option></select></div>' +
        '<div class="field"><label>Límite equipos</label><input id="sa-new-limit" type="number" min="1" value="3"></div></div>' +
        '<div style="height:12px"></div><button class="btn btn--primary" id="sa-create-tenant">Crear negocio</button></section>' +
        '<section class="card"><div class="card__head"><div class="card__title">Negocios (' + tenants.length + ')</div></div><div class="tablewrap"><table><thead><tr><th>Negocio</th><th>Estado</th><th>Plan</th><th>Acción</th></tr></thead><tbody>' +
        (tenants.map(function (t) {
          return '<tr><td>' + esc(t.nombre) + '<div class="row__sub">' + esc(t.rif || '') + '</div></td><td><span class="pill pill--' + (t.estado === 'active' ? 'good' : t.estado === 'past_due' ? 'warn' : 'bad') + '">' + esc(t.estado) + '</span></td><td>' + esc(t.plan || 'básico') + '</td><td><div class="row" style="gap:6px;flex-wrap:wrap">' +
            '<button class="btn btn--sm btn--warn" data-sa="' + esc(t.id) + '" data-estado="past_due">Pausar</button>' +
            '<button class="btn btn--sm btn--bad" data-sa="' + esc(t.id) + '" data-estado="suspended">Bloquear</button>' +
            '<button class="btn btn--sm" data-sa="' + esc(t.id) + '" data-estado="active">Reactivar</button></div></td></tr>';
        }).join('') || '<tr><td colspan="4">No hay negocios registrados.</td></tr>') + '</tbody></table></div></section>' +
        '<section class="card" style="margin-top:18px"><div class="card__head"><div class="card__title">Equipos conectados (' + devices.length + ')</div></div><div class="tablewrap"><table><thead><tr><th>Negocio</th><th>Dispositivo</th><th>Navegador</th><th>Última actividad</th></tr></thead><tbody>' +
        (devices.map(function (d) { return '<tr><td>' + esc(tm[d.tenant_id] || d.tenant_id) + '</td><td>' + esc(d.tipo) + (d.activo ? ' ? activo' : '') + '</td><td>' + esc((d.navegador || '').slice(0, 50)) + '</td><td>' + esc(new Date(d.ultima_actividad || d.last_seen || Date.now()).toLocaleString()) + '</td></tr>'; }).join('') || '<tr><td colspan="4">No hay equipos conectados.</td></tr>') +
        '</tbody></table></div></section>';
      body.querySelectorAll('[data-sa]').forEach(function (b) {
        b.onclick = async function () {
          var id = b.getAttribute('data-sa'), est = b.getAttribute('data-estado');
          if (!confirm('¿Cambiar estado del negocio a ' + est + '?')) return;
          await TP.cloud.setTenantStatus(id, est, 'Cambio desde panel Super Admin');
          loadSuper(); TP.toast && TP.toast('Estado actualizado: ' + est);
        };
      });
      var btnCreate = document.getElementById('sa-create-tenant');
      if (btnCreate) btnCreate.onclick = async function () {
        var nombre = (document.getElementById('sa-new-name')||{}).value || '';
        if (!nombre.trim()) { TP.toast && TP.toast('Escribe el nombre del negocio'); return; }
        var rif = (document.getElementById('sa-new-rif')||{}).value || '';
        var plan = (document.getElementById('sa-new-plan')||{}).value || 'basico';
        var limite = (document.getElementById('sa-new-limit')||{}).value || '3';
        btnCreate.disabled = true;
        try {
          await TP.cloud.createTenant(nombre, rif, plan, limite);
          TP.toast && TP.toast('Negocio creado');
          loadSuper();
        } catch (e) {
          TP.toast && TP.toast('Error: ' + e.message);
          btnCreate.disabled = false;
        }
      };
    } catch (err) { body.innerHTML = '<div class="empty">Error: ' + esc(err.message) + '</div>'; }
  }
  TP.loadSuperAdmin = loadSuper;

  // Arranque de nube cuando el módulo ES está listo
  var bootTries = 0;
  var bootTimer = setInterval(function () {
    bootTries++;
    if (TP.cloud) {
      clearInterval(bootTimer);
      TP.cloud.init().then(function (ok) {
        if (!ok) return;
        TP.cloud.heartbeat(cfgDeviceType());
        setInterval(function () { TP.cloud.heartbeat(cfgDeviceType()); }, 60000);
        TP.onSale = function (v) { TP.cloud.syncSale(v).catch(function (e) { TP.toast && TP.toast('Sync fall?: ' + e.message); }); };
      }).catch(function () {});
    } else if (bootTries > 50) clearInterval(bootTimer);
  }, 200);
  function cfgDeviceType() { return (window.THANPOS_CONFIG && window.THANPOS_CONFIG.deviceType) || 'web'; }

})();
