// 主線故事系統：10 章規劃，目前實作 5 章對應 5 個單字類別
// 每章劇本用 JSON 形式，方便之後擴充與翻譯

import type { WordCategory } from './words'

export type SceneType = 'narration' | 'dialogue' | 'word_challenge' | 'ending'

export interface Scene {
  id: string
  type: SceneType
  // 角色（dialogue / word_challenge 用）
  speaker?: string
  speakerEmoji?: string
  // 內容
  text: string
  // 背景（emoji 或 gradient）
  bgEmoji?: string
  bgGradient?: string
  // word_challenge 專用
  wordId?: string
  successText?: string  // 答對後的話
}

export interface Story {
  id: string
  chapter: number          // 章節序號 1-10
  category: WordCategory   // 對應的單字類別
  title: string
  subtitle: string
  emoji: string
  description: string
  bgGradient: string
  unlockCondition: {
    // free: 無條件
    // prev_chapter: 需完成上一章
    // word_count: 該類別字數達到
    type: 'free' | 'prev_chapter' | 'word_count'
    value?: number
  }
  rewardExp: number
  scenes: Scene[]
  // 預估完成時間（分鐘）
  estimatedMinutes: number
}

// 第一章：動物森林
const chapter1: Story = {
  id: 'story_animal_forest',
  chapter: 1,
  category: 'animal',
  title: '動物森林',
  subtitle: '與小玉鹿的初遇',
  emoji: '🌳',
  description: '走進晨霧中的森林，遇見躲在草叢裡的小白鹿。\n認識動物朋友，找回牠們失散的同伴。',
  bgGradient: 'linear-gradient(135deg, #DCEFD8 0%, #B8D4B0 100%)',
  unlockCondition: { type: 'free' },
  rewardExp: 50,
  estimatedMinutes: 8,
  scenes: [
    {
      id: 's1',
      type: 'narration',
      text: '清晨的森林，霧氣還沒散去。\n你聽見遠方傳來窸窣的腳步聲...',
      bgEmoji: '🌫️🌳',
    },
    {
      id: 's2',
      type: 'dialogue',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '是誰？是新來的朋友嗎？\n我聽說你會說人類的語言喔！',
    },
    {
      id: 's3',
      type: 'dialogue',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '森林裡的動物們都被一陣大風吹散了，\n你能幫我把牠們找回來嗎？\n只要你叫得出牠們的名字，牠們就會聽見...',
    },
    {
      id: 's4',
      type: 'word_challenge',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '第一個是會喵喵叫的小傢伙，\n試試看叫牠：cat',
      wordId: 'w001',
      successText: '太棒了！小貓咪跑出來了 🐱',
    },
    {
      id: 's5',
      type: 'word_challenge',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '接下來是搖尾巴的好朋友，\n叫牠：dog',
      wordId: 'w002',
      successText: '汪汪！小狗來了 🐶',
    },
    {
      id: 's6',
      type: 'word_challenge',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '會在天空飛的呢？\n試試 bird',
      wordId: 'w003',
      successText: '小鳥從樹上飛下來了 🐦',
    },
    {
      id: 's7',
      type: 'word_challenge',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '游在水裡的呢？\n那是 fish',
      wordId: 'w004',
      successText: '小魚從河裡探出頭 🐠',
    },
    {
      id: 's8',
      type: 'word_challenge',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '蹦蹦跳跳的長耳朵呢？\n是 rabbit',
      wordId: 'w005',
      successText: '兔子從草叢裡跳出來 🐰',
    },
    {
      id: 's9',
      type: 'word_challenge',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '最後一隻是黑白相間，愛吃竹子的好朋友，\n叫牠：panda',
      wordId: 'w006',
      successText: '熊貓抱著竹子出現了 🐼',
    },
    {
      id: 's10',
      type: 'dialogue',
      speaker: '小玉鹿',
      speakerEmoji: '🦌',
      text: '謝謝你！動物朋友們都回來了。\n你是真正的森林之友。',
    },
    {
      id: 's11',
      type: 'ending',
      text: '🎉 完成第一章「動物森林」\n獎勵：50 EXP + 木靈印記',
      bgEmoji: '🌟',
    },
  ],
}

