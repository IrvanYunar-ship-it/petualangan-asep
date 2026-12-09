import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const isOffline = mode === 'offline';

  return {
    base: './',
    plugins: isOffline ? [viteSingleFile()] : [],
    build: {
      outDir: isOffline ? 'dist-offline' : 'dist',
      assetsInlineLimit: isOffline ? 100000000 : 4096
    }
  };
});
