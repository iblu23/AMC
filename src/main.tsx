import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './i18n'

// Initialize Sentry error tracking (only in production if enabled)
if (import.meta.env.PROD && import.meta.env.VITE_ENABLE_ERROR_TRACKING === 'true') {
    import('./lib/sentry').then(({ initSentry }) => {
        initSentry();
    });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)
