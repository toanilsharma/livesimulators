import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) return 'react-vendor';
            if (id.includes('node_modules/katex/')) return 'katex-vendor';
            if (id.includes('node_modules/lucide-react/') || id.includes('node_modules/motion/')) return 'ui-vendor';
            if (id.includes('/src/data/simulatorExperiments') || id.includes('\\src\\data\\simulatorExperiments')) return 'sim-experiments';
            if (id.includes('/src/data/simulatorEngineeringContent') || id.includes('\\src\\data\\simulatorEngineeringContent')) return 'sim-engineering';
            if (id.includes('/src/data/') || id.includes('\\src\\data\\')) return 'sim-catalog';
            if (id.includes('/renderers.ts') || id.includes('\\renderers.ts')) return 'sim-renderers';
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
