/**
 * Everything personal or likely to change lives here, so a later edit touches one file.
 * Elements in index.html that carry data-link="key" get their href from LINKS[key].
 * A link set to null is hidden, never left broken.
 */
/** Where the page lives. The stories' own addresses, link previews and search results are made from it. Change it with the domain, and in index.html. */
export const SITE = 'https://aakash-kr-7.github.io/portfolio/';
const EMAIL = 'aakashkumar94303@gmail.com';
/** Digits only, with the country code, like '91XXXXXXXXXX'. While it's null every WhatsApp link on the page is hidden. */
const WHATSAPP: string | null = '917320048899';

/** Opens a new message to him: Gmail in a tab on a computer, and the phone's own mail app on a phone. */
export function mailTo(subject = '', body = ''): string {
  const s = encodeURIComponent(subject), b = encodeURIComponent(body);
  if (typeof matchMedia === 'undefined' || matchMedia('(pointer: coarse)').matches) return `mailto:${EMAIL}?subject=${s}&body=${b}`;
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${s}&body=${b}`;
}

export const LINKS: Record<string, string | null> = {
  email: mailTo(),
  whatsapp: WHATSAPP && `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi Aakash, I saw your portfolio.')}`,
  linkedin: 'https://www.linkedin.com/in/aakash-kumar-978671274',
  github: 'https://github.com/aakash-kr-7',
  asweare: 'https://www.asweare.app',
  // Live since December 2026. The page there always offers the newest version.
  apk: 'https://www.asweare.app/download',
  // What he built before Asweare, in one line of the last section.
  sol: 'https://github.com/aakash-kr-7/sol',
  shouldbuild: 'https://github.com/aakash-kr-7/Ideation_SaaS_projects',
  // His Certified Ethical Hacker certificate, and the people who give it out.
  ceh: 'https://drive.google.com/file/d/15ffvOfs2W60Qo1PNJRBtJQX26FqV7iIh/view?usp=sharing',
  eccouncil: 'https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/',
  meno: 'https://github.com/aakash-kr-7/meno',
  playground: 'https://aakash-kr-7.github.io/meno/',
  // Set to 'resume.pdf' once public/resume.pdf exists (new resume: Asweare + MENO only).
  resume: null,
  // Public architecture repo for Asweare. Stays null until it's published.
  showcase: null,
};

export const EMAIL_TEXT = EMAIL;

/** The release shown under the download button, from https://www.asweare.app/download/latest.json. */
export const RELEASE = 'Version 1.0.1, 37 MB, Android.';
