<script setup lang="ts">
import { SOURCES, type SOURCE_IDS } from '@/constants'
import type { AttachmentLike } from '@halo-dev/ui-shared'
import { computed, ref, watch } from 'vue'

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
  <ul class=":uno: flex gap-3">
    <li
      v-for="source in SOURCES"
      :key="source.id"
      class=":uno: flex cursor-pointer items-center gap-2 rounded-lg bg-surface p-2 ring-1 ring-border transition-all hover:shadow-md"
      :class="{ ':uno: !ring-primary shadow': selectedSourceId === source.id }"
      @click="selectedSourceId = source.id"
    >
      <img
        :src="source.logo"
        class=":uno: size-8"
        :class="{ ':uno: dark:invert': source.id === 'unsplash' }"
      />
      <div
        class=":uno: text-foreground-secondary font-semibold"
        :class="{ ':uno: !text-foreground': selectedSourceId === source.id }"
      >
        {{ source.label }}
      </div>
    </li>
  </ul>

  <div class=":uno: mt-4">
    <component :is="selectedSource?.component" v-bind="$props" @update:selected="onSelected" />
  </div>
</template>
