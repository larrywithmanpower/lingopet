<script setup lang="ts">
// 第一次開啟時的歡迎導覽。看過後存到 localStorage 不再出現。
const STORAGE_KEY = 'lingopet_welcomed'
const visible = ref(false)
const step = ref(0)

const steps = [
  {
    emoji: '🧚',
    title: '歡迎來到 LingoPet',
    desc: '一個跟精靈一起學英文的小天地',
  },
  {
    emoji: '🌸',
    title: '聽發音、唸出來',
    desc: '聽精靈姊姊唸給你聽\n再對著麥克風唸出來',
  },
  {
    emoji: '⭐',
    title: '收集星星',
    desc: '念對單字會獲得星星\n念越多次就會越熟練',
  },
  {
    emoji: '🦌',
    title: '遇見精靈',
    desc: '每學會 3 個單字\n就會遇見一隻新精靈！',
  },
]

const current = computed(() => steps[step.value])
const isLast = computed(() => step.value === steps.length - 1)

onMounted(() => {
  const seen = localStorage.getItem(STORAGE_KEY)
  if (!seen) {
    visible.value = true
  }
})

function next() {
  if (isLast.value) {
    finish()
  } else {
    step.value++
  }
}

function finish() {
  localStorage.setItem(STORAGE_KEY, '1')
  visible.value = false
}

// 給外部呼叫：重新顯示導覽（之後加在「設定」裡）
function show() {
  step.value = 0
  visible.value = true
}

defineExpose({ show })
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="welcome-mask">
        <div class="welcome-card">
          <div class="welcome-emoji">{{ current.emoji }}</div>
          <h2 class="welcome-title">{{ current.title }}</h2>
          <p class="welcome-desc">{{ current.desc }}</p>

          <div class="dots">
            <span
              v-for="(_, i) in steps"
              :key="i"
              class="dot"
              :class="{ active: i === step }"
            />
          </div>

          <button class="welcome-btn" @click="next">
            {{ isLast ? '開始學習' : '下一個' }}
          </button>
          <button v-if="!isLast" class="skip-btn" @click="finish">
            跳過介紹
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.welcome-mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 60, 60, 0.5);
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  z-index: 300;
  padding: 1.5rem;
}

.welcome-card {
  width: 100%;
  max-width: 380px;
  background: linear-gradient(135deg, #FFFBF5 0%, #FCEFEF 100%);
  border-radius: var(--radius-xl);
  padding: 2.5rem 1.75rem 1.5rem;
  text-align: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.2);
  animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes pop {
  0% { transform: scale(0.8); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.welcome-emoji {
  font-size: 5rem;
  line-height: 1;
  margin-bottom: 1rem;
  animation: float 2.4s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.welcome-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-primary);
  margin-bottom: 0.6rem;
}

.welcome-desc {
  font-size: 1rem;
  line-height: 1.6;
  color: var(--color-text);
  white-space: pre-line;
  margin-bottom: 1.5rem;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(232, 180, 184, 0.3);
  transition: all 0.3s;
}

.dot.active {
  background: var(--color-primary);
  width: 24px;
  border-radius: 999px;
}

.welcome-btn {
  width: 100%;
  padding: 0.95rem 1.5rem;
  background: var(--color-primary);
  color: white;
  border-radius: var(--radius-lg);
  font-size: 1.05rem;
  font-weight: 600;
  font-family: inherit;
  box-shadow: 0 4px 16px rgba(232, 180, 184, 0.4);
}

.welcome-btn:active {
  transform: scale(0.98);
}

.skip-btn {
  margin-top: 0.75rem;
  width: 100%;
  padding: 0.5rem;
  font-size: 0.85rem;
  color: var(--color-text-soft);
  font-family: inherit;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
