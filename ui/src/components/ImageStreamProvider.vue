<script setup lang="ts">
import { SOURCES, type SOURCE_IDS } from '@/constants'
import { VSegmentedControl, type SegmentedControlOption } from '@halo-dev/components'
import type { AttachmentLike } from '@halo-dev/ui-shared'
import { computed, h, markRaw, ref, watch } from 'vue'

withDefaults(
  defineProps<{
    selected: AttachmentLike[]
    min?: number
    max?: number
  }>(),
  {
    selected: () => [],
    min: undefined,
    max: undefined
  }
)

const emit = defineEmits<{
  (event: 'update:selected', attachments: AttachmentLike[]): void
}>()

const selectedSourceId = ref<SOURCE_IDS>('unsplash')

const selectedSource = computed(() =>
  SOURCES.find((source) => source.id === selectedSourceId.value)
)

function createSourceIcon(source: (typeof SOURCES)[number]) {
  return markRaw({
    name: `${source.label}Logo`,
    render() {
      return h('img', {
        src: source.logo,
        alt: '',
        class: [
          'image-stream-source-logo',
          { 'image-stream-source-logo--invert': source.id === 'unsplash' }
        ]
      })
    }
  })
}

const sourceOptions: SegmentedControlOption<SOURCE_IDS>[] = SOURCES.map((source) => ({
  value: source.id,
  label: source.label,
  icon: createSourceIcon(source)
}))

function onSelected(attachments: AttachmentLike[]) {
  emit('update:selected', attachments)
}

watch(
  () => selectedSourceId.value,
  () => {
    emit('update:selected', [])
  }
)
</script>

<template>
  <VSegmentedControl
    v-model="selectedSourceId"
    aria-label="图片来源"
    :options="sourceOptions"
    size="lg"
  />

  <div class=":uno: mt-4">
    <component :is="selectedSource?.component" v-bind="$props" @update:selected="onSelected" />
  </div>
</template>

<style>
@layer halo-plugins.image-stream {
  .image-stream-source-logo {
    display: block;
    width: var(--ui-control-icon-size-lg, 1.25rem);
    height: var(--ui-control-icon-size-lg, 1.25rem);
    object-fit: contain;
  }

  [data-theme='dark'] .image-stream-source-logo--invert {
    filter: invert(1);
  }
}
</style>
