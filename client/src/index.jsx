// src/index.jsx
// This is the React entry point.
// It mounts the <App /> component into the <div id="root"> in index.html.

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
