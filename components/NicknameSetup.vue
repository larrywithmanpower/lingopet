<script setup lang="ts">
// 第一次玩時建立玩家檔案：暱稱 + 頭像（可選）
import { usePlayerStore } from '~/stores/player'
import { mainPets } from '~/data/pets'

const player = usePlayerStore()
const visible = ref(false)
const step = ref<'name' | 'avatar' | 'done'>('name')
const inputName = ref('')
const selectedAvatar = ref<string | null>(null)

const trimmedName = computed(() => inputName.value.trim())
const canNext = computed(() => trimmedName.value.length > 0 && trimmedName.value.length <= 12)

// 載入完且還沒設定暱稱 → 顯示
watch(() => [player.isLoaded, player.isReady], ([loaded, ready]) => {
  if (loaded && !ready) visible.value = true
}, { immediate: true })

function nextFromName() {
  if (!canNext.value) return
  step.value = 'avatar'
}

async function finish() {
  await player.createProfile(trimmedName.value, selectedAvatar.value)
  step.value = 'done'
  setTimeout(() => { visible.value = false }, 1500)
}

function pickAvatar(petId: string) {
  selectedAvatar.value = selectedAvatar.value === petId ? null : petId
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="nick-mask">
        <div class="nick-card">
          <!-- 步驟 1：輸入暱稱 -->
          <template v-if="step === 'name'">
            <div class="nick-emoji">🌷</div>
            <h2 class="nick-title">告訴我你的名字</h2>
            <p class="nick-desc">精靈姊姊想知道要怎麼叫你</p>
            <input
              v-model="inputName"
              class="nick-input"
              type="text"
              placeholder="輸入你的名字"
              maxlength="12"
              @keyup.enter="nextFromName"
            />
            <p class="nick-hint">最多 12 個字</p>
            <button class="nick-btn" :disabled="!canNext" @click="nextFromName">
              下一步
            </button>
          </template>

          <!-- 步驟 2：選頭像（可跳過） -->
          <template v-else-if="step === 'avatar'">
            <div class="nick-emoji">✨</div>
            <h2 class="nick-title">{{ trimmedName }}，你好！</h2>
            <p class="nick-desc">選一隻精靈當你的好朋友（之後可以換）</p>
            <div class="avatar-grid">
              <button
                v-for="pet in mainPets"
                :key="pet.id"
                class="avatar-card"
                :class="{ selected: selectedAvatar === pet.id }"
                :style="{ background: pet.bgGradient }"
                @click="pickAvatar(pet.id)"
              >
                <div class="avatar-emoji">{{ pet.emoji[1] }}</div>
                <div class="avatar-name">{{ pet.name }}</div>
              </button>
            </div>
            <button class="nick-btn" @click="finish">
              {{ selectedAvatar ? '完成' : '先跳過' }}
            </button>
          </template>

          <!-- 步驟 3：完成 -->
          <template v-else>
            <div class="nick-emoji big">🎉</div>
            <h2 class="nick-title">歡迎，{{ trimmedName }}！</h2>
            <p class="nick-desc">開始你的精靈冒險吧</p>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.nick-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.55);
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  z-index: 290;
  padding: 1.5rem;
}

.nick-card {
  width: 100%;
  max-width: 400px;
  background: linear-gradient(135deg, #FFFBF5 0%, #FCEFEF 100%);
  border-radius: var(--radius-xl);
  padding: 2rem 1.5rem 1.5rem;
  text-align: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.2);
  animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes pop {
  0% { transform: scale(0.85); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.nick-emoji {
  font-size: 3.5rem;
  margin-bottom: 0.75rem;
}

.nick-emoji.big {
  font-size: 5rem;
  animation: bounce 0.5s ease;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.nick-title {
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--color-primary);
  margin-bottom: 0.5rem;
}

.nick-desc {
  font-size: 0.95rem;
  color: var(--color-text);
  margin-bottom: 1.25rem;
  line-height: 1.5;
}

.nick-input {
  width: 100%;
  padding: 0.85rem 1rem;
  border: 2px solid var(--color-bg-soft);
  border-radius: var(--radius-md);
  font-size: 1.1rem;
  font-family: inherit;
  text-align: center;
  background: white;
  color: var(--color-text);
  outline: none;
  transition: border-color 0.2s;
}

.nick-input:focus {
  border-color: var(--color-primary);
}

.nick-hint {
  margin-top: 0.4rem;
  font-size: 0.75rem;
  color: var(--color-text-soft);
  margin-bottom: 1rem;
}

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin: 0.75rem 0 1.25rem;
}

.avatar-card {
  background: white;
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  padding: 0.85rem 0.4rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  font-family: inherit;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s;
}

.avatar-card.selected {
  border-color: var(--color-primary);
  transform: scale(1.05);
  box-shadow: 0 6px 16px rgba(232, 180, 184, 0.4);
}

.avatar-card:active {
  transform: scale(0.97);
}

.avatar-emoji {
  font-size: 2rem;
}

.avatar-name {
  font-size: 0.75rem;
  color: var(--color-text);
  font-weight: 500;
}

.nick-btn {
  width: 100%;
  padding: 0.95rem 1.5rem;
  background: var(--color-primary);
  color: white;
  border-radius: var(--radius-lg);
  font-size: 1.05rem;
  font-weight: 600;
  font-family: inherit;
  box-shadow: 0 4px 16px rgba(232, 180, 184, 0.4);
  transition: transform 0.15s, opacity 0.15s;
}

.nick-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}

.nick-btn:not(:disabled):active {
  transform: scale(0.98);
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
