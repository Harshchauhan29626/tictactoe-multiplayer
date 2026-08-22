// Central configuration for API and Socket.io endpoints
// When running over HTTPS (such as on Netlify), ALWAYS use relative proxy paths (/api and window.location.origin) to prevent browser Mixed Content (HTTPS -> HTTP) blocking.
const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

export const API_BASE = isHttps 
  ? '/api' 
  : (import.meta.env.VITE_API_URL || 'http://13.51.69.152/api');

export const SOCKET_URL = isHttps 
  ? (typeof window !== 'undefined' ? window.location.origin : '') 
  : (import.meta.env.VITE_WS_URL || 'http://13.51.69.152');
