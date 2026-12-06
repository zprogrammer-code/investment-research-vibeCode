import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { secProxyPlugin } from './server/secProxy.js';

export default defineConfig({
  plugins: [react(), secProxyPlugin()],
});
