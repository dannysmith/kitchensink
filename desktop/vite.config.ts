import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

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
    port: 1420,
    strictPort: true,
    // Cargo watches the Rust side
    watch: { ignored: ['**/src-tauri/**'] },
  },

  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // A mock's calls and stubs don't carry over to the next test
    mockReset: true,
  },
})
