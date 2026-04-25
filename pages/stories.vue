<script setup lang="ts">
// 章節列表頁
import { stories } from '~/data/stories'
import { useStoriesStore } from '~/stores/stories'

const storiesStore = useStoriesStore()

onMounted(async () => {
  await storiesStore.loadFromDb()
})

function statusLabel(idx: number, st: ReturnType<typeof storiesStore.getStatus>) {
  if (st.completed) return { text: '已通關', cls: 'done' }
  if (!st.unlocked) return { text: '尚未解鎖', cls: 'locked' }
  if (st.currentSceneIdx > 0) return { text: '進行中', cls: 'progress' }
  return { text: '可挑戰', cls: 'available' }
}
</script>

<template>
  <div class="stories-page">
    <header class="bar">
      <NuxtLink to="/" class="back">←</NuxtLink>
      <h1 class="bar-title">故事書</h1>
      <div class="bar-count">{{ storiesStore.completedCount }} / {{ stories.length }}</div>
    </header>

    <main class="list">
      <NuxtLink
        v-for="(story, idx) in stories"
        :key="story.id"
        :to="storiesStore.getStatus(story).unlocked ? `/story/${story.id}` : ''"
        class="story-card"
        :class="{
          locked: !storiesStore.getStatus(story).unlocked,
          done: storiesStore.getStatus(story).completed,
        }"
        :style="storiesStore.getStatus(story).unlocked ? { background: story.bgGradient } : {}"
        @click.prevent="storiesStore.getStatus(story).unlocked && $router.push(`/story/${story.id}`)"
      >
        <div class="chapter-num">第 {{ story.chapter }} 章</div>
        <div class="story-emoji">{{ story.emoji }}</div>
        <div class="story-title">
          {{ storiesStore.getStatus(story).unlocked ? story.title : '？？？' }}
        </div>
        <div class="story-subtitle">
          {{ storiesStore.getStatus(story).unlocked ? story.subtitle : '完成上一章來解鎖' }}
        </div>
        <div v-if="storiesStore.getStatus(story).unlocked" class="story-desc">
          {{ story.description }}
        </div>
        <div class="story-foot">
          <span class="time-tag">⏱️ {{ story.estimatedMinutes }} 分鐘</span>
          <span class="status-tag" :class="statusLabel(idx, storiesStore.getStatus(story)).cls">
            {{ statusLabel(idx, storiesStore.getStatus(story)).text }}
          </span>
        </div>
        <!-- 進行中顯示進度條 -->
        <div
          v-if="storiesStore.getStatus(story).unlocked && !storiesStore.getStatus(story).completed && storiesStore.getStatus(story).currentSceneIdx > 0"
          class="progress-bar"
        >
          <div class="progress-fill" :style="{ width: `${storiesStore.getStatus(story).progressRatio * 100}%` }" />
        </div>
      </NuxtLink>
    </main>
  </div>
</template>

<style scoped>
.stories-page {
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

.list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0.5rem 1.5rem;
}

.story-card {
  display: block;
  background: white;
  border-radius: var(--radius-lg);
  padding: 1.5rem 1.25rem 1.25rem;
  box-shadow: var(--shadow-card);
  text-decoration: none;
  color: inherit;
  position: relative;
  transition: transform 0.18s;
  border: 2px solid transparent;
}

.story-card:not(.locked):active {
  transform: scale(0.98);
}

.story-card.locked {
  filter: grayscale(0.6);
  opacity: 0.7;
  cursor: not-allowed;
}

.story-card.done {
  border-color: var(--color-gold);
}

.chapter-num {
  font-size: 0.75rem;
  color: var(--color-text-soft);
  font-weight: 600;
  letter-spacing: 0.1em;
  margin-bottom: 0.4rem;
}

.story-emoji {
  font-size: 3rem;
  text-align: center;
  margin: 0.4rem 0;
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.08));
}

.story-card.locked .story-emoji {
  filter: grayscale(1) blur(0.5px);
}

.story-title {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-text);
  text-align: center;
}

.story-subtitle {
  font-size: 0.9rem;
  color: var(--color-text-soft);
  text-align: center;
  margin-top: 0.2rem;
}

.story-desc {
  font-size: 0.85rem;
  color: var(--color-text);
  line-height: 1.6;
  margin-top: 0.85rem;
  white-space: pre-line;
  background: rgba(255, 255, 255, 0.5);
  padding: 0.6rem 0.85rem;
  border-radius: var(--radius-md);
}

.story-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.85rem;
  gap: 0.5rem;
}

.time-tag {
  font-size: 0.8rem;
  color: var(--color-text-soft);
  background: rgba(255, 255, 255, 0.7);
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
}

.status-tag {
  font-size: 0.8rem;
  padding: 0.3rem 0.85rem;
  border-radius: 999px;
  font-weight: 500;
}

.status-tag.done {
  background: var(--color-gold);
  color: white;
}

.status-tag.progress {
  background: var(--color-accent);
  color: white;
}

.status-tag.available {
  background: var(--color-primary);
  color: white;
}

.status-tag.locked {
  background: rgba(74, 60, 60, 0.15);
  color: var(--color-text-soft);
}

.progress-bar {
  height: 4px;
  width: 100%;
  background: rgba(0, 0, 0, 0.08);
  border-radius: 999px;
  overflow: hidden;
  margin-top: 0.75rem;
}

.progress-fill {
  height: 100%;
  background: var(--color-accent);
  border-radius: 999px;
  transition: width 0.4s ease;
}
</style>
