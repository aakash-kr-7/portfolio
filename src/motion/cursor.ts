import { gsap } from 'gsap';

/** On a mouse, the cursor is a small orange dot that grows into a labelled pill over anything clickable. */
export function initCursor(): void {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  const wrap = document.querySelector<HTMLElement>('.cursor');
  const label = wrap?.querySelector<HTMLElement>('.cursor-label');
  if (!wrap || !label) return;
  const xTo = gsap.quickTo(wrap, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(wrap, 'y', { duration: 0.35, ease: 'power3' });
  // Hidden until the mouse first moves, so it never sits in the corner at 0,0.
  document.documentElement.classList.add('cursor-on');
  gsap.set(label, { autoAlpha: 0 });
  let seen = false;
  window.addEventListener('pointermove', (e) => {
    if (!seen) { seen = true; gsap.set(wrap, { x: e.clientX, y: e.clientY }); gsap.to(label, { autoAlpha: 1, duration: 0.2 }); }
    xTo(e.clientX); yTo(e.clientY);
  }, { passive: true });

  const grow = (text: string) => {
    label.textContent = text;
    gsap.to(label, { width: 'auto', height: 36, paddingLeft: 14, paddingRight: 14, color: '#19191f', duration: 0.35, ease: 'expo.out' });
  };
  const shrink = () => gsap.to(label, { width: 14, height: 14, paddingLeft: 0, paddingRight: 0, color: 'rgba(0,0,0,0)', duration: 0.3, ease: 'power3.out' });

  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('a, button');
    if (!t) return;
    grow(t.dataset.cursor ?? (t.tagName === 'BUTTON' ? 'Open' : 'Go'));
  });
  document.addEventListener('pointerout', (e) => {
    const t = (e.target as Element).closest('a, button');
    const to = (e.relatedTarget as Element | null)?.closest('a, button');
    if (t && t !== to) shrink();
  });
  document.addEventListener('pointerleave', () => gsap.to(label, { autoAlpha: 0 }));
  document.addEventListener('pointerenter', () => { if (seen) gsap.to(label, { autoAlpha: 1 }); });
}
