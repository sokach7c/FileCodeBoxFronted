<template>
  <div class="relative z-10 mx-auto w-full max-w-5xl pt-12 sm:pt-14">
    <div
      class="relative overflow-hidden rounded-[1.75rem] border backdrop-blur-3xl transition-all duration-500 sm:rounded-[2.25rem]"
      :class="
        isDarkMode
          ? 'border-white/10 bg-zinc-900/75 shadow-[0_24px_80px_-32px_rgba(255,255,255,0.16)]'
          : 'border-white/75 bg-white/85 shadow-[0_24px_70px_-28px_rgba(24,24,27,0.16)]'
      "
    >
      <div
        class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      ></div>

      <!-- 顶部栏 -->
      <div
        class="flex flex-col gap-4 border-b px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6"
        :class="isDarkMode ? 'border-white/10' : 'border-zinc-200/70'"
      >
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2.5">
            <h1
              class="truncate text-xl font-bold tracking-tight sm:text-2xl"
              :class="isDarkMode ? 'text-white' : 'text-zinc-900'"
            >
              {{ siteName }}
            </h1>
            <span
              class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
              :class="
                isDarkMode
                  ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              "
            >
              <WifiIcon class="h-3.5 w-3.5" />
              {{ t('lanShare.badge') }}
            </span>
          </div>
          <p class="text-xs sm:text-sm" :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'">
            {{ t('lanShare.subtitle') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <template v-if="canUpload">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all"
              :class="
                isDarkMode
                  ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                  : 'bg-zinc-900 text-white hover:bg-zinc-800'
              "
              @click="$emit('open-create', 'file')"
            >
              <UploadCloudIcon class="h-4 w-4" />
              {{ t('lanShare.actions.uploadFile') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors"
              :class="
                isDarkMode
                  ? 'border-white/15 bg-white/5 text-zinc-100 hover:bg-white/10'
                  : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50'
              "
              @click="$emit('open-create', 'text')"
            >
              <FilePlus2Icon class="h-4 w-4" />
              {{ t('lanShare.actions.addText') }}
            </button>
          </template>
          <button
            v-else
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors"
            :class="
              isDarkMode
                ? 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            "
            @click="$emit('go-login')"
          >
            <LockIcon class="h-4 w-4" />
            {{ t('lanShare.actions.loginToUpload') }}
          </button>

          <button
            type="button"
            :disabled="isLoading"
            :title="t('lanShare.actions.refresh')"
            class="inline-flex items-center justify-center rounded-xl border p-2 transition-colors disabled:opacity-50"
            :class="
              isDarkMode
                ? 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
            "
            @click="$emit('refresh')"
          >
            <RefreshCwIcon class="h-4 w-4" :class="{ 'animate-spin': isLoading }" />
          </button>
        </div>
      </div>

      <!-- Tabs + 搜索条 -->
      <div
        class="flex flex-col gap-3 border-b px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7"
        :class="isDarkMode ? 'border-white/10 bg-zinc-950/30' : 'border-zinc-100 bg-zinc-50/70'"
      >
        <div
          class="inline-flex w-full rounded-xl p-1 sm:w-auto"
          :class="isDarkMode ? 'bg-zinc-950/80' : 'bg-zinc-200/70'"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'file'"
            class="flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all sm:flex-initial"
            :class="
              activeTab === 'file'
                ? isDarkMode
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'bg-white text-zinc-900 shadow-sm'
                : isDarkMode
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-zinc-600 hover:text-zinc-900'
            "
            @click="$emit('switch-tab', 'file')"
          >
            <FolderIcon class="h-4 w-4" />
            <span>{{ t('lanShare.tabs.file') }}</span>
            <span
              class="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
              :class="
                activeTab === 'file'
                  ? isDarkMode
                    ? 'bg-white/10 text-zinc-100'
                    : 'bg-zinc-100 text-zinc-800'
                  : isDarkMode
                    ? 'bg-white/5 text-zinc-400'
                    : 'bg-white/70 text-zinc-500'
              "
            >
              {{ fileCount }}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'text'"
            class="flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all sm:flex-initial"
            :class="
              activeTab === 'text'
                ? isDarkMode
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'bg-white text-zinc-900 shadow-sm'
                : isDarkMode
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-zinc-600 hover:text-zinc-900'
            "
            @click="$emit('switch-tab', 'text')"
          >
            <FileTextIcon class="h-4 w-4" />
            <span>{{ t('lanShare.tabs.text') }}</span>
            <span
              class="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
              :class="
                activeTab === 'text'
                  ? isDarkMode
                    ? 'bg-white/10 text-zinc-100'
                    : 'bg-zinc-100 text-zinc-800'
                  : isDarkMode
                    ? 'bg-white/5 text-zinc-400'
                    : 'bg-white/70 text-zinc-500'
              "
            >
              {{ textCount }}
            </span>
          </button>
        </div>

        <form class="relative w-full sm:w-72" @submit.prevent="$emit('search')">
          <SearchIcon
            class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            :class="isDarkMode ? 'text-zinc-500' : 'text-zinc-400'"
          />
          <input
            :value="keyword"
            type="text"
            :placeholder="t('lanShare.searchPlaceholder')"
            class="w-full rounded-xl border py-2 pl-9 pr-9 text-sm outline-none transition-colors focus:ring-2"
            :class="
              isDarkMode
                ? 'border-white/10 bg-zinc-950/60 text-zinc-100 placeholder-zinc-500 focus:border-zinc-500 focus:ring-white/10'
                : 'border-zinc-200/80 bg-white text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:ring-zinc-900/10'
            "
            @input="$emit('update:keyword', ($event.target as HTMLInputElement).value)"
          />
          <button
            v-if="keyword"
            type="button"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 transition-colors"
            :class="
              isDarkMode
                ? 'text-zinc-400 hover:bg-white/10 hover:text-zinc-100'
                : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700'
            "
            @click="$emit('clear-search')"
          >
            <XIcon class="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      <!-- 主列表区域 -->
      <div class="min-h-[22rem] p-5 sm:p-7">
        <div
          v-if="isLoading && items.length === 0"
          class="flex min-h-[18rem] flex-col items-center justify-center gap-3"
          :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'"
        >
          <LoaderCircleIcon class="h-7 w-7 animate-spin" />
          <span class="text-sm">{{ t('common.loading') }}</span>
        </div>

        <div
          v-else-if="items.length === 0"
          class="flex min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center"
          :class="
            isDarkMode
              ? 'border-white/10 bg-zinc-950/35 text-zinc-400'
              : 'border-zinc-200 bg-zinc-50/70 text-zinc-500'
          "
        >
          <div
            class="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
            :class="isDarkMode ? 'bg-white/5 text-zinc-300' : 'bg-white text-zinc-600 shadow-sm'"
          >
            <SearchIcon v-if="keyword.trim()" class="h-6 w-6" />
            <FolderIcon v-else-if="activeTab === 'file'" class="h-6 w-6" />
            <FileTextIcon v-else class="h-6 w-6" />
          </div>
          <p class="text-base font-semibold" :class="isDarkMode ? 'text-zinc-100' : 'text-zinc-800'">
            {{
              keyword.trim()
                ? t('lanShare.empty.searchTitle')
                : activeTab === 'file'
                  ? t('lanShare.empty.fileTitle')
                  : t('lanShare.empty.textTitle')
            }}
          </p>
          <p class="mt-1.5 max-w-sm text-sm">
            {{
              keyword.trim()
                ? t('lanShare.empty.searchDesc')
                : activeTab === 'file'
                  ? t('lanShare.empty.fileDesc')
                  : t('lanShare.empty.textDesc')
            }}
          </p>
          <button
            v-if="!keyword.trim() && canUpload"
            type="button"
            class="mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
            :class="
              isDarkMode
                ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            "
            @click="$emit('open-create', activeTab)"
          >
            <UploadCloudIcon v-if="activeTab === 'file'" class="h-4 w-4" />
            <FilePlus2Icon v-else class="h-4 w-4" />
            {{
              activeTab === 'file'
                ? t('lanShare.actions.uploadFile')
                : t('lanShare.actions.addText')
            }}
          </button>
        </div>

        <!-- 文件 Tab -->
        <div v-else-if="activeTab === 'file'" class="space-y-2.5">
          <div
            v-for="item in items"
            :key="item.id"
            class="group flex flex-col gap-3 rounded-2xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between"
            :class="
              isDarkMode
                ? 'border-white/10 bg-zinc-950/45 hover:border-white/20 hover:bg-zinc-950/70'
                : 'border-zinc-200/80 bg-white/90 hover:border-zinc-300 hover:shadow-sm'
            "
          >
            <div class="flex min-w-0 items-start gap-3.5 sm:items-center">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                :class="isDarkMode ? 'bg-white/10 text-zinc-200' : 'bg-zinc-100 text-zinc-700'"
              >
                <FileIcon class="h-5 w-5" />
              </div>
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <p
                    class="truncate text-sm font-semibold sm:text-base"
                    :class="isDarkMode ? 'text-zinc-100' : 'text-zinc-900'"
                    :title="item.name"
                  >
                    {{ item.name }}
                  </p>
                  <span
                    class="rounded-md px-1.5 py-0.5 font-mono text-[11px]"
                    :class="isDarkMode ? 'bg-white/5 text-zinc-400' : 'bg-zinc-100 text-zinc-500'"
                  >
                    {{ item.code }}
                  </span>
                </div>
                <div
                  class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                  :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'"
                >
                  <span>{{ formatSize(item.size) }}</span>
                  <span>{{ formatExpiry(item) }}</span>
                  <span v-if="item.created_at">{{ formatDateTime(item.created_at) }}</span>
                  <span>{{ t('lanShare.meta.usedCount', { count: item.used_count }) }}</span>
                </div>
              </div>
            </div>

            <div class="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
              <button
                type="button"
                :disabled="busyCode === item.code"
                class="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 sm:text-sm"
                :class="
                  isDarkMode
                    ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                    : 'bg-zinc-900 text-white hover:bg-zinc-800'
                "
                @click="$emit('download-file', item)"
              >
                <LoaderCircleIcon v-if="busyCode === item.code" class="h-3.5 w-3.5 animate-spin" />
                <DownloadIcon v-else class="h-3.5 w-3.5" />
                {{ t('lanShare.actions.download') }}
              </button>

              <button
                v-if="isPreviewableFile(item)"
                type="button"
                :disabled="busyCode === item.code"
                class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 sm:text-sm"
                :class="
                  isDarkMode
                    ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                "
                @click="$emit('preview-file', item)"
              >
                <EyeIcon class="h-3.5 w-3.5" />
                {{ t('lanShare.actions.preview') }}
              </button>

              <button
                type="button"
                :title="t('lanShare.actions.copyLink')"
                class="inline-flex items-center justify-center rounded-xl border p-2 transition-colors"
                :class="
                  isDarkMode
                    ? 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                "
                @click="$emit('copy-link', item)"
              >
                <LinkIcon class="h-3.5 w-3.5" />
              </button>

              <button
                v-if="canDelete"
                type="button"
                :title="t('lanShare.actions.delete')"
                class="inline-flex items-center justify-center rounded-xl border p-2 transition-colors"
                :class="
                  isDarkMode
                    ? 'border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                    : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                "
                @click="$emit('delete-item', item)"
              >
                <Trash2Icon class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <!-- 文本 Tab -->
        <div v-else class="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          <div
            v-for="item in items"
            :key="item.id"
            class="flex flex-col justify-between rounded-2xl border p-4 transition-all"
            :class="
              isDarkMode
                ? 'border-white/10 bg-zinc-950/45 hover:border-white/20 hover:bg-zinc-950/70'
                : 'border-zinc-200/80 bg-white/90 hover:border-zinc-300 hover:shadow-sm'
            "
          >
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 text-xs">
                  <span
                    class="rounded-md px-1.5 py-0.5 font-mono text-[11px]"
                    :class="isDarkMode ? 'bg-white/5 text-zinc-400' : 'bg-zinc-100 text-zinc-500'"
                  >
                    {{ item.code }}
                  </span>
                  <span :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'">
                    {{ t('lanShare.meta.charsCount', { count: item.text_length }) }}
                  </span>
                </div>
                <span class="text-xs" :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'">
                  {{ formatExpiry(item) }}
                </span>
              </div>

              <div
                v-if="item.text_preview !== null"
                class="cursor-pointer rounded-xl p-3 text-sm leading-relaxed"
                :class="
                  isDarkMode
                    ? 'bg-zinc-900/75 text-zinc-200 hover:bg-zinc-900'
                    : 'bg-zinc-50 text-zinc-800 hover:bg-zinc-100/80'
                "
                @click="$emit('preview-text', item)"
              >
                <p class="line-clamp-4 whitespace-pre-wrap break-words">{{ item.text_preview }}</p>
                <p
                  v-if="item.text_truncated"
                  class="mt-1.5 text-xs font-medium"
                  :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'"
                >
                  {{ t('lanShare.meta.truncatedHint') }}
                </p>
              </div>
              <div
                v-else
                class="flex items-center gap-2 rounded-xl border border-dashed p-3 text-xs"
                :class="
                  isDarkMode
                    ? 'border-white/10 bg-zinc-900/40 text-zinc-400'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-500'
                "
              >
                <LockIcon class="h-4 w-4 shrink-0" />
                <span>{{ t('lanShare.meta.countLimitedHidden') }}</span>
              </div>
            </div>

            <div
              class="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
              :class="isDarkMode ? 'border-white/10' : 'border-zinc-100'"
            >
              <span class="text-xs" :class="isDarkMode ? 'text-zinc-500' : 'text-zinc-400'">
                {{ item.created_at ? formatDateTime(item.created_at) : '' }}
              </span>

              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :disabled="busyCode === item.code"
                  class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                  :class="
                    isDarkMode
                      ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800'
                  "
                  @click="$emit('copy-text', item)"
                >
                  <CopyIcon class="h-3.5 w-3.5" />
                  {{ t('lanShare.actions.copyText') }}
                </button>

                <button
                  type="button"
                  :disabled="busyCode === item.code"
                  class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50"
                  :class="
                    isDarkMode
                      ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  "
                  @click="$emit('preview-text', item)"
                >
                  <EyeIcon class="h-3.5 w-3.5" />
                  {{ t('lanShare.actions.viewFullText') }}
                </button>

                <button
                  type="button"
                  :disabled="busyCode === item.code"
                  :title="t('lanShare.actions.download')"
                  class="inline-flex items-center justify-center rounded-lg border p-1.5 transition-colors disabled:opacity-50"
                  :class="
                    isDarkMode
                      ? 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                  "
                  @click="$emit('download-text', item)"
                >
                  <DownloadIcon class="h-3.5 w-3.5" />
                </button>

                <button
                  v-if="canDelete"
                  type="button"
                  :title="t('lanShare.actions.delete')"
                  class="inline-flex items-center justify-center rounded-lg border p-1.5 transition-colors"
                  :class="
                    isDarkMode
                      ? 'border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                      : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                  "
                  @click="$emit('delete-item', item)"
                >
                  <Trash2Icon class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div
          v-if="totalPages > 1"
          class="mt-6 flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row"
          :class="isDarkMode ? 'border-white/10' : 'border-zinc-100'"
        >
          <span class="text-xs" :class="isDarkMode ? 'text-zinc-400' : 'text-zinc-500'">
            {{ t('lanShare.pagination.summary', { total, page, totalPages }) }}
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="page <= 1 || isLoading"
              class="rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
              :class="
                isDarkMode
                  ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              "
              @click="$emit('change-page', page - 1)"
            >
              {{ t('lanShare.pagination.prev') }}
            </button>
            <button
              type="button"
              :disabled="page >= totalPages || isLoading"
              class="rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
              :class="
                isDarkMode
                  ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              "
              @click="$emit('change-page', page + 1)"
            >
              {{ t('lanShare.pagination.next') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 管理员删除确认弹窗 -->
    <BaseModal
      :show="!!pendingDeleteItem"
      :title="t('lanShare.modal.deleteTitle')"
      size="sm"
      :close-on-backdrop="deletingId === null"
      @close="$emit('cancel-delete')"
    >
      <p class="text-sm leading-relaxed" :class="isDarkMode ? 'text-zinc-300' : 'text-zinc-600'">
        {{
          t('lanShare.modal.deleteConfirm', {
            name: pendingDeleteItem?.name || pendingDeleteItem?.code || ''
          })
        }}
      </p>
      <template #footer>
        <button
          type="button"
          :disabled="deletingId !== null"
          class="rounded-xl border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
          :class="
            isDarkMode
              ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
          "
          @click="$emit('cancel-delete')"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="button"
          :disabled="deletingId !== null"
          class="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          @click="$emit('confirm-delete')"
        >
          <LoaderCircleIcon v-if="deletingId !== null" class="h-4 w-4 animate-spin" />
          {{ t('lanShare.modal.deleteAction') }}
        </button>
      </template>
    </BaseModal>

    <ContentPreviewModal
      :visible="showTextPreview"
      :rendered-content="renderedTextPreview"
      @close="$emit('close-text-preview')"
      @copy-content="$emit('copy-previewed-text')"
    />

    <MediaPreviewModal
      :visible="showMediaPreview"
      :record="previewMediaRecord"
      @close="$emit('close-media-preview')"
    />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  FileIcon,
  FilePlus2Icon,
  FileTextIcon,
  FolderIcon,
  LinkIcon,
  LoaderCircleIcon,
  LockIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  UploadCloudIcon,
  WifiIcon,
  XIcon
} from 'lucide-vue-next'
import BaseModal from '@/components/common/BaseModal.vue'
import ContentPreviewModal from '@/components/common/ContentPreviewModal.vue'
import MediaPreviewModal from '@/components/common/MediaPreviewModal.vue'
import { useInjectedDarkMode } from '@/composables'
import type { LanShareItem, LanShareTab, ReceivedFileRecord } from '@/types'
import { getStorageUnit } from '@/utils/convert'

defineProps<{
  siteName: string
  activeTab: LanShareTab
  keyword: string
  items: LanShareItem[]
  fileCount: number
  textCount: number
  page: number
  total: number
  totalPages: number
  isLoading: boolean
  busyCode: string | null
  deletingId: number | null
  pendingDeleteItem: LanShareItem | null
  showTextPreview: boolean
  renderedTextPreview: string
  showMediaPreview: boolean
  previewMediaRecord: ReceivedFileRecord | null
  canUpload: boolean
  canDelete: boolean
  isPreviewableFile: (item: LanShareItem) => boolean
}>()

defineEmits<{
  'switch-tab': [tab: LanShareTab]
  'update:keyword': [value: string]
  search: []
  'clear-search': []
  refresh: []
  'change-page': [page: number]
  'open-create': [mode: LanShareTab]
  'go-login': []
  'download-file': [item: LanShareItem]
  'preview-file': [item: LanShareItem]
  'preview-text': [item: LanShareItem]
  'copy-text': [item: LanShareItem]
  'download-text': [item: LanShareItem]
  'copy-link': [item: LanShareItem]
  'delete-item': [item: LanShareItem]
  'cancel-delete': []
  'confirm-delete': []
  'close-text-preview': []
  'copy-previewed-text': []
  'close-media-preview': []
}>()

const { t } = useI18n()
const isDarkMode = useInjectedDarkMode()

const formatSize = (bytes: number) => getStorageUnit(bytes)

const formatDateTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

const formatExpiry = (item: LanShareItem) => {
  if (item.remaining_downloads !== null && item.remaining_downloads > 0) {
    return t('lanShare.meta.remainingCount', { count: item.remaining_downloads })
  }
  if (!item.expired_at) {
    return t('lanShare.meta.permanent')
  }
  return t('lanShare.meta.expiresAt', { time: formatDateTime(item.expired_at) })
}
</script>
