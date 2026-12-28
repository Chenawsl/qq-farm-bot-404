// 本测试文件覆盖以下源文件（供契约测试追踪）：
// web/src/utils/ranch-today-stats.ts
// web/src/composables/ranch/useRanchTodayStats.ts
// web/src/components/ranch/RanchTodayStatsPanel.vue
// web/src/components/ranch/RanchOverview.vue

import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This project uses the Node.js test runner.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeRanchTodayStats } from '../src/utils/ranch-today-stats.ts'

const here = dirname(fileURLToPath(import.meta.url))
const overview = readFileSync(resolve(here, '../src/components/ranch/RanchOverview.vue'), 'utf8')
const composable = readFileSync(resolve(here, '../src/composables/ranch/useRanchTodayStats.ts'), 'utf8')
const panel = readFileSync(resolve(here, '../src/components/ranch/RanchTodayStatsPanel.vue'), 'utf8')

function fixture(overrides = {}) {
  return {
    ok: true,
    data: {
      today: '2026-12-27',
      summary: {
        total: { times: 12, exp: 340, income: 1200, expense: 300 },
        actions: [
          { key: 'harvest', label: '收获', times: 5, exp: 200, income: 900, expense: 0 },
          { key: 'feed', label: '喂养', times: 4, exp: 0, income: 0, expense: 200 },
          { key: 'steal', label: '偷取', times: 3, exp: 140, income: 300, expense: 100 },
        ],
      },
      ...overrides,
    },
  }
}

test('今日统计按服务端汇总归一化，计算净收益并保持动作次数排序', () => {
  const result = normalizeRanchTodayStats(fixture())
  assert.deepEqual(result, {
    date: '2026-12-27',
    times: 12,
    exp: 340,
    income: 1200,
    expense: 300,
    net: 900,
    actions: [
      { key: 'harvest', label: '收获', times: 5, exp: 200, income: 900, expense: 0 },
      { key: 'feed', label: '喂养', times: 4, exp: 0, income: 0, expense: 200 },
      { key: 'steal', label: '偷取', times: 3, exp: 140, income: 300, expense: 100 },
    ],
  })
})

test('今日无流水时返回全零而不是读取失败，动作按次数降序完整保留', () => {
  const empty = normalizeRanchTodayStats({ ok: true, data: { today: '2026-12-27', summary: { total: { times: 0, exp: 0, income: 0, expense: 0 }, actions: [] } } })
  assert.equal(empty.times, 0)
  assert.equal(empty.net, 0)
  assert.deepEqual(empty.actions, [])

  const many = fixture()
  many.data.summary.actions = Array.from({ length: 9 }, (_, i) => ({ key: `a${i}`, label: `动作${i}`, times: i + 1, exp: 0, income: 0, expense: 0 }))
  const result = normalizeRanchTodayStats(many)
  assert.equal(result.actions.length, 9)
  assert.equal(result.actions[0].key, 'a8')
  assert.equal(result.actions[8].key, 'a0')
  assert.match(panel, /MAX_ACTION_TILES = 12/)
})

test('读取失败或非法响应返回 null，负数与缺失字段不污染统计', () => {
  assert.equal(normalizeRanchTodayStats({ ok: false, error: 'boom' }), null)
  assert.equal(normalizeRanchTodayStats(null), null)
  const dirty = normalizeRanchTodayStats({ ok: true, data: { summary: { total: { times: -3, exp: 'nan', income: null, expense: 10 }, actions: [{ key: '', label: '空键', times: 99 }] } } })
  assert.equal(dirty.date, '')
  assert.equal(dirty.times, 0)
  assert.equal(dirty.exp, 0)
  assert.equal(dirty.income, 0)
  assert.equal(dirty.expense, 10)
  assert.equal(dirty.net, -10)
  assert.deepEqual(dirty.actions, [])
})

test('今日统计只读当天牧场流水，按账号隔离且不让错误/旧账号数据冒充成功', () => {
  assert.match(composable, /params: \{ scene: 'ranch', days: 1, limit: 1 \}/)
  assert.match(composable, /headers: \{ 'x-account-id': id \}/)
  assert.match(composable, /if \(loading\.value\)\s*return/)
  assert.match(composable, /watch\(accountId, \(newId, oldId\) => \{/)
  assert.match(panel, /error && !loaded/)
  assert.match(panel, /!stats \|\| !stats\.times/)
})

test('总览页挂载、切账号、页面可见与定时低频同步今日统计，卸载时停止', () => {
  assert.match(overview, /useRanchTodayStats\(computed\(\(\) => currentAccountId\.value \|\| ''\)\)/)
  assert.match(overview, /void loadTodayStats\(\)/)
  assert.match(overview, /clearTodayStats\(\)/)
  assert.match(overview, /window\.setInterval\(\(\) => \{[\s\S]*document\.visibilityState === 'visible'[\s\S]*loadTodayStats\(\)/)
  assert.match(overview, /window\.clearInterval\(todayStatsTimer\)/)
  assert.match(overview, /<RanchTodayStatsPanel/)
})

test('composable 在 currentAccountId 解构之后创建，避免 watch 立即求值触发 TDZ', () => {
  const accountRef = overview.indexOf('const { currentAccountId, currentAccount } = storeToRefs(accountStore)')
  const composableCall = overview.indexOf('useRanchTodayStats(computed(')
  assert.ok(accountRef > 0)
  assert.ok(composableCall > accountRef)
  assert.match(composable, /watch\(accountId,/)
})

test('动作与汇总文字均带小图标，且图标全部来自项目已使用的 Carbon 集合', () => {
  assert.match(panel, /ACTION_ICONS/)
  assert.match(panel, /actionIcon\(action\.key\)/)
  assert.match(panel, /:class="\[item\.icon, item\.iconClass\]"/)
  assert.match(panel, /i-carbon-chart-column/)
  const icons = [...panel.matchAll(/i-carbon-[a-z0-9-]+/g)].map(m => m[0])
  assert.ok(icons.length >= 20)
  assert.ok(!icons.includes('i-carbon-chart-bar'))
  assert.match(panel, /ACTION_COLORS/)
  assert.match(panel, /actionColor\(action\.key\)/)
  assert.match(panel, /iconClass/)
  assert.match(panel, /harvest: 'text-emerald-600 dark:text-emerald-400'/)
  assert.match(panel, /steal: 'text-rose-500'/)
})
