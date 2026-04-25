<script setup lang="ts">
// 首頁：玩家檔案 + 主選單
import { useLearningStore } from '~/stores/learning'
import { usePlayerStore } from '~/stores/player'
import { useStoriesStore } from '~/stores/stories'
import { pets as allPets } from '~/data/pets'
import { stories } from '~/data/stories'

const learning = useLearningStore()
const player = usePlayerStore()
const storiesStore = useStoriesStore()

const avatarEmoji = computed(() => {
  if (!player.avatarPetId) return '🌸'
  const pet = allPets.find(p => p.id === player.avatarPetId)
  return pet ? pet.emoji[1] : '🌸'
})

const editOpen = ref(false)

onMounted(async () => {
  await Promise.all([
    learning.loadFromDb(),
    player.loadFromDb(),
    storiesStore.loadFromDb(),
  ])
})
</script>

<template>
  <div class="home">
    <header class="header">
      <div class="header-emblem">🧚</div>
      <h1 class="title">LingoPet</h1>
      <p class="subtitle">精靈學單字</p>
    </header>

    <!-- 玩家檔案卡 -->
    <section v-if="player.isReady" class="profile-card" @click="editOpen = true">
      <div class="profile-avatar">{{ avatarEmoji }}</div>
      <div class="profile-info">
        <div class="profile-row">
          <div class="profile-name">{{ player.nickname }}</div>
          <div class="profile-level">Lv.{{ player.levelInfo.level }}</div>
        </div>
        <div class="profile-title">{{ player.levelInfo.title }}</div>
        <div class="exp-bar">
          <div class="exp-fill" :style="{ width: `${player.levelInfo.ratio * 100}%` }" />
        </div>
        <div class="exp-text">
          <template v-if="player.levelInfo.isMax">已達最高等級 ✨</template>
          <template v-else>
            EXP {{ player.levelInfo.expIntoLevel }} / {{ player.levelInfo.totalForNext - player.levelInfo.totalForCurrent }}
          </template>
        </div>
      </div>
      <button class="profile-gear" @click.stop="editOpen = true" aria-label="玩家設定">⚙️</button>
    </section>

    <section class="stats-row">
      <div class="stat">
        <div class="stat-icon">⭐</div>
        <div class="stat-num">{{ learning.totalStars }}</div>
        <div class="stat-label">星星</div>
      </div>
      <div class="stat">
        <div class="stat-icon">📝</div>
        <div class="stat-num">{{ learning.wordsLearned.size }}</div>
        <div class="stat-label">單字</div>
      </div>
      <div class="stat">
        <div class="stat-icon">🦌</div>
        <div class="stat-num">{{ learning.unlockedPetCount }}</div>
        <div class="stat-label">精靈</div>
      </div>
    </section>

    <main class="menu">
      <NuxtLink to="/learn" class="menu-card primary">
        <div class="menu-icon">🌸</div>
        <div class="menu-text">
          <div class="menu-title">開始學單字</div>
          <div class="menu-desc">念出單字解鎖精靈</div>
        </div>
      </NuxtLink>

      <NuxtLink to="/stories" class="menu-card">
        <div class="menu-icon">📖</div>
        <div class="menu-text">
          <div class="menu-title">故事書</div>
          <div class="menu-desc">{{ storiesStore.completedCount }} / {{ stories.length }} 章已通關</div>
        </div>
      </NuxtLink>

      <NuxtLink to="/pets" class="menu-card">
        <div class="menu-icon">🦌</div>
        <div class="menu-text">
          <div class="menu-title">精靈圖鑑</div>
          <div class="menu-desc">{{ learning.unlockedPetCount }} / {{ allPets.length }} 已遇見</div>
        </div>
      </NuxtLink>
    </main>

    <footer class="footer">
      <p>給女兒的學習小天地 · v0.1</p>
    </footer>

    <WelcomeOverlay />
    <NicknameSetup />
    <ProfileEdit :open="editOpen" @close="editOpen = false" />
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
  padding: 2rem 1.5rem;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.header {
  text-align: center;
  padding: 1rem 0 0;
}

.header-emblem {
  font-size: 3rem;
  margin-bottom: 0.4rem;
}

.title {
  font-size: 2rem;
  font-weight: 600;
  color: var(--color-primary);
  letter-spacing: 0.05em;
}

.subtitle {
  font-size: 0.95rem;
  color: var(--color-text-soft);
  margin-top: 0.2rem;
}

/* 玩家檔案卡 */
.profile-card {
  background: linear-gradient(135deg, #FFFBF5 0%, #FCEFEF 100%);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  box-shadow: var(--shadow-card);
  border: 2px solid rgba(232, 180, 184, 0.3);
  position: relative;
  cursor: pointer;
  transition: transform 0.15s;
}

.profile-card:active {
  transform: scale(0.99);
}

.profile-gear {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  font-size: 1rem;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 50%;
  opacity: 0.6;
  transition: opacity 0.15s;
}

.profile-gear:active {
  opacity: 1;
}

.profile-avatar {
  font-size: 3rem;
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  background: white;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.profile-info {
  flex: 1;
  min-width: 0;
  padding-right: 1.5rem;
}

.profile-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.profile-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.profile-level {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-gold);
  font-family: var(--font-en);
  flex-shrink: 0;
}

.profile-title {
  font-size: 0.8rem;
  color: var(--color-text-soft);
  margin-bottom: 0.5rem;
}

.exp-bar {
  width: 100%;
  height: 8px;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 999px;
  overflow: hidden;
}

.exp-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-primary), var(--color-gold));
  border-radius: 999px;
  transition: width 0.6s ease;
}

.exp-text {
  font-size: 0.75rem;
  color: var(--color-text-soft);
  margin-top: 0.3rem;
  text-align: right;
}

/* 三欄統計 */
.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}

.stat {
  background: white;
  border-radius: var(--radius-md);
  padding: 0.85rem 0.5rem;
  text-align: center;
  box-shadow: var(--shadow-soft);
}

.stat-icon {
  font-size: 1.4rem;
  margin-bottom: 0.2rem;
}

.stat-num {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-primary);
  line-height: 1.1;
}

.stat-label {
  font-size: 0.75rem;
  color: var(--color-text-soft);
  margin-top: 0.15rem;
}

/* 主選單 */
.menu {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  flex: 1;
}

.menu-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.1rem 1.5rem;
  border-radius: var(--radius-lg);
  text-decoration: none;
  color: inherit;
  background: white;
  box-shadow: var(--shadow-soft);
  transition: transform 0.15s;
  text-align: left;
  width: 100%;
  font-family: inherit;
}

.menu-card:active {
  transform: scale(0.98);
}

.menu-card.primary {
  background: linear-gradient(135deg, #FCEFEF 0%, #F8E8E8 100%);
  border: 2px solid var(--color-primary);
}

.menu-icon {
  font-size: 2.2rem;
}

.menu-title {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--color-text);
}

.menu-desc {
  font-size: 0.82rem;
  color: var(--color-text-soft);
  margin-top: 0.2rem;
}

.footer {
  text-align: center;
  font-size: 0.75rem;
  color: var(--color-text-soft);
  padding: 0.5rem 0;
}
</style>