// 第二章：蛋糕廚房
const chapter2: Story = {
  id: 'story_food_kitchen',
  chapter: 2,
  category: 'food',
  title: '蛋糕廚房',
  subtitle: '小炎龍的美味挑戰',
  emoji: '🍰',
  description: '小炎龍的廚房有點亂，幫牠把食材歸位。\n念對食物的名字，廚房就會香噴噴的。',
  bgGradient: 'linear-gradient(135deg, #FFE0D5 0%, #FFB89A 100%)',
  unlockCondition: { type: 'prev_chapter' },
  rewardExp: 50,
  estimatedMinutes: 8,
  scenes: [
    {
      id: 's1',
      type: 'narration',
      text: '一陣香味從遠方飄來...\n你跟著香味來到一座小廚房。',
      bgEmoji: '🍳✨',
    },
    {
      id: 's2',
      type: 'dialogue',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '哇！是新朋友！\n剛剛我打翻食材了，正在頭痛呢...',
    },
    {
      id: 's3',
      type: 'dialogue',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '幫我把食物的名字念出來，\n它們就會自己飛回正確的位置！',
    },
    {
      id: 's4',
      type: 'word_challenge',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '紅色圓圓的，咬一口會嘎吱響，\n是 apple',
      wordId: 'w007',
      successText: '蘋果跳回果籃 🍎',
    },
    {
      id: 's5',
      type: 'word_challenge',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '黃色彎彎的水果，\n叫 banana',
      wordId: 'w008',
      successText: '香蕉滑回去了 🍌',
    },
    {
      id: 's6',
      type: 'word_challenge',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '剛烤好的麵團，\n叫 bread',
      wordId: 'w009',
      successText: '麵包香噴噴地出爐 🍞',
    },
    {
      id: 's7',
      type: 'word_challenge',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '白色香香的飲料，\n叫 milk',
      wordId: 'w010',
      successText: '牛奶倒進杯子裡 🥛',
    },
    {
      id: 's8',
      type: 'word_challenge',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '一粒一粒的主食，\n叫 rice',
      wordId: 'w011',
      successText: '米飯堆成一座小山 🍚',
    },
    {
      id: 's9',
      type: 'word_challenge',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '生日的時候會出現，甜甜的禮物，\n叫 cake',
      wordId: 'w012',
      successText: '蛋糕亮出來了 🍰',
    },
    {
      id: 's10',
      type: 'dialogue',
      speaker: '小炎龍',
      speakerEmoji: '🐲',
      text: '你超會的！廚房又變整齊了。\n下次烤蛋糕的時候，再叫你來吃喔！',
    },
    {
      id: 's11',
      type: 'ending',
      text: '🎉 完成第二章「蛋糕廚房」\n獎勵：50 EXP + 火焰印記',
      bgEmoji: '🔥',
    },
  ],
}

// 第三章：彩色花園
const chapter3: Story = {
  id: 'story_color_garden',
  chapter: 3,
  category: 'color',
  title: '彩色花園',
  subtitle: '彩光蝶的色彩魔法',
  emoji: '🌈',
  description: '彩光蝶的花園失去了顏色。\n念出色彩的名字，把繽紛找回來。',
  bgGradient: 'linear-gradient(135deg, #FCE4EC 0%, #E8B4D8 100%)',
  unlockCondition: { type: 'prev_chapter' },
  rewardExp: 50,
  estimatedMinutes: 8,
  scenes: [
    {
      id: 's1',
      type: 'narration',
      text: '你來到一座花園，但所有花草都是灰色的...\n一隻發光的蝴蝶飛過來。',
      bgEmoji: '🦋✨',
    },
    {
      id: 's2',
      type: 'dialogue',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '我的花園被偷走了所有顏色...\n你能用聲音把顏色喊回來嗎？',
    },
    {
      id: 's3',
      type: 'word_challenge',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '蘋果和草莓的顏色，\n叫 red',
      wordId: 'w013',
      successText: '一朵紅花綻放了 🌹',
    },
    {
      id: 's4',
      type: 'word_challenge',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '天空和海的顏色，\n叫 blue',
      wordId: 'w014',
      successText: '池塘變成藍色 💙',
    },
    {
      id: 's5',
      type: 'word_challenge',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '葉子和草地的顏色，\n叫 green',
      wordId: 'w015',
      successText: '草地翠綠了起來 🌿',
    },
    {
      id: 's6',
      type: 'word_challenge',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '太陽和香蕉的顏色，\n叫 yellow',
      wordId: 'w016',
      successText: '太陽亮起來了 ☀️',
    },
    {
      id: 's7',
      type: 'word_challenge',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '櫻花和草莓奶油的顏色，\n叫 pink',
      wordId: 'w017',
      successText: '櫻花飄了下來 🌸',
    },
    {
      id: 's8',
      type: 'word_challenge',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '雪和雲的顏色，\n叫 white',
      wordId: 'w018',
      successText: '白雲飄上天空 ☁️',
    },
    {
      id: 's9',
      type: 'dialogue',
      speaker: '彩光蝶',
      speakerEmoji: '🦋',
      text: '太美了！花園又活過來了。\n以後你看到任何顏色，都會想起這裡的。',
    },
    {
      id: 's10',
      type: 'ending',
      text: '🎉 完成第三章「彩色花園」\n獎勵：50 EXP + 光彩印記',
      bgEmoji: '🌈',
    },
  ],
}

