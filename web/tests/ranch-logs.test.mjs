import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This project uses the Node.js test runner.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const overview = readFileSync(resolve(here, '../src/components/ranch/RanchOverview.vue'), 'utf8')
const statusStore = readFileSync(resolve(here, '../src/stores/status.ts'), 'utf8')

test('牧场日志按模块单独拉取，不受混合日志条数限制截断', () => {
  assert.match(statusStore, /async function fetchModuleLogs\(accountId: string, module: string, limit = 500\)/)
  assert.match(statusStore, /params: \{ limit, module \}/)
  assert.match(overview, /const LOG_LIMIT = 200/)
  assert.match(overview, /statusStore\.fetchModuleLogs\(currentAccountId\.value, 'ranch', 500\)/)
})

test('牧场日志合并历史拉取与实时日志，按时间排序并去重', () => {
  assert.match(overview, /const merged = new Map<string, RuntimeLogEntry>\(\)/)
  assert.match(overview, /merged\.set\(log\.id, log\)/)
  assert.match(overview, /\.sort\(\(a, b\) => a\.ts - b\.ts\)/)
  assert.match(overview, /fetchedRanchLogs\.value = \[\]/)
})

test('按模块拉取的日志先归一化，且日志判据与时间格式化容忍缺失字段', () => {
  assert.match(statusStore, /import \{[^}]*normalizeRuntimeLog[^}]*\} from '@\/utils\/runtime-log'/)
  assert.match(statusStore, /\.map\(\(item: any\) => normalizeRuntimeLog\(item\)\)/)
  assert.match(overview, /String\(log\.event \|\| ''\)\.startsWith\('ranch_'\)/)
  assert.match(overview, /const time = String\(log\?\.time \|\| ''\)/)
})
