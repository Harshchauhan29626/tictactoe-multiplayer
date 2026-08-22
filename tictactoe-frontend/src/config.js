// Central configuration for API and Socket.io endpoints
// Automatically handles Netlify HTTPS deployments by proxying via relative paths (/api and /) to prevent Mixed Content security blocking.
const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

export const API_BASE = import.meta.env.VITE_API_URL || (isHttps ? '/api' : 'http://13.51.69.152/api');
export const SOCKET_URL = import.meta.env.VITE_WS_URL || (isHttps ? '/' : 'http://13.51.69.152');
