// Central configuration for API and Socket.io endpoints pointing to the live AWS EC2 server
export const API_BASE = import.meta.env.VITE_API_URL || 'http://13.51.69.152/api';
export const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://13.51.69.152';
