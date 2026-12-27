import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8')

test('牧场概览不会重复叠加刷新请求，日志刷新使用独立 loading', () => {
  const panel = read('web/src/components/ranch/RanchOverview.vue')
  assert.match(panel, /const logsLoading = ref\(false\)/)
  assert.match(panel, /if \(!currentAccountId\.value \|\| loading\.value\)/)
  assert.match(panel, /if \(!currentAccountId\.value \|\| logsLoading\.value\)/)
  assert.match(panel, /:loading="logsLoading"/)
  assert.match(panel, /:loading="loading" :disabled="loading"/)
  // 倒计时定时器只做本地秒数递减，不轮询 /api/ranch（读快照要临时切场景）。
  assert.doesNotMatch(panel, /setInterval\(\s*refresh/)
  assert.match(panel, /setInterval\(updateRanchCountdowns, 1000\)/)
  assert.match(panel, /clearInterval\(ranchCountdownTimer\)/)
})

test('牧场状态 store 合并同视图并发请求，并为读取请求留出 45s 超时', () => {
  const store = read('web/src/stores/ranch.ts')
  assert.match(store, /inflightFetch/)
  assert.match(store, /if \(inflightFetch\?\.key === key\)/)
  assert.match(store, /timeout: 45000/)
  assert.match(store, /skipErrorToast: true/)
  assert.match(store, /timedOut \? '请求超时，请稍后重试'/)
  assert.match(store, /fetchRequestId \+= 1/)
})