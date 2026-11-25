import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './index.css';

// The embedded preview build runs inside an iframe, so it keeps routes in memory
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: { background: 'var(--bg-elev)', color: 'var(--text)', border: '1px solid var(--border-strong)', borderRadius: 12, fontSize: 13 },
        }}
      />
    </Router>
  </React.StrictMode>
);
