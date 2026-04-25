<script setup lang="ts">
// 章節閱讀頁：跑分鏡 + 嵌入單字挑戰
import { getStory } from '~/data/stories'
import { useStoriesStore } from '~/stores/stories'
import { useLearningStore } from '~/stores/learning'
import type { PetUnlockEvent } from '~/stores/learning'
import { words as allWords } from '~/data/words'

const route = useRoute()
const router = useRouter()
const storiesStore = useStoriesStore()
const learning = useLearningStore()
const speech = useSpeech()

const storyId = computed(() => route.params.id as string)
const story = computed(() => getStory(storyId.value))

// 沒這章節 → 退回列表
if (!story.value) {
  await navigateTo('/stories')
}

const sceneIdx = ref(0)
const currentScene = computed(() => story.value?.scenes[sceneIdx.value] ?? null)

// word challenge 狀態
const challengePhase = ref<'idle' | 'starting' | 'listening' | 'success' | 'retry'>('idle')
const heardText = ref('')
const lastExpGain = ref(0)
const unlockEvent = ref<PetUnlockEvent | null>(null)

// 結尾畫面
const finalRewardExp = ref(0)
const finalLeveledUp = ref(false)
const finalNewLevel = ref<number | null>(null)
const finalNewTitle = ref<string | null>(null)

onMounted(async () => {
  await Promise.all([
    storiesStore.loadFromDb(),
    learning.loadFromDb(),
  ])
  speech.init()
  // 從進度續播
  const status = story.value ? storiesStore.getStatus(story.value) : null
  if (status && !status.completed && status.currentSceneIdx > 0) {
    sceneIdx.value = status.currentSceneIdx
  }
})

// 推進到下一個 scene
async function next() {
  if (!story.value || !currentScene.value) return
  // 已經在最後 scene
  if (sceneIdx.value >= story.value.scenes.length - 1) {
    return finishStory()
  }
  sceneIdx.value++
  challengePhase.value = 'idle'
  heardText.value = ''
  await storiesStore.advanceScene(story.value.id, sceneIdx.value)
  // 進入新單字挑戰時自動念
  const next = currentScene.value
  if (next?.type === 'word_challenge' && next.wordId) {
    const w = allWords.find(x => x.id === next.wordId)
    if (w) setTimeout(() => speech.speak(w.en), 500)
  }
}

async function finishStory() {
  if (!story.value) return
  const expEvent = await storiesStore.completeStory(story.value.id)
  finalRewardExp.value = story.value.rewardExp
  if (expEvent) {
    finalLeveledUp.value = expEvent.leveledUp
    finalNewLevel.value = expEvent.newLevel ?? null
    finalNewTitle.value = expEvent.newTitle ?? null
  }
  // 多前進一格進入「已通關」狀態（最後 scene 是 ending，再次 next 會關 modal）
  sceneIdx.value = story.value.scenes.length - 1
}

// 點對話卡推進
function tap() {
  if (!currentScene.value) return
  if (currentScene.value.type === 'word_challenge') return  // 挑戰要按麥克風才能進
  next()
}

async function handleListen() {
  if (!currentScene.value || currentScene.value.type !== 'word_challenge') return
  if (!currentScene.value.wordId) return
  const word = allWords.find(w => w.id === currentScene.value!.wordId)
  if (!word) return

  if (challengePhase.value === 'listening') {
    speech.stop()
    challengePhase.value = 'idle'
    return
  }

  try {
    challengePhase.value = 'listening'
    heardText.value = ''
    const result = await speech.listen(word.en)
    heardText.value = result.transcript
    if (result.matched) {
      challengePhase.value = 'success'
      const recRes = await learning.recordSuccess(word.id, result.stars)
      lastExpGain.value = recRes.expGained
      if (recRes.unlock) {
        setTimeout(() => { unlockEvent.value = recRes.unlock }, 1200)
      }
    } else {
      challengePhase.value = 'retry'
    }
  } catch (e) {
    challengePhase.value = 'retry'
  }
}

function handleHear() {
  if (currentScene.value?.type !== 'word_challenge') return
  const word = allWords.find(w => w.id === currentScene.value!.wordId!)
  if (word) speech.speak(word.en)
}

function closeUnlock() {
  unlockEvent.value = null
}

function exitToList() {
  router.push('/stories')
}

const isEnding = computed(() => currentScene.value?.type === 'ending')
const isCompleted = computed(() => story.value && storiesStore.completedIds.has(story.value.id))
</script>