// 第四章：家的溫度
const chapter4: Story = {
  id: 'story_family_home',
  chapter: 4,
  category: 'family',
  title: '家的溫度',
  subtitle: '玉兔月精的月光家書',
  emoji: '🏠',
  description: '玉兔月精想把月光信送回每個家人手裡。\n念出家人的稱呼，信就會找到對的人。',
  bgGradient: 'linear-gradient(135deg, #E8E4F8 0%, #C0BCE8 100%)',
  unlockCondition: { type: 'prev_chapter' },
  rewardExp: 50,
  estimatedMinutes: 7,
  scenes: [
    {
      id: 's1',
      type: 'narration',
      text: '夜晚，月光下你看見一隻玉兔捧著一疊信...',
      bgEmoji: '🌙✉️',
    },
    {
      id: 's2',
      type: 'dialogue',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '這些是想念家人的月光信。\n念出家人的英文名字，信就會飛到他們手裡。',
    },
    {
      id: 's3',
      type: 'word_challenge',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '最常擁抱你的人是？\n叫 mom',
      wordId: 'w019',
      successText: '媽媽收到信了 💌',
    },
    {
      id: 's4',
      type: 'word_challenge',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '陪你玩的高高的人是？\n叫 dad',
      wordId: 'w020',
      successText: '爸爸笑著看信 💌',
    },
    {
      id: 's5',
      type: 'word_challenge',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '一起長大的女孩是？\n叫 sister',
      wordId: 'w021',
      successText: '姊妹打開信了 💌',
    },
    {
      id: 's6',
      type: 'word_challenge',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '一起長大的男孩是？\n叫 brother',
      wordId: 'w022',
      successText: '兄弟笑得合不攏嘴 💌',
    },
    {
      id: 's7',
      type: 'word_challenge',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '剛來到世界的小寶貝，\n叫 baby',
      wordId: 'w023',
      successText: '小寶寶咯咯笑 👶',
    },
    {
      id: 's8',
      type: 'word_challenge',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '所有人合在一起就是，\n叫 family',
      wordId: 'w024',
      successText: '一家人圍成一圈 👨‍👩‍👧',
    },
    {
      id: 's9',
      type: 'dialogue',
      speaker: '玉兔月精',
      speakerEmoji: '🐇',
      text: '謝謝你。\n月光把愛送到每個人的手裡了。',
    },
    {
      id: 's10',
      type: 'ending',
      text: '🎉 完成第四章「家的溫度」\n獎勵：50 EXP + 水之印記',
      bgEmoji: '💧',
    },
  ],
}

// 第五章：自然之歌
const chapter5: Story = {
  id: 'story_nature_song',
  chapter: 5,
  category: 'nature',
  title: '自然之歌',
  subtitle: '山靈狐的萬物吟唱',
  emoji: '🍃',
  description: '山靈狐邀你一起唱出大自然的萬物，\n讓沉睡的大地醒過來。',
  bgGradient: 'linear-gradient(135deg, #FFF4D6 0%, #F5D78B 100%)',
  unlockCondition: { type: 'prev_chapter' },
  rewardExp: 50,
  estimatedMinutes: 7,
  scenes: [
    {
      id: 's1',
      type: 'narration',
      text: '山林深處，一隻九尾小狐在岩石上等你。\n牠說，你的聲音可以喚醒大地。',
      bgEmoji: '🌄🦊',
    },
    {
      id: 's2',
      type: 'dialogue',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '一起唱出大自然吧。\n我幫你伴奏。',
    },
    {
      id: 's3',
      type: 'word_challenge',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '白天的火球，\n叫 sun',
      wordId: 'w025',
      successText: '太陽從山頭升起 ☀️',
    },
    {
      id: 's4',
      type: 'word_challenge',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '夜晚的銀盤，\n叫 moon',
      wordId: 'w026',
      successText: '月亮浮上夜空 🌙',
    },
    {
      id: 's5',
      type: 'word_challenge',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '夜空中閃閃發光的，\n叫 star',
      wordId: 'w027',
      successText: '星星灑滿天空 ⭐',
    },
    {
      id: 's6',
      type: 'word_challenge',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '高大的綠色生物，\n叫 tree',
      wordId: 'w028',
      successText: '一棵大樹拔地而起 🌳',
    },
    {
      id: 's7',
      type: 'word_challenge',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '會綻放的美麗東西，\n叫 flower',
      wordId: 'w029',
      successText: '滿地盛開的花朵 🌺',
    },
    {
      id: 's8',
      type: 'word_challenge',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '透明的、會流動的，\n叫 water',
      wordId: 'w030',
      successText: '小溪潺潺流過 💧',
    },
    {
      id: 's9',
      type: 'dialogue',
      speaker: '山靈狐',
      speakerEmoji: '🦊',
      text: '你聽見了嗎？這就是大自然的歌。\n你已經學會聽懂萬物的名字了。',
    },
    {
      id: 's10',
      type: 'ending',
      text: '🎉 完成第五章「自然之歌」\n獎勵：50 EXP + 風之印記',
      bgEmoji: '🍃',
    },
  ],
}

export const stories: Story[] = [chapter1, chapter2, chapter3, chapter4, chapter5]

export function getStory(id: string): Story | undefined {
  return stories.find(s => s.id === id)
}
