// 精靈設定：5 隻主精靈（4 階段養成）+ 5 隻支線精靈（全進化獎勵）
// 主精靈解鎖：1 字 → 3 字 → 6 字（每類 6 字 = 全部）
// 支線精靈解鎖：對應主精靈達到第 3 階段（最終形態）

import type { WordCategory } from './words'

export type PetElement = 'wood' | 'fire' | 'light' | 'water' | 'wind'

export interface Pet {
  id: string
  category: WordCategory
  element: PetElement
  isBonus: boolean         // 是否為支線（獎勵）精靈
  name: string             // 精靈名（國風）
  // 主精靈：[剪影, 幼體, 成長, 最終] 共 4 個
  // 支線精靈：[剪影, 最終] 共 2 個
  emoji: string[]
  story: string            // 已解鎖時顯示的故事
  hint: string             // 未解鎖時的提示
  bgGradient: string       // 卡片漸層背景
}

// 主精靈解鎖門檻（從學會該類別字數判斷）
export const MAIN_THRESHOLDS = [0, 1, 3, 6] as const  // index 即 stage

// 主精靈 5 隻（4 階段養成）
export const mainPets: Pet[] = [
  {
    id: 'pet_deer',
    category: 'animal',
    element: 'wood',
    isBonus: false,
    name: '小玉鹿',
    emoji: ['🌫️', '🦌', '🌿', '🐉'],
    story: '森林深處的小白鹿，喜歡蹦蹦跳跳。\n隨著你認識更多動物，牠會變得越來越強，\n最後化為傳說中的木靈蒼龍鹿。',
    hint: '森林裡有個害羞的身影...\n認識動物就能見到牠！',
    bgGradient: 'linear-gradient(135deg, #DCEFD8 0%, #B8D4B0 100%)',
  },
  {
    id: 'pet_dragon',
    category: 'food',
    element: 'fire',
    isBonus: false,
    name: '小炎龍',
    emoji: ['🌫️', '🐲', '🔥', '🐉'],
    story: '剛孵化的小龍，嗅覺特別靈。\n你叫得出越多食物的名字，牠就吃得越好，\n最終會成長為赤焰天龍。',
    hint: '聞到香味就會出現的小傢伙...\n認識食物就能見到牠！',
    bgGradient: 'linear-gradient(135deg, #FFE0D5 0%, #FFB89A 100%)',
  },
  {
    id: 'pet_butterfly',
    category: 'color',
    element: 'light',
    isBonus: false,
    name: '彩光蝶',
    emoji: ['🌫️', '🦋', '✨', '🌈'],
    story: '會跟著你心情變色的小蝴蝶。\n認識越多顏色，牠的翅膀就越光彩，\n最後幻化為虹光仙。',
    hint: '一道彩色光影飛過...\n認識顏色就能見到牠！',
    bgGradient: 'linear-gradient(135deg, #FCE4EC 0%, #E8B4D8 100%)',
  },
  {
    id: 'pet_rabbit',
    category: 'family',
    element: 'water',
    isBonus: false,
    name: '玉兔月精',
    emoji: ['🌫️', '🐇', '🌙', '🌕'],
    story: '從月亮來的小玉兔，最珍惜家人。\n你叫得出越多家人的名字，牠就越開心，\n最終會升格為滿月之神。',
    hint: '月光下有兩隻長耳朵...\n認識家人的英文就能見到牠！',
    bgGradient: 'linear-gradient(135deg, #E8E4F8 0%, #C0BCE8 100%)',
  },
  {
    id: 'pet_fox',
    category: 'nature',
    element: 'wind',
    isBonus: false,
    name: '山靈狐',
    emoji: ['🌫️', '🦊', '🌸', '🍃'],
    story: '住在山林的九尾小狐。\n你說出越多大自然的萬物，牠的尾巴就會多一條，\n最後成為傳說的風行九尾。',
    hint: '山風裡飄著一縷影子...\n認識自然萬物就能見到牠！',
    bgGradient: 'linear-gradient(135deg, #FFF4D6 0%, #F5D78B 100%)',
  },
]

// 支線精靈 5 隻（獎勵性質：對應主精靈滿級才解鎖）
export const bonusPets: Pet[] = [
  {
    id: 'bonus_tiger',
    category: 'animal',
    element: 'wood',
    isBonus: true,
    name: '白虎仙',
    emoji: ['🌫️', '🐅'],
    story: '與小玉鹿同源的山林之友。\n當你完成所有動物單字時，牠才會現身。',
    hint: '森林深處傳來低吼...\n讓小玉鹿成長到最終形態才能見到。',
    bgGradient: 'linear-gradient(135deg, #E8DDC8 0%, #C9B89B 100%)',
  },
  {
    id: 'bonus_kitsune',
    category: 'food',
    element: 'fire',
    isBonus: true,
    name: '廚靈狸',
    emoji: ['🌫️', '🦝'],
    story: '能用火焰把食物變得最美味的廚靈。\n當你完成所有食物單字，牠就會出現。',
    hint: '香氣勾出來的影子...\n讓小炎龍成長到最終形態才能見到。',
    bgGradient: 'linear-gradient(135deg, #FFD8B8 0%, #E8A878 100%)',
  },
  {
    id: 'bonus_peacock',
    category: 'color',
    element: 'light',
    isBonus: true,
    name: '七彩孔雀',
    emoji: ['🌫️', '🦚'],
    story: '羽毛包含所有顏色的神鳥。\n當你完成所有顏色單字，牠才會展開七彩屏。',
    hint: '一道極光從天邊掠過...\n讓彩光蝶成長到最終形態才能見到。',
    bgGradient: 'linear-gradient(135deg, #E8D4FA 0%, #B89BE8 100%)',
  },
  {
    id: 'bonus_seamoon',
    category: 'family',
    element: 'water',
    isBonus: true,
    name: '海月仙',
    emoji: ['🌫️', '🌊'],
    story: '玉兔月精的姊妹，海洋的守護者。\n當你完成所有家人單字，牠才會浮上水面。',
    hint: '海浪深處的微光...\n讓玉兔月精成長到最終形態才能見到。',
    bgGradient: 'linear-gradient(135deg, #C8E0F8 0%, #88B4E0 100%)',
  },
  {
    id: 'bonus_eagle',
    category: 'nature',
    element: 'wind',
    isBonus: true,
    name: '山風鷹',
    emoji: ['🌫️', '🦅'],
    story: '盤旋在最高山頭的風之王。\n當你完成所有自然單字，牠才會降落到你身邊。',
    hint: '高空中的一個小點...\n讓山靈狐成長到最終形態才能見到。',
    bgGradient: 'linear-gradient(135deg, #F5E8D0 0%, #D4B888 100%)',
  },
]

// 全部精靈（圖鑑用）
export const pets: Pet[] = [...mainPets, ...bonusPets]

export const elementNames: Record<PetElement, string> = {
  wood: '木',
  fire: '火',
  light: '光',
  water: '水',
  wind: '風',
}

// 由類別找對應的主精靈
export function getMainPetByCategory(category: WordCategory): Pet | undefined {
  return mainPets.find(p => p.category === category)
}

// 由類別找對應的支線精靈
export function getBonusPetByCategory(category: WordCategory): Pet | undefined {
  return bonusPets.find(p => p.category === category)
}

// 兼容舊用法
export function getPetByCategory(category: WordCategory): Pet | undefined {
  return getMainPetByCategory(category)
}

// 舊常數：給 store backfill 用（向下相容）
export const UNLOCK_THRESHOLD = 1
export const EVOLVE_THRESHOLD = 3
