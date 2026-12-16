<script setup lang="ts">
import { IconUpload, VButton } from '@halo-dev/components'

withDefaults(defineProps<{ loading: boolean }>(), { loading: false })
</script>
<template>
  <VButton :loading="loading" color="primary" size="sm">
    <template #icon>
      <IconUpload class=":uno: size-full" />
    </template>
    转存已选择的图片
  </VButton>
</template>
