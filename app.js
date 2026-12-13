/* ==========================================================================
 * ThanPos - Caja clara
 * JavaScript clasico (sin modulos, sin build) - funciona con file://
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'bodegaPosVe:v1';
  var VERSION = 1;
  var app = document.getElementById('app');
  var dlg = document.getElementById('dlg');
  var toastEl = document.getElementById('toast');

  var METODOS = [
    { id: 'efectivo_usd', label: 'Efectivo USD', moneda: 'USD' },
    { id: 'efectivo_bs', label: 'Efectivo Bs', moneda: 'Bs' },
    { id: 'pago_movil', label: 'Pago Móvil', moneda: 'Bs' },
    { id: 'biopago', label: 'Biopago', moneda: 'Bs' },
    { id: 'transferencia', label: 'Transferencia', moneda: 'Bs' },
    { id: 'tarjeta', label: 'Tarjeta', moneda: 'Bs' },
    { id: 'fiado', label: 'Fiado', moneda: 'USD' }
  ];

  var NAV = [
    { g: 'OPERACIÓN', v: 'resumen', i: 'home', t: 'Resumen' },
    { g: 'OPERACIÓN', v: 'vender', i: 'cart', t: 'Vender' },
    { g: 'OPERACIÓN', v: 'caja', i: 'cash', t: 'Caja' },
    { g: 'OPERACIÓN', v: 'clientes', i: 'users', t: 'Clientes' },
    { g: 'INVENTARIO', v: 'productos', i: 'box', t: 'Productos' },
    { g: 'INVENTARIO', v: 'imagenes', i: 'image', t: 'Imágenes' },
    { g: 'INVENTARIO', v: 'entradas', i: 'truck', t: 'Entradas' },
    { g: 'INVENTARIO', v: 'alertas', i: 'alert', t: 'Alertas' },
    { g: 'NEGOCIO', v: 'reportes', i: 'chart', t: 'Reportes' },
    { g: 'NEGOCIO', v: 'usuarios', i: 'shield', t: 'Usuarios' },
    { g: 'NEGOCIO', v: 'ajustes', i: 'settings', t: 'Ajustes' }
  ];

  var ui = {
    auth: false, view: 'resumen', sideOpen: false, buscar: '', cat: 'Todas',
    cart: [], pagos: [], descGlobal: 0, clienteId: '', credito: false, holdId: null,
    editProductId: null, editUserId: null, reportRange: 'hoy', monedaVenta: 'Bs', showDesc: false, metodoPago: 'efectivo_bs', rateStatus: 'ok', guideStep: 0, guideOpen: false, catalogSearch: '',
    lastRateFetch: null
  };

  /* ---------------------------- Utilidades ---------------------------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ico(id) { return '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function catIcon(cat) {
    var c = String(cat || '').toLowerCase();
    if (c.indexOf('grano') >= 0 || c.indexOf('arroz') >= 0 || c.indexOf('harina') >= 0) return 'grain';
    if (c.indexOf('bebida') >= 0 || c.indexOf('refresco') >= 0) return 'drink';
    if (c.indexOf('láct') >= 0 || c.indexOf('lact') >= 0 || c.indexOf('queso') >= 0 || c.indexOf('leche') >= 0) return 'milk';
    if (c.indexOf('pan') >= 0) return 'bread';
    if (c.indexOf('limp') >= 0 || c.indexOf('jab') >= 0) return 'clean';
    if (c.indexOf('carne') >= 0 || c.indexOf('pollo') >= 0) return 'meat';
    if (c.indexOf('fruta') >= 0 || c.indexOf('verd') >= 0) return 'fruit';
    return 'box';
  }
  function categorias() {
    var set = {};
    data.productos.forEach(function (p) { if (p.categoria) set[p.categoria] = true; });
    return Object.keys(set).sort();
  }
  function proveedores() {
    var set = {};
    data.productos.forEach(function (p) { if (p.proveedor) set[p.proveedor] = true; });
    (data.proveedores || []).forEach(function (p) { if (p.nombre) set[p.nombre] = true; });
    return Object.keys(set).sort();
  }
  function uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; }
  // Redondeo half-up (alejado de cero) estable en montos grandes.
  function roundDec(v, d) {
    var n = num(v);
    if (!isFinite(n)) return 0;
    var neg = n < 0, a = Math.abs(n), f = Math.pow(10, d);
    var p = Number(a + 'e' + d);
    if (!isFinite(p)) p = a * f;
    var r = Math.round(p) / f;
    return neg ? -r : r;
  }
  function r2(v){ return roundDec(v, 2); }
  function r3(v){ return roundDec(v, 3); }
  function money(n, cur) {
    var v = num(n);
    return (cur === 'Bs' ? 'Bs ' : '$ ') + v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function qty(n) { return num(n).toLocaleString('es-VE', { maximumFractionDigits: 3 }); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function fechaHora(iso) {
    try { return new Date(iso).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' }); }
    catch (e) { return String(iso || ''); }
  }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  }
  function factor(unidad, base) {
    if (base === 'kg' && unidad === 'g') return 0.001;
    if (base === 'g' && unidad === 'kg') return 1000;
    if (base === 'l' && unidad === 'ml') return 0.001;
    if (base === 'ml' && unidad === 'l') return 1000;
    return 1;
  }
  function isDecimalUnit(u) { return ['kg','g','l','ml','m'].indexOf(u) >= 0; }
  function normQty(qty, unidad) { var n = num(qty); if (n < 0) n = 0; return isDecimalUnit(unidad) ? Math.round(n * 1000) / 1000 : Math.round(n); }
  function roundStock(n){ return Math.round(num(n) * 1000) / 1000; }
  function unidadesPosibles(base) {
    var extra = base === 'kg' ? ['g'] : base === 'g' ? ['kg'] : base === 'l' ? ['ml'] : base === 'ml' ? ['l'] : [];
    return [base].concat(extra);
  }
  function waPhone(tel) {
    var d = String(tel || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('58') === 0) return d;
    if (d.indexOf('0') === 0) return '58' + d.slice(1);
    if (d.length === 10) return '58' + d;
    return d;
  }
  function debtMsg(c) {
    var usd = money(c.saldoUsd, 'USD');
    var bs = money(num(c.saldoUsd) * tasaValor(), 'Bs');
    return 'Hola ' + (c.nombre || '') + ' \n\nTe escribimos de ' + (data.settings.razonSocial || 'la bodega') + ' con mucho cariño.\n\nTe recordamos amablemente que tienes un saldo pendiente de *' + usd + '* (' + bs + ').\n\nCuando puedas, acércate a ponerte al día. ¡Gracias por tu confianza!';
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3200);
  }
  function download(nombre, contenido, tipo) {
    try {
      var blob = new Blob(['\ufeff' + contenido], { type: tipo || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
    } catch (e) { toast('No se pudo descargar: ' + e.message); }
  }
  function openDialog(title, body, foot) {
    document.getElementById('dlg-title').textContent = title;
    document.getElementById('dlg-body').innerHTML = body;
    document.getElementById('dlg-foot').innerHTML = foot || '<button class="btn" data-action="close-dialog">Cerrar</button>';
    try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
  }
  function closeDialog() { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }

  /* -------------------------- Persistencia --------------------------- */

  function load() {
    function parse(raw) {
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== VERSION || !parsed.data) return null;
      return parsed.data;
    }
    try {
      var d = parse(localStorage.getItem(KEY));
      if (d) return d;
    } catch (e) {}
    try {
      var d2 = parse(localStorage.getItem(KEY + ':bak'));
      if (d2) { try { localStorage.setItem(KEY, JSON.stringify({ version: VERSION, data: d2 })); } catch(_){} return d2; }
    } catch (e) {}
    return null;
  }
  function save() {
    var payload = JSON.stringify({ version: VERSION, data: data });
    try {
      localStorage.setItem(KEY, payload);
      try { localStorage.setItem(KEY + ':bak', payload); } catch (_) {}
      return true;
    } catch (e) {
      try {
        if (data && data.audit && data.audit.length > 120) data.audit = data.audit.slice(0, 120);
        payload = JSON.stringify({ version: VERSION, data: data });
        localStorage.setItem(KEY, payload);
        try { localStorage.setItem(KEY + ':bak', payload); } catch (_) {}
        toast('Aviso: almacenamiento casi lleno. Se guardo recortando historial interno.');
        return true;
      } catch (e2) {
        try { localStorage.setItem(KEY + ':bak', payload); } catch (_) {}
        console.error('save failed', e2);
        try { alert('No se pudo guardar en este navegador (almacenamiento lleno). Haz un respaldo JSON y libera espacio. Tus ultimas ventas pueden perderse si cierras.'); } catch(_) {}
        return false;
      }
    }
  }
  function audit(accion, detalle) {
    data.audit.unshift({ id: uid('a'), fecha: new Date().toISOString(),
      usuarioId: data.usuarioActivo || '', accion: accion, detalle: detalle || '' });
    if (data.audit.length > 400) data.audit.length = 400;
  }

  function seed() {
    var now = new Date().toISOString();
    var en = function (dias) { var d = new Date(); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10); };
    return {
      settings: {
        razonSocial: 'Bodega La Esquina', rif: 'V-12345678-9', direccion: 'Calle Principal, Caracas',
        telefono: '0412-1234567', iva: 16, igtf: 3, igtfActivo: false,
        tasa: { oficial: 928.5454, paralelo: 1065.425737, manual: 928.5454, modo: 'oficial',
          fecha: now, origen: 'api' },
        theme: 'dark', glass: true, rendimiento: 'alto', papel: '58mm', nextFactura: 1, monedaPrecios: 'USD', guiaVista: false
      },
      usuarios: [
        { id: 'u1', nombre: 'Administrador', pin: '1234', rol: 'admin', activo: true, creado: now },
        { id: 'u2', nombre: 'Cajero', pin: '2222', rol: 'cajero', activo: true, creado: now }
      ],
      productos: [
        { id: 'p1', nombre: 'Arroz 1 kg', categoria: 'Granos', codigo: 'ARROZ1', precioUsd: 1.30, costoUsd: 0.95, unidad: 'un', stock: 40, stockMinimo: 8, ivaAplica: true, vence: false, proveedor: 'Distribuidora Central', activo: true },
        { id: 'p2', nombre: 'Harina de maíz 1 kg', categoria: 'Granos', codigo: 'HARINA1', precioUsd: 1.20, costoUsd: 0.88, unidad: 'un', stock: 25, stockMinimo: 6, ivaAplica: true, vence: false, proveedor: 'Distribuidora Central', activo: true },
        { id: 'p3', nombre: 'Aceite 1 litro', categoria: 'Abarrotes', codigo: 'ACEITE1', precioUsd: 2.10, costoUsd: 1.55, unidad: 'l', stock: 18, stockMinimo: 5, ivaAplica: true, vence: false, proveedor: 'Mayorista Sur', activo: true },
        { id: 'p4', nombre: 'Frijoles 1 kg', categoria: 'Granos', codigo: 'FRIJOL1', precioUsd: 1.80, costoUsd: 1.32, unidad: 'un', stock: 12, stockMinimo: 4, ivaAplica: true, vence: false, proveedor: 'Distribuidora Central', activo: true },
        { id: 'p5', nombre: 'Café molido 250 g', categoria: 'Abarrotes', codigo: 'CAFE250', precioUsd: 3.00, costoUsd: 2.20, unidad: 'paq', stock: 20, stockMinimo: 5, ivaAplica: true, vence: true, proveedor: 'Mayorista Sur', activo: true },
        { id: 'p6', nombre: 'Pan canilla', categoria: 'Panadería', codigo: 'PAN', precioUsd: 0.80, costoUsd: 0.50, unidad: 'un', stock: 60, stockMinimo: 12, ivaAplica: true, vence: true, proveedor: 'Panadería El Sol', activo: true },
        { id: 'p7', nombre: 'Queso blanco', categoria: 'Lácteos', codigo: 'QUESO', precioUsd: 6.00, costoUsd: 4.80, unidad: 'kg', stock: 8.5, stockMinimo: 2, ivaAplica: true, vence: true, proveedor: 'Lácteos del Norte', activo: true },
        { id: 'p8', nombre: 'Leche 1 litro', categoria: 'Lácteos', codigo: 'LECHE1', precioUsd: 1.40, costoUsd: 1.05, unidad: 'l', stock: 24, stockMinimo: 6, ivaAplica: true, vence: true, proveedor: 'Lácteos del Norte', activo: true },
        { id: 'p9', nombre: 'Azúcar 1 kg', categoria: 'Abarrotes', codigo: 'AZUCAR1', precioUsd: 1.10, costoUsd: 0.80, unidad: 'un', stock: 7, stockMinimo: 8, ivaAplica: true, vence: false, proveedor: 'Mayorista Sur', activo: true },
        { id: 'p10', nombre: 'Jabón de baño', categoria: 'Limpieza', codigo: 'JABON', precioUsd: 0.90, costoUsd: 0.55, unidad: 'un', stock: 35, stockMinimo: 8, ivaAplica: true, vence: false, proveedor: 'Distribuidora Central', activo: true },
        { id: 'p11', nombre: 'Refresco 1 litro', categoria: 'Bebidas', codigo: 'REFRESCO1', precioUsd: 1.00, costoUsd: 0.65, unidad: 'un', stock: 28, stockMinimo: 8, ivaAplica: true, vence: false, proveedor: 'Mayorista Sur', activo: true },
        { id: 'p12', nombre: 'Huevos (docena)', categoria: 'Abarrotes', codigo: 'HUEVOS12', precioUsd: 3.20, costoUsd: 2.45, unidad: 'paq', stock: 15, stockMinimo: 4, ivaAplica: true, vence: true, proveedor: 'Granja La Fe', activo: true }
      ],
      lotes: [
        { id: 'l1', productoId: 'p7', cantidad: 5, costoUsd: 4.80, vencimiento: en(3), entrada: now },
        { id: 'l2', productoId: 'p8', cantidad: 12, costoUsd: 1.05, vencimiento: en(2), entrada: now },
        { id: 'l3', productoId: 'p6', cantidad: 30, costoUsd: 0.50, vencimiento: en(1), entrada: now }
      ],
      clientes: [
        { id: 'c1', nombre: 'José Pérez', telefono: '0414-1112233', saldoUsd: 23, limiteUsd: 50, etiqueta: '', activo: true },
        { id: 'c2', nombre: 'María Gómez', telefono: '0424-4445566', saldoUsd: 8, limiteUsd: 30, etiqueta: '', activo: true },
        { id: 'c3', nombre: 'Señora Carmen', telefono: '0212-7778899', saldoUsd: 15, limiteUsd: 40, etiqueta: 'Moroso', activo: true },
        { id: 'c4', nombre: 'Vecino del frente', telefono: '', saldoUsd: 0, limiteUsd: 20, etiqueta: '', activo: true }
      ],
      proveedores: [
        { id: 'pr1', nombre: 'Distribuidora Central', telefono: '0212-1234567', saldoUsd: 120 },
        { id: 'pr2', nombre: 'Mayorista Sur', telefono: '0212-7654321', saldoUsd: 85 }
      ],
      ventas: [], holds: [], turnos: [],
      audit: [{ id: 'a0', fecha: now, usuarioId: 'u1', accion: 'Datos semilla', detalle: 'Bodega de prueba cargada' }],
      usuarioActivo: ''
    };
  }

  var data = load() || seed();
  if (!load()) save();
  if (!data.imagenes) data.imagenes = [];
  if (!data.settings.rendimiento) data.settings.rendimiento = data.settings.glass === false ? 'bajo' : 'alto';
  if (!data.settings.papel) data.settings.papel = '58mm';
  if (data.settings.guiaVista == null) data.settings.guiaVista = false;
  (data.productos || []).forEach(function(p){
    if (p.margen == null) p.margen = (num(p.costoUsd)>0 && num(p.precioUsd)>0) ? (((num(p.precioUsd)/num(p.costoUsd))-1)*100) : 0;
  });

  /* ---------------------- Tasa / negocio ---------------------- */

  function tasaValor() {
    var t = data.settings.tasa || {};
    if (t.modo === 'manual') return num(t.manual);
    if (t.modo === 'paralelo') return num(t.paralelo);
    return num(t.oficial);
  }
  function tasaLabel() {
    var t = data.settings.tasa || {};
    return t.modo === 'manual' ? 'Tasa manual' : t.modo === 'paralelo' ? 'Paralelo' : 'Oficial BCV';
  }
  function tasaTexto() {
    var t = data.settings.tasa || {};
    var f = t.fecha ? ' ? ' + new Date(t.fecha).toLocaleDateString('es-VE') : '';
    return tasaLabel() + ': Bs ' + tasaValor().toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + f;
  }
  function activateSettings() {
    var bajo = data.settings.rendimiento === 'bajo';
    document.documentElement.setAttribute('data-theme', data.settings.theme || 'dark');
    document.documentElement.setAttribute('data-glass', (bajo || data.settings.glass === false) ? '0' : '1');
    document.documentElement.setAttribute('data-perf', bajo ? 'bajo' : 'alto');
  }
  function activateTasa() { activateSettings(); }

  function actualizarTasa(silencioso) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
    var opciones = ctrl ? { signal: ctrl.signal } : {};
    return fetch('https://ve.dolarapi.com/v1/dolares', opciones)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (arr) {
        if (!Array.isArray(arr) || !arr.length) throw new Error('Respuesta vacía');
        var ofi = arr.filter(function (x) { return x.fuente === 'oficial'; })[0];
        var par = arr.filter(function (x) { return x.fuente === 'paralelo'; })[0];
        var pick = function (x) { return num(x && (x.promedio != null ? x.promedio : x.venta)); };
        if (pick(ofi) > 0) data.settings.tasa.oficial = pick(ofi);
        if (pick(par) > 0) data.settings.tasa.paralelo = pick(par);
        data.settings.tasa.fecha = new Date().toISOString();
        data.settings.tasa.origen = 'api';
        ui.rateStatus = 'ok';
        ui.lastRateFetch = Date.now();
        save(); render();
        if (!silencioso) toast('Tasa BCV actualizada.');
      })
      .catch(function (e) {
        ui.rateStatus = 'offline';
        render();
        if (!silencioso) toast('Sin conexión: se mantiene la última tasa guardada');
      })
      .then(function () { if (timer) clearTimeout(timer); });
  }

  function usuarioActual() { return data.usuarios.filter(function(u){ return u.id===data.usuarioActivo; })[0] || null; }
  function esAdmin() { var u=usuarioActual(); return !!(u && u.rol==='admin'); }
  function soloAdmin(msg) { if (esAdmin()) return true; toast(msg || 'Solo el administrador puede hacer esto.'); return false; }
  function turnoAbierto() {
    for (var i = 0; i < data.turnos.length; i++) if (!data.turnos[i].cerrada) return data.turnos[i];
    return null;
  }
  function movimiento(tipo, moneda, monto, metodo, motivo) {
    var t = turnoAbierto();
    if (!t) return;
    t.movimientos.push({ id: uid('m'), fecha: new Date().toISOString(), tipo: tipo,
      moneda: moneda, monto: num(monto), metodo: metodo || '', motivo: motivo || '' });
    save();
  }

  /* -------------------------- Cálculos -------------------------- */

  function buscarProducto(id) {
    return data.productos.filter(function (p) { return p.id === id; })[0] || null;
  }
  function itemPrecio(item, prod) { return num(prod.precioUsd) * factor(item.unidad, prod.unidad); }
  function itemBase(item, prod) { return num(item.qty) * factor(item.unidad, prod.unidad); }
  function calcVuelto(c) {
    if (!c || c.cambio <= 0.01) return { usd: 0, bs: 0 };
    var cambio = c.cambio;
    // default: whole USD + remainder in Bs
    var usd = Math.floor(cambio + 0.0001);
    var rest = Math.max(0, cambio - usd);
    var bs = rest * (tasaValor() || 1);
    // round Bs to 2 decimals; adjust to avoid underpaying change
    bs = Math.ceil(bs * 100) / 100;
    // if Bs tiny, give all USD cents
    if (bs > 0 && bs < 0.01) bs = 0;
    return { usd: Math.max(0, usd), bs: Math.max(0, bs) };
  }
  function calc() {
    var tasa = tasaValor() || 1;
    var ivaPct = num(data.settings.iva) / 100;
    // Fuente de verdad: bolivares. Cada linea se redondea a 2 decimales (half-up).
    var brutoBs = 0, descLineasBs = 0, gravableBs = 0, exentoBs = 0;
    ui.cart.forEach(function (it) {
      var p = buscarProducto(it.productId);
      if (!p) return;
      var precioUsd = itemPrecio(it, p);
      var lineaUsd = r2(num(it.qty) * precioUsd);
      var lineaBs = r2(num(it.qty) * precioUsd * tasa);
      var dUsd = Math.min(r2(num(it.descuentoUsd)), lineaUsd);
      var dBs = Math.min(r2(num(it.descuentoUsd) * tasa), lineaBs);
      brutoBs = r2(brutoBs + lineaBs); descLineasBs = r2(descLineasBs + dBs);
      if (p.ivaAplica) gravableBs = r2(gravableBs + lineaBs - dBs); else exentoBs = r2(exentoBs + lineaBs - dBs);
    });
    var descGlobalBs = Math.min(r2(num(ui.descGlobal) * tasa), Math.max(0, r2(brutoBs - descLineasBs)));
    var netoBs = r2(Math.max(0, brutoBs - descLineasBs - descGlobalBs));
    // IVA proporcional: el descuento global se reparte sobre las bases ya netas por linea.
    var totalAfterLineBs = r2(gravableBs + exentoBs);
    var baseGravableBs = totalAfterLineBs > 0
      ? r2(Math.max(0, gravableBs - (descGlobalBs * (gravableBs / totalAfterLineBs))))
      : 0;
    var baseExentaBs = r2(Math.max(0, netoBs - baseGravableBs));
    // IVA: porcentaje exacto sobre la base gravable EN BOLIVARES.
    var ivaBs = r2(baseGravableBs * ivaPct);

    var pagosTotalBs = 0, pagosFiadoBs = 0, pagosDivisaEfectivoBs = 0;
    ui.pagos.forEach(function (p) {
      var mBs = p.moneda === 'Bs' ? r2(num(p.monto)) : r2(num(p.monto) * tasa);
      if (p.id === 'fiado') { pagosFiadoBs = r2(pagosFiadoBs + mBs); return; } // fiado: credito, no IGTF
      pagosTotalBs = r2(pagosTotalBs + mBs);
      // IGTF en Venezuela aplica a pagos en divisas en efectivo, no a Zelle/transferencias digitales.
      if (p.id === 'efectivo_usd') pagosDivisaEfectivoBs = r2(pagosDivisaEfectivoBs + mBs);
    });
    var pagadoBs = r2(pagosTotalBs + pagosFiadoBs);

    // IGTF: 3% solo sobre divisas EN EFECTIVO aplicadas a la deuda (base sin IGTF), no sobre vuelto ni Zelle/Binance.
    // Productos con igftexento:true quedan fuera de la base IGTF.
    var baseSinIGTFBs = r2(netoBs + ivaBs);
    var igtfBs = 0;
    if (data.settings.igtfActivo && pagosDivisaEfectivoBs > 0) {
      var rateIgtf = num(data.settings.igtf) / 100;
      var baseExentaIgtfBs = 0;
      ui.cart.forEach(function (it) {
        var p = buscarProducto(it.productId);
        if (!p || !p.igftexento) return;
        var lineaBs = r2(num(it.qty) * itemPrecio(it, p) * tasa);
        var dBsItem = Math.min(r2(num(it.descuentoUsd) * tasa), lineaBs);
        var baseItem = r2(Math.max(0, lineaBs - dBsItem));
        var ivaItem = p.ivaAplica ? r2(baseItem * ivaPct) : 0;
        baseExentaIgtfBs = r2(baseExentaIgtfBs + baseItem + ivaItem);
      });
      var baseIgtfAplicable = Math.max(0, r2(baseSinIGTFBs - baseExentaIgtfBs));
      var pagosNoEfectivoUsdBs = r2(pagosTotalBs - pagosDivisaEfectivoBs);
      var restanteBs = Math.max(0, r2(baseIgtfAplicable - pagosNoEfectivoUsdBs));
      var sujetoBs = Math.min(pagosDivisaEfectivoBs, restanteBs);
      igtfBs = r2(Math.max(0, sujetoBs * rateIgtf));
    }
    var totalBs = r2(baseSinIGTFBs + igtfBs);
    var cambioBs = r2(pagadoBs - totalBs);
    var descuentosBs = r2(descLineasBs + descGlobalBs);
    // Los montos en USD quedan solo como referencia equivalente, derivados de los Bs.
    return { tasa: tasa,
      brutoBs: r2(brutoBs), bruto: r2(brutoBs / tasa),
      descuentosBs: r2(descuentosBs), descuentos: r2(descuentosBs / tasa),
      netoBs: r2(netoBs), neto: r2(netoBs / tasa),
      baseGravableBs: r2(baseGravableBs), gravable: r2(baseGravableBs / tasa),
      exentoBs: r2(baseExentaBs), exento: r2(baseExentaBs / tasa),
      ivaBs: r2(ivaBs), iva: r2(ivaBs / tasa),
      igtfBs: r2(igtfBs), igtf: r2(igtfBs / tasa),
      totalBs: r2(totalBs), total: r2(totalBs / tasa),
      pagadoBs: r2(pagadoBs), pagado: r2(pagadoBs / tasa),
      cambioBs: r2(cambioBs), cambio: r2(cambioBs / tasa) };
  }

  /* --------------------------- Render --------------------------- */

  
  var GUIDE_STEPS = [
    { title:'Bienvenido a ThanPos', text:'Este es tu punto de venta local. Aquí? te explico lo básico para empezar. Puedes volver a ver esta guía cuando quieras desde Ajustes.', tip:'Todo se guarda en este navegador. Haz respaldos con frecuencia.' },
    { title:'Vender rápido', text:'En "Vender" busca productos por nombre o código, tócalos para agregarlos al carrito. Puedes cambiar cantidades, usar USD o Bs, y cobrar con pagos mixtos.', tip:'Escanea o escribe el código y presiona Enter para agregar rápido.' },
    { title:'Cobrar y dar vuelto', text:'Selecciona el método de pago, escribe el monto recibido y presiona Enter o "Cobrar y guardar factura". El sistema calcula el cambio en $ y Bs automáticamente.', tip:'Para fiado, selecciona el cliente y usa el método Fiado.' },
    { title:'Productos, entradas e imágenes', text:'En "Productos" creas artículos con costo, margen, precio y unidad. En "Entradas" registras compras en USD o Bs. En "Imágenes" puedes cargar fotos y asignarlas a productos.', tip:'El costo en Bs se convierte a USD con la tasa actual.' },
    { title:'Caja, tasa y reportes', text:'Abre caja con tu fondo, registra salidas y cierra con arqueo por moneda/método. La tasa BCV se puede actualizar o poner manual. En Reportes puedes ver ventas, exportar CSV y descargar respaldo JSON.', tip:'Antes de anular una venta, abre la caja para que el ajuste quede en el arqueo.' }
  ];
  function renderGuide() {
    if (!ui.guideOpen) return '';
    var i = Math.max(0, Math.min(ui.guideStep, GUIDE_STEPS.length - 1));
    var s = GUIDE_STEPS[i];
    var dots = GUIDE_STEPS.map(function(_,idx){ return '<span class="guide-dot'+(idx===i?' is-active':'')+'"></span>'; }).join('');
    return '<div class="guide" role="dialog" aria-modal="true" aria-label="Guía de uso">' +
      '<div class="guide__card">' +
      '<div class="guide__head"><span class="pill pill--info">Guía ' + (i+1) + ' de ' + GUIDE_STEPS.length + '</span><button class="btn btn--sm" data-action="guide-close">Cerrar</button></div>' +
      '<h2 class="guide__title">' + esc(s.title) + '</h2>' +
      '<p class="guide__text">' + esc(s.text) + '</p>' +
      '<div class="guide__tip"><b>Consejo:</b> ' + esc(s.tip) + '</div>' +
      '<div class="guide__dots">' + dots + '</div>' +
      '<div class="guide__actions">' +
        (i>0 ? '<button class="btn" data-action="guide-prev">Atrás</button>' : '<span></span>') +
        (i < GUIDE_STEPS.length-1 ? '<button class="btn btn--primary" data-action="guide-next">Siguiente</button>' : '<button class="btn btn--primary" data-action="guide-done">?Listo!</button>') +
      '</div></div></div>';
  }
