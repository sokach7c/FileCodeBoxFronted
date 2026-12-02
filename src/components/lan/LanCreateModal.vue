<template>
  <BaseModal
    :show="visible"
    :title="mode === 'file' ? t('lanShare.modal.uploadTitle') : t('lanShare.modal.addTextTitle')"
    size="lg"
    :close-on-backdrop="!isSubmitting"
    @close="$emit('close')"
  >
    <form class="space-y-5" @submit.prevent="$emit('submit')">
      <SendTypeSelector
        :selected-type="mode"
        @update:selected-type="$emit('update:mode', $event)"
      />

      <div v-if="mode === 'file'">
        <FileUploadArea
          :selected-file="selectedFile"
          :selected-files="selectedFiles"
          :progress="uploadProgress"
          :uploaded-bytes="uploadedBytes"
          :total-bytes="totalBytes"
          :upload-speed="uploadSpeed"
          :upload-status="isSubmitting ? 'uploading' : 'idle'"
          :description="uploadDescription"
          :accepted-types="acceptedTypes"
          @file-selected="$emit('file-selected', $event)"
          @files-selected="$emit('files-selected', $event)"
          @file-drop="$emit('file-drop', $event)"
        />
      </div>

      <div v-else>
        <TextInputArea
          :model-value="textContent"
          :rows="7"
          :placeholder="t('send.uploadArea.textInput')"
          @update:model-value="$emit('update:textContent', $event)"
        />
      </div>

      <ExpirationSelector
        :expiration-method="expirationMethod"
        :expiration-value="expirationValue"
        :options="expirationOptions"
        @update:expiration-method="$emit('update:expirationMethod', $event)"
        @update:expiration-value="$emit('update:expirationValue', $event)"
      />

      <div class="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          :disabled="isSubmitting"
          class="rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
          :class="
            isDarkMode
              ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
          "
          @click="$emit('close')"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="submit"
          :disabled="isSubmitting"
          class="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50"
          :class="
            isDarkMode
              ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
              : 'bg-zinc-900 text-white hover:bg-zinc-800'
          "
        >
          <LoaderCircleIcon v-if="isSubmitting" class="h-4 w-4 animate-spin" />
          <UploadCloudIcon v-else-if="mode === 'file'" class="h-4 w-4" />
          <SendIcon v-else class="h-4 w-4" />
          {{
            isSubmitting
              ? t('lanShare.modal.submitting')
              : mode === 'file'
                ? t('lanShare.modal.submitFile')
                : t('lanShare.modal.submitText')
          }}
        </button>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { LoaderCircleIcon, SendIcon, UploadCloudIcon } from 'lucide-vue-next'
import BaseModal from '@/components/common/BaseModal.vue'
import ExpirationSelector from '@/components/common/ExpirationSelector.vue'
import FileUploadArea from '@/components/common/FileUploadArea.vue'
import SendTypeSelector from '@/components/common/SendTypeSelector.vue'
import TextInputArea from '@/components/common/TextInputArea.vue'
import { useInjectedDarkMode } from '@/composables'
import type { LanShareTab } from '@/types'

defineProps<{
  visible: boolean
  mode: LanShareTab
  selectedFile: File | null
  selectedFiles: File[]
  textContent: string
  expirationMethod: string
  expirationValue: string
  expirationOptions: Array<{ label: string; value: string }>
  isSubmitting: boolean
  uploadProgress: number
  uploadedBytes: number
  totalBytes: number
  uploadSpeed: number
  acceptedTypes: string
  uploadDescription: string
}>()

defineEmits<{
  close: []
  submit: []
  'update:mode': [value: LanShareTab]
  'update:textContent': [value: string]
  'update:expirationMethod': [value: string]
  'update:expirationValue': [value: string]
  'file-selected': [file: File]
  'files-selected': [files: File[]]
  'file-drop': [event: DragEvent]
}>()

const { t } = useI18n()
const isDarkMode = useInjectedDarkMode()
</script>
