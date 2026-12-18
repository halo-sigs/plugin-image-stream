import { fileURLToPath, URL } from 'node:url'

import { viteConfig } from '@halo-dev/ui-plugin-bundler-kit/vite'
import UnoCSS from 'unocss/vite'

export default viteConfig({
  format: 'esm',
  targetHaloVersion: '2.28.0-beta.4',
  vite: {
    plugins: [UnoCSS()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    }
  }
})
