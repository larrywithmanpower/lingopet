// 學習狀態 Store：當前 session 的進度
// 持久化交給 IndexedDB（useDb），這裡只放 reactive 狀態

import { defineStore } from 'pinia'
import { words as allWords } from '~/data/words'
import type { Word, WordCategory } from '~/data/words'
import {
  pets,
  mainPets,
  bonusPets,
  MAIN_THRESHOLDS,
  getMainPetByCategory,
  getBonusPetByCategory,
} from '~/data/pets'
import type { Pet } from '~/data/pets'
import { usePlayerStore } from '~/stores/player'

// 0=剪影, 1=幼體, 2=成長, 3=最終（主精靈用）
// 支線精靈也用 0/1（剪影 / 已解鎖最終態）
export type PetStage = 0 | 1 | 2 | 3

export interface PetUnlockEvent {
  pet: Pet
  fromStage: PetStage
  toStage: PetStage
}

export interface RecordResult {
  unlock: PetUnlockEvent | null
  expGained: number
  leveledUp: boolean
  newLevel?: number
  newTitle?: string
}

export const useLearningStore = defineStore('learning', () => {
  const totalStars = ref(0)
  const wordsLearned = ref<Set<string>>(new Set())
  const currentWord = ref<Word | null>(null)
  const sessionStartTime = ref<number>(Date.now())

  // 取得未學過的單字
  function pickNextWord(): Word | null {
    const remaining = allWords.filter(w => !wordsLearned.value.has(w.id))
    if (remaining.length === 0) return null
    const idx = Math.floor(Math.random() * remaining.length)
    return remaining[idx]
  }

  // 各類別已學會的字數
  const learnedByCategory = computed<Record<WordCategory, number>>(() => {
    const map: Record<string, number> = {}
    for (const w of allWords) {
      if (wordsLearned.value.has(w.id)) {
        map[w.category] = (map[w.category] || 0) + 1
      }
    }
    return map as Record<WordCategory, number>
  })

  // 計算某隻精靈目前的階段
  function getPetStage(pet: Pet): PetStage {
    const learned = learnedByCategory.value[pet.category] || 0
    if (pet.isBonus) {
      // 支線精靈：對應主精靈滿級（學會該類別全部）才解鎖
      const mainPet = getMainPetByCategory(pet.category)
      if (!mainPet) return 0
      const mainLearned = learnedByCategory.value[mainPet.category] || 0
      const mainMaxThreshold = MAIN_THRESHOLDS[3]
      return mainLearned >= mainMaxThreshold ? 1 : 0
    }
    // 主精靈：4 階段
    if (learned >= MAIN_THRESHOLDS[3]) return 3
    if (learned >= MAIN_THRESHOLDS[2]) return 2
    if (learned >= MAIN_THRESHOLDS[1]) return 1
    return 0
  }

  // 解鎖 / 進化進度（給未滿級的精靈顯示進度條）
  function getPetProgress(pet: Pet): { current: number; threshold: number; ratio: number } {
    const learned = learnedByCategory.value[pet.category] || 0
    if (pet.isBonus) {
      const mainMax = MAIN_THRESHOLDS[3]
      return {
        current: Math.min(learned, mainMax),
        threshold: mainMax,
        ratio: Math.min(learned / mainMax, 1),
      }
    }
    // 主精靈：依現階段抓下一個門檻
    const stage = getPetStage(pet)
    if (stage >= 3) return { current: learned, threshold: MAIN_THRESHOLDS[3], ratio: 1 }
    const nextThreshold = MAIN_THRESHOLDS[stage + 1]
    return {
      current: learned,
      threshold: nextThreshold,
      ratio: Math.min(learned / nextThreshold, 1),
    }
  }

  // 標記學會某個單字並加星 + 加 EXP，回傳結果（含解鎖事件、升級狀態）
  // 一次最多帶 1 個 unlock event：優先順序為「主精靈進化 > 支線精靈解鎖」
  async function recordSuccess(wordId: string, stars: number): Promise<RecordResult> {
    const player = usePlayerStore()
    const word = allWords.find(w => w.id === wordId)
    const mainPet = word ? getMainPetByCategory(word.category) : null
    const bonusPet = word ? getBonusPetByCategory(word.category) : null

    const beforeMainStage = mainPet ? getPetStage(mainPet) : 0
    const beforeBonusStage = bonusPet ? getPetStage(bonusPet) : 0
    const isNewWord = !wordsLearned.value.has(wordId)

    totalStars.value += stars
    wordsLearned.value.add(wordId)

    const db = useDb()
    if (db) {
      const existing = await db.wordProgress.get(wordId)
      await db.wordProgress.put({
        wordId,
        correctCount: (existing?.correctCount ?? 0) + 1,
        attemptCount: (existing?.attemptCount ?? 0) + 1,
        lastReviewedAt: Date.now(),
        starsEarned: (existing?.starsEarned ?? 0) + stars,
        pronounced: true,
      })
    }

    // 累計 EXP
    let expGained = stars * player.EXP_PER_STAR
    if (isNewWord) expGained += player.EXP_PER_NEW_WORD

    // 主精靈階段變化
    let unlock: PetUnlockEvent | null = null
    if (mainPet) {
      const afterMain = getPetStage(mainPet)
      if (afterMain > beforeMainStage) {
        if (db) {
          await db.pets.put({
            petId: mainPet.id,
            unlocked: true,
            level: afterMain,
            evolveStage: afterMain,
            acquiredAt: Date.now(),
          })
        }
        unlock = {
          pet: mainPet,
          fromStage: beforeMainStage,
          toStage: afterMain,
        }
        // EXP 加成：解鎖 50、每次進化 100
        if (afterMain === 1) expGained += player.EXP_PER_PET_UNLOCK
        if (afterMain >= 2) expGained += player.EXP_PER_PET_EVOLVE * (afterMain - beforeMainStage > 1 ? 2 : 1)
      }
    }

    // 支線精靈解鎖（若主精靈剛達最終形態，順帶解鎖支線）
    if (bonusPet) {
      const afterBonus = getPetStage(bonusPet)
      if (afterBonus > beforeBonusStage) {
        if (db) {
          await db.pets.put({
            petId: bonusPet.id,
            unlocked: true,
            level: afterBonus,
            evolveStage: afterBonus,
            acquiredAt: Date.now(),
          })
        }
        // 沒有主精靈進化事件時就用支線當作 unlock event；否則僅加 EXP
        if (!unlock) {
          unlock = {
            pet: bonusPet,
            fromStage: beforeBonusStage,
            toStage: afterBonus,
          }
        }
        expGained += player.EXP_PER_PET_UNLOCK
      }
    }

    const expResult = await player.addExp(expGained, isNewWord ? 'new_word' : 'star')

    return {
      unlock,
      expGained,
      leveledUp: expResult.leveledUp,
      newLevel: expResult.newLevel,
      newTitle: expResult.newTitle,
    }
  }

  // 從 DB 載入既有進度
  async function loadFromDb() {
    const db = useDb()
    if (!db) return
    const all = await db.wordProgress.toArray()
    let stars = 0
    for (const p of all) {
      if (p.pronounced) wordsLearned.value.add(p.wordId)
      stars += p.starsEarned
    }
    totalStars.value = stars
  }

  // 已解鎖的精靈數
  const unlockedPetCount = computed(() =>
    pets.filter(p => getPetStage(p) > 0).length,
  )

  return {
    totalStars,
    wordsLearned,
    currentWord,
    sessionStartTime,
    learnedByCategory,
    unlockedPetCount,
    pickNextWord,
    recordSuccess,
    loadFromDb,
    getPetStage,
    getPetProgress,
  }
})
