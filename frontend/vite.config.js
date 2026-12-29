import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // ../search sits outside this folder, so without dedupe the build can't find the library.
  resolve: { dedupe: ['@huggingface/transformers'] },
  server: { fs: { allow: ['..'] } },
})
