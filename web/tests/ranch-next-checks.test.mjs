import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This project uses the Node.js test runner.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const overview = readFileSync(resolve(here, '../src/components/ranch/RanchOverview.vue'), 'utf8')

test('牧场总览展示总巡查与好友巡查两条下次检查倒计时', () => {
  assert.match(overview, /总巡查 \{\{ ranchCheckCountdown \}\}/)
  assert.match(overview, /好友巡查 \{\{ ranchFriendCountdown \}\}/)
  assert.match(overview, /const nextChecks = statusAccountId\.value === currentAccountId\.value \? status\.value\?\.nextChecks : null/)
  assert.match(overview, /ranchRemainSec = parseCheckRemain\(nextChecks\.ranchRemainSec\)/)
  assert.match(overview, /ranchFriendRemainSec = parseCheckRemain\(nextChecks\.ranchFriendRemainSec\)/)
  assert.match(overview, /ranchFriendQuotaResetAt = parseQuotaResetAt\(nextChecks\.ranchFriendQuotaResetAt\)/)
})

test('倒计时只做本地递减，关闭态显示已关闭且卸载时清理定时器', () => {
  assert.match(overview, /ranchCheckCountdown\.value = formatCheckCountdown\(ranchRemainSec\)/)
  assert.match(overview, /ranchFriendCountdown\.value = formatCheckCountdown\(ranchFriendRemainSec, ranchFriendQuotaResetAt\)/)
  assert.match(overview, /ranchCountdownTimer = window\.setInterval\(updateRanchCountdowns, 1000\)/)
  assert.match(overview, /window\.clearInterval\(ranchCountdownTimer\)/)
})

test('status 缺少 nextChecks 或倒计时字段时显示 --:--:--，不误报检查中', () => {
  assert.match(overview, /function parseCheckRemain\(raw: unknown\): number \| null \{[\s\S]*?raw === undefined \|\| raw === null[\s\S]*?Number\.isFinite\(value\) \? Math\.max\(-1, Math\.ceil\(value\)\) : null/)
  assert.match(overview, /if \(remain === null\)\s+return '--:--:--'/)
  assert.match(overview, /if \(!nextChecks\) \{\s+ranchRemainSec = null\s+ranchFriendRemainSec = null/)
  assert.match(overview, /Date\.now\(\) - lastRanchStatusAtMs < 30_000 \? '检查中\.\.\.' : '--:--:--'/)
  assert.match(overview, /\{ deep: true, immediate: true \}/)
})

test('好友互动次数耗尽时区分于已关闭，并展示次日重置时间', () => {
  assert.match(overview, /if \(remain < 0\)\s+return quotaResetAt > Date\.now\(\) \? '次数已用完 · 明日重置' : '已关闭'/)
  assert.match(overview, /formatCheckCountdown\(ranchFriendRemainSec, ranchFriendQuotaResetAt\)/)
  assert.match(overview, /formatQuotaResetLabel\(ranchFriendQuotaResetAt\)/)
  assert.match(overview, /:title="ranchFriendCountdownHint"/)
})