<template>
  <div v-if="story && currentScene" class="story-page" :style="{ background: story.bgGradient }">
    <header class="bar">
      <button class="back" @click="exitToList" aria-label="返回列表">←</button>
      <div class="title">第 {{ story.chapter }} 章 · {{ story.title }}</div>
      <div class="prog">{{ sceneIdx + 1 }} / {{ story.scenes.length }}</div>
    </header>

    <main class="scene-area">
      <!-- 敘述 -->
      <template v-if="currentScene.type === 'narration'">
        <div class="bg-emoji">{{ currentScene.bgEmoji || story.emoji }}</div>
        <div class="narration-card" @click="tap">
          <p class="narration-text">{{ currentScene.text }}</p>
          <div class="tap-hint">點畫面繼續 →</div>
        </div>
      </template>

      <!-- 對話 -->
      <template v-else-if="currentScene.type === 'dialogue'">
        <div class="speaker-emoji">{{ currentScene.speakerEmoji }}</div>
        <div class="speaker-name">{{ currentScene.speaker }}</div>
        <div class="dialogue-card" @click="tap">
          <p class="dialogue-text">{{ currentScene.text }}</p>
          <div class="tap-hint">點畫面繼續 →</div>
        </div>
      </template>

      <!-- 單字挑戰 -->
      <template v-else-if="currentScene.type === 'word_challenge'">
        <div class="speaker-emoji small">{{ currentScene.speakerEmoji }}</div>
        <div class="dialogue-card challenge">
          <p class="dialogue-text">
            {{ challengePhase === 'success' && currentScene.successText
              ? currentScene.successText
              : currentScene.text }}
          </p>
        </div>

        <div class="challenge-area">
          <div class="status-line">
            <template v-if="challengePhase === 'idle'">
              <span class="hint">點下面唸出單字</span>
            </template>
            <template v-else-if="challengePhase === 'listening' && speech.isStarting.value">
              <span class="hint preparing">麥克風準備中...</span>
            </template>
            <template v-else-if="challengePhase === 'listening'">
              <span class="hint listening">🎤 請開始唸</span>
            </template>
            <template v-else-if="challengePhase === 'success'">
              <span class="hint success">太棒了！</span>
              <span v-if="lastExpGain > 0" class="exp">+{{ lastExpGain }} EXP</span>
            </template>
            <template v-else-if="challengePhase === 'retry'">
              <span v-if="heardText" class="hint retry">再試一次！我聽到的是 "{{ heardText }}"</span>
              <span v-else class="hint retry">沒聽到，再唸一次</span>
            </template>
          </div>

          <button class="hear-btn" @click="handleHear" :disabled="challengePhase === 'listening'">
            🔊 再聽一次
          </button>

          <button
            v-if="challengePhase === 'success'"
            class="primary-btn"
            @click="next"
          >
            下一段 →
          </button>
          <button
            v-else
            class="primary-btn"
            :class="{ listening: challengePhase === 'listening' }"
            :disabled="!speech.isSupported.value"
            @click="handleListen"
          >
            <template v-if="challengePhase === 'listening' && speech.isStarting.value">準備中...</template>
            <template v-else-if="challengePhase === 'listening'">聆聽中... 點擊取消</template>
            <template v-else>🎤 念給我聽</template>
          </button>
        </div>
      </template>

      <!-- 結尾 -->
      <template v-else-if="currentScene.type === 'ending'">
        <div class="ending-emoji">{{ currentScene.bgEmoji || '✨' }}</div>
        <h2 class="ending-title">{{ story.title }}</h2>
        <p class="ending-text">{{ currentScene.text }}</p>
        <div v-if="finalLeveledUp" class="levelup-line">
          升級了！Lv.{{ finalNewLevel }} {{ finalNewTitle }}
        </div>
        <button class="primary-btn" @click="exitToList">返回故事列表</button>
      </template>
    </main>

    <!-- 解鎖通知（從 challenge 觸發） -->
    <Teleport to="body">
      <div v-if="unlockEvent" class="unlock-mask" @click.self="closeUnlock">
        <div class="unlock-card" :style="{ background: unlockEvent.pet.bgGradient }">
          <div class="unlock-banner">
            <template v-if="unlockEvent.pet.isBonus">🌟 收服支線精靈 🌟</template>
            <template v-else-if="unlockEvent.toStage === 3">🐉 最終形態降臨 🐉</template>
            <template v-else-if="unlockEvent.toStage === 2">✨ 精靈進化了 ✨</template>
            <template v-else>🎊 遇見新精靈 🎊</template>
          </div>
          <div class="unlock-emoji">{{ unlockEvent.pet.emoji[unlockEvent.toStage] }}</div>
          <h2 class="unlock-name">{{ unlockEvent.pet.name }}</h2>
          <p class="unlock-story">{{ unlockEvent.pet.story }}</p>
          <button class="unlock-btn" @click="closeUnlock">繼續故事</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.story-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.bar {
  display: flex;
  align-items: center;
  padding: 1rem 1.25rem;
  gap: 0.85rem;
  background: rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(8px);
}

