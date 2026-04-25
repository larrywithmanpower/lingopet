// 玩家檔案 Store：暱稱 + 等級 + 經驗值
// 跟 learning store 配合：學單字、解鎖精靈時透過此 store 加 EXP

import { defineStore } from 'pinia'
import { calcLevel, EXP_PER_STAR, EXP_PER_NEW_WORD, EXP_PER_PET_UNLOCK, EXP_PER_PET_EVOLVE } from '~/data/levels'
import type { PlayerLevel } from '~/data/levels'
import { words as allWords } from '~/data/words'
import { mainPets, bonusPets, MAIN_THRESHOLDS } from '~/data/pets'

export interface ExpGain {
  amount: number
  source: 'star' | 'new_word' | 'pet_unlock' | 'pet_evolve'
  leveledUp: boolean
  newLevel?: number
  newTitle?: string
}

export const usePlayerStore = defineStore('player', () => {
  const nickname = ref<string>('')
  const avatarPetId = ref<string | null>(null)
  const totalExp = ref(0)
  const isLoaded = ref(false)
  const isReady = ref(false)         // 是否完成首次設定（暱稱）

  // 等級資訊（reactive computed）
  const levelInfo = computed<PlayerLevel>(() => calcLevel(totalExp.value))

  // 從 DB 載入個人檔案
  async function loadFromDb() {
    const db = useDb()
    if (!db) return
    const profile = await db.player.get(1)
    if (profile) {
      nickname.value = profile.nickname
      avatarPetId.value = profile.avatarPetId
      totalExp.value = profile.totalExp
      isReady.value = !!profile.nickname
      // 更新最後登入時間
      await db.player.put({
        ...profile,
        lastSeenAt: Date.now(),
      })
    }
    isLoaded.value = true
  }

  // 第一次建立檔案：根據既有 wordProgress + pets 回算初始 EXP
  async function createProfile(name: string, avatar: string | null = null) {
    nickname.value = name
    avatarPetId.value = avatar

    let backfillExp = 0
    const db = useDb()
    if (db) {
      const allProgress = await db.wordProgress.toArray()
      const learnedIds = new Set(allProgress.filter(p => p.pronounced).map(p => p.wordId))

      // 每顆星星 + 每學會一個字
      for (const p of allProgress) {
        backfillExp += p.starsEarned * EXP_PER_STAR
        if (p.pronounced) backfillExp += EXP_PER_NEW_WORD
      }

      // 從 wordProgress 推導每隻精靈的階段（不依賴 pets 表）
      const byCategory: Record<string, number> = {}
      for (const w of allWords) {
        if (learnedIds.has(w.id)) {
          byCategory[w.category] = (byCategory[w.category] || 0) + 1
        }
      }
      // 主精靈：每解鎖一階給 50 EXP，每進化一階給 100 EXP
      for (const pet of mainPets) {
        const learned = byCategory[pet.category] || 0
        if (learned >= MAIN_THRESHOLDS[1]) backfillExp += EXP_PER_PET_UNLOCK
        if (learned >= MAIN_THRESHOLDS[2]) backfillExp += EXP_PER_PET_EVOLVE
        if (learned >= MAIN_THRESHOLDS[3]) backfillExp += EXP_PER_PET_EVOLVE
      }
      // 支線精靈：對應主精靈滿級才解鎖，給 50 EXP
      for (const bonus of bonusPets) {
        const learned = byCategory[bonus.category] || 0
        if (learned >= MAIN_THRESHOLDS[3]) backfillExp += EXP_PER_PET_UNLOCK
      }
    }

    totalExp.value = backfillExp
    isReady.value = true
    if (db) {
      await db.player.put({
        id: 1,
        nickname: name,
        avatarPetId: avatar,
        totalExp: backfillExp,
        createdAt: Date.now(),
        lastSeenAt: Date.now(),
      })
    }
  }

  async function updateProfile(updates: { nickname?: string; avatarPetId?: string | null }) {
    if (updates.nickname !== undefined) nickname.value = updates.nickname
    if (updates.avatarPetId !== undefined) avatarPetId.value = updates.avatarPetId
    const db = useDb()
    if (db) {
      const existing = await db.player.get(1)
      if (existing) {
        await db.player.put({
          ...existing,
          nickname: nickname.value,
          avatarPetId: avatarPetId.value,
          lastSeenAt: Date.now(),
        })
      }
    }
  }

  // 加 EXP，回傳是否升級
  async function addExp(amount: number, source: ExpGain['source']): Promise<ExpGain> {
    const oldLevel = calcLevel(totalExp.value).level
    totalExp.value += amount
    const newLevelInfo = calcLevel(totalExp.value)
    const leveledUp = newLevelInfo.level > oldLevel

    const db = useDb()
    if (db) {
      const existing = await db.player.get(1)
      if (existing) {
        await db.player.put({
          ...existing,
          totalExp: totalExp.value,
          lastSeenAt: Date.now(),
        })
      }
    }

    return {
      amount,
      source,
      leveledUp,
      newLevel: leveledUp ? newLevelInfo.level : undefined,
      newTitle: leveledUp ? newLevelInfo.title : undefined,
    }
  }

  // 重新開始：清玩家檔案，可選擇是否同時清學習資料
  async function resetProfile(opts: { clearLearning: boolean }) {
    const db = useDb()
    if (db) {
      await db.player.clear()
      if (opts.clearLearning) {
        await db.wordProgress.clear()
        await db.pets.clear()
        await db.dailyLogs.clear()
      }
    }
    nickname.value = ''
    avatarPetId.value = null
    totalExp.value = 0
    isReady.value = false
  }

  return {
    nickname,
    avatarPetId,
    totalExp,
    isLoaded,
    isReady,
    levelInfo,
    loadFromDb,
    createProfile,
    updateProfile,
    resetProfile,
    addExp,
    // 常數方便 component 取用
    EXP_PER_STAR,
    EXP_PER_NEW_WORD,
    EXP_PER_PET_UNLOCK,
    EXP_PER_PET_EVOLVE,
  }
})
