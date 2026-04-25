// 第一批單字：30 個幼兒園 + 小一基礎詞
// 之後改用 Excel/Sheet 管理 + 腳本生成

export interface Word {
  id: string
  en: string           // 英文
  zh: string           // 中文翻譯
  category: WordCategory
  example?: string     // 例句
  exampleZh?: string   // 例句中譯
}

export type WordCategory = 'animal' | 'food' | 'color' | 'family' | 'nature'

export const words: Word[] = [
  // 動物（6）
  { id: 'w001', en: 'cat', zh: '貓', category: 'animal', example: 'The cat is cute.', exampleZh: '貓咪很可愛' },
  { id: 'w002', en: 'dog', zh: '狗', category: 'animal', example: 'I have a dog.', exampleZh: '我有一隻狗' },
  { id: 'w003', en: 'bird', zh: '鳥', category: 'animal', example: 'The bird can fly.', exampleZh: '小鳥會飛' },
  { id: 'w004', en: 'fish', zh: '魚', category: 'animal', example: 'Fish live in water.', exampleZh: '魚住在水裡' },
  { id: 'w005', en: 'rabbit', zh: '兔子', category: 'animal', example: 'The rabbit is white.', exampleZh: '兔子是白色的' },
  { id: 'w006', en: 'panda', zh: '熊貓', category: 'animal', example: 'Panda eats bamboo.', exampleZh: '熊貓吃竹子' },

  // 食物（6）
  { id: 'w007', en: 'apple', zh: '蘋果', category: 'food', example: 'I like apples.', exampleZh: '我喜歡蘋果' },
  { id: 'w008', en: 'banana', zh: '香蕉', category: 'food', example: 'Bananas are yellow.', exampleZh: '香蕉是黃色的' },
  { id: 'w009', en: 'bread', zh: '麵包', category: 'food', example: 'I eat bread.', exampleZh: '我吃麵包' },
  { id: 'w010', en: 'milk', zh: '牛奶', category: 'food', example: 'I drink milk.', exampleZh: '我喝牛奶' },
  { id: 'w011', en: 'rice', zh: '米飯', category: 'food', example: 'Rice is white.', exampleZh: '米飯是白的' },
  { id: 'w012', en: 'cake', zh: '蛋糕', category: 'food', example: 'Happy birthday cake.', exampleZh: '生日快樂蛋糕' },

  // 顏色（6）
  { id: 'w013', en: 'red', zh: '紅色', category: 'color', example: 'The apple is red.', exampleZh: '蘋果是紅色' },
  { id: 'w014', en: 'blue', zh: '藍色', category: 'color', example: 'The sky is blue.', exampleZh: '天空是藍色' },
  { id: 'w015', en: 'green', zh: '綠色', category: 'color', example: 'Grass is green.', exampleZh: '草是綠色' },
  { id: 'w016', en: 'yellow', zh: '黃色', category: 'color', example: 'The sun is yellow.', exampleZh: '太陽是黃色' },
  { id: 'w017', en: 'pink', zh: '粉紅色', category: 'color', example: 'Pink flower.', exampleZh: '粉紅色的花' },
  { id: 'w018', en: 'white', zh: '白色', category: 'color', example: 'Snow is white.', exampleZh: '雪是白色' },

  // 家人（6）
  { id: 'w019', en: 'mom', zh: '媽媽', category: 'family', example: 'I love mom.', exampleZh: '我愛媽媽' },
  { id: 'w020', en: 'dad', zh: '爸爸', category: 'family', example: 'I love dad.', exampleZh: '我愛爸爸' },
  { id: 'w021', en: 'sister', zh: '姊妹', category: 'family', example: 'My sister is kind.', exampleZh: '我姊妹很善良' },
  { id: 'w022', en: 'brother', zh: '兄弟', category: 'family', example: 'My brother is tall.', exampleZh: '我兄弟很高' },
  { id: 'w023', en: 'baby', zh: '嬰兒', category: 'family', example: 'The baby is sleeping.', exampleZh: '嬰兒在睡覺' },
  { id: 'w024', en: 'family', zh: '家庭', category: 'family', example: 'I love my family.', exampleZh: '我愛我的家' },

  // 自然（6）
  { id: 'w025', en: 'sun', zh: '太陽', category: 'nature', example: 'The sun is bright.', exampleZh: '太陽很亮' },
  { id: 'w026', en: 'moon', zh: '月亮', category: 'nature', example: 'The moon is round.', exampleZh: '月亮是圓的' },
  { id: 'w027', en: 'star', zh: '星星', category: 'nature', example: 'Stars at night.', exampleZh: '夜晚的星星' },
  { id: 'w028', en: 'tree', zh: '樹', category: 'nature', example: 'Tall tree.', exampleZh: '高大的樹' },
  { id: 'w029', en: 'flower', zh: '花', category: 'nature', example: 'Pretty flower.', exampleZh: '漂亮的花' },
  { id: 'w030', en: 'water', zh: '水', category: 'nature', example: 'Drink water.', exampleZh: '喝水' },
]

export const categoryNames: Record<WordCategory, string> = {
  animal: '動物',
  food: '食物',
  color: '顏色',
  family: '家人',
  nature: '自然',
}
