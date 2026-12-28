// 本测试文件覆盖以下源文件（供契约测试追踪）：
// web/src/utils/gift-codes.ts
// web/src/components/GiftCodeRedeemPanel.vue
import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This project uses the Node.js test runner.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MAX_GIFT_CODES_PER_REQUEST,
  MAX_GIFT_REDEEM_REQUESTS,
  splitGiftCodes,
  validateGiftCodeBatch,
} from '../src/utils/gift-codes.ts'

const here = dirname(fileURLToPath(import.meta.url))
const panel = readFileSync(resolve(here, '../src/components/GiftCodeRedeemPanel.vue'), 'utf8')

test('粘贴多码自动拆分：换行、空格、中英文逗号、顿号、分号、竖线与标签前缀', () => {
  assert.deepEqual(splitGiftCodes('FARM2026\nQQFARM888'), ['FARM2026', 'QQFARM888'])
  assert.deepEqual(splitGiftCodes('口令码：ABC12345，DEF67890；GHI11111'), ['ABC12345', 'DEF67890', 'GHI11111'])
  assert.deepEqual(splitGiftCodes('【兑换码】ABC-1234  DEF_5678, XYZ|999'), ['ABC-1234', 'DEF_5678', 'XYZ', '999'])
  assert.deepEqual(splitGiftCodes('  AAA  \n\n BBB、CCC | DDD '), ['AAA', 'BBB', 'CCC', 'DDD'])
  assert.deepEqual(splitGiftCodes('　AAA\u200bBBB\u00a0CCC'), ['AAA', 'BBB', 'CCC'])
  assert.deepEqual(splitGiftCodes('   '), [])
})

test('拆分保留大小写与 -/_，不做本地去重', () => {
  assert.deepEqual(splitGiftCodes('abc123 ABC123 abc123'), ['abc123', 'ABC123', 'abc123'])
})

test('批量校验与后端上限一致，超限时先拦住不发请求', () => {
  assert.equal(validateGiftCodeBatch(['AAA'], 3), '')
  assert.match(validateGiftCodeBatch([], 3), /请输入口令码/)
  assert.match(validateGiftCodeBatch(Array.from({ length: MAX_GIFT_CODES_PER_REQUEST + 1 }, (_, i) => `C${i}`), 1), /最多兑换 20 个口令码/)
  assert.match(validateGiftCodeBatch(['OK', 'X'.repeat(65)], 1), /第 2 个口令码超过 64 位/)
  assert.match(validateGiftCodeBatch(Array.from({ length: 20 }, (_, i) => `C${i}`), 20), /最多发起 100 次兑换/)
  assert.equal(MAX_GIFT_REDEEM_REQUESTS, 100)
})

test('面板用拆分后的 codes 调用同一后端接口，并逐条展示口令与账号结果', () => {
  assert.match(panel, /api\.post\('\/api\/giftcode\/redeem'/)
  assert.match(panel, /codes,\s*\n\s*accountIds: selectedIds\.value/)
  assert.match(panel, /splitGiftCodes\(code\.value\)/)
  assert.match(panel, /validateGiftCodeBatch\(parsedCodes\.value, selectedIds\.value\.length\)/)
  assert.match(panel, /removeCode\(index\)/)
  assert.match(panel, /result\.giftCode/)
  assert.match(panel, /同一口令码在同一账号通常只能使用一次/)
  assert.doesNotMatch(panel, /api\.post\('\/api\/giftcode\/redeem[^']*'[^)]*code: text/)
})
