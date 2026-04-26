<script setup lang="ts">
// 單字學習頁：核心玩法
// 看圖（先用 emoji 替代）→ 聽發音 → 念出來 → 拿星星
import { useLearningStore } from '~/stores/learning'
import type { PetUnlockEvent } from '~/stores/learning'
import type { Word } from '~/data/words'
import { categoryNames } from '~/data/words'
import { elementNames } from '~/data/pets'

const learning = useLearningStore()
const speech = useSpeech()

const currentWord = ref<Word | null>(null)
const phase = ref<'ready' | 'listening' | 'success' | 'retry'>('ready')
const lastStars = ref(0)
const heardText = ref('')
const unlockEvent = ref<PetUnlockEvent | null>(null)
const lastExpGain = ref(0)
const levelUpInfo = ref<{ level: number; title: string } | null>(null)

// 單字對應的 emoji（簡易版視覺，之後換成精靈插畫）
const wordEmoji: Record<string, string> = {
  cat: '🐱', dog: '🐶', bird: '🐦', fish: '🐠', rabbit: '🐰', panda: '🐼',
  apple: '🍎', banana: '🍌', bread: '🍞', milk: '🥛', rice: '🍚', cake: '🍰',
  red: '🔴', blue: '🔵', green: '🟢', yellow: '🟡', pink: '🌸', white: '⚪',
  mom: '👩', dad: '👨', sister: '👧', brother: '👦', baby: '👶', family: '👨‍👩‍👧',
  sun: '☀️', moon: '🌙', star: '⭐', tree: '🌳', flower: '🌺', water: '💧',
}

function getEmoji(word: Word): string {
  return wordEmoji[word.en] || '✨'
}

onMounted(async () => {
  await learning.loadFromDb()
  speech.init()
  nextWord()
})

function nextWord() {
  const w = learning.pickNextWord()
  if (!w) {
    currentWord.value = null
    return
  }
  currentWord.value = w
  phase.value = 'ready'
  lastStars.value = 0
  heardText.value = ''
  // 進入單字後自動念一次給孩子聽
  setTimeout(() => {
    if (currentWord.value) speech.speak(currentWord.value.en)
  }, 400)
}

async function handleListen() {
  if (!currentWord.value) return
  // 第二次按下：取消辨識
  if (phase.value === 'listening') {
    speech.stop()
    phase.value = 'ready'
    return
  }
  try {
    phase.value = 'listening'
    heardText.value = ''
    const result = await speech.listen(currentWord.value.en)
    heardText.value = result.transcript
    if (result.matched) {
      lastStars.value = result.stars
      phase.value = 'success'
      const recRes = await learning.recordSuccess(currentWord.value.id, result.stars)
      lastExpGain.value = recRes.expGained
      // 解鎖通知 / 升級通知有先後：先升級提示再解鎖
      if (recRes.leveledUp) {
        setTimeout(() => {
          levelUpInfo.value = { level: recRes.newLevel!, title: recRes.newTitle! }
        }, 800)
      }
      if (recRes.unlock) {
        const delay = recRes.leveledUp ? 2000 : 800
        setTimeout(() => { unlockEvent.value = recRes.unlock }, delay)
      }
    } else {
      phase.value = 'retry'
    }
  } catch (e) {
    phase.value = 'retry'
  }
}

function handleHear() {
  if (currentWord.value) speech.speak(currentWord.value.en)
}

function closeUnlock() {
  unlockEvent.value = null
}

function closeLevelUp() {
  levelUpInfo.value = null
}
</script>

