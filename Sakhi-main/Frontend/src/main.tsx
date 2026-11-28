import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './config/awsConfig'; // ? AWS Cognito configuration (must be first)
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
