import '@fontsource/fredoka/600.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './ui/styles.css';
import { createRoot } from 'react-dom/client';
import { TOKENS } from './data';
import { App } from './ui/App';
import { boot } from './store';

// handover/tokens.json → CSS variables.
const root = document.documentElement.style;
for (const [k, v] of Object.entries(TOKENS.color)) root.setProperty(`--${k}`, v);
for (const [k, v] of Object.entries(TOKENS.needColor)) root.setProperty(`--need-${k}`, v);
for (const [k, v] of Object.entries(TOKENS.careStatColor)) root.setProperty(`--care-${k}`, v);
for (const [k, v] of Object.entries(TOKENS.radius)) root.setProperty(`--radius-${k}`, `${v}px`);
root.setProperty('--outline-ui', `${TOKENS.outline.ui}px`);
root.setProperty('--button-drop', TOKENS.buttonDrop);
root.setProperty('--barTrack', TOKENS.barTrack);

createRoot(document.getElementById('root')!).render(<App />);
void boot();
