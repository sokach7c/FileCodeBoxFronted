<template>
  <div
    class="relative flex min-h-screen flex-col items-center overflow-x-hidden p-4 font-sans transition-colors duration-700 sm:p-8"
    :class="[
      isLanShareMode ? 'justify-start' : 'justify-center overflow-hidden',
      isDarkMode ? 'text-zinc-100' : 'text-zinc-900',
      hasBackground ? '' : isDarkMode ? 'bg-zinc-950' : 'bg-[#f5f5f7]'
    ]"
    :style="backgroundStyle"
  >
    <div
      v-if="hasBackground"
      class="pointer-events-none absolute inset-0"
      :class="isDarkMode ? 'bg-zinc-950/45' : 'bg-white/20'"
      aria-hidden="true"
    ></div>

    <template v-if="isLanShareMode">
      <LanShareWorkspace
        :site-name="lanConfig.name || t('common.appName')"
        :active-tab="activeTab"
        :keyword="keyword"
        :items="lanItems"
        :file-count="fileCount"
        :text-count="textCount"
        :page="lanPage"
        :total="lanTotal"
        :total-pages="lanTotalPages"
        :is-loading="lanLoading"
        :busy-code="busyCode"
        :deleting-id="deletingId"
        :pending-delete-item="pendingDeleteItem"
        :show-text-preview="showLanTextPreview"
        :rendered-text-preview="renderedLanTextPreview"
        :show-media-preview="showLanMediaPreview"
        :preview-media-record="lanPreviewMediaRecord"
        :can-upload="canUpload"
        :can-delete="canDelete"
        :is-previewable-file="isPreviewableFile"
        @switch-tab="switchTab"
        @update:keyword="keyword = $event"
        @search="searchItems"
        @clear-search="clearSearch"
        @refresh="loadItems"
        @change-page="goToPage"
        @open-create="openCreateModal"
        @go-login="goLoginForLanUpload"
        @download-file="downloadFileItem"
        @preview-file="previewFileItem"
        @preview-text="previewTextItem"
        @copy-text="copyTextItem"
        @download-text="downloadTextItem"
        @copy-link="copyItemLink"
        @delete-item="requestDeleteItem"
        @cancel-delete="cancelDeleteItem"
        @confirm-delete="confirmDeleteItem"
        @close-text-preview="closeLanTextPreview"
        @copy-previewed-text="copyPreviewedText"
        @close-media-preview="closeLanMediaPreview"
      />

      <LanCreateModal
        :visible="showCreateModal"
        :mode="createMode"
        :selected-file="selectedFile"
        :selected-files="selectedFiles"
        :text-content="textContent"
        :expiration-method="expirationMethod"
        :expiration-value="expirationValue"
        :expiration-options="expirationOptions"
        :is-submitting="isSubmitting"
        :upload-progress="uploadProgress"
        :uploaded-bytes="uploadedBytes"
        :total-bytes="totalBytes"
        :upload-speed="uploadSpeed"
        :accepted-types="acceptedTypes"
        :upload-description="uploadDescription"
        @close="closeCreateModal"
        @submit="submitCreate"
        @update:mode="createMode = $event"
        @update:text-content="textContent = $event"
        @update:expiration-method="expirationMethod = $event"
        @update:expiration-value="expirationValue = $event"
        @file-selected="handleFileSelected"
        @files-selected="handleFilesSelected"
        @file-drop="handleFileDrop"
      />
    </template>

    <div v-else class="relative z-10 w-full max-w-md">
      <div
        class="relative overflow-hidden rounded-[2rem] border backdrop-blur-3xl transition-all duration-500 sm:rounded-[2.5rem]"
        :class="
          isDarkMode
            ? 'border-white/10 bg-zinc-900/75 shadow-[0_24px_80px_-32px_rgba(255,255,255,0.18)]'
            : 'border-white/70 bg-white/80 shadow-[0_24px_70px_-28px_rgba(24,24,27,0.18)]'
        "
      >
        <div
          class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
        ></div>

        <div class="px-5 pb-8 pt-8 sm:px-8 sm:pb-10 sm:pt-12">
          <PageHeader
            :title="t('retrieve.title')"
            :subtitle="t('retrieve.codeInput.placeholder')"
            mode="retrieve"
            @title-click="toSend"
          />
          <RetrieveForm
            v-model="code"
            :input-status="inputStatus"
            :error="!!error"
            @submit="handleSubmit"
          />
        </div>
        <PageFooter
          :link-text="$t('retrieve.needSendFile')"
          link-to="/send"
          :drawer-text="$t('retrieve.recordsDrawer')"
          @toggle-drawer="toggleDrawer"
        />
      </div>
    </div>

    <SideDrawer :visible="showDrawer" :title="$t('retrieve.recordsDrawer')" @close="toggleDrawer">
      <FileRecordList
        :records="records"
        @view-details="viewDetails"
        @download-record="downloadRecord"
        @delete-record="deleteRecord"
      />
    </SideDrawer>

    <FileDetailModal
      :visible="!!selectedRecord"
      :record="selectedRecord"
      @close="closeDetails"
      @preview-content="showContentPreview"
      @preview-file="showFilePreview"
    />

    <ContentPreviewModal
      :visible="showPreview"
      :rendered-content="renderedContent"
      @close="closeContentPreview"
      @copy-content="copyContent"
    />

    <MediaPreviewModal
      :visible="showMediaPreview"
      :record="previewMediaRecord"
      @close="closeFilePreview"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/common/PageHeader.vue'