<template>
  <div class="learn">
    <header class="bar">
      <NuxtLink to="/" class="back">←</NuxtLink>
      <div class="bar-stars">⭐ {{ learning.totalStars }}</div>
    </header>

    <main v-if="currentWord" class="card-area">
      <div class="word-card">
        <div class="category">{{ categoryNames[currentWord.category] }}</div>
        <div class="emoji">{{ getEmoji(currentWord) }}</div>
        <div class="word-en">{{ currentWord.en }}</div>
        <div class="word-zh">{{ currentWord.zh }}</div>
        <button class="hear-btn" @click="handleHear" :disabled="phase === 'listening'">
          🔊 聽發音
        </button>
      </div>

      <!-- 狀態提示 -->
      <div class="status">
        <template v-if="phase === 'ready'">
          <p class="hint">按下麥克風，念出單字</p>
        </template>
        <template v-else-if="phase === 'listening'">
          <p v-if="speech.isStarting.value" class="hint preparing">麥克風準備中...</p>
          <p v-else-if="speech.retryAttempt.value > 0" class="hint retry-hint">
            🎤 沒聽清楚，再大聲唸一次（{{ speech.retryAttempt.value + 1 }}/3）
          </p>
          <p v-else class="hint listening">🎤 請開始唸</p>
        </template>
        <template v-else-if="phase === 'success'">
          <p class="hint success">太棒了！</p>
          <div class="stars-row">
            <span v-for="i in 3" :key="i" class="star" :class="{ filled: i <= lastStars }">⭐</span>
          </div>
          <div v-if="lastExpGain > 0" class="exp-gain">+{{ lastExpGain }} EXP</div>
        </template>
        <template v-else-if="phase === 'retry'">
          <p v-if="heardText" class="hint retry">再試一次！我聽到的是 "{{ heardText }}"</p>
          <p v-else class="hint retry">沒聽到聲音耶，再唸一次看看</p>
        </template>
      </div>

      <!-- 主操作按鈕 -->
      <div class="actions">
        <button
          v-if="phase === 'ready' || phase === 'retry'"
          class="action-btn primary"
          :disabled="!speech.isSupported.value"
          @click="handleListen"
        >
          🎤 念給我聽
        </button>
        <button
          v-else-if="phase === 'success'"
          class="action-btn primary"
          @click="nextWord"
        >
          下一個 →
        </button>
        <button
          v-else-if="phase === 'listening'"
          class="action-btn listening"
          @click="handleListen"
        >
          {{ speech.isStarting.value ? '準備中...' : '聆聽中... 點擊取消' }}
        </button>
      </div>

      <p v-if="speech.error.value" class="error">{{ speech.error.value }}</p>
      <p v-if="!speech.isSupported.value" class="error">
        此瀏覽器不支援語音辨識，請改用 Chrome 或 Edge
      </p>
    </main>

    <main v-else class="empty">
      <div class="empty-emoji">🎉</div>
      <p>恭喜！這批單字都學完了</p>
      <NuxtLink to="/" class="action-btn primary">回到主畫面</NuxtLink>
    </main>

    <!-- 升級通知 -->
    <Teleport to="body">
      <div v-if="levelUpInfo" class="levelup-mask" @click.self="closeLevelUp">
        <div class="levelup-card">
          <div class="levelup-banner">🎊 升 級 啦 🎊</div>
          <div class="levelup-num">Lv.{{ levelUpInfo.level }}</div>
          <div class="levelup-title">{{ levelUpInfo.title }}</div>
          <button class="levelup-btn" @click="closeLevelUp">太棒了！</button>
        </div>
      </div>
    </Teleport>

    <!-- 精靈解鎖通知 -->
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
          <div class="unlock-tags">
            <span class="elem-tag">{{ elementNames[unlockEvent.pet.element] }}屬</span>
            <span class="cat-tag">{{ categoryNames[unlockEvent.pet.category] }}系列</span>
          </div>
          <p class="unlock-story">{{ unlockEvent.pet.story }}</p>
          <button class="unlock-btn" @click="closeUnlock">繼續學單字</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.learn {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  max-width: 480px;
  margin: 0 auto;
}

.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
}

.back {
  font-size: 1.8rem;
  text-decoration: none;
  color: var(--color-text);
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: white;
  box-shadow: var(--shadow-soft);
}

.bar-stars {
  background: white;
  padding: 0.5rem 1rem;
  border-radius: 999px;
  font-weight: 600;
  box-shadow: var(--shadow-soft);
}

.card-area, .empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 1.5rem 2rem;
  gap: 1.5rem;
}

.word-card {
  width: 100%;
  background: white;
  border-radius: var(--radius-xl);
  padding: 2rem 1.5rem;
  text-align: center;
  box-shadow: var(--shadow-card);
  border: 2px solid var(--color-bg-soft);
}

.category {
  display: inline-block;
  background: var(--color-bg-soft);
  color: var(--color-primary);
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  font-size: 0.8rem;
  margin-bottom: 1rem;
}

.emoji {
  font-size: 5rem;
  margin: 0.5rem 0;
}

.word-en {
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: 0.02em;
  font-family: var(--font-en);
}

.word-zh {
  font-size: 1.2rem;
  color: var(--color-text-soft);
  margin-top: 0.5rem;
}

