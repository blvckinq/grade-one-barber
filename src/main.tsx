import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/cairo/wght.css';
import '@tensorpass/aiconnect-react/styles.css';
import './styles.css';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { copy } from './copy.ts';
import type { Lang } from './copy.ts';
import { demoWallet } from './demoWallet.ts';
import type { Demo } from './demoWallet.ts';

const query = new URLSearchParams(location.search);
const lang: Lang = query.get('lang') === 'ar' ? 'ar' : 'en';
const asked = query.get('demo');
const demo: Demo | null = asked === 'ok' || asked === 'taken' || asked === 'slow' ? asked : null;

document.documentElement.lang = lang;
document.documentElement.dir = copy[lang].dir;

// The SDK looks for the wallet as the client starts, so the scripted one has to be there first.
if (demo) {
  Object.defineProperty(window, 'aiwallet', { value: demoWallet(demo, lang), configurable: true });
}
const client = new AiConnect({ siteKey: demo ? undefined : import.meta.env.VITE_TENSORPASS_SITE_KEY || undefined });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AiConnectProvider client={client} locale={lang}>
      <App lang={lang} demo={demo} />
    </AiConnectProvider>
  </StrictMode>,
);
