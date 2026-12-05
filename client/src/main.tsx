import React from 'react';
import ReactDOM from 'react-dom/client';
import 'wired-elements';
import './index.css';
import App from './App.js';
import { installIosViewportFix } from './iosViewport.js';

installIosViewportFix();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
