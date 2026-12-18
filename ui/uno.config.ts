import presetHaloDesignTokens from '@halo-dev/design-tokens/unocss'
import { defineConfig, presetWind4, transformerCompileClass } from 'unocss'

const haloDesignTokens = presetHaloDesignTokens({ preset: 'wind4' })

export default defineConfig({
  presets: [
    presetWind4({
      dark: {
        dark: '[data-theme="dark"]'
      },
      variablePrefix: 'image-stream-',
      preflights: {
        reset: false,
        property: {
          selector: ':where([data-theme])'
        }
      }
    }),
    {
      name: haloDesignTokens.name,
      theme: haloDesignTokens.theme
    }
  ],
  transformers: [transformerCompileClass()],
  outputToCssLayers: {
    cssLayerName: (layer) =>
      `halo-plugins.image-stream.${layer === 'default' ? 'utilities' : layer}`
  }
})
