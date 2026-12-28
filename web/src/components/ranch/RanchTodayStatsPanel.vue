<script setup lang="ts">
import type { RanchTodayStats } from '@/utils/ranch-today-stats'
import { computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { formatQuantity } from '@/utils/ranch'

/**
 * 牧场今日统计，与农场 Dashboard 的「今日统计」同口径：按动作展示当天已确认的次数。
 * 数据来自服务端 /api/operation-ledger?scene=ranch&days=1（按服务端时区自然日），
 * 只有确认生效的牧场流水才计入，页面不自行猜测时区或累加失败操作。
 */
const props = defineProps<{
  stats: RanchTodayStats | null
  loading: boolean
  loaded: boolean
  error: string
}>()

const emit = defineEmits<{ refresh: [] }>()

const MAX_ACTION_TILES = 12

/** 与 core/src/services/operation-ledger.ts 的 RANCH_LABELS 动作键一一对应。 */
const ACTION_ICONS: Record<string, string> = {
  buy: 'i-carbon-shopping-cart',
  buyCan: 'i-carbon-shopping-bag',
  buyMall: 'i-carbon-store',
  place: 'i-carbon-palm-tree',
  addGrass: 'i-carbon-wheat',
  useCan: 'i-carbon-restaurant',
  useItem: 'i-carbon-magic-wand',
  feed: 'i-carbon-restaurant',
  produce: 'i-carbon-fruit-bowl',
  harvest: 'i-carbon-crop-growth',
  sell: 'i-carbon-currency',
  clean: 'i-carbon-clean',
  activateShed: 'i-carbon-unlocked',
  activateFacility: 'i-carbon-unlocked',
  upgrade: 'i-carbon-upgrade',
  speedUpUpgrade: 'i-carbon-flash',
  completeUpgrade: 'i-carbon-checkmark-filled',
  claimTasks: 'i-carbon-task-complete',
  reportEntry: 'i-carbon-book',
  exchange: 'i-carbon-repeat',
  claimIllustrated: 'i-carbon-notebook',
  claimDailyShare: 'i-carbon-share',
  claimDailyBenefit: 'i-carbon-gift',
  release: 'i-carbon-dog-walker',
  research: 'i-carbon-chemistry',
  placeDecor: 'i-carbon-color-palette',
  recallDecor: 'i-carbon-color-palette',
  claimDecorReward: 'i-carbon-gift',
  steal: 'i-carbon-user-activity',
  stroke: 'i-carbon-favorite',
  putMosquito: 'i-carbon-pest',
  cleanFriend: 'i-carbon-clean',
  produceFriend: 'i-carbon-friendship',
  setItemLock: 'i-carbon-locked',
}

/** 同 Dashboard 的 getOpColor：图标按动作语义着色，便于快速辨认收获/偷取/互动。 */
const ACTION_COLORS: Record<string, string> = {
  buy: 'text-sky-500',
  buyCan: 'text-sky-500',
  buyMall: 'text-sky-500',
  place: 'text-teal-500',
  addGrass: 'text-lime-600 dark:text-lime-400',
  useCan: 'text-amber-500',
  useItem: 'text-violet-500',
  feed: 'text-orange-500',
  produce: 'text-emerald-500',
  harvest: 'text-emerald-600 dark:text-emerald-400',
  sell: 'text-yellow-600 dark:text-yellow-400',
  clean: 'text-cyan-500',
  cleanFriend: 'text-cyan-500',
  activateShed: 'text-indigo-500',
  activateFacility: 'text-indigo-500',
  upgrade: 'text-purple-500',
  speedUpUpgrade: 'text-fuchsia-500',
  completeUpgrade: 'text-purple-500',
  claimTasks: 'text-indigo-500',
  reportEntry: 'text-blue-500',
  exchange: 'text-teal-500',
  claimIllustrated: 'text-pink-500',
  claimDailyShare: 'text-pink-500',
  claimDailyBenefit: 'text-rose-500',
  release: 'text-teal-500',
  research: 'text-violet-500',
  placeDecor: 'text-pink-500',
  recallDecor: 'text-pink-500',
  claimDecorReward: 'text-rose-500',
  steal: 'text-rose-500',
  stroke: 'text-pink-500',
  putMosquito: 'text-red-500',
  produceFriend: 'text-sky-500',
  setItemLock: 'text-slate-400',
}

function actionIcon(key: string) {
  return ACTION_ICONS[key] || 'i-carbon-circle-dash'
}

function actionColor(key: string) {
  return ACTION_COLORS[key] || 'text-gray-400'
}

const visibleActions = computed(() => (props.stats?.actions || []).slice(0, MAX_ACTION_TILES))
const hiddenActionCount = computed(() => Math.max(0, (props.stats?.actions.length || 0) - MAX_ACTION_TILES))

function signed(value: number) {
  return value > 0 ? `+${formatQuantity(value)}` : '0'
}

const summary = computed(() => {
  const data = props.stats
  if (!data)
    return []
  return [
    { key: 'exp', label: '牧场经验', icon: 'i-carbon-growth', iconClass: 'text-blue-500', value: signed(data.exp), class: data.exp > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400' },
    { key: 'income', label: '金券收入', icon: 'i-carbon-arrow-up-right', iconClass: 'text-emerald-500', value: signed(data.income), class: data.income > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400' },
    { key: 'expense', label: '金券支出', icon: 'i-carbon-arrow-down', iconClass: 'text-red-500', value: data.expense > 0 ? `-${formatQuantity(data.expense)}` : '0', class: data.expense > 0 ? 'text-red-500 dark:text-red-400' : 'text-gray-400' },
    {
      key: 'net',
      label: '金券净收益',
      icon: 'i-carbon-chart-line',
      iconClass: data.net > 0 ? 'text-emerald-500' : data.net < 0 ? 'text-red-500' : 'text-gray-400',
      value: data.net > 0 ? `+${formatQuantity(data.net)}` : formatQuantity(data.net),
      class: data.net > 0 ? 'text-emerald-600 dark:text-emerald-400' : data.net < 0 ? 'text-red-500 dark:text-red-400' : 'text-gray-400',
    },
  ]
})
</script>

<template>
  <div class="ui-card metric-card rounded-lg p-4">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 text-sm text-gray-500">
        <div class="i-carbon-chart-column" />
        <span>今日统计</span>
        <span v-if="stats?.date" class="text-xs text-gray-400 font-normal">{{ stats.date }}</span>
      </div>
      <BaseButton variant="secondary" size="sm" :loading="loading" :disabled="loading" @click="emit('refresh')">
        <div class="i-carbon-renew mr-1" />
        刷新
      </BaseButton>
    </div>

    <div v-if="loading && !loaded" class="flex items-center justify-center gap-2 py-6 text-xs text-gray-400">
      <div class="i-carbon-renew animate-spin text-base" />
      正在读取今日统计…
    </div>

    <div v-else-if="error && !loaded" class="flex flex-wrap items-center justify-center gap-2 py-5 text-center text-xs text-red-600 dark:text-red-400">
      <div class="i-carbon-warning-alt text-base" />
      <span>{{ error }}</span>
      <BaseButton variant="secondary" size="sm" @click="emit('refresh')">
        重试
      </BaseButton>
    </div>

    <div v-else-if="!stats || !stats.times" class="flex items-center justify-center gap-2 py-6 text-xs text-gray-400">
      <div class="i-carbon-chart-column text-base" />
      今日暂无已确认的牧场操作
    </div>

    <template v-else>
      <div class="grid auto-rows-fr grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
        <div
          v-for="action in visibleActions"
          :key="action.key"
          class="ui-subtle-panel min-w-0 flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
        >
          <span class="min-w-0 flex items-center gap-1.5 text-xs text-gray-500" :title="action.label">
            <div class="shrink-0 text-sm" :class="[actionIcon(action.key), actionColor(action.key)]" />
            <span class="truncate">{{ action.label }}</span>
          </span>
          <b class="shrink-0 text-sm font-bold tabular-nums">{{ formatQuantity(action.times) }}</b>
        </div>
      </div>
      <div v-if="hiddenActionCount" class="mt-1.5 text-right text-[11px] text-gray-400">
        另有 {{ hiddenActionCount }} 类操作未展开
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-gray-100 pt-2.5 text-xs dark:border-gray-700">
        <span class="flex items-center gap-1 tabular-nums text-gray-500">
          <div class="i-carbon-list-checked text-sm text-indigo-500" />
          共 <b class="text-gray-700 dark:text-gray-200">{{ formatQuantity(stats.times) }}</b> 次操作
        </span>
        <span v-for="item in summary" :key="item.key" class="flex items-center gap-1 whitespace-nowrap text-gray-500">
          <div class="text-sm" :class="[item.icon, item.iconClass]" />
          {{ item.label }}
          <b class="tabular-nums" :class="item.class">{{ item.value }}</b>
        </span>
      </div>
    </template>
  </div>
</template>
