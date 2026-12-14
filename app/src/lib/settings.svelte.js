// Brukerens innstillinger. Lagres på enheten og tas i bruk med en gang.
const KEY = 'pluridiary_settings';
const DEFAULTS = {
  theme: 'system',        // system | light | dark
  textScale: 1,           // 0.85–2
  entryFont: 'serif',     // serif | sans
  density: 'comfortable', // comfortable | compact
  contrast: false,
  motion: 'system',       // system | reduced | full
  underline: false,
  haptics: false,
  startTab: 'dagbok',
  autoLocation: false,
  uploadQuality: 'standard' // saver | standard | high
};

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}

export const settings = $state(load());

export function applySettings() {
  const r = document.documentElement;
  if (settings.theme === 'system') delete r.dataset.theme; else r.dataset.theme = settings.theme;
  if (settings.contrast) r.dataset.contrast = 'high'; else delete r.dataset.contrast;
  if (settings.motion === 'system') delete r.dataset.motion; else r.dataset.motion = settings.motion;
  r.dataset.entryFont = settings.entryFont;
  r.dataset.density = settings.density;
  r.dataset.underline = settings.underline ? 'on' : 'off';
  r.dataset.haptics = settings.haptics ? 'on' : 'off';
  r.style.fontSize = (settings.textScale * 100) + '%';
  r.dataset.bigtext = settings.textScale >= 1.4 ? 'on' : 'off';
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#17130f' : '#faf7f2'));
}

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {}
  applySettings();
}

export function resetSettings() {
  Object.assign(settings, DEFAULTS);
  saveSettings();
}

export const reducedMotion = () =>
  settings.motion === 'reduced' || (settings.motion === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches);
