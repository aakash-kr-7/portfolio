/**
 * Everything personal or likely to change lives here, so a later edit touches one file.
 * Elements in index.html that carry data-link="key" get their href from LINKS[key].
 * A link set to null is hidden, never left broken.
 */
export const LINKS: Record<string, string | null> = {
  email: 'mailto:aakashkumar94303@gmail.com',
  linkedin: 'https://www.linkedin.com/in/aakash-kumar-978671274',
  github: 'https://github.com/aakash-kr-7',
  asweare: 'https://www.asweare.app',
  // Turn on once asweare.app/download serves a release (its latest.json was missing on Dec 22, 2026).
  apk: null,
  meno: 'https://github.com/aakash-kr-7/meno',
  // Set to 'resume.pdf' once public/resume.pdf exists (new resume: Asweare + MENO only).
  resume: null,
  // Public architecture repo for Asweare. Stays null until it's published.
  showcase: null,
};

export const EMAIL_TEXT = 'aakashkumar94303@gmail.com';

/** Read live from the Asweare API. If the browser can't reach it (CORS, offline), the badge says so plainly. */
export const HEALTH_URL = 'https://api.asweare.app/health/ready';

/**
 * Real usage. Leave at null until analytics show a number; the page never invents one.
 * Example: { people: 5, since: 'January 2027' }
 */
export const USERS: { people: number; since: string } | null = null;
