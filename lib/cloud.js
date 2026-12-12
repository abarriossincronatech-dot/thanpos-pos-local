// ThanPos ? capa de nube (Supabase). Se carga como módulo ES.
// Requiere config.js y window.ThanPos (hooks del POS local).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const cfg = window.THANPOS_CONFIG || {};
const TP = window.ThanPos || {};
let supabase = null;
let tenantId = cfg.tenantId;
let channel = null;
let ready = false;

function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function bs(v) { return Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100; }

export async function init() {
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return false;
  supabase = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true }
  });
  const { data } = await supabase.auth.getSession();
  ready = !!data?.session;
  if (ready) await startRealtime();
  return ready;
}

export async function signIn(email, password) {
  if (!supabase) throw new Error('Supabase no configurado');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  ready = true;
  await startRealtime();
  return true;
}

export async function signOut() {
  if (!supabase) return;
  await supabase.auth.signOut();
  ready = false;
  if (channel) supabase.removeChannel(channel);
}

export async function updatePassword(password) {
  if (!supabase || !ready) throw new Error('Inicia sesión primero.');
  const { data, error } = await supabase.auth.updateUser({ password: password });
  if (error) throw error;
  return data;
}

export function isReady() { return ready; }

export async function currentUser() {
  if (!supabase || !ready) return null;
  const { data } = await supabase.auth.getUser();
  if (!data?.user) return null;
  const role = data.user.app_metadata?.role || data.user.user_metadata?.role || '';
  return { email: data.user.email || '', id: data.user.id, role };
}

export async function isSuperAdmin() {
  const u = await currentUser();
  return !!(u && u.email === (cfg.superadminEmail || 'abarrios.sincronatech@gmail.com'));
}

export async function signOutUser() {
  await signOut();
}

export function setTenant(id) { tenantId = id; }


// ---------- Realtime: bloqueo y ventas ----------
export async function startRealtime() {
  if (!supabase || channel) return;
  channel = supabase.channel('thanpos-' + tenantId)
    .on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'tenants', filter: 'id=eq.' + tenantId
    }, (payload) => {
      const estado = payload.new?.estado;
      if (estado === 'suspended' && TP.setSuspended) {
        TP.setSuspended(true, 'Negocio suspendido por falta de pago');
        if (TP.toast) TP.toast('Cuenta suspendida en tiempo real');
      } else if (estado === 'active' && TP.setSuspended) {
        TP.setSuspended(false, '');
      }
    })
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'sales', filter: 'tenant_id=eq.' + tenantId
    }, (payload) => {
      // Evitar aplicar la propia venta (id local distinto del uuid remoto): solo notificar.
      if (TP.toast) TP.toast('Venta sincronizada desde otro equipo: ' + (payload.new?.correlativo || ''));
    });
  await channel.subscribe();
}

// ---------- Latido de dispositivo ----------
export async function heartbeat(tipo) {
  if (!ready || !supabase) return;
  const deviceId = cfg.deviceId || uuid();
  const payload = {
    tenant_id: tenantId,
    device_id: deviceId,
    tipo: tipo || cfg.deviceType || 'web',
    navegador: navigator.userAgent.slice(0, 180),
    last_seen: new Date().toISOString(),
    activo: true
  };
  let { error } = await supabase.from('tenant_devices').upsert(payload, { onConflict: 'tenant_id,device_id' });
  if (error) {
    // esquema mínimo compatible
    await supabase.from('tenant_devices').upsert({ tenant_id: tenantId, device_id: deviceId, tipo: payload.tipo, navegador: payload.navegador }, { onConflict: 'tenant_id,device_id' }).catch(()=>{});
  }
}

// ---------- Sincronización de venta ----------
export async function syncSale(sale) {
  if (!ready || !supabase) return;
  const tasa = Number(sale.tasa || 1);
  const items = (sale.items || []).map(it => ({
    id: uuid(),
    sale_id: sale.cloudId || sale.id,
    tenant_id: tenantId,
    nombre: it.nombre,
    qty: Number(it.qty || 0),
    unidad: it.unidad || 'un',
    precio_bs: bs(Number(it.precioUsd || 0) * tasa),
    tipo_fiscal: it.tipoFiscal || (it.ivaAplica === false ? 'E' : 'G'),
    total_bs: bs(Number(it.totalUsd || 0) * tasa)
  }));
  const row = {
    id: sale.cloudId || uuid(),
    tenant_id: tenantId,
    correlativo: sale.factura,
    fecha: sale.fecha,
    tasa_usada: tasa,
    subtotal_bs: bs(Number(sale.subtotalUsd || 0) * tasa),
    exento_bs: bs(Number(sale.exentoUsd || 0) * tasa),
    base_g_bs: bs(Number(sale.baseUsd || 0) * tasa),
    iva_bs: bs(Number(sale.ivaUsd || 0) * tasa),
    total_bs: bs(Number(sale.totalUsd || 0) * tasa),
    cambio_bs: bs(Number(sale.vueltoUsd || 0) * tasa),
    estado: sale.estado || 'Cobrada',
    idempotency_key: sale.id
  };
  const { error: e1 } = await supabase.from('sales').upsert(row, { onConflict: 'tenant_id,idempotency_key' });
  if (e1) throw e1;
  if (items.length) {
    const { error: e2 } = await supabase.from('sale_items').delete().eq('sale_id', row.id);
    if (e2) throw e2;
    const { error: e3 } = await supabase.from('sale_items').insert(items);
    if (e3) throw e3;
  }
  await heartbeat(cfg.deviceType);
  return row.id;
}

