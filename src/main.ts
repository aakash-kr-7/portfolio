import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/figtree';
// The phone inside the page speaks in Asweare's own voices: Bricolage for the brand, Plex Serif for what people write.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/ibm-plex-serif/400.css';
import './styles/main.css';
import { applyLinks } from './links';
import { checkLive } from './live';
import { initMotion } from './motion';

const root = document.documentElement;
root.classList.add('js');

applyLinks();
checkLive();
initMotion();
