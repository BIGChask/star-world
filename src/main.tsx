import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initWorldIdSDK } from './utils/worldId.ts';

// Initialize World ID SDK with NEXT_PUBLIC_WLD_APP_ID secret/env var
initWorldIdSDK();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

