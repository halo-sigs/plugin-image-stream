<script setup lang="ts">
import { useConfig, type BasicConfig } from '@/composables/use-config'
import { PLUGIN_NAME } from '@/constants'
import { consoleApiClient } from '@halo-dev/api-client'
import { Toast, VSwitch } from '@halo-dev/components'
import { useQueryClient } from '@tanstack/vue-query'
import { cloneDeep } from 'es-toolkit'
import { set } from 'es-toolkit/compat'
import { ref } from 'vue'

const queryClient = useQueryClient()

const { basicConfig } = useConfig()

const pluginDetailModal = ref(false)

async function onDownloadModeChange(value: boolean) {
  const basicConfigToUpdate = cloneDeep(basicConfig.value)

  set<BasicConfig>(basicConfigToUpdate || {}, 'downloadMode.enable', value)

  const { data: configMapData } = await consoleApiClient.plugin.plugin.fetchPluginJsonConfig({
    name: PLUGIN_NAME
  })

  const configMapDataToUpdate = {
    ...configMapData,
    basic: basicConfigToUpdate
  }

  await consoleApiClient.plugin.plugin.updatePluginJsonConfig({
    name: PLUGIN_NAME,
    body: configMapDataToUpdate
  })

  if (basicConfigToUpdate?.downloadMode?.enable && !basicConfigToUpdate.downloadMode.policyName) {
    Toast.warning('开启转存模式需要配置附件存储策略')
    pluginDetailModal.value = true
  }

  queryClient.invalidateQueries({ queryKey: ['plugin:image-stream:basic-config'] })
}

function onPluginDetailModalClose() {
  pluginDetailModal.value = false
  queryClient.invalidateQueries({ queryKey: ['plugin:image-stream:basic-config'] })
}
</script>
<template>
  <VSwitch
    v-tooltip="'勾选此选项后，会先上传到服务器，然后获得服务器的图片地址'"
    label="转存模式"
    :model-value="Boolean(basicConfig?.downloadMode?.enable)"
    @change="onDownloadModeChange"
  />

  <PluginDetailModal
    v-if="pluginDetailModal"
    :name="PLUGIN_NAME"
    @close="onPluginDetailModalClose"
  />
</template>
