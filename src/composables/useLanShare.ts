import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { FileService } from '@/services'
import { useAdminStore } from '@/stores/adminStore'
import { useAlertStore } from '@/stores/alertStore'
import { useConfigStore } from '@/stores/configStore'
import type {
  LanShareItem,
  LanShareTab,
  ReceivedFileRecord,
  UploadProgress
} from '@/types'
import { copyToClipboard } from '@/utils/clipboard'
import { getErrorMessage, getResponseMessage } from '@/utils/common'
import { renderMarkdownPreview } from '@/utils/content-preview'
import { getStorageUnit } from '@/utils/convert'
import { downloadReceivedRecord } from '@/utils/download-action'
import { calculateFileHash } from '@/utils/file-processing'
import { isExpirationWithinLimit } from '@/utils/send-record'
import { buildRetrieveUrl } from '@/utils/share-url'
import { useSendSubmit } from './useSendSubmit'

const PREVIEWABLE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'bmp',
  'svg',
  'mp4',
  'webm',
  'ogg',
  'mov',
  'm4v',
  'mp3',
  'wav',
  'm4a',
  'flac',
  'pdf'
])

export function useLanShare() {
  const { t } = useI18n()
  const alertStore = useAlertStore()
  const adminStore = useAdminStore()
  const configStore = useConfigStore()
  const config = computed(() => configStore.config)

  // 列表与筛选状态
  const activeTab = ref<LanShareTab>('file')
  const keyword = ref('')
  const page = ref(1)
  const pageSize = ref(12)
  const total = ref(0)
  const fileCount = ref(0)
  const textCount = ref(0)
  const items = ref<LanShareItem[]>([])
  const isLoading = ref(false)
  const busyCode = ref<string | null>(null)
  const deletingId = ref<number | null>(null)
  const pendingDeleteItem = ref<LanShareItem | null>(null)

  // 预览状态
  const showTextPreview = ref(false)
  const previewTextContent = ref('')
  const renderedTextPreview = ref('')
  const showMediaPreview = ref(false)
  const previewMediaRecord = ref<ReceivedFileRecord | null>(null)

  // 上传/新增文本弹窗状态
  const showCreateModal = ref(false)
  const createMode = ref<LanShareTab>('file')
  const selectedFile = ref<File | null>(null)
  const selectedFiles = ref<File[]>([])
  const textContent = ref('')
  const expirationMethod = ref(config.value.expire_style[0] || 'day')
  const expirationValue = ref('1')
  const isSubmitting = ref(false)
  const uploadProgress = ref(0)
  const uploadedBytes = ref(0)
  const totalBytes = ref(0)
  const uploadSpeed = ref(0)
  const lastProgressSnapshot = ref({ loaded: 0, time: 0 })

  const isLanShareMode = computed(() => config.value.lan_share_mode === 1)
  const canUpload = computed(() => config.value.open_upload !== 0 || adminStore.hasToken)
  const canDelete = computed(() => adminStore.isAuthenticated)
  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

  const allowedFileTypes = computed(() => {
    const types = config.value.allowed_file_types || ['*']
    const normalized = types.map((type) => String(type).trim()).filter(Boolean)
    return normalized.length > 0 ? normalized : ['*']
  })

  const acceptedTypes = computed(() => {
    if (allowedFileTypes.value.some((type) => type === '*' || type === '*/*')) return '*'

    return allowedFileTypes.value
      .map((type) => {
        const normalizedType = type.toLowerCase()
        if (normalizedType.includes('/')) return normalizedType
        return normalizedType.startsWith('.') ? normalizedType : `.${normalizedType}`
      })
      .join(',')
  })

  const uploadDescription = computed(() =>
    t('send.uploadArea.descriptionWithLimit', {
      size: getStorageUnit(config.value.upload_size)
    })
  )

  const getUnit = (value: string) => {
    switch (value) {
      case 'day':
        return t('send.expiration.units.days')
      case 'hour':
        return t('send.expiration.units.hours')
      case 'minute':
        return t('send.expiration.units.minutes')
      case 'count':
        return t('send.expiration.units.times')
      case 'forever':
        return t('send.expiration.units.forever')
      default:
        return ''
    }
  }

  const expirationOptions = computed(() =>
    config.value.expire_style.map((value) => ({
      value,
      label: getUnit(value)
    }))
  )

  watch(
    () => config.value.expire_style,
    (expireStyles) => {
      if (expireStyles.length > 0 && !expireStyles.includes(expirationMethod.value)) {
        expirationMethod.value = expireStyles[0]
      }
    },
    { immediate: true }
  )

  const { resetPresignUpload, submitFile, submitText } = useSendSubmit({
    getMaxFileSize: () => configStore.uploadSizeLimit,
    notify: (message, type) => alertStore.showAlert(message, type),
    translate: t,
    onProgress: (progress: UploadProgress) => {
      const now = performance.now()
      if (lastProgressSnapshot.value.time > 0 && now > lastProgressSnapshot.value.time) {
        const deltaBytes = Math.max(0, progress.loaded - lastProgressSnapshot.value.loaded)
        const deltaSeconds = (now - lastProgressSnapshot.value.time) / 1000
        uploadSpeed.value = deltaSeconds > 0 ? deltaBytes / deltaSeconds : 0
      }

      lastProgressSnapshot.value = {
        loaded: progress.loaded,
        time: now
      }
      uploadedBytes.value = progress.loaded
      totalBytes.value = progress.total
      uploadProgress.value = progress.percentage
    },
    onHashCalculated: () => {}
  })

  const resetUploadProgress = () => {
    uploadProgress.value = 0
    uploadedBytes.value = 0
    totalBytes.value = 0
    uploadSpeed.value = 0
    lastProgressSnapshot.value = { loaded: 0, time: 0 }
  }

  const resetCreateForm = () => {
    selectedFile.value = null
    selectedFiles.value = []
    textContent.value = ''
    resetUploadProgress()
    resetPresignUpload()
  }

  const loadItems = async () => {
    if (!isLanShareMode.value) {
      return
    }

    isLoading.value = true
    try {
      const response = await FileService.getLanShareItems({
        type: activeTab.value,
        page: page.value,
        size: pageSize.value,
        keyword: keyword.value.trim() || undefined
      })

      if (response.code === 200 && response.detail) {
        items.value = response.detail.items || []
        total.value = response.detail.total ?? 0
        fileCount.value = response.detail.file_count ?? 0
        textCount.value = response.detail.text_count ?? 0
      } else {
        throw new Error(getResponseMessage(response, t('lanShare.messages.loadFailed')))
      }
    } catch (error: unknown) {
      alertStore.showAlert(getErrorMessage(error, t('lanShare.messages.loadFailed')), 'error')
    } finally {
      isLoading.value = false
    }
  }

  const switchTab = async (tab: LanShareTab) => {
    if (activeTab.value === tab) return
    activeTab.value = tab
    page.value = 1
    await loadItems()
  }

  const searchItems = async () => {
    page.value = 1
    await loadItems()
  }

  const clearSearch = async () => {
    if (!keyword.value) return
    keyword.value = ''
    page.value = 1
    await loadItems()
  }

  const goToPage = async (nextPage: number) => {
    const clamped = Math.min(Math.max(nextPage, 1), totalPages.value)
    if (clamped === page.value) return
    page.value = clamped
    await loadItems()
  }

  const isPreviewableFile = (item: LanShareItem) => {
    if (item.is_text) return false
    const ext = (item.suffix || item.name.split('.').pop() || '').replace(/^\./, '').toLowerCase()
    return PREVIEWABLE_EXTENSIONS.has(ext)
  }

  const fetchItemSelection = async (item: LanShareItem): Promise<ReceivedFileRecord | null> => {
    busyCode.value = item.code
    try {
      const response = await FileService.selectFile(item.code)
      if (response.code !== 200 || !response.detail) {
        alertStore.showAlert(
          getResponseMessage(response, t('retrieve.messages.unknownError')),
          'error'
        )
        return null
      }

      const detail = response.detail
      const isText = typeof detail.is_text === 'boolean' ? detail.is_text : item.is_text
      return {
        id: item.id,
        code: detail.code,
        filename: detail.name || item.name,
        size: getStorageUnit(detail.size ?? item.size),
        downloadUrl: isText ? null : (detail.download_url ?? detail.text ?? null),
        content: isText ? (detail.content ?? detail.text ?? '') : null,
        date: item.created_at || '',
        type: isText ? 'text' : 'file'
      }
    } catch (error: unknown) {
      alertStore.showAlert(getErrorMessage(error, t('retrieve.messages.unknownError')), 'error')
      return null
    } finally {
      busyCode.value = null
    }
  }

  const downloadFileItem = async (item: LanShareItem) => {
    const record = await fetchItemSelection(item)
    if (!record) return

    try {
      await downloadReceivedRecord(record)
      await loadItems()
    } catch (error: unknown) {
      alertStore.showAlert(getErrorMessage(error, t('common.downloadFailed')), 'error')
    }
  }

  const previewFileItem = async (item: LanShareItem) => {
    const record = await fetchItemSelection(item)
    if (!record || !record.downloadUrl) return

    previewMediaRecord.value = record
    showMediaPreview.value = true
  }

  const closeMediaPreview = () => {
    showMediaPreview.value = false
    previewMediaRecord.value = null
  }

  const resolveFullText = async (item: LanShareItem): Promise<string | null> => {
    if (!item.text_truncated && item.text_preview !== null) {
      return item.text_preview
    }

    const record = await fetchItemSelection(item)
    if (!record || record.content === null) return null
    void loadItems()
    return record.content
  }

  const previewTextItem = async (item: LanShareItem) => {
    const fullText = await resolveFullText(item)
    if (fullText === null) return

    previewTextContent.value = fullText
    renderedTextPreview.value = await renderMarkdownPreview(fullText)
    showTextPreview.value = true
  }

  const closeTextPreview = () => {
    showTextPreview.value = false
  }

  const copyPreviewedText = async () => {
    if (!previewTextContent.value) return
    await copyToClipboard(previewTextContent.value, {
      successMsg: t('lanShare.messages.textCopied'),
      errorMsg: t('common.copyFailed'),
      notify: (message, type) => alertStore.showAlert(message, type)
    })
  }

  const copyTextItem = async (item: LanShareItem) => {
    const fullText = await resolveFullText(item)
    if (fullText === null) return

    await copyToClipboard(fullText, {
      successMsg: t('lanShare.messages.textCopied'),
      errorMsg: t('common.copyFailed'),
      notify: (message, type) => alertStore.showAlert(message, type)
    })
  }

  const downloadTextItem = async (item: LanShareItem) => {
    const fullText = await resolveFullText(item)
    if (fullText === null) return

    try {
      await downloadReceivedRecord({
        id: item.id,
        code: item.code,
        filename: item.prefix || `Text-${item.code}`,
        size: getStorageUnit(item.size),
        downloadUrl: null,
        content: fullText,
        date: item.created_at || '',
        type: 'text'
      })
    } catch (error: unknown) {
      alertStore.showAlert(getErrorMessage(error, t('common.downloadFailed')), 'error')
    }
  }

  const copyItemLink = async (item: LanShareItem) => {
    await copyToClipboard(buildRetrieveUrl(item.code), {
      successMsg: t('lanShare.messages.linkCopied'),
      errorMsg: t('common.copyFailed'),
      notify: (message, type) => alertStore.showAlert(message, type)
    })
  }

  const requestDeleteItem = (item: LanShareItem) => {
    if (!canDelete.value) return
    pendingDeleteItem.value = item
  }

  const cancelDeleteItem = () => {
    if (deletingId.value !== null) return
    pendingDeleteItem.value = null
  }

  const confirmDeleteItem = async () => {
    const target = pendingDeleteItem.value
    if (!target || !canDelete.value) return

    deletingId.value = target.id
    try {
      const response = await FileService.deleteAdminFile(target.id)
      if (response.code !== 200) {
        throw new Error(getResponseMessage(response, t('lanShare.messages.deleteFailed')))
      }

      alertStore.showAlert(t('lanShare.messages.deleteSuccess'), 'success')
      pendingDeleteItem.value = null
      if (items.value.length <= 1 && page.value > 1) {
        page.value -= 1
      }
      await loadItems()
    } catch (error: unknown) {
      alertStore.showAlert(getErrorMessage(error, t('lanShare.messages.deleteFailed')), 'error')
    } finally {
      deletingId.value = null
    }
  }

  const openCreateModal = (mode: LanShareTab) => {
    createMode.value = mode
    resetCreateForm()
    showCreateModal.value = true
  }

  const closeCreateModal = () => {
    if (isSubmitting.value) return
    showCreateModal.value = false
    resetCreateForm()
  }

  const checkFileSize = (file: File) => {
    if (file.size > config.value.upload_size) {
      alertStore.showAlert(
        t('send.messages.fileSizeExceeded', { size: getStorageUnit(config.value.upload_size) }),
        'error'
      )
      selectedFile.value = null
      return false
    }
    return true
  }

  const checkFileType = (file: File) => {
    if (allowedFileTypes.value.some((type) => type === '*' || type === '*/*')) {
      return true
    }

    const fileName = file.name.toLowerCase()
    const mimeType = file.type.toLowerCase()
    const isAllowed = allowedFileTypes.value.some((type) => {
      const rule = type.toLowerCase()
      if (rule.includes('/')) {
        if (rule.endsWith('/*')) {
          return mimeType.startsWith(rule.slice(0, -1))
        }
        return mimeType === rule
      }

      const extension = rule.startsWith('.') ? rule : `.${rule}`
      return fileName.endsWith(extension)
    })

    if (!isAllowed) {
      alertStore.showAlert(
        t('send.messages.fileTypeNotAllowed', { types: allowedFileTypes.value.join(', ') }),
        'error'
      )
    }

    return isAllowed
  }

  const handleFileSelected = async (file: File) => {
    selectedFile.value = file
    selectedFiles.value = []
    if (!checkFileSize(file) || !checkFileType(file)) return
    await calculateFileHash(file)
  }

  const handleFilesSelected = (files: File[]) => {
    const invalidFile = files.find((file) => !checkFileSize(file) || !checkFileType(file))
    if (invalidFile) return
    selectedFiles.value = files
    selectedFile.value = null
  }

  const handleFileDrop = async (event: DragEvent) => {
    if (!event.dataTransfer?.files || event.dataTransfer.files.length === 0) return
    const files = Array.from(event.dataTransfer.files)
    if (files.length === 1) {
      await handleFileSelected(files[0])
    } else {
      handleFilesSelected(files)
    }
  }

  const submitCreate = async () => {
    if (isSubmitting.value) return
    if (!canUpload.value) {
      alertStore.showAlert(t('send.messages.guestUploadDisabled'), 'error')
      return
    }

    if (createMode.value === 'file' && !selectedFile.value && selectedFiles.value.length === 0) {
      alertStore.showAlert(t('send.messages.selectFile'), 'error')
      return
    }

    if (createMode.value === 'text' && !textContent.value.trim()) {
      alertStore.showAlert(t('send.messages.enterText'), 'error')
      return
    }

    if (expirationMethod.value !== 'forever' && !expirationValue.value) {
      alertStore.showAlert(t('send.messages.enterExpirationValue'), 'error')
      return
    }

    if (
      !isExpirationWithinLimit(
        expirationMethod.value,
        expirationValue.value,
        config.value.max_save_seconds || 0
      )
    ) {
      const maxDays = Math.floor((config.value.max_save_seconds || 0) / 86400)
      alertStore.showAlert(t('send.messages.expirationTooLong', { days: maxDays }), 'error')
      return
    }

    isSubmitting.value = true
    try {
      const expireValue = expirationValue.value ? parseInt(expirationValue.value, 10) : 1
      const response =
        createMode.value === 'file'
          ? await submitFile({
              selectedFile: selectedFile.value,
              selectedFiles: selectedFiles.value,
              expireValue,
              expire_style: expirationMethod.value,
              enable_chunk: Boolean(config.value.enable_chunk),
              validateFileSize: checkFileSize
            })
          : await submitText({
              text: textContent.value,
              expireValue,
              expire_style: expirationMethod.value
            })

      if (!response) return
      if (response.code !== 200) {
        throw new Error(getResponseMessage(response, t('send.messages.serverError')))
      }

      const nextTab = createMode.value
      alertStore.showAlert(
        nextTab === 'file'
          ? t('lanShare.messages.uploadSuccess')
          : t('lanShare.messages.textSuccess'),
        'success'
      )
      showCreateModal.value = false
      resetCreateForm()
      activeTab.value = nextTab
      page.value = 1
      await loadItems()
    } catch (error: unknown) {
      alertStore.showAlert(getErrorMessage(error, t('send.messages.sendFailed')), 'error')
    } finally {
      resetUploadProgress()
      isSubmitting.value = false
    }
  }

  return {
    config,
    isLanShareMode,
    canUpload,
    canDelete,
    activeTab,
    keyword,
    page,
    pageSize,
    total,
    totalPages,
    fileCount,
    textCount,
    items,
    isLoading,
    busyCode,
    deletingId,
    pendingDeleteItem,
    showTextPreview,
    renderedTextPreview,
    showMediaPreview,
    previewMediaRecord,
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
    closeMediaPreview,
    previewTextItem,
    closeTextPreview,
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
  }
}
