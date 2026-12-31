import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './style.css';

// Mantém apenas a preferência visual entre visitas; a autenticação não é persistida.
const savedTheme = localStorage.getItem('hypermercado-theme');
document.documentElement.dataset.theme = savedTheme === 'dark' ? 'dark' : 'light';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
