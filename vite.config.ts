import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import dts from 'vite-plugin-dts'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  // Dev server config (bun dev / bun run preview)
  if (command === 'serve') {
    return {
      plugins: [react()],
    }
  }

  // Library build config (bun run build:lib)
  return {
    plugins: [
      react(),
      dts({
        include: ['src'],
        exclude: ['src/main.tsx', 'src/App.tsx'],
        tsconfigPath: './tsconfig.lib.json',
      }),
    ],
    build: {
      lib: {
        entry: resolve(__dirname, 'src/index.ts'),
        name: 'ReactFireworks',
        formats: ['es', 'cjs'],
        fileName: (format) => `react-fireworks.${format === 'es' ? 'mjs' : 'cjs'}`,
      },
      rollupOptions: {
        external: ['react', 'react-dom', 'react/jsx-runtime'],
        output: {
          globals: {
            react: 'React',
            'react-dom': 'ReactDOM',
            'react/jsx-runtime': 'jsxRuntime',
          },
        },
      },
      cssFileName: 'react-fireworks.css',
    },
  }
})
