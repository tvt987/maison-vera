import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 550,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const n = id.split('\\').join('/');
          if (n.includes('node_modules')) {
            if (n.includes('/three/')) {
              return 'three';
            }
            if (
              n.includes('/react/') ||
              n.includes('/react-dom/') ||
              n.includes('/scheduler/')
            ) {
              return 'react';
            }
            return 'workbench-deep';
          }
          if (
            n.includes('/src/graphics/') ||
            n.includes('atelierVitrine3dEngine') ||
            n.includes('AtelierVitrine3DStage')
          ) {
            return 'graphics-aaa';
          }
          if (
            n.includes('AtelierInspectorRail') ||
            n.includes('AtelierDeepLabsBand') ||
            n.includes('AtelierCertificateModal') ||
            n.includes('AtelierCadBlueprintSvg') ||
            n.includes('AtelierSpectralSvg') ||
            n.includes('/src/engines/')
          ) {
            return 'workbench-deep';
          }
          return undefined;
        },
      },
    },
  },
});