.hear-btn {
  margin-top: 1.25rem;
  padding: 0.6rem 1.25rem;
  background: var(--color-secondary);
  color: white;
  border-radius: 999px;
  font-size: 0.95rem;
  font-weight: 500;
}

.status {
  text-align: center;
  min-height: 80px;
}

.hint {
  font-size: 1.05rem;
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

.hint.retry-hint {
  color: #f57c00;
  font-weight: 600;
  animation: pulse 1.2s ease-in-out infinite;
}

.hint.success {
  color: var(--color-primary);
  font-size: 1.3rem;
  font-weight: 600;
}

.hint.retry {
  color: var(--color-accent);
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.stars-row {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.star {
  font-size: 2rem;
  filter: grayscale(1);
  opacity: 0.3;
  transition: all 0.3s;
}

.star.filled {
  filter: none;
  opacity: 1;
  animation: pop 0.4s ease;
}

@keyframes pop {
  0% { transform: scale(0); }
  60% { transform: scale(1.3); }
  100% { transform: scale(1); }
}

.actions {
  width: 100%;
}

.action-btn {
  width: 100%;
  padding: 1rem 1.5rem;
  border-radius: var(--radius-lg);
  font-size: 1.1rem;
  font-weight: 600;
  font-family: inherit;
  transition: transform 0.15s;
  text-decoration: none;
  display: inline-block;
  text-align: center;
}

.action-btn.primary {
  background: var(--color-primary);
  color: white;
  box-shadow: 0 6px 20px rgba(232, 180, 184, 0.4);
}

.action-btn.primary:not(:disabled):active {
  transform: scale(0.98);
}

.action-btn.listening {
  background: var(--color-text-soft);
  color: white;
  cursor: pointer;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error {
  color: #c66;
  font-size: 0.9rem;
  text-align: center;
  margin-top: 0.5rem;
}

.empty {
  justify-content: center;
  text-align: center;
}

.empty-emoji {
  font-size: 5rem;
}

/* 精靈解鎖通知 */
.unlock-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.55);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  z-index: 200;
  padding: 1.5rem;
  animation: fade-in 0.3s ease;
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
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
  color: var(--color-text);
  letter-spacing: 0.08em;
  margin-bottom: 0.5rem;
}

.unlock-emoji {
  font-size: 7rem;
  margin: 0.5rem 0;
  filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.18));
  animation: float 2.4s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.unlock-name {
  font-size: 1.7rem;
  font-weight: 700;
  color: var(--color-text);
  margin-top: 0.25rem;
}

.unlock-tags {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin: 0.85rem 0;
}

.elem-tag, .cat-tag {
  background: rgba(255, 255, 255, 0.85);
  padding: 0.3rem 0.85rem;
  border-radius: 999px;
  font-size: 0.85rem;
  color: var(--color-text);
}

.unlock-story {
  margin: 0.85rem 0 1.25rem;
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--color-text);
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
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.unlock-btn:active {
  transform: scale(0.98);
}

/* EXP 飄字 */
.exp-gain {
  margin-top: 0.6rem;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-gold);
  animation: exp-pop 0.6s ease;
}

@keyframes exp-pop {
  0% { transform: translateY(8px) scale(0.6); opacity: 0; }
  60% { transform: translateY(-4px) scale(1.15); opacity: 1; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}

/* 升級通知 */
.levelup-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.55);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  z-index: 250;
  padding: 1.5rem;
  animation: fade-in 0.3s ease;
}

.levelup-card {
  width: 100%;
  max-width: 360px;
  background: linear-gradient(135deg, #FFF4D6 0%, #F5D78B 100%);
  border-radius: var(--radius-xl);
  padding: 2.5rem 1.5rem 1.75rem;
  text-align: center;
  box-shadow: 0 24px 60px rgba(212, 175, 55, 0.4);
  animation: bounce-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.levelup-banner {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text);
  letter-spacing: 0.15em;
}

.levelup-num {
  font-size: 4rem;
  font-weight: 700;
  color: var(--color-gold);
  margin: 0.5rem 0;
  text-shadow: 0 4px 12px rgba(212, 175, 55, 0.4);
  font-family: var(--font-en);
}

.levelup-title {
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 1.5rem;
}

.levelup-btn {
  width: 100%;
  padding: 0.95rem 1.5rem;
  background: white;
  color: var(--color-gold);
  border-radius: var(--radius-lg);
  font-size: 1rem;
  font-weight: 600;
  font-family: inherit;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}
</style>