function render(keepScroll) {
    var sy = keepScroll ? window.scrollY : 0;
    activateTasa();
    if (!ui.auth && ui.view !== 'superadmin') { app.innerHTML = renderLogin(); if (keepScroll) window.scrollTo(0, sy); return; }
  if (!ui.auth && ui.view === 'superadmin') {
    app.innerHTML = '<div class="login"><div class="card login__card" style="max-width:760px;width:min(760px,100%)">' +
      '<div class="login__brand"><div class="brand">' + ico('shield') + '</div>' +
      '<div class="login-brand"><img src="logo-thanpos.svg" alt="ThanPos" class="login-logo"><p>Panel Super Admin ? control de negocios</p></div></div>' +
      '<div id="sa-login-wrap">' + (extraViews['superadmin'] ? extraViews['superadmin']() : '<div class="empty">Cargando módulo…</div>') + '</div>' +
      '<button class="btn btn--ghost" data-action="back-login" style="margin-top:10px">Volver al inicio de sesión</button>' +
      '</div></div>';
    if (keepScroll) window.scrollTo(0, sy); return;
  }
    if (data.settings.guiaVista === false && !ui.guideOpen && !ui._guideAuto) { ui.guideOpen = true; ui.guideStep = 0; ui._guideAuto = true; }
    app.innerHTML =
      renderSidebar() +
      '<div class="col">' + renderTop() + '<main class="main" id="contenido">' + renderView() + '</main></div>' +
      renderTabbar() + renderGuide();
    if (keepScroll) window.scrollTo(0, sy);
    syncScrollX();
  }
    function renderLogin() {
    var users = data.usuarios.filter(function (u) { return u.activo; });
    var bajo = data.settings.rendimiento === 'bajo';
    return '<div class="login"><div class="card login__card">' +
      '<div class="login__brand"><div class="brand">' + ico('spark') + '</div>' +
      '<div class="login-brand"><img src="logo-thanpos.svg" alt="ThanPos" class="login-logo"><p>Tu caja clara, en dólares y bolívares.</p><p style="font-size:14px;margin-top:6px;color:var(--muted)">Cobra rápido, cuadra fácil y trabaja aunque se vaya el internet.</p></div></div>' +
      '<div class="field"><label for="login-user">Usuario</label><select id="login-user">' +
      users.map(function (u) {
        var rolLabel = u.rol === 'admin' ? 'Administrador' : 'Cajero';
        var label = (u.nombre && u.nombre.toLowerCase() !== rolLabel.toLowerCase()) ? (esc(u.nombre) + ' \u00b7 ' + rolLabel) : rolLabel;
        return '<option value="' + esc(u.id) + '"' + (u.id === data.usuarioActivo ? ' selected' : '') + '>' + label + '</option>';
      }).join('') +
      '</select></div>' +
      '<div class="field"><label for="login-pin">PIN de 4 dígitos</label><input id="login-pin" type="password" inputmode="numeric" maxlength="4" placeholder="****" autocomplete="off"></div>' +
      '<label class="perf-toggle login__perf"><input type="checkbox" id="login-perf"' + (bajo ? ' checked' : '') + ' data-change="perf-mode"> ' +
      'Modo de bajo rendimiento</label>' +
      '<div class="field__hint">Actívalo si la pantalla va lenta: quita efectos, animaciones y cristal para ahorrar recursos.</div>' +
      '<button class="btn btn--primary btn--block" data-action="login">' + ico('lock') + ' Entrar al sistema</button>' +
      '<div class="login__hint">Predeterminado: Administrador ? PIN 1234. C?mbialo en Ajustes > Usuarios.</div>' +
      '<div class="login__hint">Tus datos quedan guardados en este navegador.</div>' +
      '<button class="btn btn--ghost btn--block" data-action="go-superadmin" style="margin-top:4px">' + ico('shield') + ' Acceso Super Admin</button>' +
    '</div></div>';
  }
  function renderSidebar() {
    var groups = [], last = '';
    NAV.forEach(function (n) {
      if (n.g !== last) { groups.push('<div class="snav__group">' + n.g + '</div>'); last = n.g; }
      var active = ui.view === n.v ? ' aria-current="page"' : '';
      groups.push('<button class="snav__item"' + active + ' data-action="nav" data-view="' + n.v + '">' + ico(n.i) + '<span>' + n.t + '</span></button>');
    });
    var u = data.usuarios.filter(function (x) { return x.id === data.usuarioActivo; })[0];
    return '<aside class="side' + (ui.sideOpen ? ' is-open' : '') + '" aria-label="Navegación principal">' +
      '<div class="side__head"><button class="brand" data-action="toggle-side" aria-label="Expandir o colapsar menú?"><img src="icon.svg" alt="ThanPos" width="28" height="28" style="display:block;border-radius:8px"></button>' +
      '<span class="side__name">ThanPos</span></div>' +
      '<nav class="snav">' + groups.join('') + '</nav>' +
      '<div class="side__foot"><button class="snav__item" data-action="logout">' + ico('lock') + '<span>Salir</span></button>' +
      '<div class="row"><div class="side__me">' + esc(initials(u ? u.nombre : 'U')) + '</div><span class="side__who">' + esc(u ? u.nombre : '') + '</span></div></div></aside>';
  }
  function renderTabbar() {
    return '<nav class="tabbar" aria-label="Navegación rápida">' + NAV.map(function (n) {
      return '<button class="snav__item"' + (ui.view === n.v ? ' aria-current="page"' : '') +
        ' data-action="nav" data-view="' + n.v + '">' + ico(n.i) + '<span>' + n.t + '</span></button>';
    }).join('') + '</nav>';
  }
  function renderTop() {
    var actual = NAV.filter(function (n) { return n.v === ui.view; })[0];
    var title = actual ? actual.t : 'Resumen';
    var u = data.usuarios.filter(function (x) { return x.id === data.usuarioActivo; })[0];
    var off = ui.rateStatus !== 'ok';
    return '<header class="top"><div class="top__in">' +
      '<div class="crumbs">ThanPos <span>?</span> <b>' + esc(title) + '</b></div><div class="spacer"></div>' +
      '<div class="rate' + (off ? ' is-off' : '') + '" aria-live="polite" title="' + esc(tasaTexto()) + '">' +
      '<span class="rate__dot"></span><span class="rate__text">' + (off ? 'Tasa guardada ? sin conexión' : esc(tasaTexto())) + '</span></div>' +
      (window.__appUpdateReadyFlag ? '<button class="btn btn--sm btn--primary" data-action="apply-app-update" title="Hay una actualización disponible">' + ico('refresh') + ' Actualizar</button>' : '') +
      '<button class="iconbtn" data-action="refresh-rate" aria-label="Actualizar tasa" title="Actualizar tasa">' + ico('refresh') + '</button>' +
      '<button class="iconbtn" data-action="toggle-theme" aria-label="Cambiar tema" title="Cambiar tema">' + ico(data.settings.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
      '<span class="pill pill--accent">' + esc(u ? initials(u.nombre) : 'U') + ' · ' + esc(u ? u.nombre : '') + '</span>' +
      '<button class="btn btn--primary" data-action="nav" data-view="vender">' + ico('plus') + ' Nueva venta</button>' +
      '</div></header>';
  }
  var extraViews = {};
  window.__dbg = {errors:[], lastView:null, resolved:null};
  window.addEventListener('app-update-ready', function(){ window.__appUpdateReadyFlag = true; try{ render(); }catch(_){ } });
  function renderView() {
    window.__dbg.lastView = ui.view;
    try {
      if (extraViews[ui.view]) return extraViews[ui.view]();
      var f = {
        resumen: viewResumen, vender: viewVender, caja: viewCaja, clientes: viewClientes,
        productos: viewProductos, imagenes: viewImagenes, entradas: viewEntradas, alertas: viewAlertas,
        reportes: viewReportes, usuarios: viewUsuarios, ajustes: viewAjustes
      }[ui.view] || viewResumen;
      window.__dbg.resolved = (f && f.name) || '(anon)';
      return f();
    } catch(err) {
      window.__dbg.errors.push({view:ui.view, msg:String(err.message||err), stack:String(err.stack||'').slice(0,800)});
      return '<div class="card"><div class="card__title">Error en vista: ' + esc(ui.view) + '</div><pre style="white-space:pre-wrap;font-size:12px;color:#f66">' + esc(String(err.message||err)) + '\n\n' + esc(String(err.stack||'')) + '</pre></div>';
    }
  }
  function head(title, sub, actions) {
    return '<div class="pagehead"><div><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div>' +
      (actions ? '<div class="pagehead__actions">' + actions + '</div>' : '') + '</div>';
  }

  /* --------------------------- Resumen --------------------------- */

  function ventasDelDia() {
    var h = today();
    return data.ventas.filter(function (s) { return s.fecha.slice(0, 10) === h && s.estado !== 'Anulada'; });
  }
  function viewResumen() {
    var vh = ventasDelDia();
    var total = vh.reduce(function (s, x) { return s + num(x.totalUsd); }, 0);
    var fiado = data.clientes.reduce(function (s, c) { return s + num(c.saldoUsd); }, 0);
    var bajo = data.productos.filter(function (p) { return p.activo && num(p.stock) <= num(p.stockMinimo); });
    var dias = [], max = 1;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var key = d.toISOString().slice(0, 10);
      var tot = data.ventas.filter(function (s) { return s.fecha.slice(0, 10) === key && s.estado !== 'Anulada'; })
        .reduce(function (s, x) { return s + num(x.totalUsd); }, 0);
      dias.push({ key: key, label: d.toLocaleDateString('es-VE', { weekday: 'short' }), total: tot });
      if (tot > max) max = tot;
    }
    var barras = dias.map(function (d) {
      var h = Math.max(4, Math.round(d.total / max * 100));
      return '<div class="bar"><div class="bar__track"><div class="bar__fill" style="height:' + h + '%"></div></div>' +
        '<span class="bar__label">' + esc(d.label) + '</span></div>';
    }).join('');
    var riesgos = data.productos.filter(function (p) {
      return p.activo && (num(p.stock) <= num(p.stockMinimo));
    }).slice(0, 6);
    var act = data.audit.slice(0, 6).map(function (a) {
      return '<div class="row"><div class="avatar">' + ico('clock') + '</div><div class="row__main">' +
        '<div class="row__title">' + esc(a.accion) + '</div><div class="row__sub">' + esc(a.detalle) + ' · ' + fechaHora(a.fecha) + '</div></div></div>';
    }).join('');
    return head('Resumen de hoy', 'Todo lo que pasa en la bodega, en un solo vistazo.',
      '<button class="btn" data-action="nav" data-view="reportes">' + ico('chart') + ' Ver reportes</button>' +
      '<button class="btn btn--primary" data-action="nav" data-view="vender">' + ico('cart') + ' Vender ahora</button>') +
      '<div class="grid grid--hero">' +
      '<section class="card tint" style="--tile:#4d7cff1a"><div class="hero">' +
      '<div class="hero__label">Vendido hoy</div>' +
      '<div class="hero__value" aria-live="polite">' + esc(money(total, 'USD')) + '</div>' +
      '<div class="hero__secondary">' + esc(money(total * tasaValor(), 'Bs')) + ' a ' + esc(tasaLabel()) + '</div>' +
      '<div class="hero__foot"><span class="pill pill--good">' + ico('check') + ' ' + vh.length + ' ventas</span>' +
      '<span class="pill pill--info">' + esc(tasaTexto()) + '</span></div></div></section>' +
      '<section class="card tint" style="--tile:#5ce6ad16"><div class="kpi">' +
      '<div class="kpi__label">Caja abierta</div><div class="kpi__value">' + (turnoAbierto() ? 'Sí' : 'NO') + '</div>' +
      '<div class="kpi__meta">' + (turnoAbierto() ? 'Turno iniciado ' + fechaHora(turnoAbierto().apertura) : 'Abre la caja antes de cobrar') + '</div>' +
      '<button class="btn btn--sm" data-action="nav" data-view="caja">' + ico('cash') + ' Ir a caja</button></div></section>' +
      '</div>' +
      '<div class="grid grid--kpi">' +
      kpi('Clientes por cobrar', money(fiado, 'USD'), data.clientes.filter(function (c) { return num(c.saldoUsd) > 0; }).length + ' clientes con saldo', '#ffd06b14') +
      kpi('Productos con stock bajo', String(bajo.length), 'Revisa la lista de reposición', '#ff8b9a12') +
      kpi('Ticket promedio', money(vh.length ? total / vh.length : 0, 'USD'), 'Ventas de hoy', '#78d2ff12') +
      kpi('Tasa del día', 'Bs ' + tasaValor().toLocaleString('es-VE', { maximumFractionDigits: 2 }), tasaLabel() + ' · ' + (ui.rateStatus === 'ok' ? 'en vivo' : 'guardada'), '#4d7cff12') +
      '</div>' +
      '<div class="grid grid--2">' +
      '<section class="card"><div class="card__head"><div><div class="card__title">Ventas de los últimos 7 días</div>' +
      '<div class="card__sub">Total diario en dólares</div></div></div><div class="bars">' + barras + '</div></section>' +
      '<section class="card"><div class="card__head"><div><div class="card__title">Actividad reciente</div>' +
      '<div class="card__sub">Quién hizo qué y cuándo</div></div></div><div class="row" style="flex-direction:column;align-items:stretch;gap:14px">' + (act || '<div class="empty">Sin actividad todavía</div>') + '</div></section>' +
      '</div>' +
      '<section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div><div class="card__title">Productos en riesgo</div>' +
      '<div class="card__sub">Stock al o por debajo del mínimo</div></div>' +
      '<button class="btn btn--sm" data-action="nav" data-view="alertas">' + ico('alert') + ' Ver alertas</button></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Producto</th><th>Unidad</th><th class="num">Stock</th><th class="num">Mínimo</th><th>Estado</th></tr></thead><tbody>' +
      (riesgos.length ? riesgos.map(function (p) {
        return '<tr><td><div class="row"><div class="avatar">' + ico('box') + '</div><div class="row__main"><div class="row__title">' + esc(p.nombre) + '</div>' +
          '<div class="row__sub">' + esc(p.categoria) + '</div></div></div></td><td>' + esc(p.unidad) + '</td>' +
          '<td class="num">' + qty(p.stock) + '</td><td class="num">' + qty(p.stockMinimo) + '</td>' +
          '<td><span class="pill pill--warn">Bajo</span></td></tr>';
      }).join('') : '<tr><td colspan="5"><div class="empty">Todo el inventario está? en orden</div></td></tr>') +
      '</tbody></table></div></section>';
  }
  function kpi(label, value, meta, tile) {
    return '<section class="card tint" style="--tile:' + tile + '"><div class="kpi"><div class="kpi__label">' + esc(label) + '</div>' +
      '<div class="kpi__value">' + esc(value) + '</div><div class="kpi__meta">' + esc(meta) + '</div></div></section>';
  }

  /* ---------------------------- Vender ---------------------------- */

  function viewVender() {
    var cats = ['Todas'];
    data.productos.forEach(function (p) { if (cats.indexOf(p.categoria) < 0) cats.push(p.categoria); });
    var terms = ui.buscar.trim().toLowerCase();
    var prods = data.productos.filter(function (p) {
      return p.activo && (ui.cat === 'Todas' || p.categoria === ui.cat) &&
        (!terms || p.nombre.toLowerCase().indexOf(terms) >= 0 || String(p.codigo || '').toLowerCase().indexOf(terms) >= 0);
    });
    var c = calc();
    var clientOptions = data.clientes.filter(function (x) { return x.activo; }).map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (ui.clienteId === x.id ? ' selected' : '') + '>' + esc(x.nombre) + ' ? debe ' + money(x.saldoUsd, 'USD') + '</option>';
    }).join('');
    var methodOptions = METODOS.map(function (m) {
      return '<option value="' + m.id + '">' + m.label + ' (' + m.moneda + ')</option>';
    }).join('');
    var items = ui.cart.length ? ui.cart.map(function (it, idx) {
      var p = buscarProducto(it.productId); if (!p) return '';
      var precio = itemPrecio(it, p);
      return '<div class="citem"><div><div class="citem__name">' + esc(p.nombre) + '</div>' +
        '<div class="citem__meta">' + money(precio * tasaValor(), 'Bs') + ' / ' + esc(it.unidad) + '</div>' +
        '<div class="citem__ctrls"><button class="iconbtn iconbtn--sm" data-action="qty-minus" data-idx="' + idx + '" aria-label="Quitar uno">' + ico('minus') + '</button>' +
        '<input class="qty" inputmode="decimal" value="' + esc(it.qty) + '" data-input="qty" data-idx="' + idx + '" aria-label="Cantidad">' +
        '<button class="iconbtn iconbtn--sm" data-action="qty-plus" data-idx="' + idx + '" aria-label="Agregar uno">' + ico('plus') + '</button>' +
        '<select class="unit" data-change="unit" data-idx="' + idx + '" aria-label="Unidad">' +
        unidadesPosibles(p.unidad).map(function (u) { return '<option' + (u === it.unidad ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select>' +
        '<button class="btn btn--sm btn--bad" data-action="remove-item" data-idx="' + idx + '">Quitar</button></div></div>' +
        '<div><div class="citem__total">' + money((num(it.qty) * precio - num(it.descuentoUsd)) * tasaValor(), 'Bs') + '</div>' +
        '<button class="btn btn--sm" data-action="desc-item" data-idx="' + idx + '">Desc.</button></div></div>';
    }).join('') : '<div class="empty">' + ico('cart') + '<div>Busca un producto para empezar la venta</div></div>';
    var payRows = ui.pagos.map(function (p, idx) {
      return '<div class="payrow"><span>' + esc(p.label) + ' · ' + esc(p.moneda) + '</span><span>' + money(p.monto, p.moneda) +
        ' <button class="btn btn--sm btn--bad" data-action="remove-pay" data-idx="' + idx + '" aria-label="Quitar pago">Quitar</button></span></div>';
    }).join('');
    var holds = data.holds.length ? '<div class="holds"><div class="card__title" style="font-size:var(--fs-sm);margin-bottom:8px">Ventas en espera</div>' +
      data.holds.map(function (h) {
        return '<div class="hold"><span>' + esc(h.nota || h.fecha) + ' · ' + money(h.totalUsd, 'USD') + '</span>' +
          '<button class="btn btn--sm" data-action="recover-hold" data-id="' + esc(h.id) + '">Recuperar</button></div>';
      }).join('') + '</div>' : '';
    var cambioSugerido = c.cambio > 0.005 ? c.cambio : 0;
    var sugerencia = cambioSugerido ? 'Sugerencia: ' + money(Math.floor(cambioSugerido * 100) / 100, 'USD') +
      ' y el resto en Bs (' + money((cambioSugerido - Math.floor(cambioSugerido * 100) / 100) * tasaValor(), 'Bs') + ')' : '';
    return head('Vender', 'Busca por nombre o código. Puedes escribir cantidades con decimales.',
      '<button class="btn" data-action="hold-sale">' + ico('archive') + ' Dejar en espera</button>') +
      '<div class="sell"><section>' +
      '<div class="searchbox">' + ico('search') + '<input id="buscar-producto" data-input="buscar" placeholder="Buscar arroz, queso, código..." value="' + esc(ui.buscar) + '">' +
      '<span class="kbd">F2</span></div>' +
      '<div class="chips">' + cats.map(function (cat) {
        return '<button class="chip' + (ui.cat === cat ? ' is-active' : '') + '" data-action="cat" data-cat="' + esc(cat) + '">' + esc(cat) + '</button>';
      }).join('') + '</div>' +
      '<div class="products" id="product-grid">' + (prods.length ? prods.map(function (p) {
        var low = num(p.stock) <= num(p.stockMinimo);
        var media = p.imagen ? '<img class="product__img" src="' + esc(p.imagen) + '" alt="">' : '<div class="product__icon">' + ico(catIcon(p.categoria)) + '</div>';
        return '<button class="product' + (low ? ' is-low' : '') + '" data-action="add-product" data-id="' + esc(p.id) + '">' +
          media +
          '<div class="product__name">' + esc(p.nombre) + '</div>' +
          '<div class="product__meta">' + esc(p.categoria) + ' · ' + qty(p.stock) + ' ' + esc(p.unidad) + '</div>' +
          '<div class="product__price">' + (ui.monedaVenta==='Bs' ? money(num(p.precioUsd)*tasaValor(),'Bs') : money(p.precioUsd,'USD')) + '</div>' +
          '<div class="product__bs">' + (ui.monedaVenta==='Bs' ? money(p.precioUsd,'USD') : money(num(p.precioUsd)*tasaValor(),'Bs')) + '</div></button>';
      }).join('') : '<div class="empty">' + ico('search') + '<div>No hay productos con ese nombre</div></div>') + '</div>' +
      '</section><aside class="cart" aria-label="Carrito de venta">' +
      '<div class="cart__head"><div class="card__title">Venta actual</div><div class="row" style="gap:6px"><button class="btn btn--sm' + (ui.monedaVenta==='USD'?' is-active':'') + '" data-action="set-moneda" data-moneda="USD">$ USD</button><button class="btn btn--sm' + (ui.monedaVenta==='Bs'?' is-active':'') + '" data-action="set-moneda" data-moneda="Bs">Bs</button><button class="btn btn--sm btn--bad" data-action="clear-cart" aria-label="Vaciar carrito">' + ico('trash') + ' Vaciar</button></div></div>' +
      '<div class="cart__items">' + items + '</div>' +
      '<div class="totals"><div class="totalrow"><span>Subtotal</span><span>' + (ui.monedaVenta === 'Bs' ? money(c.netoBs, 'Bs') : money(c.neto, 'USD')) + '</span></div>' +
      '<div class="totalrow"><span>IVA ' + esc(data.settings.iva) + '%</span><span>' + (ui.monedaVenta === 'Bs' ? money(c.ivaBs, 'Bs') : money(c.iva, 'USD')) + '</span></div>' +
      (data.settings.igtfActivo ? '<div class="totalrow"><span>IGTF ' + esc(data.settings.igtf) + '%</span><span>' + (ui.monedaVenta === 'Bs' ? money(c.igtfBs, 'Bs') : money(c.igtf, 'USD')) + '</span></div>' : '') +
      (ui.monedaVenta === 'Bs'
        ? '<div class="totalrow totalrow--big"><span>Total a cobrar</span><span aria-live="polite">' + money(c.totalBs, 'Bs') + '</span></div><div class="totalrow"><span>Equivalente en USD</span><span>' + money(c.total, 'USD') + '</span></div>'
        : '<div class="totalrow totalrow--big"><span>Total a cobrar</span><span aria-live="polite">' + money(c.total, 'USD') + '</span></div><div class="totalrow"><span>Equivalente en Bs</span><span>' + money(c.totalBs, 'Bs') + '</span></div>') +
      '</div>' +
      (ui.showDesc
        ? '<div class="field"><label for="desc-global">Descuento global (USD)</label><input id="desc-global" data-input="desc-global" inputmode="decimal" value="' + esc(ui.descGlobal || '') + '" placeholder="0,00"></div><div style="height:8px"></div><button class="btn btn--sm" data-action="toggle-desc">Ocultar descuento</button><div style="height:12px"></div>'
        : '<button class="btn btn--sm" data-action="toggle-desc">' + ico('plus') + ' Agregar descuento (opcional)</button><div style="height:12px"></div>') +
      '<div class="field"><label>Método de pago</label><div class="btn-group" id="pay-methods">' + METODOS.map(function(m){ return '<button type="button" class="btn btn--sm' + (ui.metodoPago===m.id?' is-active':'') + '" data-action="set-pay-method" data-value="' + m.id + '">' + esc(m.label) + '</button>'; }).join('') + '</div></div>' +
      '<div style="height:10px"></div>' +
      '<div class="split"><div class="field"><label for="pay-amount" id="pay-amount-label">Monto (' + ((METODOS.filter(function(x){return x.id===ui.metodoPago;})[0]||{}).moneda||'USD') + ')</label><input id="pay-amount" data-input="pay-amount" inputmode="decimal" placeholder="0,00" value="' + (function(){ var _m=(METODOS.filter(function(x){return x.id===ui.metodoPago;})[0]||{moneda:"USD"}); var _rest=Math.max(0,num(c.totalBs)-num(c.pagadoBs)); if(_rest<=0.001) return ""; var _v=_m.moneda==="Bs"?_rest:r2(_rest/(tasaValor()||1)); return num(_v).toFixed(2); })() + '"></div>' +
      '<div class="field"><label>&nbsp;</label><button class="btn btn--block" data-action="add-pay">' + ico('plus') + ' Agregar pago</button></div></div>' +
      '<div class="pays">' + payRows + '</div>' +
      '<div class="field"><label for="sale-client">Cliente (para fiado / crédito)</label><div class="row" style="gap:8px"><select id="sale-client" style="flex:1"><option value="">Sin cliente</option>' + clientOptions + '</select><button class="btn btn--sm" data-action="new-client-sale" aria-label="Crear cliente">' + ico('plus') + ' Nuevo</button></div></div>' +
      '<div class="vuelto-box" style="margin-top:10px;padding:14px;border-radius:12px;background:var(--surface-2,#f1f5f9);border:1px solid var(--border,#dbe3ef)">' +
      '<div style="font-size:13px;color:var(--muted,#64748b);font-weight:700;margin-bottom:6px">Cambio a devolver</div>' +
      '<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:baseline">' +
      '<div><span style="font-size:22px;font-weight:800;color:var(--ok,#16a34a)" id="vuelto-usd-disp">' + (c.cambio>0.01?money(c.cambio,'USD'):'$0,00') + '</span></div>' +
      '<div><span style="font-size:18px;font-weight:700;color:var(--text,#1a2742)" id="vuelto-bs-disp">' + (c.cambioBs>0.01?money(c.cambioBs,'Bs'):'Bs 0,00') + '</span></div>' +
      '</div></div>' +
      '<div class="field__hint" style="margin-top:6px">' + esc(sugerencia) + '</div>' +
      '<div style="height:14px"></div>' +
      '<button class="btn btn--primary btn--block" data-action="confirm-sale" style="height:56px;font-size:var(--fs-base)">' + ico('check') + ' Cobrar y guardar factura</button>' +
      holds + '</aside></div>';
  }

  /* ----------------------------- Caja ----------------------------- */

  function expected(turno) {
    var res = {};
    function add(moneda, metodo, monto) {
      var k = moneda + '|' + metodo;
      res[k] = (res[k] || 0) + num(monto);
    }
    add('USD', 'Fondo', turno.fondoUsd);
    add('Bs', 'Fondo', turno.fondoBs);
    turno.movimientos.forEach(function (m) {
      var monto = Math.abs(num(m.monto));
      if (m.tipo === 'salida' || m.tipo === 'vuelto' || m.tipo === 'anulacion') add(m.moneda, m.metodo || m.tipo, -monto);
      else if (m.tipo === 'anulacion_vuelto') add(m.moneda, m.metodo || 'Vuelto', monto);
      else add(m.moneda, m.metodo || 'Venta', monto);
    });
    return res;
  }
  function viewCaja() {
    var t = turnoAbierto();
    if (!t) {
      var historial = data.turnos.filter(function (x) { return x.cerrada; }).slice(0, 8).map(function (x) {
        return '<tr><td>' + fechaHora(x.apertura) + '</td><td>' + esc(x.usuarioNombre || '') + '</td>' +
          '<td>' + money(x.fondoUsd, 'USD') + ' / ' + money(x.fondoBs, 'Bs') + '</td><td>' + (x.cierre ? fechaHora(x.cierre) : '') + '</td></tr>';
      }).join('');
      return head('Caja', 'Abre la caja con el fondo real de cada moneda antes de vender.',
        '') +
        '<div class="grid grid--2"><section class="card"><div class="card__head"><div class="card__title">Abrir turno</div></div>' +
        '<div class="form-grid"><div class="field"><label for="fondo-usd">Fondo en USD</label><input id="fondo-usd" inputmode="decimal" placeholder="20,00"></div>' +
        '<div class="field"><label for="fondo-bs">Fondo en Bs</label><input id="fondo-bs" inputmode="decimal" placeholder="2500,00"></div></div>' +
        '<div style="height:16px"></div><button class="btn btn--primary btn--block" data-action="open-shift">' + ico('cash') + ' Abrir caja</button>' +
        '<div class="field__hint" style="margin-top:12px">El fondo queda guardado y se usa para calcular el cierre.</div></section>' +
        '<section class="card"><div class="card__head"><div class="card__title">Turnos cerrados</div></div>' +
        (historial ? '<div class="tablewrap"><table><thead><tr><th>Apertura</th><th>Cajero</th><th>Fondo</th><th>Cierre</th></tr></thead><tbody>' + historial + '</tbody></table></div>' : '<div class="empty">Aún no hay turnos cerrados</div>') +
        '</section></div>';
    }
    var exp = expected(t);
    var filas = Object.keys(exp).map(function (k) {
      var p = k.split('|');
      return '<tr><td>' + esc(p[0]) + '</td><td>' + esc(p[1]) + '</td><td class="num">' + money(exp[k], p[0]) + '</td>' +
        '<td><input data-input="declared" data-key="' + esc(k) + '" inputmode="decimal" placeholder="0,00" aria-label="Declarado ' + esc(k) + '"></td></tr>';
    }).join('');
    var movs = t.movimientos.slice(-12).reverse().map(function (m) {
      return '<tr><td>' + fechaHora(m.fecha) + '</td><td>' + esc(m.tipo) + '</td><td>' + esc(m.metodo || m.motivo || '') + '</td>' +
        '<td class="num">' + money(m.monto, m.moneda) + '</td></tr>';
    }).join('');
    return head('Caja abierta', 'Iniciada ' + fechaHora(t.apertura) + ' por ' + esc(t.usuarioNombre || ''),
      '<button class="btn btn--warn" data-action="close-shift">' + ico('check') + ' Cerrar caja</button>') +
      '<div class="grid grid--2"><section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Cuadre por moneda y método</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Moneda</th><th>Método</th><th class="num">Esperado</th><th>Declarado</th></tr></thead><tbody>' + (filas || '<tr><td colspan="4"><div class="empty">Sin movimientos</div></td></tr>') + '</tbody></table></div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Salida de caja</div></div>' +
      '<div class="form-grid"><div class="field"><label for="salida-metodo">Método</label><select id="salida-metodo"><option>Efectivo USD</option><option>Efectivo Bs</option><option>Pago Móvil</option><option>Transferencia</option></select></div>' +
      '<div class="field"><label for="salida-moneda">Moneda</label><select id="salida-moneda"><option>USD</option><option>Bs</option></select></div>' +
      '<div class="field"><label for="salida-monto">Monto</label><input id="salida-monto" inputmode="decimal" placeholder="0,00"></div>' +
      '<div class="field"><label for="salida-motivo">Motivo</label><input id="salida-motivo" placeholder="Ej. hielo"></div></div>' +
      '<div style="height:14px"></div><button class="btn btn--block" data-action="add-salida">' + ico('minus') + ' Registrar salida</button>' +
      '<div class="field__hint" style="margin-top:12px">La diferencia se calcula en la moneda donde ocurrió.</div></section></div>' +
      '<section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">últimos movimientos</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Hora</th><th>Tipo</th><th>Método / motivo</th><th class="num">Monto</th></tr></thead><tbody>' + (movs || '<tr><td colspan="4"><div class="empty">Sin movimientos</div></td></tr>') + '</tbody></table></div></section>';
  }

  /* --------------------------- Clientes --------------------------- */

  function viewClientes() {
    var rows = data.clientes.map(function (c) {
      return '<tr><td><div class="row"><div class="avatar">' + esc(initials(c.nombre)) + '</div><div class="row__main">' +
        '<div class="row__title">' + esc(c.nombre) + '</div><div class="row__sub">' + esc(c.telefono || 'Sin teléfono') + '</div></div></div></td>' +
        '<td class="num">' + money(c.saldoUsd, 'USD') + '<div class="row__sub">' + money(num(c.saldoUsd)*tasaValor(),'Bs') + '</div></td>' +
        '<td class="num">' + money(c.limiteUsd, 'USD') + '<div class="row__sub">' + money(num(c.limiteUsd)*tasaValor(),'Bs') + '</div></td>' +
        '<td>' + (c.etiqueta ? '<span class="pill pill--bad">' + esc(c.etiqueta) + '</span>' : '<span class="pill pill--good">Al día</span>') + '</td>' +
        '<td><div class="row" style="flex-wrap:wrap"><button class="btn btn--sm" data-action="abono" data-id="' + esc(c.id) + '">Abono</button>' +
        '<button class="btn btn--sm" data-action="estado-cliente" data-id="' + esc(c.id) + '">Estado</button>' +
        (num(c.saldoUsd)>0 ? '<button class="btn btn--sm" data-action="wa-deuda" data-id="' + esc(c.id) + '">' + ico('chat') + ' WhatsApp</button>' : '') +
        '</div></td></tr>';
    }).join('');
    var deudores = data.clientes.filter(function(c){ return c.activo && num(c.saldoUsd)>0; });
    var recRows = deudores.map(function(c){
      return '<tr><td>' + esc(c.nombre) + '</td><td>' + esc(c.telefono||'Sin teléfono') + '</td><td class="num">' + money(c.saldoUsd,'USD') + '</td><td class="num">' + money(num(c.saldoUsd)*tasaValor(),'Bs') + '</td><td><button class="btn btn--sm" data-action="wa-deuda" data-id="' + esc(c.id) + '">' + ico('chat') + ' WhatsApp</button></td></tr>';
    }).join('');
    return head('Clientes y fiado', 'El fiado se lleva en dólares; los abonos se convierten a la tasa del día.', '') +
      '<div class="grid grid--2"><section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Lista de clientes</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Cliente</th><th class="num">Debe</th><th class="num">Límite</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Nuevo cliente</div></div>' +
      '<div class="form-grid"><div class="field"><label for="cl-nombre">Nombre</label><input id="cl-nombre" placeholder="Nombre y apellido"></div>' +
      '<div class="field"><label for="cl-tel">Teléfono</label><input id="cl-tel" placeholder="0414-0000000"></div>' +
      '<div class="field"><label for="cl-limite">Límite USD</label><input id="cl-limite" inputmode="decimal" value="30"></div>' +
      '<div class="field"><label for="cl-etiqueta">Etiqueta</label><select id="cl-etiqueta"><option value="">Ninguna</option><option>Moroso</option><option>Preferido</option></select></div></div>' +
      '<div style="height:14px"></div><button class="btn btn--primary btn--block" data-action="add-client">' + ico('plus') + ' Guardar cliente</button></section></div>' +
      '<section class="card card--flush" style="margin-top:18px"><div class="card__head" style="padding:20px 20px 0"><div><div class="card__title">Recordatorios de cobro por WhatsApp</div><div class="card__sub">Mensaje amigable con monto en USD y Bs. Se abre WhatsApp con el texto listo; t? solo presionas enviar.</div></div><span class="pill pill--warn">' + deudores.length + ' pendientes</span></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Cliente</th><th>Teléfono</th><th class="num">Debe USD</th><th class="num">Debe Bs</th><th>Acción</th></tr></thead><tbody>' + (recRows || '<tr><td colspan="5"><div class="empty">No hay clientes con saldo pendiente</div></td></tr>') + '</tbody></table></div></section>';
  }

  /* -------------------------- Productos -------------------------- */

  function viewProductos() {
    var ed = ui.editProductId ? data.productos.filter(function (p) { return p.id === ui.editProductId; })[0] : null;
    var q = String(ui.productQuery || '').toLowerCase().trim();
    var list = data.productos.filter(function (p) {
      if (!q) return true;
      var hay = (String(p.nombre||'') + ' ' + String(p.codigo||'') + ' ' + String(p.categoria||'')).toLowerCase().trim();
      return hay.indexOf(q) >= 0;
    });
    var rows = list.map(function (p) {
      var thumb = p.imagen ? '<img class="avatar avatar--img" src="' + esc(p.imagen) + '" alt="">' : '<div class="avatar">' + ico(catIcon(p.categoria)) + '</div>';
      return '<tr><td style="white-space:nowrap"><button class="btn btn--sm" data-action="edit-product" data-id="' + esc(p.id) + '">' + ico('edit') + ' Editar</button> ' +
        '<button class="btn btn--sm btn--good" data-action="quick-stock" data-id="' + esc(p.id) + '">+ Stock</button> ' +
        '<button class="btn btn--sm" data-action="toggle-product" data-id="' + esc(p.id) + '">' + (p.activo ? 'Desactivar' : 'Activar') + '</button></td>' +
        '<td><div class="row">' + thumb + '<div class="row__main">' +
        '<div class="row__title">' + esc(p.nombre) + '</div><div class="row__sub">' + esc(p.codigo || 'Sin código') + ' · ' + esc(p.categoria) + '</div></div></div></td>' +
        '<td>' + esc(p.unidad) + '</td><td class="num">' + money(p.precioUsd, 'USD') + '</td>' +
        '<td class="num">' + money(num(p.precioUsd) * tasaValor(), 'Bs') + '</td>' +
        '<td class="num">' + qty(p.stock) + '</td>' +
        '<td>' + (num(p.stock) <= num(p.stockMinimo) ? '<span class="pill pill--warn">Bajo</span>' : '<span class="pill pill--good">OK</span>') + '</td></tr>';
    }).join('');
    var f = ed || { nombre: '', categoria: 'Abarrotes', codigo: '', precioUsd: '', costoUsd: '', unidad: 'un', stock: '', stockMinimo: '', proveedor: '', imagen: '', ivaAplica: true, vence: false };
    var cats = categorias();
    if (f.categoria && cats.indexOf(f.categoria) < 0) cats.push(f.categoria);
    var provs = proveedores();
    if (f.proveedor && provs.indexOf(f.proveedor) < 0) provs.push(f.proveedor);
    return head('Productos', 'Precios en USD; equivalentes en Bs con tasa vigente. Puedes exportar/importar productos en CSV (Excel).',
      '<button class="btn" data-action="export-products-csv">' + ico('download') + ' Exportar productos (CSV)</button>' +
      '<label class="btn" for="import-products-file">' + ico('upload') + ' Importar productos (CSV)</label>' +
      '<input id="import-products-file" type="file" accept=".csv,text/csv" data-change="import-products-csv" hidden>') +
      '<div class="grid grid--2"><section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div><div class="card__title">Catálogo</div><div class="card__sub">' + list.length + ' de ' + data.productos.length + ' productos</div></div></div>' +
      '<div style="padding:0 20px 12px"><input id="product-search" class="input" placeholder="Buscar producto por nombre, código o categoría..." value="' + esc(ui.productQuery || '') + '" data-input="product-query"></div>' +
      '<div class="scrollx-top" id="prod-scroll-top"><div id="prod-scroll-top-inner"></div></div>' +
      '<div class="tablewrap" id="prod-tablewrap"><table><thead><tr><th>Acción</th><th>Producto</th><th>Unidad</th><th class="num">Precio USD</th><th class="num">Precio Bs</th><th class="num">Stock</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">' + (ed ? 'Editar producto' : 'Nuevo producto') + '</div>' +
      (ed ? '<button class="btn btn--sm" data-action="cancel-edit-product">Cancelar</button>' : '') + '</div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="pr-nombre">Nombre</label><input id="pr-nombre" value="' + esc(f.nombre) + '" placeholder="Ej. Arroz 1 kg"></div>' +
      '<div class="field"><label for="pr-cat">Categoría</label><select id="pr-cat">' + cats.map(function (c) { return '<option' + (f.categoria === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '<option value="__nueva__">+ Nueva categoría…</option></select>' +
      '<input id="pr-cat-nueva" placeholder="Escribe la nueva categoría" style="display:none;margin-top:8px"></div>' +
      '<div class="field"><label for="pr-codigo">Código / barras</label><input id="pr-codigo" value="' + esc(f.codigo) + '" inputmode="text" autocomplete="off" placeholder="Escanea o escribe el código">' +
      '<div class="field__hint">Coloca el cursor aquí. y escanea; el código no se escribirá en otros campos.</div></div>' +
      '<div class="field"><label for="pr-costo">Costo USD</label><input id="pr-costo" data-input="pr-costo-usd" inputmode="decimal" value="' + esc(f.costoUsd) + '" placeholder="0,00"></div>' +
      '<div class="field"><label for="pr-costo-bs">Costo Bs</label><input id="pr-costo-bs" data-input="pr-costo-bs" inputmode="decimal" value="' + esc(f.costoUsd ? (num(f.costoUsd) * tasaValor()).toFixed(2) : '') + '" placeholder="0,00"></div>' +
      '<div class="field"><label for="pr-margen">Ganancia (%)</label><input id="pr-margen" data-input="pr-margen" inputmode="decimal" value="' + esc((f.margen != null ? num(f.margen) : (num(f.costoUsd)>0 ? (((num(f.precioUsd)/num(f.costoUsd))-1)*100).toFixed(2) : '') )) + '" placeholder="30"></div>' +
      '<div class="field"><label for="pr-precio">Precio venta USD</label><input id="pr-precio" data-input="pr-precio-usd" inputmode="decimal" value="' + esc(f.precioUsd) + '" placeholder="0,00"></div>' +
      '<div class="field"><label for="pr-precio-bs">Precio venta Bs</label><input id="pr-precio-bs" data-input="pr-precio-bs" inputmode="decimal" value="' + esc(f.precioUsd ? (num(f.precioUsd) * tasaValor()).toFixed(2) : '') + '" placeholder="0,00"></div>' +
      '<div class="field"><label>Unidad de medida</label><input type="hidden" id="pr-unidad" value="' + esc(f.unidad || 'un') + '">' +
      '<div class="btn-group" id="pr-unidad-group">' + ['un','kg','g','l','ml','paq','caja','m'].map(function(u){ return '<button type="button" class="btn btn--sm' + ((f.unidad||'un')===u?' is-active':'') + '" data-action="set-pr-unit" data-value="' + u + '">' + u + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="pr-stock">Stock</label><input id="pr-stock" inputmode="decimal" value="' + esc(f.stock) + '"></div>' +
      '<div class="field"><label for="pr-min">Stock mínimo</label><input id="pr-min" inputmode="decimal" value="' + esc(f.stockMinimo) + '"></div>' +
      '<div class="field"><label for="pr-prov">Proveedor</label><select id="pr-prov"><option value="">Sin proveedor</option>' + provs.map(function (pr) { return '<option' + (f.proveedor === pr ? ' selected' : '') + '>' + esc(pr) + '</option>'; }).join('') + '<option value="__nuevo__">+ Nuevo proveedor…</option></select>' +
      '<input id="pr-prov-nuevo" placeholder="Nombre del proveedor" style="display:none;margin-top:8px"></div>' +
      '<div class="field"><label for="pr-imagen">Imagen del producto (opcional)</label><input id="pr-imagen" type="file" accept="image/*" capture="environment" data-change="product-image">' +
      '<input type="hidden" id="pr-imagen-data" value="' + esc(f.imagen || '') + '">' +
      '<div id="pr-imagen-preview" class="img-preview">' + (f.imagen ? '<img src="' + esc(f.imagen) + '" alt="Vista previa" loading="lazy" decoding="async"><button type="button" class="btn btn--sm btn--bad" data-action="clear-product-image">Quitar imagen</button>' : '<span class="field__hint">Puedes subir una foto; se guarda en este navegador.</span>') + '</div></div>' +
      '<label class="check"><input type="checkbox" id="pr-iva"' + (f.ivaAplica ? ' checked' : '') + '> Aplica IVA</label>' +
      '<label class="check"><input type="checkbox" id="pr-vence"' + (f.vence ? ' checked' : '') + '> Maneja vencimiento</label></div>' +
      '<div style="height:14px"></div><button class="btn btn--primary btn--block" data-action="save-product">' + ico('save') + ' Guardar producto</button></section></div>';
  }


  /* -------------------------- Imágenes -------------------------- */

  function resizeImageFile(file, maxW, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = maxW || 320;
        if (w > max || h > max) {
          if (w > h) { h = Math.round(h * max / w); w = max; }
          else { w = Math.round(w * max / h); h = max; }
        }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,w,h); ctx.drawImage(img,0,0,w,h);
        var dataUrl = c.toDataURL('image/jpeg', 0.72);
        cb(null, dataUrl);
      };
      img.onerror = function () { cb(new Error('No se pudo leer la imagen')); };
      img.src = String(reader.result || '');
    };
    reader.onerror = function () { cb(new Error('No se pudo leer el archivo')); };
    reader.readAsDataURL(file);
  }

    function viewImagenes() {
    var imgs = data.imagenes || [];
    var sin = data.productos.filter(function (p) { return p.activo && !p.imagen; }).length;
    var cards = imgs.slice().reverse().map(function (im) {
      var prod = buscarProducto(im.productoId);
      var sel = '<option value="">Sin asignar</option>' + data.productos.filter(function(p){return p.activo;}).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (im.productoId === p.id ? ' selected' : '') + '>' + esc(p.nombre) + '</option>';
      }).join('');
      return '<div class="gitem">' +
        '<img src="' + esc(im.dataUrl) + '" alt="" loading="lazy" decoding="async">' +
        '<div class="gitem__name">' + esc(im.nombre || 'Imagen') + (prod ? ' ? <b style="color:var(--good)">' + esc(prod.nombre) + '</b>' : ' ? <span style="color:var(--warn)">Sin asignar</span>') + '</div>' +
        '<select data-change="assign-image" data-id="' + esc(im.id) + '">' + sel + '</select>' +
        '<div class="gitem__row"><button class="btn btn--sm btn--bad" data-action="delete-image" data-id="' + esc(im.id) + '">' + ico('trash') + ' Quitar</button></div>' +
        '</div>';
    }).join('');

    var catalogo = (window.CATALOGO_BODEGA || []).slice();
    var qcat = String(ui.catalogSearch || '').toLowerCase().trim();
    var bajo = data.settings.rendimiento === 'bajo';
    var catFil = qcat ? catalogo.filter(function(f){ return f.toLowerCase().replace(/[_\-]/g,' ').indexOf(qcat) >= 0; }) : catalogo;
    var catShow = (bajo && !qcat) ? [] : catFil.slice(0, bajo ? 24 : 48);
    var catCards = catShow.map(function(file){
      var src = 'catalogo/' + file;
      var usedBy = data.productos.filter(function(p){ return p.imagen === src; })[0];
      var nice = file.replace(/\.[a-z0-9]+$/i,'').replace(/[_\-]+/g,' ');
      var sel2 = '<option value="">Asignar a producto</option>' + data.productos.filter(function(p){return p.activo;}).map(function(p){
        return '<option value="' + esc(p.id) + '"' + (usedBy && usedBy.id===p.id ? ' selected' : '') + '>' + esc(p.nombre) + '</option>';
      }).join('');
      return '<div class="gitem">' +
        '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' +
        '<div class="gitem__name">' + esc(nice) + (usedBy ? ' ? <b style="color:var(--good)">' + esc(usedBy.nombre) + '</b>' : '') + '</div>' +
        '<select data-change="assign-catalog" data-src="' + esc(src) + '">' + sel2 + '</select>' +
        '</div>';
    }).join('');

    return head('Imágenes de productos', 'Usa el catálogo incluido o sube tus propias fotos. Asigna cualquier imagen a un producto.', '') +
      '<div class="grid grid--2">' +
      '<section class="card"><div class="card__head"><div class="card__title">Subir imágenes propias</div><span class="pill pill--info">' + imgs.length + ' propias</span></div>' +
      '<div class="field"><label for="img-bulk">Selecciona una o varias fotos</label>' +
      '<input id="img-bulk" type="file" accept="image/*" multiple data-change="bulk-images"></div>' +
      '<div class="field__hint" style="margin-top:10px">Consejo: toma las fotos con tu teléfono y súbelas aquí.. Se comprimen automáticamente.</div>' +
      '<div style="height:12px"></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-action="auto-assign-images">' + ico('spark') + ' Auto-asignar por nombre</button>' +
      '<button class="btn btn--bad" data-action="clear-unassigned-images">' + ico('trash') + ' Borrar no asignadas</button></div>' +
      '<div class="field__hint" style="margin-top:10px">' + sin + ' producto(s) aún sin imagen.</div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Galería propia</div></div>' +
      (cards ? '<div class="gallery">' + cards + '</div>' : '<div class="empty">' + ico('image') + '<div>No hay imágenes propias todavía.</div></div>') +
      '</section></div>' +
      '<section class="card" style="margin-top:18px"><div class="card__head"><div><div class="card__title">Catálogo incluido de bodega</div><div class="card__sub">' + catalogo.length + ' imágenes disponibles. Busca y asigna la que quieras a cualquier producto.</div></div>' +
      '<span class="pill pill--info">' + catFil.length + ' imágenes</span></div>' +
      '<div class="field" style="margin-bottom:14px"><label for="cat-search">Buscar en catálogo</label><input id="cat-search" data-input="catalog-search" placeholder="Ej: harina, aceite, coca cola..." value="' + esc(ui.catalogSearch || '') + '"></div>' +
      ((bajo && !qcat) ? '<div class="empty">' + ico('image') + '<div>Modo bajo rendimiento: escribe para buscar imágenes (se cargan pocas para evitar lentitud).</div></div>' : (Array.isArray(catCards) && catCards.length ? '<div class="gallery">' + catCards.join('') + '</div>' : '<div class="empty">' + ico('image') + '<div>No se encontraron imágenes en el catálogo.</div></div>')) +
      '' +
      '</section>';
  }

  function viewEntradas() {
    var opts = data.productos.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nombre) + ' (' + esc(p.unidad) + ')</option>'; }).join('');
    var lots = data.lotes.slice().reverse().map(function (l) {
      var p = buscarProducto(l.productoId);
      return '<tr><td>' + esc(p ? p.nombre : '') + '</td><td class="num">' + qty(l.cantidad) + ' ' + esc(p ? p.unidad : '') + '</td>' +
        '<td class="num">' + money(l.costoUsd, 'USD') + '</td><td>' + esc(l.vencimiento || 'Sin fecha') + '</td><td>' + esc(l.proveedor || '') + '</td></tr>';
    }).join('');
    return head('Entradas de mercancía', 'Cada compra crea un lote con costo y vencimiento.', '') +
      '<div class="grid grid--2"><section class="card"><div class="card__head"><div class="card__title">Registrar entrada</div></div>' +
      '<div class="form-grid"><div class="field"><label for="en-producto">Producto</label><select id="en-producto">' + opts + '</select></div>' +
      '<div class="field"><label for="en-cant">Cantidad</label><input id="en-cant" inputmode="decimal" placeholder="10"></div>' +
      '<div class="field"><label for="en-costo">Costo USD por unidad base</label><input id="en-costo" data-input="en-costo-usd" inputmode="decimal" placeholder="0,95"></div>' +
      '<div class="field"><label for="en-costo-bs">Costo Bs por unidad base</label><input id="en-costo-bs" data-input="en-costo-bs" inputmode="decimal" placeholder="0,00"></div>' +
      '<div class="field"><label for="en-lote">Lote / factura</label><input id="en-lote" placeholder="L-2401"></div>' +
      '<div class="field"><label for="en-vence">Vencimiento</label><input id="en-vence" type="date"></div>' +
      '<div class="field"><label for="en-prov">Proveedor</label><input id="en-prov" placeholder="Nombre del proveedor"></div></div>' +
      '<div style="height:14px"></div><button class="btn btn--primary btn--block" data-action="add-entry">' + ico('truck') + ' Guardar entrada</button></section>' +
      '<section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Lotes registrados</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Costo</th><th>Vence</th><th>Proveedor</th></tr></thead><tbody>' +
      (lots || '<tr><td colspan="5"><div class="empty">Sin lotes registrados</div></td></tr>') + '</tbody></table></div></section></div>';
  }

  /* --------------------------- Alertas --------------------------- */

  function viewAlertas() {
    var hoyS = today();
    var vence = data.lotes.filter(function (l) {
      if (!l.vencimiento) return false;
      var diff = (new Date(l.vencimiento) - new Date(hoyS)) / 86400000;
      return diff <= 7;
    });
    var bajo = data.productos.filter(function (p) { return p.activo && num(p.stock) <= num(p.stockMinimo); });
    var opts = data.productos.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nombre) + '</option>'; }).join('');
    return head('Alertas', 'Reposición, vencimientos y mermas: lo que se pierde si no se anota.', '') +
      '<div class="grid grid--2"><section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Stock bajo</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Producto</th><th class="num">Stock</th><th class="num">Mínimo</th><th>Faltan</th></tr></thead><tbody>' +
      (bajo.length ? bajo.map(function (p) {
        return '<tr><td>' + esc(p.nombre) + '</td><td class="num">' + qty(p.stock) + '</td><td class="num">' + qty(p.stockMinimo) + '</td>' +
          '<td><span class="pill pill--warn">' + qty(Math.max(0, num(p.stockMinimo) - num(p.stock))) + ' ' + esc(p.unidad) + '</span></td></tr>';
      }).join('') : '<tr><td colspan="4"><div class="empty">Sin alertas de stock</div></td></tr>') + '</tbody></table></div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Registrar merma</div></div>' +
      '<div class="form-grid"><div class="field"><label for="me-producto">Producto</label><select id="me-producto">' + opts + '</select></div>' +
      '<div class="field"><label for="me-cant">Cantidad</label><input id="me-cant" inputmode="decimal" placeholder="1"></div>' +
      '<div class="field"><label for="me-motivo">Motivo</label><input id="me-motivo" placeholder="Vencido / dañado / conteo"></div></div>' +
      '<div style="height:14px"></div><button class="btn btn--warn btn--block" data-action="add-merma">' + ico('alert') + ' Descontar merma</button></section></div>' +
      '<section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Próximos a vencer</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Producto</th><th class="num">Lote</th><th>Vencimiento</th><th class="num">Costo</th></tr></thead><tbody>' +
      (vence.length ? vence.map(function (l) {
        var p = buscarProducto(l.productoId);
        return '<tr><td>' + esc(p ? p.nombre : '') + '</td><td class="num">' + qty(l.cantidad) + '</td>' +
          '<td><span class="pill pill--warn">' + esc(l.vencimiento) + '</span></td><td class="num">' + money(l.costoUsd, 'USD') + '</td></tr>';
      }).join('') : '<tr><td colspan="4"><div class="empty">No hay lotes por vencer en 7 días</div></td></tr>') + '</tbody></table></div></section>';
  }

  /* -------------------------- Reportes -------------------------- */

  function tasaVenta(s) { return num(s.tasa) || tasaValor() || 1; }
  function totalesVenta(s) {
    var rate = tasaVenta(s);
    // Ventas nuevas: los Bs son la fuente de verdad (guardados en la venta).
    var esBs = num(s.totalBs) > 0 && num(s.subtotalBs) > 0;
    var items = (s.items || []).map(function (it) {
      var p = buscarProducto(it.productId);
      var grava = it.ivaAplica != null ? !!it.ivaAplica : (p ? !!p.ivaAplica : (it.ivaAplica !== false));
      return { producto: it.nombre || (p ? p.nombre : ''), qty: num(it.qty), unidad: it.unidad,
        totalUsd: num(it.totalUsd), grava: grava,
        totalBsLinea: it.totalBs != null ? num(it.totalBs) : r2(num(it.totalUsd) * rate) };
    });
    if (esBs) {
      var lineSumBs = items.reduce(function (a, x) { return a + x.totalBsLinea; }, 0);
      var netoBs = num(s.subtotalBs) || lineSumBs;
      var scaleBs = lineSumBs > 0 ? netoBs / lineSumBs : 1;
      var baseGravBs = 0;
      items.forEach(function (x) {
        x.baseBs = r2(x.totalBsLinea * scaleBs);
        x.baseUsd = r2(x.baseBs / rate);
        if (x.grava) baseGravBs = r2(baseGravBs + x.baseBs);
      });
      var ivaBsVenta = num(s.ivaBs);
      items.forEach(function (x) {
        x.ivaBs = x.grava && baseGravBs > 0 ? r2(ivaBsVenta * (x.baseBs / baseGravBs)) : 0;
        x.ivaUsd = r2(x.ivaBs / rate);
        x.totalBs = r2(x.baseBs + x.ivaBs);
      });
      return { rate: rate, items: items, netoBs: r2(num(s.subtotalBs)), baseGravableBs: r2(num(s.baseBs)),
        exentoBs: r2(num(s.exentoBs)), ivaBs: r2(num(s.ivaBs)), igtfBs: r2(num(s.igtfBs)),
        totalBs: r2(num(s.totalBs)), totalUsd: num(s.totalUsd) };
    }
    // Compatibilidad: venta antigua guardada solo en USD (se recalcula igual que antes).
    var lineSum = items.reduce(function (a, x) { return a + x.totalUsd; }, 0);
    var netoUsd = num(s.subtotalUsd) || lineSum;
    var scale = lineSum > 0 ? netoUsd / lineSum : 1;
    var baseGravUsd = 0, exentoUsd = 0;
    items.forEach(function (x) {
      x.baseUsd = r2(x.totalUsd * scale);
      if (x.grava) baseGravUsd = r2(baseGravUsd + x.baseUsd); else exentoUsd = r2(exentoUsd + x.baseUsd);
    });
    var ivaUsd = num(s.ivaUsd);
    items.forEach(function (x) {
      x.ivaUsd = x.grava && baseGravUsd > 0 ? r2(ivaUsd * (x.baseUsd / baseGravUsd)) : 0;
      x.baseBs = r2(x.baseUsd * rate);
      x.ivaBs = r2(x.ivaUsd * rate);
      x.totalBs = r2(x.baseBs + x.ivaBs);
    });
    return { rate: rate, items: items, netoBs: r2(netoUsd * rate), baseGravableBs: r2(baseGravUsd * rate),
      exentoBs: r2(exentoUsd * rate), ivaBs: r2(ivaUsd * rate), igtfBs: r2(num(s.igtfUsd) * rate),
      totalBs: r2(num(s.totalUsd) * rate), totalUsd: num(s.totalUsd) };
  }
  function agregarVentas(vs) {
    var t = { facturas: vs.length, netoBs: 0, baseGravableBs: 0, exentoBs: 0, ivaBs: 0, igtfBs: 0,
      totalBs: 0, totalUsd: 0, fiadoBs: 0, metodos: {}, productos: {} };
    vs.forEach(function (s) {
      var tv = totalesVenta(s);
      t.netoBs = r2(t.netoBs + tv.netoBs);
      t.baseGravableBs = r2(t.baseGravableBs + tv.baseGravableBs);
      t.exentoBs = r2(t.exentoBs + tv.exentoBs);
      t.ivaBs = r2(t.ivaBs + tv.ivaBs);
      t.igtfBs = r2(t.igtfBs + tv.igtfBs);
      t.totalBs = r2(t.totalBs + tv.totalBs);
      t.totalUsd = r2(t.totalUsd + tv.totalUsd);
      t.fiadoBs = r2(t.fiadoBs + (s.fiadoBs != null ? num(s.fiadoBs) : num(s.fiadoUsd) * tv.rate));
      (s.pagos || []).forEach(function (p) {
        var b = p.moneda === 'Bs' ? num(p.monto) : r2(num(p.monto) * tv.rate);
        t.metodos[p.label] = r2((t.metodos[p.label] || 0) + b);
      });
      tv.items.forEach(function (x) {
        if (!t.productos[x.producto]) t.productos[x.producto] = { qty: 0, baseBs: 0, ivaBs: 0, totalBs: 0, grava: x.grava, unidad: x.unidad || 'un' };
        var a = t.productos[x.producto];
        a.qty = r3(a.qty + x.qty); a.baseBs = r2(a.baseBs + x.baseBs); a.ivaBs = r2(a.ivaBs + x.ivaBs); a.totalBs = r2(a.totalBs + x.totalBs);
      });
    });
    return t;
  }
  function productosOrdenados(t) {
    return Object.keys(t.productos).map(function (k) {
      var x = t.productos[k];
      return { producto: k, qty: x.qty, unidad: x.unidad || 'un', baseBs: x.baseBs, ivaBs: x.ivaBs, totalBs: x.totalBs };
    }).sort(function (a, b) { return b.totalBs - a.totalBs; });
  }

  function viewReportes() {
    var hoy = today();
    var vs;
    if (ui.reportRange === 'hoy') {
      vs = ventasDesdeCierre();
    } else if (ui.reportRange === 'todos') {
      vs = data.ventas.filter(function (s) { return s.estado !== 'Anulada'; });
    } else {
      var dias = Math.max(1, num(ui.reportRange));
      var corte = new Date(); corte.setHours(0,0,0,0); corte.setDate(corte.getDate() - (dias - 1));
      vs = data.ventas.filter(function (s) { return new Date(s.fecha) >= corte && s.estado !== 'Anulada'; });
    }
    var t = agregarVentas(vs);
    var prods = productosOrdenados(t);
    var topRows = prods.slice(0, 8).map(function (x) {
      return '<tr><td>' + esc(x.producto) + '</td><td class="num">' + qty(x.qty) + '</td>' +
        '<td class="num">' + money(x.baseBs, 'Bs') + '</td><td class="num">' + money(x.ivaBs, 'Bs') + '</td>' +
        '<td class="num"><b>' + money(x.totalBs, 'Bs') + '</b></td></tr>';
    }).join('');
    var filasMet = Object.keys(t.metodos).sort().map(function (k) {
      return '<tr><td>' + esc(k) + '</td><td class="num"><b>' + money(t.metodos[k], 'Bs') + '</b></td></tr>';
    }).join('');
    var rows = vs.slice(-40).reverse().map(function (s) {
      var tv = totalesVenta(s);
      return '<tr><td>' + esc(s.factura) + '</td><td>' + fechaHora(s.fecha) + '</td><td>' + esc(s.clienteNombre || 'Contado') + '</td>' +
        '<td class="num">' + money(tv.baseGravableBs, 'Bs') + '</td>' +
        '<td class="num">' + money(tv.exentoBs, 'Bs') + '</td>' +
        '<td class="num">' + money(tv.ivaBs, 'Bs') + '</td>' +
        '<td class="num"><b>' + money(tv.totalBs, 'Bs') + '</b></td>' +
        '<td>' + esc(s.usuarioNombre || '') + '</td><td>' + (s.estado==='Anulada'?'<span class="pill pill--bad">Anulada</span>':'<span class="pill pill--ok">Cobrada</span>') + '</td>' +
        '<td>' + (s.estado!=='Anulada' && esAdmin() ? '<button class="btn btn--sm btn--bad" data-action="anular-venta" data-id="' + esc(s.id) + '">Anular</button>' : '') + '</td></tr>';
    }).join('');
    var rangoLabel = ui.reportRange === 'hoy' ? 'de hoy' : (ui.reportRange === 'todos' ? 'historico completo' : 'de los ultimos ' + ui.reportRange + ' dias');
    return head('Reportes', 'Reporte diario en bolivares (por defecto solo hoy). Puedes ver historial por rango sin perder ventas anteriores.',
      '<button class="btn" data-action="print-daily-report">' + ico('print') + ' Imprimir cierre del dia</button>' +
      '<button class="btn" data-action="reprint-last-close">' + ico('print') + ' Reimprimir ultimo cierre</button>' +
      '<button class="btn" data-action="export-csv">' + ico('download') + ' Exportar CSV (Bs)</button>' +
      '<button class="btn" data-action="backup">' + ico('save') + ' Respaldo JSON</button>') +
      '<div class="grid grid--kpi">' +
      kpi('Ventas ' + (ui.reportRange === 'hoy' ? 'de hoy' : 'del periodo'), money(t.totalBs, 'Bs'), t.facturas + ' facturas (' + rangoLabel + ')', '#4d7cff14') +
      kpi('Base gravable', money(t.baseGravableBs, 'Bs'), 'Sujeta a IVA ' + data.settings.iva + '%', '#5ce6ad14') +
      kpi('IVA recaudado', money(t.ivaBs, 'Bs'), 'Exento: ' + money(t.exentoBs, 'Bs'), '#78d2ff12') +
      kpi('Fiado del periodo', money(t.fiadoBs, 'Bs'), 'Por cobrar', '#ffd06b14') +
      '</div>' +
      '<div class="grid grid--2"><section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Facturas (en Bs)</div>' +
      '<select id="report-range" data-change="report-range" style="width:auto;height:42px">' +
      [['hoy', 'Hoy'], ['7', '7 días'], ['30', '30 días'], ['90', '90 días'], ['todos', 'Todo']].map(function (o) {
        return '<option value="' + o[0] + '"' + (ui.reportRange === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Factura</th><th>Fecha</th><th>Cliente</th><th class="num">Base</th><th class="num">Exento</th><th class="num">IVA</th><th class="num">Total Bs</th><th>Cajero</th><th>Estado</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="10"><div class="empty">No hay ventas en este periodo</div></td></tr>') + '</tbody></table></div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Productos vendidos (Bs)</div></div>' +
      (topRows ? '<div class="tablewrap"><table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Base</th><th class="num">IVA</th><th class="num">Total Bs</th></tr></thead><tbody>' + topRows + '</tbody></table></div>' : '<div class="empty">Sin datos</div>') +
      '<div style="height:14px"></div><div class="card__title" style="font-size:var(--fs-sm)">Pagos por método (Bs)</div>' +
      (filasMet ? '<div class="tablewrap"><table><thead><tr><th>Método</th><th class="num">Total Bs</th></tr></thead><tbody>' + filasMet + '</tbody></table></div>' : '<div class="empty">Sin pagos</div>') +
      '<div style="height:18px"></div><div class="card__title" style="font-size:var(--fs-sm)">Respaldo y restauración</div>' +
      '<div class="field__hint" style="margin:6px 0 12px">Guarda una copia completa en otro disco. Restaurar reemplaza todos los datos.</div>' +
      '<div class="row"><button class="btn btn--sm" data-action="backup">' + ico('download') + ' Descargar copia</button>' +
      '<label class="btn btn--sm" for="restore-file">' + ico('upload') + ' Restaurar JSON</label>' +
      '<input id="restore-file" type="file" accept="application/json,.json" data-change="restore" hidden></div>' +
      '<div style="height:10px"></div><div class="row"><button class="btn btn--sm" data-action="cloud-backup">' + ico('upload') + ' Respaldo nube</button>' +
      '<button class="btn btn--sm" data-action="cloud-restore">' + ico('download') + ' Restaurar nube</button></div>' +
      '<div style="height:12px"></div><button class="btn btn--sm btn--bad" data-action="clear-sales">' + ico('trash') + ' Borrar solo ventas</button>' +
      '</section></div>';
  }

  /* -------------------------- Usuarios -------------------------- */

  function viewUsuarios() {
    var u = ui.editUserId ? data.usuarios.filter(function (x) { return x.id === ui.editUserId; })[0] : null;
    var f = u || { nombre: '', pin: '', rol: 'cajero', activo: true };
    var rows = data.usuarios.map(function (x) {
      return '<tr><td><div class="row"><div class="avatar">' + esc(initials(x.nombre)) + '</div><div class="row__main">' +
        '<div class="row__title">' + esc(x.nombre) + '</div><div class="row__sub">PIN ' + esc(x.pin) + '</div></div></div></td>' +
        '<td>' + (x.rol === 'admin' ? 'Administrador' : 'Cajero') + '</td>' +
        '<td>' + (x.activo ? '<span class="pill pill--good">Activo</span>' : '<span class="pill pill--bad">Inactivo</span>') + '</td>' +
        '<td><button class="btn btn--sm" data-action="edit-user" data-id="' + esc(x.id) + '">' + ico('edit') + ' Editar</button></td></tr>';
    }).join('');
    var logs = data.audit.slice(0, 12).map(function (a) {
      return '<tr><td>' + fechaHora(a.fecha) + '</td><td>' + esc(a.accion) + '</td><td>' + esc(a.detalle) + '</td></tr>';
    }).join('');
    return head('Usuarios y auditoría', 'Cada anulación y cambio importante queda registrado.', '') +
      '<div class="grid grid--2"><section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Usuarios</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Rol</th><th>Estado</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">' + (u ? 'Editar usuario' : 'Nuevo usuario') + '</div>' +
      (u ? '<button class="btn btn--sm" data-action="cancel-edit-user">Cancelar</button>' : '') + '</div>' +
      '<div class="form-grid"><div class="field"><label for="us-nombre">Nombre</label><input id="us-nombre" value="' + esc(f.nombre) + '"></div>' +
      '<div class="field"><label for="us-pin">PIN (4 dígitos)</label><input id="us-pin" inputmode="numeric" maxlength="4" value="' + esc(f.pin) + '"></div>' +
      '<div class="field"><label for="us-rol">Rol</label><select id="us-rol"><option value="cajero"' + (f.rol === 'cajero' ? ' selected' : '') + '>Cajero</option>' +
      '<option value="admin"' + (f.rol === 'admin' ? ' selected' : '') + '>Administrador</option></select></div>' +
      '<label class="check"><input type="checkbox" id="us-activo"' + (f.activo ? ' checked' : '') + '> Usuario activo</label></div>' +
      '<div style="height:14px"></div><button class="btn btn--primary btn--block" data-action="save-user">' + ico('save') + ' Guardar usuario</button>' +
      '<div class="field__hint" style="margin-top:10px">El PIN se guarda localmente: es control de caja, no seguridad bancaria.</div></section></div>' +
      '<section class="card card--flush"><div class="card__head" style="padding:20px 20px 0"><div class="card__title">Historial de auditoría</div></div>' +
      '<div class="tablewrap"><table><thead><tr><th>Fecha</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>' + (logs || '<tr><td colspan="3"><div class="empty">Sin registros</div></td></tr>') + '</tbody></table></div></section>';
  }

  /* -------------------------- Ajustes -------------------------- */

  function viewAjustes() {
    var s = data.settings, t = s.tasa;
    return head('Ajustes', 'Datos del negocio, tasa de cambio, apariencia y herramientas de prueba.', '') +
      '<div class="grid grid--2"><section class="card"><div class="card__head"><div class="card__title">Datos del negocio</div></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="aj-razon">Razón social</label><input id="aj-razon" value="' + esc(s.razonSocial) + '"></div>' +
      '<div class="field"><label for="aj-rif">RIF</label><input id="aj-rif" value="' + esc(s.rif) + '"></div>' +
      '<div class="field"><label for="aj-dir">Dirección</label><input id="aj-dir" value="' + esc(s.direccion) + '"></div>' +
      '<div class="field"><label for="aj-tel">Teléfono</label><input id="aj-tel" value="' + esc(s.telefono) + '"></div>' +
      '<div class="field"><label for="aj-iva">IVA (%)</label><input id="aj-iva" inputmode="decimal" value="' + esc(s.iva) + '"></div>' +
      '<div class="field"><label for="aj-igtf">IGTF (%)</label><input id="aj-igtf" inputmode="decimal" value="' + esc(s.igtf) + '"></div>' +
      '<label class="check"><input type="checkbox" id="aj-igtf-on"' + (s.igtfActivo ? ' checked' : '') + '> Cobrar IGTF (solo sujetos pasivos especiales)</label>' +
      '<label class="check"><input type="checkbox" id="aj-glass"' + (s.glass !== false ? ' checked' : '') + '> Usar efecto cristal</label>' +
      '<label class="check"><input type="checkbox" id="aj-perf"' + (data.settings.rendimiento === 'bajo' ? ' checked' : '') + '> Modo de bajo rendimiento</label>' +
      '<div class="field"><label for="aj-papel">Ancho de impresora térmica</label><select id="aj-papel"><option value="58mm"' + (data.settings.papel==='58mm'?' selected':'') + '>58 mm (Xprinter / pequeña)</option><option value="80mm"' + (data.settings.papel==='80mm'?' selected':'') + '>80 mm</option></select></div></div>' +
      '<div style="height:14px"></div><button class="btn btn--primary btn--block" data-action="save-settings">' + ico('save') + ' Guardar ajustes</button></section>' +
      '<section class="card"><div class="card__head"><div class="card__title">Tasa de cambio</div>' +
      '<button class="btn btn--sm" data-action="refresh-rate">' + ico('refresh') + ' Actualizar ahora</button></div>' +
      '<div class="field__hint">Fuente: DolarApi Venezuela ? ve.dolarapi.com/v1/dolares</div>' +
      '<div style="height:12px"></div>' +
      '<div class="form-grid"><div class="field"><label>Oficial BCV</label><input id="aj-oficial" inputmode="decimal" value="' + esc(t.oficial) + '"></div>' +
      '<div class="field"><label>Paralelo</label><input id="aj-paralelo" inputmode="decimal" value="' + esc(t.paralelo) + '"></div>' +
      '<div class="field"><label>Tasa manual</label><input id="aj-manual" inputmode="decimal" value="' + esc(t.manual) + '"></div>' +
      '<div class="field"><label>Usar para precios</label><select id="aj-modo"><option value="oficial"' + (t.modo === 'oficial' ? ' selected' : '') + '>Oficial BCV</option>' +
      '<option value="paralelo"' + (t.modo === 'paralelo' ? ' selected' : '') + '>Paralelo</option>' +
      '<option value="manual"' + (t.modo === 'manual' ? ' selected' : '') + '>Manual</option></select></div></div>' +
      '<div class="field__hint" style="margin-top:10px">última actualización: ' + esc(fechaHora(t.fecha)) + ' ? Origen: ' + esc(t.origen || 'local') + '</div>' +
      '<div style="height:14px"></div><button class="btn btn--block" data-action="save-rate">' + ico('check') + ' Guardar tasa elegida</button></section></div>' +
      '<section class="card"><div class="card__head"><div class="card__title">Herramientas de prueba</div></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:10px">' +
      '<button class="btn btn--warn" data-action="reset-demo">' + ico('refresh') + ' Reiniciar datos de prueba</button>' +
      '<button class="btn btn--bad" data-action="reset-empty">' + ico('trash') + ' Reinicio de cero (borrar todo)</button>' +
      '<button class="btn" data-action="guide-open">' + ico('help') + ' Ver guía de uso</button>' +
      '<button class="btn" data-action="download-print-bat">' + ico('download') + ' Descargar acceso impresión directa (.bat)</button>' +
      '<button class="btn btn--bad" data-action="clear-sales">' + ico('trash') + ' Borrar solo ventas</button>' +
      '<button class="btn" data-action="backup">' + ico('download') + ' Descargar respaldo</button>' +
      '<label class="btn" for="restore-file">' + ico('upload') + ' Restaurar JSON</label>' +
      '<input id="restore-file" type="file" accept=".json,application/json" data-change="restore" hidden>' +
      '</div><div class="field__hint" style="margin-top:12px">"Datos de prueba" carga ejemplos. "Reinicio de cero" borra productos, clientes, ventas, imágenes y deja el sistema vacío (conserva un usuario Administrador). Ambos piden doble confirmación.</div>' +
      '<div class="field__hint">Versión 1.0 ? ThanPos ? Datos guardados en este navegador (localStorage). Respalda tu copia con frecuencia.</div></section>';
  }

  /* --------------------------- Acciones --------------------------- */

  function addProduct(id) {
    var p = buscarProducto(id);
    if (!p || !p.activo) return;
    if (num(p.stock) <= 0) { toast('Sin stock: ' + p.nombre); return; }
    var existing = ui.cart.filter(function (it) { return it.productId === id && it.unidad === p.unidad; })[0];
    var step = isDecimalUnit(p.unidad) ? 0.1 : 1;
    if (existing) {
      var nq = num(existing.qty) + step;
      if (nq * factor(existing.unidad, p.unidad) > num(p.stock) + 0.0001) { toast('Stock insuficiente: ' + qty(p.stock) + ' ' + p.unidad); return; }
      existing.qty = normQty(nq, existing.unidad);
    } else {
      var initQ = Math.min(step, num(p.stock));
      ui.cart.push({ productId: id, qty: normQty(initQ, p.unidad), unidad: p.unidad, descuentoUsd: 0 });
    }
    render(true);
    toast('Agregado: ' + p.nombre);
  }
  function resetCart() {
    ui.cart = []; ui.pagos = []; ui.descGlobal = 0; ui.clienteId = ''; ui.holdId = null;
  }
  function confirmarVenta() {
    if (window.ThanPos && window.ThanPos.isSuspended && window.ThanPos.isSuspended()) { toast('Cuenta suspendida por el administrador. No se pueden registrar ventas.'); return; }
    if (ui.confirmando) return;
    if (!turnoAbierto()) { toast('Abre la caja antes de cobrar.'); render(); return; }
    if (!ui.cart.length) { toast('Agrega productos a la venta'); return; }
    ui.confirmando = true;
    var sc = document.getElementById('sale-client'); if (sc) ui.clienteId = sc.value || '';
    var pendingAdded = false;
    var pendingAmt = num((document.getElementById('pay-amount') || {}).value);
    if (pendingAmt > 0) {
      var metodoId = ui.metodoPago || 'efectivo_bs';
      var pm = METODOS.filter(function(x){return x.id===metodoId;})[0];
      if (pm) { ui.pagos.push({ id: pm.id, label: pm.label, moneda: pm.moneda, monto: pendingAmt }); pendingAdded = true; var pa=document.getElementById('pay-amount'); if(pa) pa.value=''; }
    }
    var c = calc();
    function rollbackPending(){ if(pendingAdded){ ui.pagos.pop(); pendingAdded=false; } ui.confirmando=false; }
    var esFiado = ui.pagos.some(function (p) { return p.id === 'fiado'; });
    var pagosContado = ui.pagos.filter(function (p) { return p.id !== 'fiado'; });
    var pagadoBs = r2(pagosContado.reduce(function (s, p) {
      return s + (p.moneda === 'Bs' ? num(p.monto) : num(p.monto) * (tasaValor() || 1));
    }, 0));
    var fiadoBs = esFiado ? Math.max(0, r2(c.totalBs - pagadoBs)) : 0;
    var fiadoUsd = r2(fiadoBs / (tasaValor() || 1));
    if (esFiado && !ui.clienteId) { rollbackPending(); toast('Selecciona el cliente para el fiado'); return; }
    if (!esFiado && ui.pagos.length === 0) { rollbackPending(); toast('Agrega al menos un método de pago'); return; }
    if (!esFiado && r2(pagadoBs + 0.01) < c.totalBs) { rollbackPending(); toast('El pago no cubre el total: faltan ' + money(c.totalBs - pagadoBs, 'Bs')); return; }
    var cambioBs = !esFiado && c.cambioBs > 0.01 ? r2(c.cambioBs) : 0;
    var vueltoBs = cambioBs;
    var vueltoUsd = r2(cambioBs / (tasaValor() || 1));
    var cambioUsd = vueltoUsd;
    for (var i = 0; i < ui.cart.length; i++) {
      var it = ui.cart[i], p = buscarProducto(it.productId);
      if (!p || num(p.stock) < itemBase(it, p)) { rollbackPending(); toast('Stock insuficiente: ' + (p ? p.nombre : 'producto')); return; }
    }
    var usuario = data.usuarios.filter(function (x) { return x.id === data.usuarioActivo; })[0];
    var cliente = data.clientes.filter(function (x) { return x.id === ui.clienteId; })[0];
    if (esFiado && cliente && num(cliente.saldoUsd) + fiadoUsd > num(cliente.limiteUsd)) {
      toast('El cliente supera su límite de fiado'); return;
    }
    var factura = 'F-' + String(data.settings.nextFactura++).padStart(6, '0');
    var tasaV = tasaValor() || 1;
    var items = ui.cart.map(function (it) {
      var p = buscarProducto(it.productId);
      var precio = itemPrecio(it, p);
      var lineaBs = r2(num(it.qty) * precio * tasaV);
      var descBs = r2(num(it.descuentoUsd) * tasaV);
      return { productId: p.id, nombre: p.nombre, qty: num(it.qty), unidad: it.unidad,
        precioUsd: precio, descuentoUsd: num(it.descuentoUsd), totalUsd: r2(num(it.qty) * precio - num(it.descuentoUsd)),
        ivaAplica: !!p.ivaAplica, precioBs: r2(precio * tasaV), descuentoBs: descBs,
        totalBs: r2(Math.max(0, lineaBs - descBs)) };
    });
    var venta = {
      id: uid('v'), factura: factura, fecha: new Date().toISOString(),
      usuarioId: data.usuarioActivo, usuarioNombre: usuario ? usuario.nombre : '',
      clienteId: esFiado && cliente ? cliente.id : '', clienteNombre: esFiado && cliente ? cliente.nombre : 'Contado',
      items: items, subtotalUsd: c.neto, descuentoUsd: c.descuentos, baseUsd: c.gravable,
      ivaUsd: c.iva, igtfUsd: c.igtf, totalUsd: c.total, tasa: tasaV, tasaLabel: tasaLabel(),
      monedaBase: 'Bs',
      subtotalBs: c.netoBs, baseBs: c.baseGravableBs, exentoBs: c.exentoBs, ivaBs: c.ivaBs,
      igtfBs: c.igtfBs, totalBs: c.totalBs, descuentoBs: c.descuentosBs,
      pagos: pagosContado.map(function (p) { return { id: p.id, label: p.label, moneda: p.moneda, monto: num(p.monto) }; })
        .concat(esFiado ? [{ id: 'fiado', label: 'Fiado', moneda: 'USD', monto: fiadoUsd }] : []),
      fiadoUsd: fiadoUsd, fiadoBs: fiadoBs, vueltoUsd: vueltoUsd, vueltoBs: vueltoBs,
      cambioUsd: cambioUsd, cambioBs: cambioBs, estado: 'Cobrada', notaFiscal: ''
    };
    items.forEach(function (it) {
      var p = buscarProducto(it.productId);
      p.stock = Math.max(0, num(p.stock) - itemBase({ qty: it.qty, unidad: it.unidad }, p));
    });
    pagosContado.forEach(function (p) { movimiento('venta', p.moneda, p.monto, p.label); });
    if (!esFiado && cambioUsd > 0) {
      // Registrar una sola salida de vuelto en USD para cuadrar caja (equivalente). No duplicar en Bs.
      movimiento('vuelto', 'USD', cambioUsd, 'Vuelto');
    }
    if (esFiado && cliente && fiadoUsd > 0) {
      cliente.saldoUsd = num(cliente.saldoUsd) + fiadoUsd;
    }
    data.ventas.push(venta);
    audit('Venta ' + factura, money(c.totalBs, 'Bs') + (esFiado ? ' ? fiado a ' + cliente.nombre : ''));
    if (ui.holdId) data.holds = data.holds.filter(function (h) { return h.id !== ui.holdId; });
    var guardado = save();
    resetCart();
    render();
    openDialog('Factura ' + factura, receiptHTML(venta),
      '<button class="btn" data-action="close-dialog">Cerrar</button>' +
      (esAdmin() ? '<button class="btn btn--bad" data-action="anular-venta" data-id="' + esc(venta.id) + '">Anular</button>' : '') +
      '<button class="btn btn--primary" data-action="print-receipt" data-id="' + esc(venta.id) + '">' + ico('print') + ' Imprimir comprobante</button>');
    ui.confirmando = false;
    if (window.ThanPos && window.ThanPos.onSale) { try { window.ThanPos.onSale(venta); } catch (e) {} }
    if (guardado === false) toast('Venta ' + factura + ' registrada, pero NO se pudo guardar. Haz respaldo JSON ahora.');
    else toast('Venta guardada: ' + factura);
  }
  function receiptHTML(v) {
    var tasa = num(v.tasa) || tasaValor() || 1;
    // Ventas nuevas guardan los montos en Bs. Las viejas (sin totalBs) se reimprimen igual que se cobraron.
    var esBs = num(v.totalBs) > 0 && num(v.subtotalBs) > 0;
    var filas = v.items.map(function (it) {
      var p = buscarProducto(it.productId);
      var grava = it.ivaAplica != null ? !!it.ivaAplica : (p ? !!p.ivaAplica : (it.ivaAplica !== false));
      var precioBs = esBs && it.precioBs != null ? num(it.precioBs) : num(it.precioUsd) * tasa;
      var totalBs = esBs && it.totalBs != null ? num(it.totalBs) : num(it.totalUsd) * tasa;
      var cant = qty(it.qty) + ' ' + esc(it.unidad || 'un');
      var meta = num(it.qty) !== 1 ? cant + ' x ' + money(precioBs, 'Bs') : cant;
      return '<div class="rc-item"><div class="rc-item__name">' + esc(it.nombre) + ' (' + (grava ? 'G' : 'E') + ')</div>' +
        '<div class="rc-item__row"><span class="rc-item__meta">' + meta + '</span>' +
        '<span class="rc-item__total">' + money(totalBs, 'Bs') + '</span></div></div>';
    }).join('');
    var pagos = v.pagos.map(function (p) {
      return '<div><span>' + esc(p.label) + '</span><span>' + money(p.monto, p.moneda) + '</span></div>';
    }).join('');
    var subtotalBs, ivaBs, igtfBs, totalBsVenta, baseBs, exentoBs;
    if (esBs) {
      subtotalBs = r2(num(v.subtotalBs));
      baseBs = r2(num(v.baseBs));
      exentoBs = r2(num(v.exentoBs));
      ivaBs = r2(num(v.ivaBs));
      igtfBs = r2(num(v.igtfBs));
      totalBsVenta = r2(num(v.totalBs));
    } else {
      // Compatibilidad: factura antigua guardada solo en USD.
      subtotalBs = num(v.subtotalUsd) * tasa;
      ivaBs = num(v.ivaUsd) * tasa;
      igtfBs = num(v.igtfUsd) * tasa;
      totalBsVenta = num(v.totalUsd) * tasa;
      baseBs = num(v.baseUsd) * tasa;
      exentoBs = Math.max(0, subtotalBs - baseBs);
    }
    var vueltoBs = v.vueltoBs != null && num(v.vueltoBs) > 0 ? num(v.vueltoBs) : (esBs ? num(v.cambioBs) : r2(num(v.vueltoUsd) * tasa));
    return '<div class="receipt"><div class="receipt__head"><b>' + esc(data.settings.razonSocial) + '</b><div>RIF ' + esc(data.settings.rif) + '</div>' +
      '<div>' + esc(data.settings.direccion) + '</div><div>Factura ' + esc(v.factura) + ' - ' + fechaHora(v.fecha) + '</div>' +
      '<div>Cajero: ' + esc(v.usuarioNombre) + '</div></div>' +
      '<div class="rc-head"><span>Producto</span><span>Monto</span></div><div class="rc-items">' + filas + '</div>' +
      '<div class="receipt__tot">' +
      '<div><span>Subtotal</span><span>' + money(subtotalBs, 'Bs') + '</span></div>' +
      (exentoBs > 0.009
        ? '<div><span>Base gravable</span><span>' + money(baseBs, 'Bs') + '</span></div><div><span>Exento</span><span>' + money(exentoBs, 'Bs') + '</span></div>'
        : '') +
      '<div><span>IVA ' + esc(data.settings.iva) + '%</span><span>' + money(ivaBs, 'Bs') + '</span></div>' +
      (igtfBs > 0.009 ? '<div><span>IGTF 3%</span><span>' + money(igtfBs, 'Bs') + '</span></div>' : '') +
      '<div class="rc-total"><span>TOTAL</span><span>' + money(totalBsVenta, 'Bs') + '</span></div></div>' +
      (pagos ? '<div class="receipt__pays">' + pagos + '</div>' : '') +
      (vueltoBs > 0.009 ? '<div><span>Vuelto</span><span>' + money(vueltoBs, 'Bs') + '</span></div>' : '') +
      '<div class="receipt__foot">Comprobante de venta. No sustituye factura fiscal del SENIAT.<br>' +
      'Tasa usada: ' + money(v.tasa, 'Bs') + '</div></div>';
  }

  function ventasDesdeCierre() {
    var desde = data.settings && data.settings.ultimoCierreReporte ? data.settings.ultimoCierreReporte : '';
    return data.ventas.filter(function (s) {
      if (s.estado === 'Anulada') return false;
      if (desde) return s.fecha > desde;
      return s.fecha.slice(0, 10) === today();
    });
  }
  function resumenCierre(vs, desde, hasta) {
    var t = agregarVentas(vs);
    var anuladas = data.ventas.filter(function(s){
      if (s.estado !== 'Anulada') return false;
      if (desde) return s.fecha > desde && s.fecha <= hasta;
      return s.fecha.slice(0,10) === String(hasta).slice(0,10);
    }).length;
    var filasMet = Object.keys(t.metodos).sort().map(function (k) {
      return '<div><span>' + esc(k) + '</span><span>' + money(t.metodos[k], 'Bs') + '</span></div>';
    }).join('');
    var desdeTxt = desde ? fechaHora(desde) : ('Inicio del dia ' + esc(new Date().toLocaleDateString('es-VE')));
    var hastaTxt = fechaHora(hasta);
    return '<div class="receipt"><div class="receipt__head"><b>' + esc(data.settings.razonSocial) + '</b>' +
      '<div>CIERRE / REPORTE Z</div>' +
      '<div>Desde: ' + desdeTxt + '</div>' +
      '<div>Hasta: ' + hastaTxt + '</div></div>' +
      '<div class="receipt__tot">' +
      '<div><span>Transacciones</span><span>' + t.facturas + '</span></div>' +
      '<div><span>Anuladas</span><span>' + anuladas + '</span></div>' +
      '<div><span>Subtotal</span><span>' + money(t.netoBs, 'Bs') + '</span></div>' +
      '<div><span>Base gravable</span><span>' + money(t.baseGravableBs, 'Bs') + '</span></div>' +
      '<div><span>Exento</span><span>' + money(t.exentoBs, 'Bs') + '</span></div>' +
      '<div><span>IVA ' + esc(data.settings.iva) + '%</span><span>' + money(t.ivaBs, 'Bs') + '</span></div>' +
      (t.igtfBs > 0 ? '<div><span>IGTF 3%</span><span>' + money(t.igtfBs, 'Bs') + '</span></div>' : '') +
      (t.fiadoBs > 0 ? '<div><span>Fiado</span><span>' + money(t.fiadoBs, 'Bs') + '</span></div>' : '') +
      '<div class="rc-total"><span>TOTAL VENTAS</span><span>' + money(t.totalBs, 'Bs') + '</span></div></div>' +
      '<div class="rc-title">Pagos por metodo</div><div class="receipt__pays">' + (filasMet || '<div><span>Sin pagos</span><span></span></div>') + '</div>' +
      '<div class="receipt__foot">Resumen interno. No es documento fiscal.<br>Al cerrar, el proximo reporte inicia en cero.</div></div>';
  }
  function dailyReportHTML() {
    var desde = data.settings && data.settings.ultimoCierreReporte ? data.settings.ultimoCierreReporte : '';
    var hasta = new Date().toISOString();
    var vs = ventasDesdeCierre();
    return resumenCierre(vs, desde, hasta);
  }
  function printHTML(html, title) {
    var papel = (data.settings && data.settings.papel) === '80mm' ? '80mm' : '58mm';
    var w = papel === '80mm' ? '72mm' : '48mm';
    var fs = papel === '80mm' ? '12px' : '10px';
    var css = '' +
      '@page{margin:0;size:auto;}' +
      'html,body{margin:0;padding:0;background:#fff;color:#000;}' +
      'body{font-family:"Courier New",Courier,monospace;font-size:' + fs + ';line-height:1.4;width:' + w + ';padding:1mm 1.5mm;font-weight:700;overflow-wrap:anywhere;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
      '*{color:#000!important;background:transparent!important;text-shadow:none!important;box-shadow:none!important;opacity:1!important;}' +
      '.receipt{width:100%;color:#000!important;}' +
      '.receipt__head{text-align:center;border-bottom:2px solid #000;padding-bottom:4px;margin-bottom:4px;font-weight:700;}' +
      '.receipt__head b{display:block;font-size:' + (papel==='80mm'?'16px':'14px') + ';margin-bottom:2px;font-weight:900;}' +
      'table{width:100%;border-collapse:collapse;font-size:' + (papel==='80mm'?'11px':'10px') + ';margin:4px 0;font-weight:700;}' +
      'th,td{padding:1px 0;text-align:left;vertical-align:top;word-break:break-word;color:#000!important;font-weight:700;}' +
      'th:last-child,td:last-child{text-align:right;}' +
      '.receipt__tot{border-top:2px solid #000;padding-top:4px;font-weight:900;}' +
      '.receipt__tot>div{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;margin:3px 0;}' +
      '.receipt__tot>div>span:first-child{flex:1 1 auto;min-width:0;}' +
      '.receipt__tot>div>span:last-child{flex:0 0 auto;margin-left:auto;text-align:right;white-space:nowrap;}' +
      '.receipt__pays{margin-top:6px;border-top:1px dashed #000;padding-top:4px;}' +
      '.receipt__pays>div{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;margin:2px 0;}' +
      '.receipt__pays>div>span:last-child{flex:0 0 auto;margin-left:auto;white-space:nowrap;text-align:right;}' +
      '.rc-title{font-weight:900;text-transform:uppercase;margin-top:5px;padding-bottom:1px;border-bottom:1px solid #000;font-size:' + (papel==='80mm'?'10px':'9px') + ';}' +
      '.rc-total{font-size:' + (papel==='80mm'?'15px':'13px') + ';font-weight:900;border-top:1px solid #000;margin-top:5px;padding-top:3px;}' +
      '.rc-head{display:flex;justify-content:space-between;border-bottom:1px solid #000;font-size:' + (papel==='80mm'?'10px':'9px') + ';padding-bottom:2px;margin-top:5px;text-transform:uppercase;gap:12px;}' +
      '.rc-head>span:last-child{text-align:right;}' +
      '.rc-item{padding:5px 0;border-bottom:1px dotted #000;}' +
      '.rc-item__name{font-weight:900;word-break:break-word;margin-bottom:1px;}' +
      '.rc-item__row{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;}' +
      '.rc-item__meta{flex:1 1 auto;min-width:0;font-size:' + (papel==='80mm'?'10px':'9px') + ';overflow-wrap:anywhere;}' +
      '.rc-item__total{flex:0 0 auto;margin-left:auto;font-weight:900;white-space:nowrap;}' +
      '.rc-sub{display:flex;flex-wrap:wrap;gap:0 10px;margin-top:2px;font-size:' + (papel==='80mm'?'10px':'9px') + ';line-height:1.3;}' +
      '.rc-sub>span{white-space:nowrap;}' +
      '.rc-sub>span:first-child{white-space:normal;overflow-wrap:anywhere;flex:0 1 auto;}' +
      '.rc-sub>span:last-child{margin-left:auto;text-align:right;}' +
      '.receipt__foot{font-size:' + (papel==='80mm'?'10px':'9px') + ';margin-top:6px;text-align:center;line-height:1.3;font-weight:700;color:#000!important;}';
    var doc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title || 'Recibo') + '</title><style>' + css + '</style></head><body>' + html +
      '<script>window.onload=function(){window.focus();window.print();};<\/script></body></html>';
    var win = null;
    try { win = window.open('', '_blank', 'width=420,height=700'); } catch (e) { win = null; }
    if (win && win.document) { win.document.open(); win.document.write(doc); win.document.close(); return; }
    var iframe = document.createElement('iframe');
    iframe.style.position = 'fixed'; iframe.style.right = '0'; iframe.style.bottom = '0';
    iframe.style.width = '0'; iframe.style.height = '0'; iframe.style.border = '0';
    document.body.appendChild(iframe);
    var idoc = iframe.contentWindow || iframe.contentDocument; idoc = idoc.document || idoc;
    idoc.open(); idoc.write(doc); idoc.close();
    setTimeout(function () { try { document.body.removeChild(iframe); } catch (e) {} }, 2000);
  }

  function printReceipt(v) {
    printHTML(receiptHTML(v), 'Factura ' + v.factura);
  }

  /* -------------------------- Eventos -------------------------- */

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var a = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');
    var idx = parseInt(el.getAttribute('data-idx'), 10);

    if (a === 'go-superadmin') { ui.view = 'superadmin'; render(); return; }
    if (a === 'back-login') { ui.view = 'resumen'; render(); return; }
    if (a === 'login') {
      var u = data.usuarios.filter(function (x) { return x.id === document.getElementById('login-user').value; })[0];
      var pin = (document.getElementById('login-pin').value || '').trim();
      if (!u || !u.activo || u.pin !== pin) { toast('Usuario o PIN incorrecto'); return; }
      data.usuarioActivo = u.id; ui.auth = true; save(); render(); actualizarTasa(true); return;
    }
    if (a === 'logout') { data.usuarioActivo = ''; ui.auth = false; save(); render(); return; }
    if (a === 'nav') { ui.view = el.getAttribute('data-view'); render(); window.scrollTo(0, 0); return; }
    if (a === 'toggle-side') { ui.sideOpen = !ui.sideOpen; render(); return; }
    if (a === 'toggle-theme') {
      data.settings.theme = data.settings.theme === 'dark' ? 'light' : 'dark'; save(); render(); return;
    }
    if (a === 'refresh-rate') { actualizarTasa(false); return; }
    if (a === 'apply-app-update') { if (window.__applyAppUpdate) window.__applyAppUpdate(); else window.location.reload(); return; }
    if (a === 'close-dialog') { closeDialog(); return; }
    if (a === 'guide-open') { ui.guideOpen = true; ui.guideStep = 0; render(); return; }
    if (a === 'guide-next') { ui.guideStep = Math.min(GUIDE_STEPS.length - 1, (ui.guideStep||0) + 1); render(); return; }
    if (a === 'guide-prev') { ui.guideStep = Math.max(0, (ui.guideStep||0) - 1); render(); return; }
    if (a === 'guide-close' || a === 'guide-done') { ui.guideOpen = false; data.settings.guiaVista = true; save(); render(); return; }
    if (a === 'cat') { ui.cat = el.getAttribute('data-cat'); render(true); return; }
    if (a === 'set-moneda') { ui.monedaVenta = el.getAttribute('data-moneda') || 'USD'; render(true); return; }
    if (a === 'clear-cart') { if (ui.cart.length && confirm('?Vaciar el carrito actual?')) { resetCart(); render(true); } return; }
    if (a === 'clear-cart') { if (ui.cart.length && confirm('?Vaciar el carrito actual?')) { resetCart(); render(true); } return; }
    if (a === 'new-client-sale') {
      openDialog('Nuevo cliente (rápido)', '<div class="form-grid"><div class="field"><label>Nombre</label><input id="nc-nombre" placeholder="Nombre y apellido"></div><div class="field"><label>Teléfono</label><input id="nc-tel" placeholder="0414..."></div><div class="field"><label>Límite USD</label><input id="nc-lim" data-input="nc-lim-usd" inputmode="decimal" value="30"></div></div>',
        '<button class="btn" data-action="close-dialog">Cancelar</button><button class="btn btn--primary" data-action="save-client-sale">Guardar y seleccionar</button>');
      return;
    }
    if (a === 'save-client-sale') {
      var n = ((document.getElementById('nc-nombre') || {}).value || '').trim();
      if (!n) { toast('Escribe el nombre'); return; }
      var c = { id: uid('c'), nombre: n, telefono: ((document.getElementById('nc-tel') || {}).value || '').trim(), saldoUsd: 0, limiteUsd: (function(){ var u=num((document.getElementById('nc-lim')||{}).value); if(u>0) return u; var b=num((document.getElementById('nc-lim-bs')||{}).value); return b>0? r2(b/(tasaValor()||1)):30; })(), etiqueta: '', activo: true };
      data.clientes.push(c); ui.clienteId = c.id; audit('Cliente creado (venta)', n); save(); closeDialog(); render(true); toast('Cliente creado y seleccionado'); return;
    }
    if (a === 'set-pr-unit') {
      var v = el.getAttribute('data-value') || 'un';
      var hid = document.getElementById('pr-unidad');
      if (hid) hid.value = v;
      document.querySelectorAll('[data-action="set-pr-unit"]').forEach(function(b){ b.classList.toggle('is-active', b.getAttribute('data-value')===v); });
      return;
    }
    if (a === 'set-pay-method') {
      ui.metodoPago = el.getAttribute('data-value') || 'efectivo_usd';
      var ml = document.getElementById('pay-amount-label');
      var mm = METODOS.filter(function(x){return x.id===ui.metodoPago;})[0];
      if (ml && mm) ml.textContent = 'Monto (' + mm.moneda + ')';
      document.querySelectorAll('[data-action="set-pay-method"]').forEach(function(b){ b.classList.toggle('is-active', b.getAttribute('data-value')===ui.metodoPago); });
      return;
    }

    if (a === 'add-product') { addProduct(id); return; }
    if (a === 'qty-minus') { if (ui.cart[idx]) { var itq=ui.cart[idx], pq=buscarProducto(itq.productId); var step=isDecimalUnit(itq.unidad)?0.1:1; itq.qty = normQty(Math.max(step, num(itq.qty)-step), itq.unidad); if(pq && itemBase(itq,pq)>num(pq.stock)){ itq.qty=normQty(num(pq.stock)/factor(itq.unidad,pq.unidad), itq.unidad); toast('Stock máximo: '+qty(pq.stock)); } } render(true); return; }
    if (a === 'qty-plus') { if (ui.cart[idx]) { var itq2=ui.cart[idx], pq2=buscarProducto(itq2.productId); var step2=isDecimalUnit(itq2.unidad)?0.1:1; var nq=num(itq2.qty)+step2; if(pq2 && nq*factor(itq2.unidad,pq2.unidad)>num(pq2.stock)+0.0001){ toast('Stock insuficiente: '+qty(pq2.stock)+' '+pq2.unidad); } else { itq2.qty = normQty(nq, itq2.unidad); } } render(true); return; }
    if (a === 'remove-item') { ui.cart.splice(idx, 1); render(true); return; }
    if (a === 'desc-item') {
      var it = ui.cart[idx]; if (!it) return;
      var p = buscarProducto(it.productId);
      openDialog('Descuento de línea', '<div class="field"><label>Desde ' + money(itemPrecio(it, p) * num(it.qty), 'USD') + '</label>' +
        '<input id="dlg-desc" inputmode="decimal" value="' + esc(it.descuentoUsd) + '"></div>',
        '<button class="btn" data-action="close-dialog">Cancelar</button><button class="btn btn--primary" data-action="save-desc-item" data-idx="' + idx + '">Aplicar</button>');
      return;
    }
    if (a === 'save-desc-item') {
      var it2 = ui.cart[idx]; if (!it2) return;
      var p2 = buscarProducto(it2.productId);
      var max = itemPrecio(it2, p2) * num(it2.qty);
      var d = num((document.getElementById('dlg-desc') || {}).value);
      it2.descuentoUsd = Math.min(Math.max(0, d), max); closeDialog(); render(true); return;
    }
    if (a === 'add-pay') {
      var metodoId = ui.metodoPago || 'efectivo_bs';
      var monto = num((document.getElementById('pay-amount') || {}).value);
      var m = METODOS.filter(function (x) { return x.id === metodoId; })[0];
      if (!m) return;
      if (m.id === 'fiado' && monto <= 0) {
        var cFiado = calc();
        var pagado = ui.pagos.reduce(function (s, p) {
          return s + (p.id === 'fiado' ? 0 : (p.moneda === 'Bs' ? num(p.monto) : num(p.monto) * (tasaValor() || 1)));
        }, 0);
        var restBs = Math.max(0, r2(cFiado.totalBs - pagado));
        monto = m.moneda === 'Bs' ? restBs : r2(restBs / (tasaValor() || 1));
      }
      if (monto <= 0) { toast('Escribe un monto mayor a cero'); return; }
      ui.pagos.push({ id: m.id, label: m.label, moneda: m.moneda, monto: monto });
      render(true); return;
    }
    if (a === 'remove-pay') { ui.pagos.splice(idx, 1); render(true); return; }
    if (a === 'hold-sale') {
      if (!ui.cart.length) { toast('No hay productos en la venta'); return; }
      ui.holdId = ui.holdId || uid('h');
      var c = calc();
      var ex = data.holds.filter(function (h) { return h.id === ui.holdId; })[0];
      var nota = 'Venta en espera ? ' + new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
      if (ex) { ex.items = JSON.parse(JSON.stringify(ui.cart)); ex.totalUsd = c.total; ex.nota = nota; }
      else data.holds.push({ id: ui.holdId, fecha: new Date().toISOString(), nota: nota,
        items: JSON.parse(JSON.stringify(ui.cart)), totalUsd: c.total });
      save(); resetCart(); render(); toast('Venta guardada en espera: puedes atender a otro cliente'); return;
    }
    if (a === 'recover-hold') {
      var h = data.holds.filter(function (x) { return x.id === id; })[0];
      if (!h) return;
      ui.cart = JSON.parse(JSON.stringify(h.items)); ui.holdId = h.id; render(true); toast('Venta recuperada'); return;
    }
    if (a === 'confirm-sale') { confirmarVenta(); return; }
    if (a === 'print-receipt') {
      var v = data.ventas.filter(function (x) { return x.id === id; })[0];
      if (!v) return;
      printReceipt(v); return;
    }
    if (a === 'anular-venta') {
      if(!soloAdmin('Solo el administrador puede anular ventas.')) return;
      var va = data.ventas.filter(function (x) { return x.id === id; })[0];
      if (!va) return;
      if (va.estado === 'Anulada') { toast('Esta venta ya está anulada.'); return; }
      if (!turnoAbierto()) { toast('Abre la caja antes de anular. As? el ajuste queda registrado en el arqueo.'); return; }
      if (!confirm('¿Anular ' + va.factura + '? Se revertirá stock, caja y fiado.')) return;
      (va.items || []).forEach(function(it){ var p = buscarProducto(it.productId); if (p) p.stock = r2(num(p.stock) + itemBase({qty:it.qty, unidad:it.unidad}, p)); });
      (va.pagos || []).forEach(function(pg){ if (pg.id === 'fiado') return; movimiento('anulacion', pg.moneda, pg.monto, pg.label, 'Anulación ' + va.factura); });
      if (num(va.vueltoUsd) > 0 && !va._vueltoRegistradoDoble) {
        // compat: ventas nuevas registran un solo vuelto USD; ventas viejas pueden tener doble
        movimiento('anulacion_vuelto', 'USD', num(va.cambioUsd || va.vueltoUsd || 0), 'Vuelto', 'Reversa vuelto ' + va.factura);
      }
      if (num(va.fiadoUsd) > 0 && va.clienteId) { var cli = data.clientes.filter(function(c){ return c.id===va.clienteId; })[0]; if (cli) cli.saldoUsd = r2(Math.max(0, num(cli.saldoUsd) - num(va.fiadoUsd))); }
      va.estado = 'Anulada';
      audit('Venta anulada', va.factura + ' · ' + money(va.totalUsd,'USD'));
      save(); closeDialog(); render(); toast('Venta anulada: ' + va.factura);
      return;
    }
    if (a === 'print-daily-report') {
      var desdeC = data.settings && data.settings.ultimoCierreReporte ? data.settings.ultimoCierreReporte : '';
      var hastaC = new Date().toISOString();
      var vsC = ventasDesdeCierre();
      var htmlC = resumenCierre(vsC, desdeC, hastaC);
      data.cierresReportes = data.cierresReportes || [];
      data.cierresReportes.unshift({ id: uid('z'), desde: desdeC || null, hasta: hastaC, totalBs: agregarVentas(vsC).totalBs, facturas: vsC.length });
      if (data.cierresReportes.length > 120) data.cierresReportes.length = 120;
      data.settings.ultimoCierreReporte = hastaC;
      audit('Cierre de reporte', 'Facturas: ' + vsC.length);
      save();
      printHTML(htmlC, 'Cierre del dia');
      render();
      toast(vsC.length ? 'Cierre realizado. El proximo reporte inicia en cero.' : 'Cierre realizado (sin ventas en el periodo).');
      return;
    }
    if (a === 'reprint-last-close') {
      var last = (data.cierresReportes || [])[0];
      if (!last) { toast('No hay cierres anteriores.'); return; }
      var vsL = data.ventas.filter(function(s){ if(s.estado==='Anulada') return false; if(last.desde) return s.fecha > last.desde && s.fecha <= last.hasta; return s.fecha.slice(0,10) === String(last.hasta).slice(0,10); });
      printHTML(resumenCierre(vsL, last.desde || '', last.hasta), 'Reimpresion cierre');
      return;
    }
    if (a === 'delete-image') {
      var im = (data.imagenes||[]).filter(function(x){return x.id===id;})[0];
      if (im && im.productoId) { var pdel = buscarProducto(im.productoId); if (pdel && pdel.imagen === im.dataUrl) pdel.imagen = ''; }
      data.imagenes = (data.imagenes||[]).filter(function(x){return x.id!==id;});
      save(); render(); toast('Imagen eliminada'); return;
    }
    if (a === 'auto-assign-images') {
      var asignadas = 0;
      (data.imagenes||[]).forEach(function(im){
        if (im.productoId) return;
        var base = String(im.nombre||'').toLowerCase().replace(/\.[a-z0-9]+$/i,'').replace(/[_\-]+/g,' ').trim();
        if (!base) return;
        var match = data.productos.filter(function(p){
          if (!p.activo) return false;
          var n = p.nombre.toLowerCase();
          var c = String(p.codigo||'').toLowerCase();
          return (c && base.indexOf(c)>=0) || base.indexOf(n)>=0 || n.indexOf(base)>=0;
        })[0];
        if (match) { im.productoId = match.id; match.imagen = im.dataUrl; asignadas++; }
      });
      save(); render(); toast(asignadas ? asignadas + ' imagen(es) asignada(s)' : 'No se encontraron coincidencias por nombre'); return;
    }
    if (a === 'clear-unassigned-images') {
      var before = (data.imagenes||[]).length;
      data.imagenes = (data.imagenes||[]).filter(function(im){ return !!im.productoId; });
      save(); render(); toast((before - data.imagenes.length) + ' imagen(es) sin asignar eliminadas'); return;
    }

    if (a === 'open-shift') {
      var u = data.usuarios.filter(function (x) { return x.id === data.usuarioActivo; })[0];
      data.turnos.push({ id: uid('t'), apertura: new Date().toISOString(), cierre: null, cerrada: false,
        fondoUsd: num((document.getElementById('fondo-usd') || {}).value),
        fondoBs: num((document.getElementById('fondo-bs') || {}).value),
        usuarioId: data.usuarioActivo, usuarioNombre: u ? u.nombre : '', movimientos: [], declarado: {}, diferencia: {} });
      audit('Apertura de caja', 'Fondo USD y Bs registrado'); save(); render(); toast('Caja abierta'); return;
    }
    if (a === 'add-salida') {
      var moneda = (document.getElementById('salida-moneda') || {}).value;
      var metodo = (document.getElementById('salida-metodo') || {}).value;
      var monto = num((document.getElementById('salida-monto') || {}).value);
      var motivo = (document.getElementById('salida-motivo') || {}).value || 'Salida';
      if (monto <= 0) { toast('Escribe un monto'); return; }
      movimiento('salida', moneda, monto, metodo, motivo); audit('Salida de caja', motivo + ' · ' + money(monto, moneda));
      render(); toast('Salida registrada'); return;
    }
    if (a === 'close-shift') {
      var t = turnoAbierto(); if (!t) return;
      var exp = expected(t), dec = {}, diff = {}, hayDiff = false;
      Object.keys(exp).forEach(function (k) {
        var input = document.querySelector('[data-input="declared"][data-key="' + k + '"]');
        var valor = input ? num(input.value) : 0;
        dec[k] = valor; diff[k] = num(exp[k]) - valor;
        if (Math.abs(diff[k]) > 0.005) hayDiff = true;
      });
      var cuerpo = '<div class="tablewrap"><table><thead><tr><th>Moneda y método</th><th class="num">Esperado</th><th class="num">Declarado</th><th class="num">Diferencia</th></tr></thead><tbody>' +
        Object.keys(exp).map(function (k) {
          var p = k.split('|');
          return '<tr><td>' + esc(p[0] + ' · ' + p[1]) + '</td><td class="num">' + money(exp[k], p[0]) + '</td>' +
            '<td class="num">' + money(dec[k], p[0]) + '</td><td class="num">' + (Math.abs(diff[k]) < 0.005 ? '0,00' : money(diff[k], p[0])) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="field__hint" style="margin-top:12px">' + (hayDiff ? 'Hay diferencias. Revisa vuelto y anulaciones antes de cerrar.' : 'La caja cuadra perfectamente.') + '</div>';
      openDialog('Confirmar cierre de caja', cuerpo,
        '<button class="btn" data-action="close-dialog">Volver</button>' +
        '<button class="btn btn--primary" data-action="do-close-shift">Cerrar turno</button>');
      return;
    }
    if (a === 'do-close-shift') {
      var t2 = turnoAbierto(); if (!t2) { closeDialog(); return; }
      var exp2 = expected(t2), dec2 = {}, diff2 = {};
      Object.keys(exp2).forEach(function (k) {
        var input = document.querySelector('[data-input="declared"][data-key="' + k + '"]');
        dec2[k] = input ? num(input.value) : 0; diff2[k] = num(exp2[k]) - dec2[k];
      });
      t2.cierre = new Date().toISOString(); t2.cerrada = true; t2.declarado = dec2; t2.diferencia = diff2;
      audit('Cierre de caja', 'Turno ' + t2.id); save(); closeDialog(); render(); toast('Turno cerrado y guardado'); return;
    }

    if (a === 'add-client') {
      var nombre = (document.getElementById('cl-nombre') || {}).value;
      if (!nombre || !nombre.trim()) { toast('Escribe el nombre del cliente'); return; }
      data.clientes.push({ id: uid('c'), nombre: nombre.trim(), telefono: (document.getElementById('cl-tel') || {}).value || '',
        saldoUsd: 0, limiteUsd: num((document.getElementById('cl-limite') || {}).value),
        etiqueta: (document.getElementById('cl-etiqueta') || {}).value || '', activo: true });
      save(); render(); toast('Cliente guardado'); return;
    }
    if (a === 'abono') {
      var cl = data.clientes.filter(function (x) { return x.id === id; })[0]; if (!cl) return;
      openDialog('Registrar abono de ' + cl.nombre,
        '<div class="field__hint">Debe actualmente ' + money(cl.saldoUsd, 'USD') + '. El abono en Bs se convierte a la tasa del día.</div><div style="height:12px"></div>' +
        '<div class="form-grid"><div class="field"><label>Monto</label><input id="ab-monto" inputmode="decimal" placeholder="0,00"></div>' +
        '<div class="field"><label>Moneda</label><select id="ab-moneda"><option>USD</option><option>Bs</option></select></div>' +
        '<div class="field"><label>Método</label><select id="ab-metodo"><option>Pago Móvil</option><option>Efectivo Bs</option><option>Efectivo USD</option><option>Transferencia</option></select></div></div>',
        '<button class="btn" data-action="close-dialog">Cancelar</button><button class="btn btn--primary" data-action="do-abono" data-id="' + esc(id) + '">Guardar abono</button>');
      return;
    }
    if (a === 'do-abono') {
      var c2 = data.clientes.filter(function (x) { return x.id === id; })[0]; if (!c2) return;
      var monto = num((document.getElementById('ab-monto') || {}).value);
      var moneda = (document.getElementById('ab-moneda') || {}).value;
      var metodo = (document.getElementById('ab-metodo') || {}).value;
      if (monto <= 0) { toast('Escribe un monto'); return; }
      var usd = moneda === 'Bs' ? monto / (tasaValor() || 1) : monto;
      c2.saldoUsd = Math.max(0, num(c2.saldoUsd) - usd);
      movimiento('abono', moneda, monto, metodo, 'Abono ' + c2.nombre);
      audit('Abono recibido', c2.nombre + ' · ' + money(monto, moneda)); save(); closeDialog(); render(); toast('Abono registrado'); return;
    }
    if (a === 'wa-deuda') {
      var cw = data.clientes.filter(function (x) { return x.id === id; })[0]; if (!cw) return;
      var msg = debtMsg(cw);
      var ph = waPhone(cw.telefono);
      var url = ph ? ('https://wa.me/' + ph + '?text=' + encodeURIComponent(msg)) : ('https://wa.me/?text=' + encodeURIComponent(msg));
      if (!ph) toast('El cliente no tiene teléfono; se abrirá WhatsApp para elegir contacto.');
      window.open(url, '_blank');
      return;
    }
    if (a === 'estado-cliente') {
      var c3 = data.clientes.filter(function (x) { return x.id === id; })[0]; if (!c3) return;
      var vs = data.ventas.filter(function (s) { return s.clienteId === id; });
      var filas = vs.map(function (s) { return '<tr><td>' + s.factura + '</td><td>' + fechaHora(s.fecha) + '</td><td class="num">' + money(s.totalUsd, 'USD') + '</td></tr>'; }).join('');
      openDialog('Estado de cuenta ? ' + c3.nombre,
        '<div class="pill pill--warn">Saldo actual: ' + money(c3.saldoUsd, 'USD') + '</div><div style="height:12px"></div>' +
        '<div class="tablewrap"><table><thead><tr><th>Factura</th><th>Fecha</th><th class="num">Monto</th></tr></thead><tbody>' +
        (filas || '<tr><td colspan="3"><div class="empty">Sin ventas a crédito</div></td></tr>') + '</tbody></table></div>');
      return;
    }

    if (a === 'save-product') {
      var idp = ui.editProductId;
      var catSel = (document.getElementById('pr-cat') || {}).value || 'Abarrotes';
      var catNueva = ((document.getElementById('pr-cat-nueva') || {}).value || '').trim();
      var provSel = (document.getElementById('pr-prov') || {}).value || '';
      var provNuevo = ((document.getElementById('pr-prov-nuevo') || {}).value || '').trim();
      var obj = {
        nombre: ((document.getElementById('pr-nombre') || {}).value || '').trim(),
        categoria: catSel === '__nueva__' ? (catNueva || 'Abarrotes') : catSel,
        codigo: ((document.getElementById('pr-codigo') || {}).value || '').trim(),
        precioUsd: num((document.getElementById('pr-precio') || {}).value),
        costoUsd: num((document.getElementById('pr-costo') || {}).value),
        margen: num((document.getElementById('pr-margen') || {}).value),
        unidad: (document.getElementById('pr-unidad') || {}).value || 'un',
        stock: num((document.getElementById('pr-stock') || {}).value),
        stockMinimo: num((document.getElementById('pr-min') || {}).value),
        proveedor: provSel === '__nuevo__' ? provNuevo : provSel,
        imagen: (document.getElementById('pr-imagen-data') || {}).value || '',
        ivaAplica: !!(document.getElementById('pr-iva') || {}).checked,
        vence: !!(document.getElementById('pr-vence') || {}).checked
      };
      if (!obj.nombre || obj.precioUsd <= 0) { toast('Nombre y precio son obligatorios'); return; }
      if (idp) {
        var p = buscarProducto(idp); if (p) Object.keys(obj).forEach(function (k) { p[k] = obj[k]; });
        audit('Producto editado', obj.nombre);
      } else {
        obj.id = uid('p'); obj.activo = true; data.productos.push(obj); audit('Producto creado', obj.nombre);
      }
      ui.editProductId = null; save(); render(); toast('Producto guardado'); return;
    }
    if (a === 'edit-product') { ui.editProductId = id; render(); window.scrollTo(0, 0); return; }
    if (a === 'quick-stock') {
      var pqs = data.productos.find(function(x){ return x.id === id; });
      if (!pqs) return;
      var step = isDecimalUnit(pqs.unidad) ? 0.5 : 1;
      pqs.stock = roundStock(num(pqs.stock) + step);
      audit('Stock rápido', pqs.nombre + ' +' + step + ' ' + (pqs.unidad||'un'));
      save(); render({ keepScroll:true }); toast('+ ' + step + ' ' + (pqs.unidad||'un') + ' a ' + pqs.nombre);
      return;
    }
    if (a === 'cancel-edit-product') { ui.editProductId = null; render(); return; }
    if (a === 'clear-product-image') {
      var hid = document.getElementById('pr-imagen-data');
      var prev = document.getElementById('pr-imagen-preview');
      var inp = document.getElementById('pr-imagen');
      if (hid) hid.value = '';
      if (inp) inp.value = '';
      if (prev) prev.innerHTML = '<span class="field__hint">Puedes subir una foto; se guarda en este navegador.</span>';
      return;
    }
    if (a === 'toggle-product') {
      var p3 = buscarProducto(id); if (!p3) return;
      p3.activo = !p3.activo; audit(p3.activo ? 'Producto activado' : 'Producto desactivado', p3.nombre); save(); render(); return;
    }

    if (a === 'add-entry') {
      var p4 = buscarProducto((document.getElementById('en-producto') || {}).value); if (!p4) return;
      var cant = num((document.getElementById('en-cant') || {}).value);
      var costo = num((document.getElementById('en-costo') || {}).value);
      if (costo <= 0) costo = r2(num((document.getElementById('en-costo-bs') || {}).value) / (tasaValor() || 1));
      if (cant <= 0 || costo <= 0) { toast('Cantidad y costo deben ser mayores a cero (USD o Bs)'); return; }
      p4.stock = num(p4.stock) + cant;
      p4.costoUsd = ((num(p4.costoUsd) * num(p4.stock > cant ? p4.stock - cant : 0)) + (costo * cant)) / num(p4.stock);
      data.lotes.push({ id: uid('l'), productoId: p4.id, cantidad: cant, costoUsd: costo,
        vencimiento: (document.getElementById('en-vence') || {}).value || '',
        lote: (document.getElementById('en-lote') || {}).value || '',
        proveedor: (document.getElementById('en-prov') || {}).value || '', entrada: new Date().toISOString() });
      audit('Entrada de mercancía', p4.nombre + ' · ' + qty(cant) + ' ' + p4.unidad); save(); render(); toast('Entrada registrada'); return;
    }
    if (a === 'add-merma') {
      var p5 = buscarProducto((document.getElementById('me-producto') || {}).value); if (!p5) return;
      var cant5 = num((document.getElementById('me-cant') || {}).value);
      var motivo5 = (document.getElementById('me-motivo') || {}).value || 'Merma';
      if (cant5 <= 0) { toast('Escribe una cantidad'); return; }
      p5.stock = Math.max(0, num(p5.stock) - cant5);
      audit('Merma registrada', p5.nombre + ' · ' + qty(cant5) + ' · ' + motivo5); save(); render(); toast('Merma descontada'); return;
    }

    if (a === 'export-csv') {
      var lineas = ['Factura;Fecha;Cliente;Cajero;Base gravable Bs;Exento Bs;IVA Bs;IGTF Bs;Total Bs;Total USD;Tasa'];
      var detalle = ['Factura;Fecha;Producto;Cantidad;Unidad;Base Bs;IVA Bs;Total Bs'];
      data.ventas.forEach(function (s) {
        var tv = totalesVenta(s);
        lineas.push([s.factura, s.fecha, s.clienteNombre || 'Contado', s.usuarioNombre,
          tv.baseGravableBs.toFixed(2), tv.exentoBs.toFixed(2), tv.ivaBs.toFixed(2), tv.igtfBs.toFixed(2),
          tv.totalBs.toFixed(2), tv.totalUsd.toFixed(2), tv.rate].join(';'));
        tv.items.forEach(function (it) {
          detalle.push([s.factura, s.fecha, it.producto, it.qty, it.unidad || 'un',
            it.baseBs.toFixed(2), it.ivaBs.toFixed(2), it.totalBs.toFixed(2)].join(';'));
        });
      });
      download('ventas-' + today() + '-bs.csv', lineas.join('\n'), 'text/csv;charset=utf-8');
      setTimeout(function () { download('detalle-productos-' + today() + '-bs.csv', detalle.join('\n'), 'text/csv;charset=utf-8'); }, 400);
      toast('CSV en Bs descargado (ventas + detalle)'); return;
    }
    if (a === 'download-print-bat') {
      var bat = [
        '@echo off',
        'setlocal EnableExtensions',
        'chcp 65001 >nul',
        'cd /d "%~dp0"',
        '',
        'set "CFG=%~dp0thanpos-url.txt"',
        'set "STARTUP=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup"',
        'set "STARTCMD=%STARTUP%\\ThanPos-Inicio-Automatico.cmd"',
        '',
        'echo ============================================================',
        'echo  ThanPos - Impresion directa (sin ventana emergente)',
        'echo ============================================================',
        'echo.',
        '',
        'if exist "%CFG%" (',
        '  set /p URL=<"%CFG%"',
        ') else (',
        '  set "URL="',
        ')',
        'if "%URL%"=="" (',
        '  set "URL=https://thanpos.vercel.app"',
        '  >"%CFG%" echo %URL%',
        '  echo URL configurada automaticamente: %URL%',
        '  echo.',
        ')',
        '',
        'if not exist "%STARTCMD%" (',
        '  >"%STARTCMD%" echo @echo off',
        '  >>"%STARTCMD%" echo start "" "%~f0" --silent',
        '  echo Inicio automatico con Windows: INSTALADO',
        '  echo.',
        ')',
        '',
        'set "BROWSER="',
        'if exist "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"',
        'if "%BROWSER%"=="" if exist "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"',
        'if "%BROWSER%"=="" if exist "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe"',
        'if "%BROWSER%"=="" if exist "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"',
        'if "%BROWSER%"=="" if exist "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"',
        'if "%BROWSER%"=="" if exist "%LOCALAPPDATA%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%LOCALAPPDATA%\\Microsoft\\Edge\\Application\\msedge.exe"',
        '',
        'if "%BROWSER%"=="" (',
        '  echo No se encontro Chrome ni Edge. Instale Chrome o Edge.',
        '  pause',
        '  exit /b 1',
        ')',
        '',
        'echo Navegador: %BROWSER%',
        'echo URL: %URL%',
        'echo IMPORTANTE: configure su impresora termica como PREDETERMINADA en Windows.',
        'start "" "%BROWSER%" --kiosk-printing --app="%URL%"',
        'if /I not "%~1"=="--silent" timeout /t 3 >nul',
        'exit /b 0',
        ''
      ].join('\r\n');
      var blob = new Blob([bat], {type:'application/bat'});
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'ThanPos-Impresion-Directa.bat';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
      toast('Descargado. Ejecútalo una vez para instalar inicio automático.');
      return;
    }
    if (a === 'cloud-backup') {
      if (!window.ThanPos.cloud || !window.ThanPos.cloud.isReady()) { toast('Inicia sesion en la nube para usar respaldo nube.'); return; }
      toast('Subiendo respaldo a la nube...');
      window.ThanPos.cloud.backupToCloud(JSON.parse(JSON.stringify({ version: VERSION, data: data, fecha: new Date().toISOString() }))).then(function(){
        audit('Respaldo nube', 'Subido'); save(); toast('Respaldo subido a la nube.');
      }).catch(function(e){ console.error(e); toast('No se pudo subir respaldo: ' + (e && e.message ? e.message : e)); });
      return;
    }
    if (a === 'cloud-restore') {
      if(!soloAdmin('Solo el administrador puede restaurar respaldos.')) return;
      if (!window.ThanPos.cloud || !window.ThanPos.cloud.isReady()) { toast('Inicia sesion en la nube para restaurar.'); return; }
      if (!confirm('Reemplazar los datos locales con el ultimo respaldo en nube?')) return;
      window.ThanPos.cloud.restoreFromCloud().then(function(r){
        if(!r || !r.payload) { toast('No hay respaldo en la nube.'); return; }
        var obj = r.payload.data ? r.payload : (r.payload.version ? r.payload : null);
        if(!obj || !obj.data) { toast('Respaldo nube invalido.'); return; }
        data = obj.data; save(); render(); toast('Respaldo nube restaurado.');
      }).catch(function(e){ console.error(e); toast('No se pudo restaurar: ' + (e && e.message ? e.message : e)); });
      return;
    }
    if (a === 'backup') {
      download('bodega-pos-respaldo-' + today() + '.json', JSON.stringify(data, null, 2), 'application/json');
      audit('Respaldo descargado', 'Archivo JSON'); save(); toast('Respaldo descargado'); return;
    }
    if (a === 'clear-sales') { if(!soloAdmin('Solo el administrador puede borrar ventas.')) return;
      openDialog('Borrar solo ventas', '<div class="card__sub">Esto elimina facturas y movimientos de caja, pero conserva productos, clientes y usuarios. No se puede deshacer.</div>',
        '<button class="btn" data-action="close-dialog">Cancelar</button><button class="btn btn--bad" data-action="do-clear-sales">Sí, borrar ventas</button>');
      return;
    }
    if (a === 'do-clear-sales') {
      data.ventas = []; data.turnos = []; data.holds = []; data.settings.nextFactura = 1;
      audit('Ventas borradas', 'Reinicio parcial para pruebas'); save(); closeDialog(); render(); toast('Ventas borradas'); return;
    }
    if (a === 'reset-demo') { if(!soloAdmin('Solo el administrador puede reiniciar datos.')) return;
      openDialog('Reiniciar datos de prueba', '<div class="card__sub">Se borrarán TODOS los datos de este navegador y se cargará la bodega de ejemplo. Necesita dos confirmaciones.</div>',
        '<button class="btn" data-action="close-dialog">Cancelar</button><button class="btn btn--warn" data-action="reset-step1">Continuar</button>');
      return;
    }
    if (a === 'reset-step1') { if(!soloAdmin('Solo el administrador puede reiniciar datos.')) return;
      if (!confirm('Primera confirmación: ¿borrar todos los datos actuales?')) return;
      if (!confirm('Segunda confirmación: esta acción no se puede deshacer.')) return;
      data = seed(); data.usuarioActivo = 'u1'; ui.auth = true; ui.view = 'resumen'; resetCart();
      save(); closeDialog(); render(); actualizarTasa(true); toast('Datos de prueba restaurados'); return;
    }

    if (a === 'reset-empty') { if(!soloAdmin('Solo el administrador puede reiniciar el sistema.')) return;
      openDialog('Reinicio de cero', '<div class="card__sub"><b>Esto borrará TODO:</b> productos, clientes, proveedores, ventas, caja, imágenes, auditoría y usuarios extra. Solo quedará un usuario Administrador (PIN 1234) y la configuración básica. Necesita dos confirmaciones.</div>',
        '<button class="btn" data-action="close-dialog">Cancelar</button><button class="btn btn--bad" data-action="reset-empty-step1">Continuar</button>');
      return;
    }
    if (a === 'reset-empty-step1') { if(!soloAdmin('Solo el administrador puede reiniciar el sistema.')) return;
      if (!confirm('Primera confirmación: ¿borrar TODO y dejar el sistema en cero?')) return;
      if (!confirm('Segunda confirmación: esta acción no se puede deshacer.')) return;
      var keepSettings = JSON.parse(JSON.stringify(data.settings || {}));
      var now = new Date().toISOString();
      data = {
        settings: keepSettings,
        usuarios: [{ id: 'u1', nombre: 'Administrador', pin: '1234', rol: 'admin', activo: true, creado: now }],
        productos: [], lotes: [], clientes: [], proveedores: [], ventas: [], holds: [], turnos: [], imagenes: [],
        audit: [{ id: uid('a'), fecha: now, usuarioId: 'u1', accion: 'Reinicio de cero', detalle: 'Sistema vacío' }],
        usuarioActivo: 'u1'
      };
      data.settings.nextFactura = 1;
      ui.auth = true; ui.view = 'resumen'; resetCart();
      save(); closeDialog(); render(); toast('Sistema reiniciado a cero'); return;
    }

    if (a === 'edit-user') { ui.editUserId = id; render(); window.scrollTo(0, 0); return; }
    if (a === 'cancel-edit-user') { ui.editUserId = null; render(); return; }
    if (a === 'save-user') { if(!soloAdmin('Solo el administrador puede gestionar usuarios.')) return;
      var idu = ui.editUserId;
      var obju = { nombre: (document.getElementById('us-nombre') || {}).value || '',
        pin: ((document.getElementById('us-pin') || {}).value || '').trim(),
        rol: (document.getElementById('us-rol') || {}).value || 'cajero',
        activo: !!(document.getElementById('us-activo') || {}).checked };
      if (!obju.nombre.trim() || obju.pin.length < 4) { toast('Nombre y PIN de 4 dígitos son obligatorios'); return; }
      if (idu) {
        var ux = data.usuarios.filter(function (x) { return x.id === idu; })[0];
        if (ux) Object.keys(obju).forEach(function (k) { ux[k] = obju[k]; });
        audit('Usuario editado', obju.nombre);
      } else {
        obju.id = uid('u'); obju.creado = new Date().toISOString(); data.usuarios.push(obju);
        audit('Usuario creado', obju.nombre);
      }
      ui.editUserId = null; save(); render(); toast('Usuario guardado'); return;
    }

    if (a === 'save-settings') { if(!soloAdmin('Solo el administrador puede cambiar la configuración.')) return;
      data.settings.razonSocial = (document.getElementById('aj-razon') || {}).value || '';
      data.settings.rif = (document.getElementById('aj-rif') || {}).value || '';
      data.settings.direccion = (document.getElementById('aj-dir') || {}).value || '';
      data.settings.telefono = (document.getElementById('aj-tel') || {}).value || '';
      data.settings.iva = num((document.getElementById('aj-iva') || {}).value);
      data.settings.igtf = num((document.getElementById('aj-igtf') || {}).value);
      data.settings.igtfActivo = !!(document.getElementById('aj-igtf-on') || {}).checked;
      data.settings.glass = !!(document.getElementById('aj-glass') || {}).checked;
      data.settings.rendimiento = !!(document.getElementById('aj-perf') || {}).checked ? 'bajo' : 'alto';
      if (data.settings.rendimiento === 'bajo') data.settings.glass = false;
      data.settings.papel = (document.getElementById('aj-papel') || {}).value || '58mm';
      audit('Ajustes guardados', 'Datos del negocio y tributos'); save(); activateSettings(); render(); toast('Ajustes guardados'); return;
    }
    if (a === 'save-rate') {
      data.settings.tasa.oficial = num((document.getElementById('aj-oficial') || {}).value);
      data.settings.tasa.paralelo = num((document.getElementById('aj-paralelo') || {}).value);
      data.settings.tasa.manual = num((document.getElementById('aj-manual') || {}).value);
      data.settings.tasa.modo = (document.getElementById('aj-modo') || {}).value || 'oficial';
      data.settings.tasa.origen = 'manual'; data.settings.tasa.fecha = new Date().toISOString();
      audit('Tasa actualizada', tasaLabel() + ' · ' + money(tasaValor(), 'Bs')); save(); render(); toast('Tasa guardada'); return;
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    var kind = t.getAttribute && t.getAttribute('data-input');
    if (kind === 'buscar') { ui.buscar = t.value; renderProductsOnly(); return; }
    if (kind === 'product-query') { ui.productQuery = t.value; render({ keepScroll: true }); var el = document.getElementById('product-search'); if (el) { el.focus(); var l=el.value.length; try{el.setSelectionRange(l,l);}catch(_){} } return; }
    if (kind === 'qty') {
      var i = parseInt(t.getAttribute('data-idx'), 10);
      if (ui.cart[i]) {
        var itqi = ui.cart[i], pqi = buscarProducto(itqi.productId);
        var qv = normQty(t.value, itqi.unidad);
        if (pqi) { var maxq = num(pqi.stock) / factor(itqi.unidad, pqi.unidad); if (qv > maxq) { qv = normQty(maxq, itqi.unidad); toast('Stock máximo: ' + qty(pqi.stock) + ' ' + pqi.unidad); } }
        itqi.qty = Math.max(isDecimalUnit(itqi.unidad)?0.001:1, qv);
        updateCartOnly();
      }
      return;
    }
    if (kind === 'desc-global') { ui.descGlobal = num(t.value); updateCartOnly(); return; }
    if (kind === 'pr-costo-usd') {
      var cUsd = num(t.value);
      var cBs = document.getElementById('pr-costo-bs');
      if (cBs) cBs.value = cUsd > 0 ? (cUsd * tasaValor()).toFixed(2) : '';
      var mg = num((document.getElementById('pr-margen') || {}).value);
      var pUsd = cUsd > 0 ? cUsd * (1 + mg / 100) : 0;
      var pIn = document.getElementById('pr-precio'); var pBs = document.getElementById('pr-precio-bs');
      if (pIn) pIn.value = pUsd > 0 ? pUsd.toFixed(2) : '';
      if (pBs) pBs.value = pUsd > 0 ? (pUsd * tasaValor()).toFixed(2) : '';
      return;
    }
    if (kind === 'pr-costo-bs') {
      var cBsVal = num(t.value);
      var cUsd2 = cBsVal > 0 ? cBsVal / (tasaValor() || 1) : 0;
      var cUsdIn = document.getElementById('pr-costo');
      if (cUsdIn) cUsdIn.value = cUsd2 > 0 ? cUsd2.toFixed(2) : '';
      var mg2 = num((document.getElementById('pr-margen') || {}).value);
      var pUsd2 = cUsd2 > 0 ? cUsd2 * (1 + mg2 / 100) : 0;
      var pIn2 = document.getElementById('pr-precio'); var pBs2 = document.getElementById('pr-precio-bs');
      if (pIn2) pIn2.value = pUsd2 > 0 ? pUsd2.toFixed(2) : '';
      if (pBs2) pBs2.value = pUsd2 > 0 ? (pUsd2 * tasaValor()).toFixed(2) : '';
      return;
    }
    if (kind === 'pr-margen') {
      var cUsd3 = num((document.getElementById('pr-costo') || {}).value);
      var mg3 = num(t.value);
      var pUsd3 = cUsd3 > 0 ? cUsd3 * (1 + mg3 / 100) : 0;
      var pIn3 = document.getElementById('pr-precio'); var pBs3 = document.getElementById('pr-precio-bs');
      if (pIn3) pIn3.value = pUsd3 > 0 ? pUsd3.toFixed(2) : '';
      if (pBs3) pBs3.value = pUsd3 > 0 ? (pUsd3 * tasaValor()).toFixed(2) : '';
      return;
    }
    if (kind === 'pr-precio-usd') {
      var pUsd4 = num(t.value);
      var pBs4 = document.getElementById('pr-precio-bs');
      if (pBs4) pBs4.value = pUsd4 > 0 ? (pUsd4 * tasaValor()).toFixed(2) : '';
      var cUsd4 = num((document.getElementById('pr-costo') || {}).value);
      var mg4 = document.getElementById('pr-margen');
      if (mg4) mg4.value = cUsd4 > 0 ? (((pUsd4 / cUsd4) - 1) * 100).toFixed(2) : mg4.value;
      return;
    }
    if (kind === 'pr-precio-bs') {
      var pBsVal = num(t.value);
      var pUsd5 = pBsVal > 0 ? pBsVal / (tasaValor() || 1) : 0;
      var pUsdIn5 = document.getElementById('pr-precio');
      if (pUsdIn5) pUsdIn5.value = pUsd5 > 0 ? pUsd5.toFixed(2) : '';
      var cUsd5 = num((document.getElementById('pr-costo') || {}).value);
      var mg5 = document.getElementById('pr-margen');
      if (mg5) mg5.value = cUsd5 > 0 ? (((pUsd5 / cUsd5) - 1) * 100).toFixed(2) : mg5.value;
      return;
    }
    if (kind === 'en-costo-usd') {
      var ec = num(t.value); var ebs = document.getElementById('en-costo-bs');
      if (ebs) ebs.value = ec > 0 ? (ec * tasaValor()).toFixed(2) : '';
      return;
    }
    if (kind === 'en-costo-bs') {
      var ebs2 = num(t.value); var ecu = document.getElementById('en-costo');
      if (ecu) ecu.value = ebs2 > 0 ? (ebs2 / (tasaValor() || 1)).toFixed(4) : '';
      return;
    }
    if (kind === 'cl-limite-usd') {
      var lUsd = num(t.value); var lBs = document.getElementById('cl-limite-bs');
      if (lBs) lBs.value = lUsd > 0 ? (lUsd * tasaValor()).toFixed(2) : '';
      return;
    }
    if (kind === 'cl-limite-bs') {
      var lBs2 = num(t.value); var lUsd2 = document.getElementById('cl-limite');
      if (lUsd2) lUsd2.value = lBs2 > 0 ? (lBs2 / (tasaValor() || 1)).toFixed(2) : '';
      return;
    }
    if (kind === 'nc-lim-usd') {
      var nl = num(t.value); var nlb = document.getElementById('nc-lim-bs');
      if (nlb) nlb.value = nl > 0 ? (nl * tasaValor()).toFixed(2) : '';
      return;
    }
    if (kind === 'nc-lim-bs') {
      var nlb2 = num(t.value); var nlu = document.getElementById('nc-lim');
      if (nlu) nlu.value = nlb2 > 0 ? (nlb2 / (tasaValor() || 1)).toFixed(2) : '';
      return;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    var kind = t.getAttribute && t.getAttribute('data-change');
    var id = t.id || '';
    if (id === 'pr-cat') {
      var n = document.getElementById('pr-cat-nueva');
      if (n) n.style.display = t.value === '__nueva__' ? 'block' : 'none';
      return;
    }
    if (id === 'pr-prov') {
      var n2 = document.getElementById('pr-prov-nuevo');
      if (n2) n2.style.display = t.value === '__nuevo__' ? 'block' : 'none';
      return;
    }
    if (id === 'pay-method') {
      var ml = document.getElementById('pay-amount-label');
      var mm = METODOS.filter(function(x){return x.id===t.value;})[0];
      if (ml && mm) ml.textContent = 'Monto (' + mm.moneda + ')';
      return;
    }
    if (id === 'sale-client') { ui.clienteId = t.value || ''; return; }
    if (kind === 'product-image') {
      var file = t.files && t.files[0];
      if (!file) return;
      if (file.size > 800000) { toast('La imagen es muy grande. Usa una menor a 800 KB.'); t.value=''; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var hid = document.getElementById('pr-imagen-data');
        var prev = document.getElementById('pr-imagen-preview');
        if (hid) hid.value = String(reader.result || '');
        if (prev) prev.innerHTML = '<img src="' + esc(String(reader.result || '')) + '" alt="Vista previa" loading="lazy" decoding="async"><button type="button" class="btn btn--sm btn--bad" data-action="clear-product-image">Quitar imagen</button>';
      };
      reader.readAsDataURL(file);
      return;
    }
    if (kind === 'unit') {
      var i = parseInt(t.getAttribute('data-idx'), 10);
      if (ui.cart[i]) { ui.cart[i].unidad = t.value; render(true); }
      return;
    }
    if (kind === 'assign-image') {
      var imgId = t.getAttribute('data-id');
      var pid = t.value;
      var im = (data.imagenes||[]).filter(function(x){return x.id===imgId;})[0];
      if (!im) return;
      if (im.productoId) {
        var oldP = buscarProducto(im.productoId);
        if (oldP && oldP.imagen === im.dataUrl) oldP.imagen = '';
      }
      im.productoId = pid || '';
      if (pid) { var np = buscarProducto(pid); if (np) np.imagen = im.dataUrl; }
      save(); render(); return;
    }
    if (kind === 'assign-catalog') {
      var src = t.getAttribute('data-src');
      var pid2 = t.value;
      // clear any gallery image that was assigned to this product if replacing
      if (pid2) {
        (data.imagenes||[]).forEach(function(im2){ if (im2.productoId === pid2 && im2.dataUrl) { im2.productoId = ''; } });
        var np2 = buscarProducto(pid2); if (np2) np2.imagen = src;
        save(); render(); toast('Imagen asignada a ' + (np2?np2.nombre:'producto'));
      } else {
        // unassign: find product using this src
        var prev = data.productos.filter(function(p){ return p.imagen === src; })[0];
        if (prev) { prev.imagen = ''; save(); render(); toast('Imagen quitada de ' + prev.nombre); }
      }
      return;
    }
    if (kind === 'bulk-images') {
      var files = Array.prototype.slice.call(t.files || []);
      if (!files.length) return;
      var pending = files.length, added = 0;
      files.forEach(function(file){
        resizeImageFile(file, 320, function(err, dataUrl){
          if (!err && dataUrl) {
            data.imagenes.push({ id: uid('img'), nombre: file.name, dataUrl: dataUrl, productoId: '', creado: new Date().toISOString() });
            added++;
          }
          pending--;
          if (pending === 0) { save(); render(); toast(added + ' imagen(es) agregada(s)'); }
        });
      });
      t.value = '';
      return;
    }
    if (kind === 'catalog-search') { ui.catalogSearch = t.value; render(); return; }
    if (kind === 'report-range') { ui.reportRange = t.value; render(); return; }
    if (kind === 'perf-mode') {
      data.settings.rendimiento = t.checked ? 'bajo' : 'alto';
      if (data.settings.rendimiento === 'bajo') data.settings.glass = false;
      save(); activateSettings(); render(); return;
    }
    if (kind === 'import-products-csv') {
      var file = t.files && t.files[0]; if (!file) { return; }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var text = String(reader.result || '').replace(/^\uFEFF/, '');
          var lines = text.split(/\r?\n/).filter(function(l){ return l.trim().length; });
          if (lines.length < 2) throw new Error('CSV vacio o sin filas.');
          var sep = lines[0].indexOf(';') >= 0 ? ';' : ',';
          var headers = lines[0].split(sep).map(function(h){ return h.trim().replace(/^"|"$/g,''); });
          function get(row, name){
            var i = headers.indexOf(name); if (i < 0) return '';
            return (row[i] == null ? '' : String(row[i]).trim().replace(/^"|"$/g,''));
          }
          var imported = 0, updated = 0;
          for (var li=1; li<lines.length; li++) {
            var row = lines[li].split(sep);
            if (row.length === 1 && !row[0].trim()) continue;
            var nombre = get(row,'nombre');
            if (!nombre) continue;
            var codigo = get(row,'codigo');
            var unidad = get(row,'unidad') || 'un';
            var existing = data.productos.filter(function(p){
              return codigo ? (String(p.codigo||'').toLowerCase() === codigo.toLowerCase()) : (String(p.nombre||'').toLowerCase() === nombre.toLowerCase() && String(p.unidad||'un')===unidad);
            })[0];
            var obj = existing || { id: uid('p'), activo: true };
            obj.nombre = nombre;
            obj.categoria = get(row,'categoria') || obj.categoria || 'Abarrotes';
            obj.codigo = codigo || obj.codigo || '';
            var pUsd = get(row,'precioUsd'); if (pUsd !== '') obj.precioUsd = r2(num(pUsd));
            var cUsd = get(row,'costoUsd'); if (cUsd !== '') obj.costoUsd = r2(num(cUsd));
            obj.unidad = unidad;
            var st = get(row,'stock'); if (st !== '') obj.stock = roundStock(num(st));
            var sm = get(row,'stockMinimo'); if (sm !== '') obj.stockMinimo = roundStock(num(sm));
            var iva = get(row,'ivaAplica'); if (iva !== '') obj.ivaAplica = (iva === '1' || iva.toLowerCase() === 'true' || iva.toLowerCase() === 'si');
            var igx = get(row,'igftexento'); if (igx !== '') obj.igftexento = (igx === '1' || igx.toLowerCase() === 'true' || igx.toLowerCase() === 'si');
            var ve = get(row,'vence'); if (ve !== '') obj.vence = (ve === '1' || ve.toLowerCase() === 'true' || ve.toLowerCase() === 'si');
            var prov = get(row,'proveedor'); if (prov !== '') obj.proveedor = prov;
            var act = get(row,'activo'); if (act !== '') obj.activo = (act === '1' || act.toLowerCase() === 'true' || act.toLowerCase() === 'si');
            if (obj.precioUsd == null) obj.precioUsd = 0;
            if (obj.costoUsd == null) obj.costoUsd = 0;
            if (obj.stock == null) obj.stock = 0;
            if (obj.stockMinimo == null) obj.stockMinimo = 0;
            if (!existing) { data.productos.push(obj); imported++; }
            else { updated++; }
          }
          save(); render(); toast('Productos importados: ' + imported + ' nuevos, ' + updated + ' actualizados.');
        } catch (err) { console.error(err); toast('No se pudo importar: ' + (err.message||err)); }
        t.value = '';
      };
      reader.readAsText(file);
      return;
    }
    if (kind === 'restore') {
      if(!soloAdmin('Solo el administrador puede restaurar respaldos.')) { t.value=''; return; }
      var file = t.files && t.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var obj = JSON.parse(reader.result);
          if (!obj || obj.version !== VERSION || !obj.data) throw new Error('Formato no reconocido');
          if (!confirm('¿Reemplazar todos los datos actuales con este respaldo?')) return;
          data = obj.data; ui.auth = !!data.usuarioActivo; ui.view = 'resumen'; resetCart();
          save(); render(); toast('Respaldo restaurado');
        } catch (err) { toast('No se pudo restaurar: ' + err.message); }
      };
      reader.readAsText(file); return;
    }
  });

  var scanBuf = '', scanTimer = null;
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var inField = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (e.key === 'Escape' && dlg.open) { closeDialog(); return; }

    // Escáner global en vista de venta: si no estás escribiendo en un campo, captura código + Enter
    if (ui.auth && ui.view === 'vender' && !dlg.open) {
      var isChar = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!inField && isChar) { scanBuf += e.key; clearTimeout(scanTimer); scanTimer = setTimeout(function(){ scanBuf=''; }, 350); }
      if (!inField && e.key === 'Enter' && scanBuf.length >= 2) {
        var code = scanBuf.trim().toLowerCase(); scanBuf=''; clearTimeout(scanTimer);
        var exactS = data.productos.filter(function (p) { return p.activo && String(p.codigo || '').trim().toLowerCase() === code; })[0];
        if (exactS) { e.preventDefault(); addProduct(exactS.id); ui.buscar=''; render(true); toast('Escaneado: ' + exactS.nombre); return; }
      }
      if (e.key === 'Enter' || e.key === 'Tab') { /* keep buffer only on chars */ } else if (!isChar) { scanBuf=''; }
    }

    // Escáner/código de barras: Enter no debe "saltar" a otros campos ni enviar formularios.
    if (e.key === 'Enter' && e.target && e.target.id === 'pr-codigo') {
      e.preventDefault(); return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'buscar-producto') {
      e.preventDefault();
      var term = (e.target.value || '').trim().toLowerCase();
      if (term) {
        var exact = data.productos.filter(function (p) { return p.activo && String(p.codigo || '').trim().toLowerCase() === term; })[0];
        if (exact) { addProduct(exact.id); ui.buscar = ''; render(true); setTimeout(function(){ var s=document.getElementById('buscar-producto'); if(s) s.focus(); }, 30); return; }
        var matches = data.productos.filter(function (p) { return p.activo && (p.nombre.toLowerCase().indexOf(term)>=0 || String(p.codigo||'').toLowerCase().indexOf(term)>=0); });
        if (matches.length === 1) { addProduct(matches[0].id); ui.buscar = ''; render(true); setTimeout(function(){ var s=document.getElementById('buscar-producto'); if(s) s.focus(); }, 30); return; }
        toast('Código/producto no encontrado: ' + e.target.value);
      }
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'pay-amount') {
      e.preventDefault();
      var btn = document.querySelector('[data-action="add-pay"]');
      if (btn) btn.click();
      return;
    }

    if (e.key === 'F2' && ui.auth) {
      e.preventDefault(); ui.view = 'vender'; render();
      setTimeout(function(){ var s = document.getElementById('buscar-producto'); if (s) s.focus(); }, 30);
      return;
    }
    if (e.key === 'F4' && ui.auth && ui.view === 'vender') { e.preventDefault(); confirmarVenta(); }
  });

  /* Actualizaciones parciales para no perder el foco mientras se escribe */
  function renderProductsOnly() {
    var grid = document.getElementById('product-grid'); if (!grid) return;
    var terms = ui.buscar.trim().toLowerCase();
    var prods = data.productos.filter(function (p) {
      return p.activo && (ui.cat === 'Todas' || p.categoria === ui.cat) &&
        (!terms || p.nombre.toLowerCase().indexOf(terms) >= 0 || String(p.codigo || '').toLowerCase().indexOf(terms) >= 0);
    });
    grid.innerHTML = prods.length ? prods.map(function (p) {
      var low = num(p.stock) <= num(p.stockMinimo);
      var media = p.imagen ? '<img class="product__img" src="' + esc(p.imagen) + '" alt="">' : '<div class="product__icon">' + ico(catIcon(p.categoria)) + '</div>';
      return '<button class="product' + (low ? ' is-low' : '') + '" data-action="add-product" data-id="' + esc(p.id) + '">' +
        media +
        '<div class="product__name">' + esc(p.nombre) + '</div>' +
        '<div class="product__meta">' + esc(p.categoria) + ' · ' + qty(p.stock) + ' ' + esc(p.unidad) + '</div>' +
        '<div class="product__price">' + (ui.monedaVenta==='Bs' ? money(num(p.precioUsd)*tasaValor(),'Bs') : money(p.precioUsd,'USD')) + '</div>' +
          '<div class="product__bs">' + (ui.monedaVenta==='Bs' ? money(p.precioUsd,'USD') : money(num(p.precioUsd)*tasaValor(),'Bs')) + '</div></button>';
    }).join('') : '<div class="empty">' + ico('search') + '<div>No hay productos con ese nombre</div></div>';
  }
  function updateCartOnly() {
    var c = calc();
    var totalRow = document.querySelector('.totalrow--big span:last-child');
    if (totalRow) totalRow.textContent = ui.monedaVenta === 'Bs' ? money(c.totalBs, 'Bs') : money(c.total, 'USD');
    var allRows = document.querySelectorAll('.totals .totalrow:not(.totalrow--big) span:last-child');
    if (allRows.length >= 2) {
      allRows[0].textContent = ui.monedaVenta === 'Bs' ? money(c.netoBs, 'Bs') : money(c.neto, 'USD');
      allRows[1].textContent = ui.monedaVenta === 'Bs' ? money(c.ivaBs, 'Bs') : money(c.iva, 'USD');
      var next = 2;
      if (data.settings.igtfActivo && allRows.length >= 4) {
        allRows[next].textContent = ui.monedaVenta === 'Bs' ? money(c.igtfBs, 'Bs') : money(c.igtf, 'USD');
        next++;
      }
      if (allRows[next]) allRows[next].textContent = ui.monedaVenta === 'Bs' ? money(c.total, 'USD') : money(c.totalBs, 'Bs');
    }
    var lineTotals = document.querySelectorAll('.citem__total');
    ui.cart.forEach(function (it, idx) {
      var p = buscarProducto(it.productId);
      if (!p || !lineTotals[idx]) return;
      var precio = itemPrecio(it, p);
      var lineBs = (num(it.qty) * precio - num(it.descuentoUsd)) * tasaValor();
      lineTotals[idx].textContent = money(lineBs, 'Bs');
    });
    var vud = document.getElementById('vuelto-usd-disp');
    var vbd = document.getElementById('vuelto-bs-disp');
    if (vud) vud.textContent = c.cambio > 0.01 ? money(c.cambio,'USD') : '$0,00';
    if (vbd) vbd.textContent = c.cambioBs > 0.01 ? money(c.cambioBs,'Bs') : 'Bs 0,00';
    var payAmt = document.getElementById('pay-amount');
    if (payAmt && document.activeElement !== payAmt) {
      var _m = (METODOS.filter(function(x){return x.id===ui.metodoPago;})[0]||{moneda:'USD'});
      var _rest = Math.max(0, num(c.totalBs) - num(c.pagadoBs));
      if (_rest <= 0.001) payAmt.value = '';
      else {
        var _v = _m.moneda === 'Bs' ? _rest : r2(_rest / (tasaValor() || 1));
        payAmt.value = num(_v).toFixed(2);
      }
      var lbl = document.getElementById('pay-amount-label');
      if (lbl) lbl.textContent = 'Monto (' + ((_m.moneda) || 'USD') + ')';
    }
  }

  /* ---------------------------- Inicio ---------------------------- */

  render();
  if (!ui.auth) {
    // La tasa se actualiza al entrar; también cada 6 horas.
  }
  setInterval(function () {
    if (ui.auth && Date.now() - (ui.lastRateFetch || 0) > 6 * 60 * 60 * 1000) actualizarTasa(true);
  }, 60 * 60 * 1000);

  /* ------------------ Hooks públicos (módulos/nube) ------------------ */
  window.ThanPos = window.ThanPos || {};
  window.ThanPos.toast = toast;
  window.ThanPos.getState = function () { return data; };
  window.ThanPos.getSettings = function () { return data.settings; };
  window.ThanPos.sales = function () { return data.ventas; };
  window.ThanPos.products = function () { return data.productos; };
  window.ThanPos.clients = function () { return data.clientes; };
  window.ThanPos.money = money;
  window.ThanPos.tasa = tasaValor;
  window.ThanPos.isAdmin = esAdmin;
  window.ThanPos.commit = function () { save(); render(); };
  window.ThanPos.nav = function (v) { ui.view = v; render(); window.scrollTo(0, 0); };
  window.ThanPos.addView = function (name, fn) { extraViews[name] = fn; };
  window.ThanPos.addNav = function (group, view, icon, label) { NAV.push({ g: group, v: view, i: icon, t: label }); };
  window.ThanPos.setSuspended = function (suspended, reason) { data.settings.suspendido = !!suspended; data.settings.motivoBloqueo = reason || ''; save(); render(); };
  window.ThanPos.isSuspended = function () { return !!(data.settings && data.settings.suspendido); };
  window.ThanPos.lastSale = function () { return data.ventas[data.ventas.length - 1]; };
  window.ThanPos.hasPendingWork = function () {
    return (ui.cart && ui.cart.length > 0) || !!ui.confirmando || !!(dlg && dlg.open);
  };
  window.ThanPos.onSale = null;
  window.addEventListener('beforeunload', function(){ try{ save(); }catch(e){} });
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState==='hidden'){ try{ save(); }catch(e){} } });

})();  function syncScrollX() {
    var top = document.getElementById('prod-scroll-top');
    var inner = document.getElementById('prod-scroll-top-inner');
    var wrap = document.getElementById('prod-tablewrap');
    if (!top || !inner || !wrap) return;
    var table = wrap.querySelector('table');
    if (!table) return;
    inner.style.width = table.scrollWidth + 'px';
    top.style.display = table.scrollWidth > wrap.clientWidth ? 'block' : 'none';
    if (top._sync) return;
    top._sync = true;
    var syncing = false;
    top.addEventListener('scroll', function () { if (syncing) return; syncing = true; wrap.scrollLeft = top.scrollLeft; syncing = false; });
    wrap.addEventListener('scroll', function () { if (syncing) return; syncing = true; top.scrollLeft = wrap.scrollLeft; syncing = false; });
  }


