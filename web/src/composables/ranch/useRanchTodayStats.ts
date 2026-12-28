import type { Ref } from 'vue'
import { ref, watch } from 'vue'
import api from '@/api'
import type { RanchTodayStats } from '@/utils/ranch-today-stats'
import { normalizeRanchTodayStats } from '@/utils/ranch-today-stats'

/**
 * 牧场今日统计：读取按天分片的牧场流水汇总，不切场景、不与总览快照抢请求。
 * 仅在挂载、页面重新可见、手动刷新和低频轮询时调用，隐藏页面不轮询。
 */
export function useRanchTodayStats(accountId: Ref<string>) {
  const stats = ref<RanchTodayStats | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')
  let generation = 0

  function clear() {
    generation++
    stats.value = null
    loaded.value = false
    error.value = ''
    loading.value = false
  }

  async function load() {
    const id = accountId.value
    if (!id) {
      clear()
      return
    }
    if (loading.value)
      return
    const current = generation
    loading.value = true
    error.value = ''
    try {
      const { data } = await api.get('/api/operation-ledger', {
        headers: { 'x-account-id': id },
        params: { scene: 'ranch', days: 1, limit: 1 },
      })
      if (current !== generation)
        return
      const normalized = normalizeRanchTodayStats(data)
      if (!normalized)
        throw new Error(data?.error || '今日统计读取失败')
      stats.value = normalized
      loaded.value = true
    }
    catch (e: any) {
      if (current !== generation)
        return
      error.value = e?.response?.data?.error || e?.message || '今日统计读取失败'
      stats.value = null
      loaded.value = false
    }
    finally {
      if (current === generation)
        loading.value = false
    }
  }

  watch(accountId, (newId, oldId) => {
    if (newId !== oldId)
      clear()
  })

  return { stats, loading, loaded, error, load, clear }
}
