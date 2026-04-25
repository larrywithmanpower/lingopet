<script setup lang="ts">
// 精靈圖鑑：5 隻主精靈（4 階段）+ 5 隻支線精靈
import { useLearningStore } from '~/stores/learning'
import { mainPets, bonusPets, pets, elementNames } from '~/data/pets'
import { categoryNames } from '~/data/words'

const learning = useLearningStore()
const selectedPet = ref<typeof pets[number] | null>(null)

onMounted(async () => {
  await learning.loadFromDb()
})

function openPet(pet: typeof pets[number]) {
  selectedPet.value = pet
}
function closePet() {
  selectedPet.value = null
}

// 主精靈階段名稱
const stageNames = ['未遇見', '幼體', '成長', '最終形態']

// 取得 modal 標題提示文字
function getProgressText(pet: typeof pets[number]) {
  const stage = learning.getPetStage(pet)
  const progress = learning.getPetProgress(pet)
  if (pet.isBonus) {
    if (stage === 0) {
      return `讓主精靈成長到最終形態（再學會 ${progress.threshold - progress.current} 個${categoryNames[pet.category]}字）`
    }
    return null
  }
  // 主精靈
  if (stage >= 3) return null
  const remaining = progress.threshold - progress.current
  if (stage === 0) return `再學會 ${remaining} 個${categoryNames[pet.category]}字 → 遇見牠`
  if (stage === 1) return `再學會 ${remaining} 個${categoryNames[pet.category]}字 → 讓牠進化`
  return `再學會 ${remaining} 個${categoryNames[pet.category]}字 → 進化到最終形態`
}
</script>

<template>
  <div class="pets-page">
    <header class="bar">
      <NuxtLink to="/" class="back">←</NuxtLink>
      <h1 class="bar-title">精靈圖鑑</h1>
      <div class="bar-count">{{ learning.unlockedPetCount }} / {{ pets.length }}</div>
    </header>

    <!-- 主精靈區 -->
    <section class="section">
      <div class="section-title">
        <span class="section-emoji">🌸</span>
        <span>主精靈 · 養成系列</span>
      </div>
      <div class="grid">
        <div
          v-for="pet in mainPets"
          :key="pet.id"
          class="pet-card"
          :class="{ locked: learning.getPetStage(pet) === 0 }"
          :style="learning.getPetStage(pet) > 0 ? { background: pet.bgGradient } : {}"
          @click="openPet(pet)"
        >
          <div class="pet-emoji">{{ pet.emoji[learning.getPetStage(pet)] }}</div>
          <div class="pet-name">
            {{ learning.getPetStage(pet) > 0 ? pet.name : '？？？' }}
          </div>
          <div class="pet-meta">
            <span class="element-tag">{{ elementNames[pet.element] }}屬</span>
            <span class="stage-tag" :class="{
              max: learning.getPetStage(pet) === 3,
              mystery: learning.getPetStage(pet) === 0,
            }">
              {{ stageNames[learning.getPetStage(pet)] }}
            </span>
          </div>
          <div v-if="learning.getPetStage(pet) < 3" class="progress-wrap">
            <div class="progress">
              <div class="progress-bar" :style="{ width: `${learning.getPetProgress(pet).ratio * 100}%` }" />
            </div>
            <div class="progress-text">
              {{ learning.getPetProgress(pet).current }} / {{ learning.getPetProgress(pet).threshold }} 字
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 支線精靈區 -->
    <section class="section">
      <div class="section-title">
        <span class="section-emoji">🌟</span>
        <span>支線精靈 · 全進化獎勵</span>
      </div>
      <div class="grid">
        <div
          v-for="pet in bonusPets"
          :key="pet.id"
          class="pet-card"
          :class="{ locked: learning.getPetStage(pet) === 0 }"
          :style="learning.getPetStage(pet) > 0 ? { background: pet.bgGradient } : {}"
          @click="openPet(pet)"
        >
          <div class="pet-emoji">{{ pet.emoji[learning.getPetStage(pet)] }}</div>
          <div class="pet-name">
            {{ learning.getPetStage(pet) > 0 ? pet.name : '？？？' }}
          </div>
          <div class="pet-meta">
            <span class="element-tag">{{ elementNames[pet.element] }}屬</span>
            <span class="stage-tag" :class="{
              max: learning.getPetStage(pet) === 1,
              mystery: learning.getPetStage(pet) === 0,
            }">
              {{ learning.getPetStage(pet) === 1 ? '已收服' : '未現身' }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 詳情 modal -->
    <Teleport to="body">
      <div v-if="selectedPet" class="modal-mask" @click.self="closePet">
        <div
          class="modal"
          :style="learning.getPetStage(selectedPet) > 0 ? { background: selectedPet.bgGradient } : {}"
        >
          <button class="modal-close" @click="closePet">✕</button>
          <div class="modal-emoji">
            {{ selectedPet.emoji[learning.getPetStage(selectedPet)] }}
          </div>
          <h2 class="modal-name">
            {{ learning.getPetStage(selectedPet) > 0 ? selectedPet.name : '神秘的身影' }}
          </h2>
          <div class="modal-tags">
            <span class="element-tag big">{{ elementNames[selectedPet.element] }}屬</span>
            <span class="cat-tag">{{ categoryNames[selectedPet.category] }}系列</span>
            <span v-if="selectedPet.isBonus" class="bonus-tag">支線</span>
          </div>
          <p class="modal-story">
            {{ learning.getPetStage(selectedPet) > 0 ? selectedPet.story : selectedPet.hint }}
          </p>
          <div
            v-if="getProgressText(selectedPet)"
            class="modal-progress"
          >
            <div class="progress big">
              <div class="progress-bar" :style="{ width: `${learning.getPetProgress(selectedPet).ratio * 100}%` }" />
            </div>
            <p class="progress-hint">{{ getProgressText(selectedPet) }}</p>
          </div>
          <p v-else class="modal-finished">
            {{ selectedPet.isBonus ? '✨ 已收服 ✨' : '✨ 完全進化 ✨' }}
          </p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.pets-page {
  min-height: 100vh;
  max-width: 480px;
  margin: 0 auto;
  padding-bottom: 2rem;
}

.bar {
  display: flex;
  align-items: center;
  padding: 1rem 1.5rem;
  gap: 1rem;
}

.back {
  font-size: 1.6rem;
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

.bar-title {
  flex: 1;
  text-align: center;
  font-size: 1.3rem;
  color: var(--color-primary);
  font-weight: 600;
}

.bar-count {
  background: white;
  padding: 0.5rem 0.85rem;
  border-radius: 999px;
  font-weight: 600;
  font-size: 0.9rem;
  box-shadow: var(--shadow-soft);
  color: var(--color-primary);
}

.section {
  margin-bottom: 1rem;
  padding: 0 1.5rem;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
  color: var(--color-text-soft);
  font-weight: 500;
  margin: 0.5rem 0 0.6rem;
  letter-spacing: 0.05em;
}

.section-emoji {
  font-size: 1rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.85rem;
}

.pet-card {
  background: white;
  border-radius: var(--radius-lg);
  padding: 1.25rem 0.75rem 1rem;
  text-align: center;
  box-shadow: var(--shadow-soft);
  cursor: pointer;
  transition: transform 0.18s, box-shadow 0.18s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  border: 2px solid transparent;
}

.pet-card:active {
  transform: scale(0.97);
}

.pet-card.locked {
  filter: grayscale(0.6);
  opacity: 0.85;
}

.pet-emoji {
  font-size: 3.2rem;
  line-height: 1;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.08));
}

