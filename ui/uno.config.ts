import presetHaloDesignTokens from '@halo-dev/design-tokens/unocss'
import { defineConfig, presetWind4, transformerCompileClass } from 'unocss'

const haloDesignTokens = presetHaloDesignTokens({ preset: 'wind4' })
const haloTheme = haloDesignTokens.theme as {
  colors: Record<string, unknown>
  shadow: Record<string, string>
}

const wind4Preset = presetWind4({
  dark: {
    dark: '[data-theme="dark"]'
  },
  variablePrefix: 'image-stream-',
  preflights: {
    reset: false,
    theme: false,
    property: {
      selector: ':where([data-theme])'
    }
  }
})

function flattenColors(
  colors: Record<string, unknown>,
  prefix = '',
  result: Record<string, string> = {}
) {
  for (const [key, value] of Object.entries(colors)) {
    const name = key === 'DEFAULT' ? prefix : [prefix, key].filter(Boolean).join('-')
    if (typeof value === 'string') {
      result[name] = value
    } else if (value && typeof value === 'object') {
      flattenColors(value as Record<string, unknown>, name, result)
    }
  }
  return result
}

const colorFallbacks = flattenColors({
  ...(wind4Preset.theme.colors as Record<string, unknown>),
  ...(haloTheme.colors as Record<string, unknown>)
})
const colorVarRE = /var\(--colors-([A-Za-z0-9_-]+)\)/g

const textSizes = {
  xs: ['var(--text-xs, 0.75rem)', 'var(--text-xs--line-height, 1rem)'],
  sm: ['var(--text-sm, 0.875rem)', 'var(--text-sm--line-height, 1.25rem)']
} as const

const fontWeights = {
  medium: 'var(--font-weight-medium, 500)',
  semibold: 'var(--font-weight-semibold, 600)'
} as const

const radii = {
  DEFAULT: 'var(--ui-radius)',
  base: 'var(--ui-radius)',
  xs: 'var(--ui-radius-xs)',
  sm: 'var(--ui-radius-sm)',
  md: 'var(--ui-radius-md)',
  lg: 'var(--ui-radius-lg)',
  xl: 'var(--ui-radius-xl)',
  '2xl': 'var(--ui-radius-2xl)',
  '3xl': 'var(--ui-radius-3xl)'
} as const

export default defineConfig({
  presets: [
    wind4Preset,
    {
      name: '@halo-dev/design-tokens',
      theme: {
        colors: haloTheme.colors,
        shadow: {
          ...haloTheme.shadow,
          DEFAULT: 'var(--ui-shadow-sm)'
        }
      }
    }
  ],
  rules: [
    [
      /^text-(xs|sm)$/,
      ([, key]) => {
        const size = textSizes[key as keyof typeof textSizes]
        return size ? { 'font-size': size[0], 'line-height': size[1] } : undefined
      }
    ],
    [
      /^font-(medium|semibold)$/,
      ([, key]) => {
        const weight = fontWeights[key as keyof typeof fontWeights]
        return weight ? { 'font-weight': weight } : undefined
      }
    ],
    [
      /^rounded(?:-(xs|sm|md|lg|xl|2xl|3xl|base))?$/,
      ([, key = 'DEFAULT']) => {
        const radius = radii[key as keyof typeof radii]
        return radius ? { 'border-radius': radius } : undefined
      }
    ],
    [
      'transition-all',
      {
        'transition-property': 'all',
        'transition-timing-function':
          'var(--default-transition-timing-function, cubic-bezier(0.4, 0, 0.2, 1))',
        'transition-duration': 'var(--default-transition-duration, 0.15s)'
      }
    ],
    [
      'ease-in-out',
      {
        'transition-timing-function': 'var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1))'
      }
    ]
  ],
  postprocess: (util) => {
    for (const entry of util.entries) {
      if (typeof entry[1] === 'string') {
        entry[1] = entry[1].replace(
          colorVarRE,
          (match, name: string) => colorFallbacks[name.replace(/-DEFAULT$/, '')] ?? match
        )
      }
    }
  },
  transformers: [transformerCompileClass()],
  outputToCssLayers: {
    cssLayerName: (layer) =>
      `halo-plugins.image-stream.${layer === 'default' ? 'utilities' : layer}`
  }
})
