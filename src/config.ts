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
  // Live since December 2026. The page there always offers the newest version.
  apk: 'https://www.asweare.app/download',
  meno: 'https://github.com/aakash-kr-7/meno',
  playground: 'https://aakash-kr-7.github.io/meno/',
  // Set to 'resume.pdf' once public/resume.pdf exists (new resume: Asweare + MENO only).
  resume: null,
  // Public architecture repo for Asweare. Stays null until it's published.
  showcase: null,
};

export const EMAIL_TEXT = 'aakashkumar94303@gmail.com';

/** The release shown under the download button, from https://www.asweare.app/download/latest.json. */
export const RELEASE = 'Version 1.0.1, 37 MB, Android.';
