/// <reference types="vite/client" />
// App entry point initializing AiConnectProvider and loading AI Connect styles before local tokens.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';
import './styles.css';
import { App } from './App';

const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY as string | undefined;

const client = new AiConnect({
  ...(siteKey ? { siteKey } : {}),
  signInCallback: '/aiconnect/callback',
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AiConnectProvider client={client} locale="en">
      <App />
    </AiConnectProvider>
  </StrictMode>,
);
