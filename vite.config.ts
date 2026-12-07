import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 550,
    modulePreload: {
      polyfill: true,
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) =>
            !dep.includes('ProjectDocsDrawer') &&
            !dep.includes('workbench-deep') &&
            !dep.includes('postprocessing') &&
            !dep.includes('three-postprocessing') &&
            !dep.includes('graphics-aaa') &&
            !dep.includes('/three-')
        );
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          const n = id.split('\\').join('/');
          if (
            n.includes('vite/preload-helper') ||
            n.includes('commonjsHelpers') ||
            n.includes('/src/engines/currency.ts') ||
            n.includes('/src/engines/atelierDefaults.ts')
          ) {
            return 'react';
          }
          if (n.includes('node_modules')) {
            if (
              n.includes('/three/examples/jsm/postprocessing/') ||
              n.includes('/three/examples/jsm/shaders/')
            ) {
              return 'three-postprocessing';
            }
            if (n.includes('/three/')) {
              return 'three';
            }
            if (
              n.includes('/react/') ||
              n.includes('/react-dom/') ||
              n.includes('/scheduler/') ||
              n.includes('/lucide-react/')
            ) {
              return 'react';
            }
            return 'workbench-deep';
          }
          if (
            n.includes('/src/graphics/') ||
            n.includes('atelierVitrine3dEngine') ||
            n.includes('AtelierVitrine3DStage') ||
            n.includes('atelierGuidedTour') ||
            n.includes('atelierOpticianDirector') ||
            n.includes('atelierAudio')
          ) {
            return 'graphics-aaa';
          }
          if (
            n.includes('AtelierInspectorRail') ||
            n.includes('AtelierDeepLabsBand') ||
            n.includes('AtelierCertificateModal') ||
            n.includes('AtelierCadBlueprintSvg') ||
            n.includes('AtelierSpectralSvg') ||
            n.includes('atelierBespokeEngine') ||
            n.includes('apiClient') ||
            n.includes('glareOpticsEngine') ||
            n.includes('prescriptionOpticalEngine')
          ) {
            return 'workbench-deep';
          }
          return undefined;
        },
      },
    },
  },
});
