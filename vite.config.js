import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { secProxyPlugin } from './server/secProxy.js';
import { priceProxyPlugin } from './server/priceProxy.js';
import { geminiProxyPlugin } from './server/geminiProxy.js';

export default defineConfig({
  plugins: [react(), secProxyPlugin(), priceProxyPlugin(), geminiProxyPlugin()],
});
