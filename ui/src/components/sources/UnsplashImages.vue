<script lang="ts" setup>
import { UnsplashV1alpha1Api } from '@/api/generated'
import { useConfig } from '@/composables/use-config'
import { useImageControl } from '@/composables/use-image-control'
import { UNSPLASH_DEFAULT_PER_PAGE } from '@/constants'
import { Toast, VButton, VFilterDropdown, VLoading } from '@halo-dev/components'
import type { FilterDropdownOption, FilterDropdownValue } from '@halo-dev/components'
import type { AttachmentLike } from '@halo-dev/ui-shared'
import { useQuery } from '@tanstack/vue-query'
import axios, { AxiosError } from 'axios'
import type { Basic as Photo } from 'unsplash-js/dist/methods/photos/types'
import type { Photos } from 'unsplash-js/dist/methods/search/types/response'
import type { Basic as Topic } from 'unsplash-js/dist/methods/topics/types'
import { computed, ref, watch } from 'vue'
import DownloadButton from '../base/DownloadButton.vue'
import DownloadModeSwitcher from '../base/DownloadModeSwitcher.vue'
import ImageCard from '../base/ImageCard.vue'
import ImageLayout from '../base/ImageLayout.vue'

const unsplashAxios = axios.create({
  baseURL: ''
})

const unsplashApiClient = new UnsplashV1alpha1Api(
  undefined,
  unsplashAxios.defaults.baseURL,
  unsplashAxios
)

const props = withDefaults(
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

const selectedTopicId = ref<FilterDropdownValue>()
const images = ref<Photo[]>([])
const page = ref(1)
const keyword = ref('')

const { isDownloadMode } = useConfig()

const { data: topics } = useQuery<Topic[] | undefined>({
  queryKey: ['plugin:image-stream:unsplash:topics'],
  queryFn: async () => {
    const { data } = await unsplashApiClient.listUnsplashTopics({
      page: 1,
      perPage: 100,
      orderBy: 'featured'
    })
    return (data as Topic[]) || []
  },
  retry: 0,
  onSuccess(data) {
    if (data?.length) {
      selectedTopicId.value = data[0]?.id
    }
  },
  onError(e) {
    if (e instanceof AxiosError) {
      Toast.error(e.response?.data)
      return
    }
    if (e instanceof Error) {
      Toast.error(e.message)
    }
  }
})

const topicOptions = computed<FilterDropdownOption[]>(() =>
  (topics.value || []).map((topic) => ({
    label: `${topic.title}(${topic.total_photos})`,
    value: topic.id
  }))
)

watch(
  () => selectedTopicId.value,
  () => {
    selectedImages.value = new Set()
    images.value = []
    page.value = 1
  }
)

const { isFetching } = useQuery({
  queryKey: ['plugin:image-stream:unsplash:images', keyword, selectedTopicId, page],
  queryFn: async () => {
    if (keyword.value) {
      const { data } = await unsplashApiClient.searchUnsplashPhotos({
        page: page.value,
        perPage: UNSPLASH_DEFAULT_PER_PAGE,
        query: keyword.value
      })

      return (data as Photos).results || []
    }

    if (typeof selectedTopicId.value !== 'string') {
      return []
    }

    const { data } = await unsplashApiClient.getUnsplashTopicPhotos({
      idOrSlug: selectedTopicId.value,
      page: page.value,
      perPage: UNSPLASH_DEFAULT_PER_PAGE
    })

    return (data as Photo[]) || []
  },
  retry: 0,
  onSuccess(data) {
    images.value = [...images.value, ...data]
  },
  onError(e) {
    if (e instanceof AxiosError) {
      Toast.error(e.response?.data)
      return
    }
    if (e instanceof Error) {
      Toast.error(e.message)
    }
  },
  keepPreviousData: true
})

const {
  selectedImages,
  finalSelectedUrls,
  isBound,
  isDisabled,
  downloading,
  handleDownloadImage,
  handleSelect
} = useImageControl<Photo>('unsplash', images, {
  idHandler: (image) => image.id,
  urlHandler: (image) => image.urls.full,
  altHandler: (image) => image.alt_description || '',
  fileNameHandler: (image) => {
    return `${image.alt_description?.toLowerCase().replace(/\s+/g, '-') || image.id}.jpg`
  },
  afterDownloadHandler: async (image) => {
    await unsplashApiClient.trackUnsplashPhotoDownload({
      id: image.id
    })
  },
  captionHandler: (image) => {
    return `Photo by <a href="https://unsplash.com/@${image.user.username}?utm_source=Halo&utm_medium=referral">${image.user.name}</a> on <a href="https://unsplash.com/?utm_source=Halo&utm_medium=referral">Unsplash</a>`
  },
  max: props.max
})

watch(
  () => finalSelectedUrls.value,
  (value) => {
    emit('update:selected', Array.from(value))
  },
  {
    deep: true
  }
)

watch(
  () => keyword.value,
  () => {
    images.value = []
    selectedImages.value = new Set()
    page.value = 1
  }
)
</script>
<template>
  <div class=":uno: mb-4 flex flex-wrap items-center justify-between gap-4">
    <div class=":uno: flex flex-wrap items-center gap-3">
      <SearchInput v-model="keyword" />
      <VFilterDropdown
        v-if="!keyword"
        v-model="selectedTopicId"
        label="类别"
        :options="topicOptions"
      />
    </div>

    <HasPermission :permissions="['system:attachments:manage']">
      <div class=":uno: flex flex-none items-center gap-2">
        <DownloadButton
          v-if="isDownloadMode && selectedImages.size"
          :loading="downloading"
          @click="handleDownloadImage"
        />
        <DownloadModeSwitcher />
      </div>
    </HasPermission>
  </div>

  <VLoading v-if="isFetching && images.length === 0" />

  <div v-else>
    <ImageLayout>
      <ImageCard
        v-for="image in images"
        :key="image.id"
        :checked="selectedImages.has(image)"
        :disabled="isDisabled(image)"
        :bound="isBound(image)"
        :url="image.urls.thumb"
        :html-url="image.links.html"
        :author="{
          htmlUrl: image.user.links.html,
          name: image.user.name,
          avatar: image.user.profile_image.medium,
          bio: image.user.bio || undefined
        }"
        @click.stop="handleSelect(image)"
      />
    </ImageLayout>

    <div v-if="images.length > 0" class=":uno: mt-4 flex items-center justify-center">
      <VButton :loading="isFetching" @click="page++">
        {{ isFetching ? '加载中...' : '加载更多' }}
      </VButton>
    </div>
  </div>
</template>

<style scoped>
@layer halo-plugins.image-stream {
  .topics::-webkit-scrollbar-track-piece {
    background-color: transparent;
    -webkit-border-radius: 2em;
    -moz-border-radius: 2em;
    border-radius: 2em;
  }

  .topics::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }

  .topics::-webkit-scrollbar-thumb {
    background-color: var(--ui-scrollbar-thumb);
    background-clip: padding-box;
    -webkit-border-radius: 2em;
    -moz-border-radius: 2em;
    border-radius: 2em;
  }

  .topics::-webkit-scrollbar-thumb:hover {
    background-color: var(--ui-scrollbar-thumb-hover);
  }
}
</style>
