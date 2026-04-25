// 等級系統設定：累計 EXP → 等級 + 頭銜
// 經驗值來源：
// - 答對 1 顆星 = 1 EXP
// - 學會新單字 = 額外 5 EXP（recordSuccess 第一次成功時）
// - 解鎖精靈 = 50 EXP
// - 進化精靈 = 100 EXP

export interface LevelInfo {
  level: number
  title: string         // 頭銜
  expRequired: number   // 達到此等級需要的累計 EXP
}

// 設計原則：前 5 級易升（鼓勵新手），中後拉長
export const levelTable: LevelInfo[] = [
  { level: 1, title: '見習小學徒', expRequired: 0 },
  { level: 2, title: '小小探險家', expRequired: 10 },
  { level: 3, title: '勇敢探險家', expRequired: 25 },
  { level: 4, title: '單字蒐集家', expRequired: 45 },
  { level: 5, title: '單字探險家', expRequired: 70 },
  { level: 6, title: '精靈見習生', expRequired: 110 },
  { level: 7, title: '精靈見習生', expRequired: 160 },
  { level: 8, title: '小精靈夥伴', expRequired: 220 },
  { level: 9, title: '精靈夥伴', expRequired: 290 },
  { level: 10, title: '精靈馴養師', expRequired: 380 },
  { level: 12, title: '精靈馴養師', expRequired: 580 },
  { level: 15, title: '精靈守護者', expRequired: 900 },
  { level: 18, title: '精靈守護者', expRequired: 1300 },
  { level: 20, title: '精靈大師', expRequired: 1800 },
  { level: 25, title: '精靈大師', expRequired: 2800 },
  { level: 30, title: '傳說馴養師', expRequired: 4500 },
]

// EXP 計算規則
export const EXP_PER_STAR = 1
export const EXP_PER_NEW_WORD = 5
export const EXP_PER_PET_UNLOCK = 50
export const EXP_PER_PET_EVOLVE = 100

// 從累計 EXP 算出當前等級資訊
export interface PlayerLevel {
  level: number
  title: string
  currentExp: number
  expIntoLevel: number      // 進入當前等級後累積的 EXP
  expToNext: number         // 還差多少升下一級
  totalForCurrent: number   // 當前等級需要的 EXP
  totalForNext: number      // 下個等級需要的 EXP
  ratio: number             // 0–1，距離下一級的比例
  isMax: boolean
}

export function calcLevel(totalExp: number): PlayerLevel {
  // 找出最後一個 expRequired <= totalExp 的等級
  let currentIdx = 0
  for (let i = 0; i < levelTable.length; i++) {
    if (totalExp >= levelTable[i].expRequired) {
      currentIdx = i
    } else {
      break
    }
  }
  const current = levelTable[currentIdx]
  const next = levelTable[currentIdx + 1]
  const isMax = !next

  if (isMax) {
    return {
      level: current.level,
      title: current.title,
      currentExp: totalExp,
      expIntoLevel: totalExp - current.expRequired,
      expToNext: 0,
      totalForCurrent: current.expRequired,
      totalForNext: current.expRequired,
      ratio: 1,
      isMax: true,
    }
  }
  const span = next.expRequired - current.expRequired
  const into = totalExp - current.expRequired
  return {
    level: current.level,
    title: current.title,
    currentExp: totalExp,
    expIntoLevel: into,
    expToNext: next.expRequired - totalExp,
    totalForCurrent: current.expRequired,
    totalForNext: next.expRequired,
    ratio: into / span,
    isMax: false,
  }
}
