// Versiunile Vercel Preview folosesc numai backendul de test: nu ating creditele, proiectele sau conversațiile reale.
const LIVE_HOST = 'urb-ai-frontend.vercel.app';
const TEST_API = 'https://urbai-arhitectura-test.up.railway.app';
const host = window.location.hostname;

export const isPreview = host.endsWith('.vercel.app') && host !== LIVE_HOST;
export const API_BASE = (isPreview ? TEST_API : import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');
