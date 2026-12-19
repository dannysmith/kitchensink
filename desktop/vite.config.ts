import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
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
})
