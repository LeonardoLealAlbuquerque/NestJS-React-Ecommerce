import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const backendEnv = loadEnv(mode, '..\\backend', 'CLIENT_PUBLIC_URL')
  const clientPublicUrl = backendEnv.CLIENT_PUBLIC_URL?.trim()
  const allowedHosts = ['.trycloudflare.com']

  if (clientPublicUrl) {
    const match = clientPublicUrl.match(/^https?:\/\/([^/?#]+)\/?$/i)
    if (!match || match[1].includes('@')) {
      throw new Error('CLIENT_PUBLIC_URL must be an HTTP(S) origin')
    }

    allowedHosts.push(match[1].replace(/:\d+$/, ''))
  }

  return {
    plugins: [react()],
    server: { allowedHosts },
  }
})
