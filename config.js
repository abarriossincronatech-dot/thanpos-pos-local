/* ThanPos · configuración de nube.
   Rellena estos valores con los de tu proyecto Supabase.
   Estaż información es pública (anon key); NUNCA pongas aquí la service_role key. */
window.THANPOS_CONFIG = {
  supabaseUrl: 'https://kgeunsbrzvyuulrwkpzt.supabase.co',
  supabaseAnonKey: 'sb_publishable_ZmRFfX2NWtl38rdSlkFlZg_DA0AGGgX',
  tenantId: '00000000-0000-4000-8000-000000000001',
  superadminEmail: 'abarrios.sincronatech@gmail.com',
  deviceId: '',
  deviceType: 'web'
};

try {
  var stored = JSON.parse(localStorage.getItem('thanpos:cloud') || '{}');
  Object.keys(window.THANPOS_CONFIG).forEach(function (k) {
    if (stored[k]) window.THANPOS_CONFIG[k] = stored[k];
  });
} catch (e) {}

try {
  if (!window.THANPOS_CONFIG.deviceId) {
    window.THANPOS_CONFIG.deviceId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    localStorage.setItem('thanpos:cloud', JSON.stringify(window.THANPOS_CONFIG));
  }
} catch (e) {}
