// Holder styr på hvor mange ark som er åpne, så siden bak ikke ruller mens et ark vises.
let open = 0;
export function lockScroll() {
  open++;
  document.body.classList.add('sheet-open');
}
export function unlockScroll() {
  open = Math.max(0, open - 1);
  if (open === 0) document.body.classList.remove('sheet-open');
}
