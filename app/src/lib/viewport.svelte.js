// Holder rede på om skjermen er bred nok til PC-oppsettet (fra 1024 px).
const mq = typeof window !== 'undefined' ? matchMedia('(min-width: 64rem)') : null;
export const vp = $state({ desktop: mq ? mq.matches : false });
if (mq) {
  const apply = () => {
    vp.desktop = mq.matches;
    document.documentElement.dataset.layout = mq.matches ? 'desktop' : 'mobile';
  };
  apply();
  mq.addEventListener?.('change', apply);
}