.pet-card.locked .pet-emoji {
  filter: grayscale(1) blur(0.4px);
}

.pet-name {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--color-text);
}

.pet-meta {
  display: flex;
  gap: 0.4rem;
  font-size: 0.7rem;
  flex-wrap: wrap;
  justify-content: center;
}

.element-tag, .stage-tag, .cat-tag, .bonus-tag {
  background: rgba(255, 255, 255, 0.7);
  color: var(--color-text-soft);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.stage-tag.max {
  background: var(--color-gold);
  color: white;
}

.stage-tag.mystery {
  background: rgba(74, 60, 60, 0.1);
}

.bonus-tag {
  background: var(--color-primary);
  color: white;
}

.progress-wrap {
  width: 100%;
  margin-top: 0.3rem;
}

.progress {
  width: 100%;
  height: 6px;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 999px;
  overflow: hidden;
  position: relative;
}

.progress.big {
  height: 10px;
  background: rgba(255, 255, 255, 0.55);
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, var(--color-primary), var(--color-accent));
  border-radius: 999px;
  transition: width 0.5s ease;
}

.progress-text {
  font-size: 0.7rem;
  color: var(--color-text-soft);
  margin-top: 0.3rem;
}

/* Modal */
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.5);
  display: grid;
  place-items: center;
  z-index: 100;
  padding: 1.5rem;
  backdrop-filter: blur(4px);
}

.modal {
  width: 100%;
  max-width: 380px;
  background: white;
  border-radius: var(--radius-xl);
  padding: 2rem 1.5rem 1.75rem;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
  position: relative;
  text-align: center;
  animation: pop-in 0.3s ease;
}

@keyframes pop-in {
  0% { transform: scale(0.85); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.modal-close {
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

.modal-emoji {
  font-size: 6rem;
  margin: 0.5rem 0;
  filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.12));
}

.modal-name {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--color-text);
}

.modal-tags {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin: 0.75rem 0;
  flex-wrap: wrap;
}

.element-tag.big, .cat-tag {
  font-size: 0.85rem;
  padding: 0.3rem 0.85rem;
  background: rgba(255, 255, 255, 0.8);
}

.bonus-tag {
  font-size: 0.85rem;
  padding: 0.3rem 0.85rem;
}

.modal-story {
  margin: 1rem 0;
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--color-text);
  white-space: pre-line;
}

.modal-progress {
  margin-top: 1rem;
}

.progress-hint {
  margin-top: 0.85rem;
  font-size: 0.9rem;
  color: var(--color-text);
}

.progress-hint strong {
  color: var(--color-primary);
  font-size: 1.1rem;
}

.modal-finished {
  margin-top: 0.5rem;
  font-size: 1rem;
  color: var(--color-gold);
  font-weight: 600;
}
</style>
