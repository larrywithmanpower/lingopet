<script setup lang="ts">
// 編輯玩家檔案：改暱稱、換頭像、重新開始
import { usePlayerStore } from '~/stores/player'
import { useLearningStore } from '~/stores/learning'
import { mainPets, bonusPets } from '~/data/pets'

const player = usePlayerStore()
const learning = useLearningStore()

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

type Tab = 'edit' | 'reset_confirm'
const tab = ref<Tab>('edit')
const inputName = ref('')
const selectedAvatar = ref<string | null>(null)
const clearLearning = ref(false)

const trimmedName = computed(() => inputName.value.trim())
const canSave = computed(() => trimmedName.value.length > 0 && trimmedName.value.length <= 12)
const isDirty = computed(() => trimmedName.value !== player.nickname || selectedAvatar.value !== player.avatarPetId)

// 可選頭像：主精靈一律可選 + 已解鎖的支線精靈
const availableAvatars = computed(() => [
  ...mainPets,
  ...bonusPets.filter(p => learning.getPetStage(p) > 0),
])

// 開啟時把當前值塞回表單
watch(() => props.open, (v) => {
  if (v) {
    tab.value = 'edit'
    inputName.value = player.nickname
    selectedAvatar.value = player.avatarPetId
    clearLearning.value = false
  }
})

function pickAvatar(petId: string) {
  selectedAvatar.value = selectedAvatar.value === petId ? null : petId
}

async function save() {
  if (!canSave.value) return
  await player.updateProfile({
    nickname: trimmedName.value,
    avatarPetId: selectedAvatar.value,
  })
  emit('close')
}

function askReset() {
  tab.value = 'reset_confirm'
}

async function confirmReset() {
  await player.resetProfile({ clearLearning: clearLearning.value })
  if (clearLearning.value) {
    // 把 learning store 內 reactive 狀態同步歸零
    learning.totalStars = 0
    learning.wordsLearned.clear()
  }
  // 直接關掉，NicknameSetup 會偵測到 isReady=false 自動跳出讓使用者重建
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="edit-mask" @click.self="emit('close')">
        <div class="edit-card">
          <button class="close-btn" @click="emit('close')">✕</button>

          <!-- 編輯模式 -->
          <template v-if="tab === 'edit'">
            <h2 class="edit-title">玩家設定</h2>

            <div class="field">
              <label class="field-label">暱稱</label>
              <input
                v-model="inputName"
                class="field-input"
                type="text"
                placeholder="輸入名字"
                maxlength="12"
              />
            </div>

            <div class="field">
              <label class="field-label">頭像</label>
              <div class="avatar-grid">
                <button
                  v-for="pet in availableAvatars"
                  :key="pet.id"
                  class="avatar-card"
                  :class="{ selected: selectedAvatar === pet.id }"
                  :style="{ background: pet.bgGradient }"
                  @click="pickAvatar(pet.id)"
                >
                  <div class="avatar-emoji">{{ pet.emoji[1] ?? pet.emoji[0] }}</div>
                  <div class="avatar-name">{{ pet.name }}</div>
                </button>
              </div>
            </div>

            <button class="primary-btn" :disabled="!canSave || !isDirty" @click="save">
              儲存變更
            </button>

            <button class="reset-btn" @click="askReset">
              🔄 重新開始
            </button>
          </template>

          <!-- 重設確認 -->
          <template v-else-if="tab === 'reset_confirm'">
            <div class="warn-emoji">⚠️</div>
            <h2 class="edit-title">確定要重新開始？</h2>
            <p class="warn-desc">
              這會清掉「{{ player.nickname }}」的玩家檔案。
            </p>

            <label class="check-row">
              <input
                v-model="clearLearning"
                type="checkbox"
                class="check-input"
              />
              <span class="check-text">
                <strong>連同學習進度一起清掉</strong>
                <span class="check-hint">
                  （星星 / 學會的單字 / 精靈圖鑑都歸零，不能復原）
                </span>
              </span>
            </label>

            <button class="danger-btn" @click="confirmReset">
              {{ clearLearning ? '全部清掉，從頭來過' : '只清檔案，保留進度' }}
            </button>
            <button class="secondary-btn" @click="tab = 'edit'">
              取消
            </button>
          </template>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.edit-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.55);
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  z-index: 280;
  padding: 1.5rem;
}

