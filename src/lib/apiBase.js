// Versiunile Vercel Preview folosesc numai backendul de test: nu ating creditele, proiectele sau conversațiile reale.
const LIVE_HOST = 'urb-ai-frontend.vercel.app';
const TEST_API = 'https://urbai-arhitectura-test.up.railway.app';
const host = window.location.hostname;

export const isPreview = host.endsWith('.vercel.app') && host !== LIVE_HOST;
// Butonul de test al atelierului: numai în Preview (și în testul automat al interfeței). Accesul este verificat de backend.
export const atelierTest = isPreview || import.meta.env.VITE_ATELIER_TEST === '1';
// Linkul direct /app?atelier=test trebuie să reziste trecerii prin pagina de autentificare.
if (atelierTest && new URLSearchParams(window.location.search).get('atelier') === 'test') sessionStorage.setItem('urbai-atelier-test', '1');
export const API_BASE = (isPreview ? TEST_API : import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');
