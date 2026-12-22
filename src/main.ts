import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/figtree';
import './styles/main.css';
import { applyLinks } from './links';
import { checkLive } from './live';
import { initMotion } from './motion';

const root = document.documentElement;
root.classList.add('js');

applyLinks();
checkLive();
void initMotion();