.edit-card {
  width: 100%;
  max-width: 420px;
  background: linear-gradient(135deg, #FFFBF5 0%, #FCEFEF 100%);
  border-radius: var(--radius-xl);
  padding: 2rem 1.5rem 1.5rem;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.2);
  position: relative;
  animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes pop {
  0% { transform: scale(0.85); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.close-btn {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
  font-size: 1rem;
  color: var(--color-text-soft);
}

.edit-title {
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--color-primary);
  text-align: center;
  margin-bottom: 1.25rem;
}

.field {
  margin-bottom: 1.25rem;
}

.field-label {
  display: block;
  font-size: 0.85rem;
  color: var(--color-text-soft);
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.field-input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid var(--color-bg-soft);
  border-radius: var(--radius-md);
  font-size: 1.05rem;
  font-family: inherit;
  background: white;
  color: var(--color-text);
  outline: none;
  transition: border-color 0.2s;
}

.field-input:focus {
  border-color: var(--color-primary);
}

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.avatar-card {
  background: white;
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  padding: 0.75rem 0.4rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  font-family: inherit;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s;
}

.avatar-card.selected {
  border-color: var(--color-primary);
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(232, 180, 184, 0.4);
}

.avatar-card:active {
  transform: scale(0.97);
}

.avatar-emoji {
  font-size: 1.7rem;
}

.avatar-name {
  font-size: 0.7rem;
  color: var(--color-text);
  font-weight: 500;
}

.primary-btn {
  width: 100%;
  padding: 0.95rem;
  background: var(--color-primary);
  color: white;
  border-radius: var(--radius-lg);
  font-size: 1.05rem;
  font-weight: 600;
  font-family: inherit;
  box-shadow: 0 4px 16px rgba(232, 180, 184, 0.4);
  transition: opacity 0.15s, transform 0.15s;
}

.primary-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}

.primary-btn:not(:disabled):active {
  transform: scale(0.98);
}

.reset-btn {
  width: 100%;
  margin-top: 0.75rem;
  padding: 0.7rem;
  background: transparent;
  color: var(--color-text-soft);
  font-size: 0.9rem;
  font-family: inherit;
  border: 1px dashed rgba(0, 0, 0, 0.15);
  border-radius: var(--radius-md);
}

.reset-btn:active {
  background: rgba(0, 0, 0, 0.03);
}

.warn-emoji, .done-emoji {
  font-size: 4rem;
  text-align: center;
  margin-bottom: 0.5rem;
}

.warn-desc {
  text-align: center;
  font-size: 0.95rem;
  color: var(--color-text);
  line-height: 1.6;
  margin-bottom: 1.25rem;
}

.check-row {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  background: white;
  padding: 0.85rem;
  border-radius: var(--radius-md);
  margin-bottom: 1.25rem;
  cursor: pointer;
}

.check-input {
  margin-top: 0.2rem;
  width: 18px;
  height: 18px;
  cursor: pointer;
  flex-shrink: 0;
}

.check-text {
  font-size: 0.9rem;
  color: var(--color-text);
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.check-hint {
  font-size: 0.75rem;
  color: var(--color-text-soft);
  font-weight: normal;
}

.danger-btn {
  width: 100%;
  padding: 0.95rem;
  background: #C66;
  color: white;
  border-radius: var(--radius-lg);
  font-size: 1rem;
  font-weight: 600;
  font-family: inherit;
  box-shadow: 0 4px 16px rgba(204, 102, 102, 0.3);
  margin-bottom: 0.5rem;
}

.danger-btn:active {
  transform: scale(0.98);
}

.secondary-btn {
  width: 100%;
  padding: 0.7rem;
  background: transparent;
  color: var(--color-text-soft);
  font-size: 0.9rem;
  font-family: inherit;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
