// IndexedDB 封裝：用 Dexie.js 管理本地存檔
// 存：學習進度、精靈契約狀態、每日紀錄

import Dexie, { type EntityTable } from 'dexie'

// 單字學習紀錄
export interface WordProgress {
  wordId: string
  correctCount: number      // 答對次數
  attemptCount: number      // 嘗試次數
  lastReviewedAt: number    // 最後複習時間
  starsEarned: number       // 累計星星數
  pronounced: boolean       // 是否成功發音過
}

// 精靈契約狀態
export interface PetState {
  petId: string
  unlocked: boolean
  level: number
  evolveStage: number       // 0/1/2 進化階段
  acquiredAt: number
}

// 每日學習紀錄
export interface DailyLog {
  date: string              // YYYY-MM-DD
  wordsLearned: number
  starsEarned: number
  durationSec: number
}

// 玩家個人檔案（單筆，id 永遠是 1）
export interface PlayerProfile {
  id: 1
  nickname: string
  avatarPetId: string | null   // 用哪一隻精靈當頭像（null = 用預設）
  totalExp: number
  createdAt: number
  lastSeenAt: number
}

// 章節進度
export interface StoryProgress {
  storyId: string
  completed: boolean
  currentSceneIdx: number      // 上次玩到第幾段
  startedAt: number
  completedAt?: number
}

class LingoPetDB extends Dexie {
  wordProgress!: EntityTable<WordProgress, 'wordId'>
  pets!: EntityTable<PetState, 'petId'>
  dailyLogs!: EntityTable<DailyLog, 'date'>
  player!: EntityTable<PlayerProfile, 'id'>
  stories!: EntityTable<StoryProgress, 'storyId'>

  constructor() {
    super('lingopet')
    this.version(1).stores({
      wordProgress: 'wordId, lastReviewedAt',
      pets: 'petId, unlocked',
      dailyLogs: 'date',
    })
    // 加入 player 表
    this.version(2).stores({
      wordProgress: 'wordId, lastReviewedAt',
      pets: 'petId, unlocked',
      dailyLogs: 'date',
      player: 'id',
    })
    // 加入 stories 表
    this.version(3).stores({
      wordProgress: 'wordId, lastReviewedAt',
      pets: 'petId, unlocked',
      dailyLogs: 'date',
      player: 'id',
      stories: 'storyId, completed',
    })
  }
}

let _db: LingoPetDB | null = null

// SSR 安全：只在 client 端初始化
export function useDb() {
  if (import.meta.server) {
    return null as unknown as LingoPetDB
  }
  if (!_db) {
    _db = new LingoPetDB()
  }
  return _db
}
