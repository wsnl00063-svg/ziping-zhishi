import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'calendar', test: /[\\/]lunar-javascript[\\/]/ }] } }
    }
  },
  server: { host: '0.0.0.0', port: 8080, strictPort: true },
  preview: { host: '0.0.0.0', port: 8080, strictPort: true }
});
