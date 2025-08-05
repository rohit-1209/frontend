import { createRoot } from 'react-dom/client'; // ✅ New import for React 18
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import React from 'react';

const container = document.getElementById('root');
const root = createRoot(container); // ✅ React 18 root

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