.back {
  font-size: 1.4rem;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: white;
  box-shadow: var(--shadow-soft);
  cursor: pointer;
}

.title {
  flex: 1;
  font-size: 1rem;
  color: var(--color-text);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.prog {
  font-size: 0.85rem;
  color: var(--color-text-soft);
  background: white;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
}

.scene-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem 1.5rem 2rem;
  max-width: 480px;
  margin: 0 auto;
  width: 100%;
}

/* Narration */
.bg-emoji {
  font-size: 5rem;
  margin: 1.5rem 0;
  text-align: center;
  filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.1));
}

.narration-card, .dialogue-card {
  width: 100%;
  background: white;
  border-radius: var(--radius-xl);
  padding: 1.5rem 1.25rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  cursor: pointer;
  transition: transform 0.15s;
  margin-top: 1rem;
}

.dialogue-card.challenge {
  cursor: default;
}

.narration-card:active {
  transform: scale(0.99);
}

.narration-text, .dialogue-text {
  font-size: 1.05rem;
  line-height: 1.8;
  color: var(--color-text);
  white-space: pre-line;
}

.tap-hint {
  margin-top: 0.85rem;
  text-align: right;
  font-size: 0.8rem;
  color: var(--color-text-soft);
  animation: blink 1.6s ease-in-out infinite;
}

@keyframes blink {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}

/* Dialogue */
.speaker-emoji {
  font-size: 5rem;
  margin: 1rem 0 0.4rem;
  filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.12));
  animation: float 3s ease-in-out infinite;
}

.speaker-emoji.small {
  font-size: 4rem;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.speaker-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-text);
  background: white;
  padding: 0.3rem 1rem;
  border-radius: 999px;
  box-shadow: var(--shadow-soft);
}

/* Challenge */
.challenge-area {
  width: 100%;
  margin-top: 1.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
}

.status-line {
  min-height: 2rem;
  text-align: center;
  font-size: 1rem;
}

.hint {
  color: var(--color-text-soft);
}

.hint.preparing {
  color: var(--color-text-soft);
}

.hint.listening {
  color: var(--color-accent);
  font-weight: 600;
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.hint.success {
  color: var(--color-primary);
  font-weight: 600;
  font-size: 1.15rem;
}

.hint.retry {
  color: var(--color-accent);
}

.exp {
  margin-left: 0.6rem;
  color: var(--color-gold);
  font-weight: 700;
}

.hear-btn {
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.85);
  color: var(--color-text);
  border-radius: 999px;
  font-size: 0.9rem;
  font-family: inherit;
  box-shadow: var(--shadow-soft);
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

.primary-btn.listening {
  background: var(--color-text-soft);
}

.primary-btn:disabled {
  opacity: 0.4;
}

.primary-btn:not(:disabled):active {
  transform: scale(0.98);
}

/* Ending */
.ending-emoji {
  font-size: 6rem;
  margin: 2rem 0 1rem;
  animation: float 2s ease-in-out infinite;
}

.ending-title {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--color-text);
  text-align: center;
  margin-bottom: 0.5rem;
}

.ending-text {
  text-align: center;
  font-size: 1.05rem;
  line-height: 1.8;
  color: var(--color-text);
  white-space: pre-line;
  margin-bottom: 1.5rem;
}

.levelup-line {
  background: var(--color-gold);
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: 999px;
  font-weight: 600;
  margin-bottom: 1rem;
}

/* 解鎖通知 */
.unlock-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.55);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  z-index: 200;
  padding: 1.5rem;
}

.unlock-card {
  width: 100%;
  max-width: 380px;
  border-radius: var(--radius-xl);
  padding: 2.5rem 1.5rem 1.75rem;
  text-align: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
  animation: bounce-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes bounce-in {
  0% { transform: scale(0.5); opacity: 0; }
  60% { transform: scale(1.08); opacity: 1; }
  100% { transform: scale(1); }
}

.unlock-banner {
  font-size: 0.95rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  letter-spacing: 0.08em;
}

.unlock-emoji {
  font-size: 7rem;
  margin: 0.5rem 0;
}

.unlock-name {
  font-size: 1.7rem;
  font-weight: 700;
  margin-top: 0.25rem;
}

.unlock-story {
  margin: 0.85rem 0 1.25rem;
  font-size: 0.95rem;
  line-height: 1.7;
  white-space: pre-line;
}

.unlock-btn {
  width: 100%;
  padding: 0.95rem 1.5rem;
  background: white;
  color: var(--color-primary);
  border-radius: var(--radius-lg);
  font-size: 1rem;
  font-weight: 600;
  font-family: inherit;
}
</style>
