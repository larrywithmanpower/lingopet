// 章節故事 Store：管理章節進度與解鎖
import { defineStore } from 'pinia'
import { stories } from '~/data/stories'
import type { Story } from '~/data/stories'

export interface StoryStatus {
  story: Story
  unlocked: boolean
  completed: boolean
  currentSceneIdx: number
  progressRatio: number
}

export const useStoriesStore = defineStore('stories', () => {
  const completedIds = ref<Set<string>>(new Set())
  const progress = ref<Record<string, number>>({})  // storyId → currentSceneIdx
  const isLoaded = ref(false)

  async function loadFromDb() {
    const db = useDb()
    if (!db) return
    const all = await db.stories.toArray()
    completedIds.value.clear()
    progress.value = {}
    for (const p of all) {
      if (p.completed) completedIds.value.add(p.storyId)
      progress.value[p.storyId] = p.currentSceneIdx
    }
    isLoaded.value = true
  }

  // 取得章節狀態（解鎖 / 完成 / 當前位置）
  function getStatus(story: Story): StoryStatus {
    let unlocked = false
    if (story.unlockCondition.type === 'free') {
      unlocked = true
    } else if (story.unlockCondition.type === 'prev_chapter') {
      const prev = stories.find(s => s.chapter === story.chapter - 1)
      unlocked = prev ? completedIds.value.has(prev.id) : true
    } else if (story.unlockCondition.type === 'word_count') {
      // 之後可整合 learning store
      unlocked = true
    }
    const idx = progress.value[story.id] ?? 0
    return {
      story,
      unlocked,
      completed: completedIds.value.has(story.id),
      currentSceneIdx: idx,
      progressRatio: Math.min(idx / Math.max(story.scenes.length - 1, 1), 1),
    }
  }

  // 推進到下一個 scene
  async function advanceScene(storyId: string, sceneIdx: number) {
    progress.value = { ...progress.value, [storyId]: sceneIdx }
    const db = useDb()
    if (db) {
      const existing = await db.stories.get(storyId)
      await db.stories.put({
        storyId,
        completed: existing?.completed ?? false,
        currentSceneIdx: sceneIdx,
        startedAt: existing?.startedAt ?? Date.now(),
        completedAt: existing?.completedAt,
      })
    }
  }

  // 標記章節完成
  async function completeStory(storyId: string) {
    completedIds.value.add(storyId)
    const story = stories.find(s => s.id === storyId)
    if (!story) return
    progress.value = { ...progress.value, [storyId]: story.scenes.length - 1 }
    const db = useDb()
    if (db) {
      const existing = await db.stories.get(storyId)
      await db.stories.put({
        storyId,
        completed: true,
        currentSceneIdx: story.scenes.length - 1,
        startedAt: existing?.startedAt ?? Date.now(),
        completedAt: Date.now(),
      })
    }
    // 加 EXP
    const player = usePlayerStore()
    return await player.addExp(story.rewardExp, 'pet_unlock')
  }

  // 重置章節進度（從頭開始）
  async function resetStory(storyId: string) {
    progress.value = { ...progress.value, [storyId]: 0 }
    const db = useDb()
    if (db) {
      const existing = await db.stories.get(storyId)
      if (existing) {
        await db.stories.put({
          ...existing,
          currentSceneIdx: 0,
        })
      }
    }
  }

  const completedCount = computed(() => completedIds.value.size)

  return {
    completedIds,
    progress,
    isLoaded,
    completedCount,
    loadFromDb,
    getStatus,
    advanceScene,
    completeStory,
    resetStory,
  }
})
