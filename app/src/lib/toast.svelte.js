// Statusmeldinger nederst på skjermen, med valgfri handling (f.eks. «Angre»).
export const toastState = $state({ current: null });
let timer = null;
let remaining = 0;
let startedAt = 0;
let seq = 0;

export function toast(message, opts = {}) {
  finish(false);
  const t = {
    id: ++seq,
    message,
    actionLabel: opts.actionLabel || null,
    onAction: opts.onAction || null,
    onTimeout: opts.onTimeout || null,
    tone: opts.tone || 'normal',
    duration: opts.duration ?? (opts.actionLabel ? 8000 : 4000)
  };
  toastState.current = t;
  remaining = t.duration;
  start();
  return t.id;
}

function start() {
  clearTimeout(timer);
  startedAt = Date.now();
  timer = setTimeout(() => finish(true), remaining);
}
// Pauses når brukeren peker på eller har fokus i meldingen, så det er tid til å trykke «Angre»
export function pauseToast() {
  if (!toastState.current) return;
  clearTimeout(timer);
  remaining = Math.max(1500, remaining - (Date.now() - startedAt));
}
export function resumeToast() { if (toastState.current) start(); }

export function toastAction() {
  const t = toastState.current;
  if (!t) return;
  clearTimeout(timer);
  toastState.current = null;
  t.onAction?.();
}

function finish(timedOut) {
  const t = toastState.current;
  clearTimeout(timer);
  if (!t) return;
  toastState.current = null;
  // Når en ny melding erstatter en angre-melding, gjennomføres den første handlingen
  t.onTimeout?.(timedOut);
}
export const dismissToast = () => finish(true);
