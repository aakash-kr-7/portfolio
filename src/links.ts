import { LINKS, EMAIL_TEXT, USERS } from './config';

/** Fills every [data-link] from config. A null link hides its element instead of leaving it broken. */
export function applyLinks(): void {
  document.querySelectorAll<HTMLAnchorElement>('a[data-link]').forEach((a) => {
    const href = LINKS[a.dataset.link ?? ''];
    if (!href) { a.hidden = true; return; }
    a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  document.querySelectorAll('[data-email-text]').forEach((el) => { el.textContent = EMAIL_TEXT; });
  const users = document.querySelector<HTMLElement>('[data-users]');
  if (users && USERS) {
    users.textContent = `${USERS.people} people using it since ${USERS.since}.`;
    users.hidden = false;
  }
}
