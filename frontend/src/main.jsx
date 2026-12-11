import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ToastProvider } from './components/Toasts.jsx';
import { applySettings } from './settings.js';
import { initLang } from './translator.js';
import './styles.css';

applySettings(); // before first paint, so the page never flashes the wrong theme or size

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <App />
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);

initLang();
