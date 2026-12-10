/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Builds one self-contained IIFE (React, marked, DOMPurify, highlight.js and the widget CSS are all
// inlined) into the UI bundle's static folder, where gulp copies it verbatim to /_/js/spottercode.js.
// CSS is imported with ?inline and injected into a Shadow DOM at runtime, so no separate .css is emitted.
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  build: {
    outDir: '../../src/static/js',
    emptyOutDir: false,
    lib: {
      entry: 'src/main.tsx',
      name: 'SpotterCodeWidget',
      formats: ['iife'],
      fileName: () => 'spottercode.js',
    },
    cssCodeSplit: false,
    target: 'es2019',
    minify: true,
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/icons.ts', 'src/main.tsx', 'src/Assistant.tsx', 'src/components/**', 'src/vite-env.d.ts'],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 70 },
    },
  },
});