// ---------- Productos ----------
export async function pushProducts() {
  if (!ready || !supabase || !TP.products) return;
  const rows = TP.products().map(p => ({
    id: p.cloudId || uuid(),
    tenant_id: tenantId,
    nombre: p.nombre,
    codigo: p.codigo || '',
    categoria: p.categoria || 'Abarrotes',
    costo_usd: Number(p.costoUsd || 0),
    margen: Number(p.margen || 0),
    precio_usd: Number(p.precioUsd || 0),
    unidad: p.unidad || 'un',
    stock: Number(p.stock || 0),
    tipo_fiscal: p.ivaAplica === false ? 'E' : 'G',
    imagen_url: p.imagen && p.imagen.indexOf('data:') !== 0 ? p.imagen : null,
    activo: p.activo !== false
  }));
  if (!rows.length) return;
  // upsert por código sería ideal; aquí usamos id local como idempotency via nombre+código no disponible en unique.
  const { error } = await supabase.from('products').insert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function pullProducts() {
  if (!ready || !supabase) return [];
  const { data, error } = await supabase.from('products').select('*').eq('tenant_id', tenantId);
  if (error) throw error;
  return data || [];
}

// ---------- Factura / ajustes ----------
export async function saveInvoiceSettings(settings) {
  if (!ready || !supabase) return;
  const { error } = await supabase.from('invoice_settings').upsert({
    tenant_id: tenantId,
    razon_social: settings.razonSocial,
    rif: settings.rif,
    direccion: settings.direccion,
    pie: settings.pieFactura || 'Gracias por su compra',
    papel: settings.papel || '58mm',
    campos: settings.camposFactura || {},
    colors: settings.colorsFactura || {},
    updated_at: new Date().toISOString()
  }, { onConflict: 'tenant_id' });
  if (error) throw error;
}

// ---------- Super Admin ----------
export async function listTenants() {
  if (!ready || !supabase) return [];
  let { data, error } = await supabase.from('tenants').select('*').order('created_at', { ascending: false });
  if (error) { const r2 = await supabase.from('tenants').select('*'); if (r2.error) throw r2.error; data = r2.data; }
  return (data || []).map(t => ({...t, nombre: t.nombre || t.name || 'Negocio', estado: t.estado || t.status || 'active', plan: t.plan || 'basico', limite_dispositivos: t.limite_dispositivos || t.device_limit || 3 }));
}

export async function listDevices() {
  if (!ready || !supabase) return [];
  let { data, error } = await supabase.from('tenant_devices').select('*').order('last_seen', { ascending: false });
  if (error) {
    const r2 = await supabase.from('tenant_devices').select('*').limit(200);
    if (r2.error) throw r2.error;
    data = r2.data;
  }
  return data || [];
}

export async function createTenant(nombre, rif, plan, limite) {
  if (!ready || !supabase) throw new Error('No autenticado');
  const name = (nombre||'').trim();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40) || ('negocio-' + Date.now());
  // intentar esquema espa?ol, luego ingl?s
  let { data, error } = await supabase.from('tenants').insert({ nombre: name, name, slug, rif: (rif||'').trim() || null, estado: 'active', status:'active', plan: plan || 'basico', limite_dispositivos: Number(limite)||3 }).select().single();
  if (error) {
    const r2 = await supabase.from('tenants').insert({ name, nombre:name, slug, status: 'active', estado:'active', plan: plan || 'basico' }).select().single();
    if (r2.error) throw r2.error;
    data = r2.data;
  }
  return data;
}

export async function setTenantStatus(id, estado, motivo) {
  if (!ready || !supabase) throw new Error('No autenticado');
  let { error: e1 } = await supabase.from('tenants').update({ estado, updated_at: new Date().toISOString() }).eq('id', id);
  if (e1) {
    const r2 = await supabase.from('tenants').update({ status: estado }).eq('id', id);
    if (r2.error) throw r2.error;
  }
  try {
    const { data: u } = await supabase.auth.getUser();
    await supabase.from('admin_actions').insert({ superadmin_id: u?.user?.id || null, tenant_id: id, accion: estado, motivo: motivo || '' });
  } catch(e) { console.warn('admin_actions', e.message); }
}

// ---------- Enganche automático ----------
if (TP) {
  // ---------- Respaldo en nube ----------
export async function backupToCloud(snapshot) {
  if (!ready || !supabase) throw new Error('Inicia sesion en la nube para respaldar.');
  const row = {
    tenant_id: tenantId,
    payload: snapshot,
    updated_at: new Date().toISOString(),
    device_id: (cfg.deviceId || null)
  };
  let { error } = await supabase.from('pos_backups').upsert(row, { onConflict: 'tenant_id' });
  if (error) {
    const r2 = await supabase.from('backups').upsert(row, { onConflict: 'tenant_id' });
    if (r2.error) throw error;
  }
  return true;
}

export async function restoreFromCloud() {
  if (!ready || !supabase) throw new Error('Inicia sesion en la nube para restaurar.');
  let { data, error } = await supabase.from('pos_backups').select('payload,updated_at').eq('tenant_id', tenantId).order('updated_at', { ascending:false }).limit(1).maybeSingle();
  if (error) {
    const r2 = await supabase.from('backups').select('payload,updated_at').eq('tenant_id', tenantId).order('updated_at', { ascending:false }).limit(1).maybeSingle();
    if (r2.error) throw error;
    data = r2.data;
  }
  return data || null;
}

TP.cloud = { init, signIn, signOut, signOutUser, updatePassword, isReady, currentUser, isSuperAdmin, setTenant, syncSale, pushProducts, pullProducts, saveInvoiceSettings, listTenants, listDevices, setTenantStatus, createTenant, heartbeat, startRealtime, backupToCloud, restoreFromCloud };
}
