import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileLinePlaceholderPlugin } from './plugins/fileLinePlaceholderPlugin'

// https://vite.dev/config/
export default defineConfig({
  plugins: [fileLinePlaceholderPlugin(), react()],
})
