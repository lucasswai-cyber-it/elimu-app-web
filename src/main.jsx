import ScreenGuard from './components/ScreenGuard';
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './auth.jsx'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ScreenGuard><App /></ScreenGuard>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)

// Sajili service worker (kwa ajili ya kusakinisha app) - kwenye production tu
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}








