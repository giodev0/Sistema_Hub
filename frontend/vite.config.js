import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

const stub = fileURLToPath(new URL('./src/services/stubs/firebase-stub.js', import.meta.url));

// `npm run build`      → aplicação normal em dist/
// `npm run build:demo` → um único HTML autocontido em dist-demo/ (demonstração sem Firebase/backend)
export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    plugins: demo ? [react(), viteSingleFile()] : [react()],
    resolve: demo ? { alias: { 'firebase/app': stub, 'firebase/auth': stub } } : {},
    build: { outDir: demo ? 'dist-demo' : 'dist' },
  };
});
