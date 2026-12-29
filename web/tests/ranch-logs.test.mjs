import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This project uses the Node.js test runner.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const overview = readFileSync(resolve(here, '../src/components/ranch/RanchOverview.vue'), 'utf8')
const sceneLogs = readFileSync(resolve(here, '../src/composables/useSceneLogs.ts'), 'utf8')
const runtimeLog = readFileSync(resolve(here, '../src/utils/runtime-log.ts'), 'utf8')

test('牧场日志走共享场景日志接口，按场景单独拉取并保留独立条数上限', () => {
  assert.match(overview, /const LOG_LIMIT = 200/)
  assert.match(overview, /useSceneLogs\('ranch', LOG_LIMIT\)/)
  assert.match(sceneLogs, /api\.get\('\/api\/logs'/)
  assert.match(sceneLogs, /params: \{ scene, limit \}/)
})

test('场景日志合并服务端历史与实时日志，按时间排序并去重', () => {
  assert.match(runtimeLog, /export function mergeSceneLogs/)
  assert.match(runtimeLog, /const byId = new Map<string, RuntimeLogEntry>\(\)/)
  assert.match(runtimeLog, /byId\.set\(entry\.id, entry\)/)
  assert.match(runtimeLog, /\.sort\(\(a, b\) => a\.ts - b\.ts\)\.slice\(-limit\)/)
  assert.match(sceneLogs, /mergeSceneLogs\(\[history\.value, live\.value\], limit\)/)
})

test('场景日志先归一化，且日志判据与时间格式化容忍缺失字段', () => {
  assert.match(runtimeLog, /export function recentSceneLogs/)
  assert.match(runtimeLog, /event\.startsWith\(prefix\)/)
  assert.match(runtimeLog, /picked\.push\(normalizeRuntimeLog\(entry\)\)/)
  assert.match(runtimeLog, /export function formatRuntimeLogClock\(time: string\)/)
  assert.match(overview, /formatRuntimeLogClock\(entry\.log\.time\)/)
  assert.match(overview, /runtimeLogRowClass\(entry\.log\)/)
})