import RetrieveForm from '@/components/common/RetrieveForm.vue'
import PageFooter from '@/components/common/PageFooter.vue'
import SideDrawer from '@/components/common/SideDrawer.vue'
import FileDetailModal from '@/components/common/FileDetailModal.vue'
import FileRecordList from '@/components/common/FileRecordList.vue'
import ContentPreviewModal from '@/components/common/ContentPreviewModal.vue'
import MediaPreviewModal from '@/components/common/MediaPreviewModal.vue'
import LanShareWorkspace from '@/components/lan/LanShareWorkspace.vue'
import LanCreateModal from '@/components/lan/LanCreateModal.vue'
import {
  useInjectedDarkMode,
  useLanShare,
  useRetrieveFlow,
  useSiteBackground
} from '@/composables'
import { ROUTES } from '@/constants'

const isDarkMode = useInjectedDarkMode()
const { hasBackground, backgroundStyle } = useSiteBackground()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const {
  code,
  inputStatus,
  error,
  records,
  selectedRecord,
  previewMediaRecord,
  showDrawer,
  showPreview,
  showMediaPreview,
  renderedContent,
  closeContentPreview,
  closeFilePreview,
  closeDetails,
  copyContent,
  deleteRecord,
  downloadRecord,
  handleSubmit,
  showContentPreview,
  showFilePreview,
  toggleDrawer,
  viewDetails
} = useRetrieveFlow()

const {
  config: lanConfig,
  isLanShareMode,
  canUpload,
  canDelete,
  activeTab,
  keyword,
  page: lanPage,
  total: lanTotal,
  totalPages: lanTotalPages,
  fileCount,
  textCount,
  items: lanItems,
  isLoading: lanLoading,
  busyCode,
  deletingId,
  pendingDeleteItem,
  showTextPreview: showLanTextPreview,
  renderedTextPreview: renderedLanTextPreview,
  showMediaPreview: showLanMediaPreview,
  previewMediaRecord: lanPreviewMediaRecord,
  showCreateModal,
  createMode,
  selectedFile,
  selectedFiles,
  textContent,
  expirationMethod,
  expirationValue,
  expirationOptions,
  isSubmitting,
  uploadProgress,
  uploadedBytes,
  totalBytes,
  uploadSpeed,
  acceptedTypes,
  uploadDescription,
  loadItems,
  switchTab,
  searchItems,
  clearSearch,
  goToPage,
  isPreviewableFile,
  downloadFileItem,
  previewFileItem,
  closeMediaPreview: closeLanMediaPreview,
  previewTextItem,
  closeTextPreview: closeLanTextPreview,
  copyPreviewedText,
  copyTextItem,
  downloadTextItem,
  copyItemLink,
  requestDeleteItem,
  cancelDeleteItem,
  confirmDeleteItem,
  openCreateModal,
  closeCreateModal,
  handleFileSelected,
  handleFilesSelected,
  handleFileDrop,
  submitCreate
} = useLanShare()

const toSend = () => {
  router.push('/send')
}

const goLoginForLanUpload = () => {
  router.push({ path: ROUTES.LOGIN, query: { redirect: ROUTES.HOME } })
}

onMounted(() => {
  const queryCode = route.query.code
  if (queryCode && typeof queryCode === 'string') {
    code.value = queryCode
  }
})

watch(
  isLanShareMode,
  (enabled) => {
    if (enabled) {
      void loadItems()
    }
  },
  { immediate: true }
)

watch(code, (newCode) => {
  if (newCode.length === 5) {
    void handleSubmit()
  }
})
</script>
