import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

import tauri from './src-tauri/tauri.conf.json' with { type: 'json' }

export default defineConfig({
  plugins: [
    // Fails on a component the React Compiler can't compile, which it would
    // otherwise skip without saying so
    react({ compiler: { panicThreshold: 'all_errors' } }),
    tailwindcss(),
  ],
  // Reads the @/ alias from tsconfig.json
  resolve: { tsconfigPaths: true },

  // Keeps Rust's errors on screen in `tauri dev`
  clearScreen: false,
  server: {
    // Tauri loads this exact port, so fail if it's taken
    port: Number(new URL(tauri.build.devUrl).port),
    strictPort: true,
    // Cargo watches the Rust side
    watch: { ignored: ['**/src-tauri/**'] },
  },

  // The oldest webview the app runs in, which is the one macOS 12 can have. Without it,
  // Vite rewrites the CSS for older ones, and a release would differ from dev
  build: {
    target: 'safari17.5',
    // Every window's page. The styleguide isn't one, so it's left out of a release
    rollupOptions: { input: ['index.html', 'quick-pane.html'] },
  },

  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Vitest empties every other stylesheet, which nothing here needs
    css: { include: /\.css\?raw$/ },
    // A mock's calls and stubs don't carry over to the next test
    mockReset: true,
  },
})
