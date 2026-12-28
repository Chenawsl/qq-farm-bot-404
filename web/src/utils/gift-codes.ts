/**
 * 口令码批量拆分的纯逻辑，和后端 /api/giftcode/redeem 的批量上限保持一致。
 *
 * 粘贴内容可能来自群聊、公告或表格，常见分隔符是换行、空格、中英文逗号、顿号、
 * 分号、竖线，以及「口令码：ABC」这类标签；口令码本身可能包含 - 或 _，不能按它们拆。
 * 大小写必须原样保留，且不做本地去重——是否重复由游戏服务端判定。
 */
export const MAX_GIFT_CODES_PER_REQUEST = 20
export const MAX_GIFT_CODE_LENGTH = 64
export const MAX_GIFT_REDEEM_REQUESTS = 100

const LABEL_PREFIX = /^[【\[]?(?:口令码|礼包码|兑换码|cdkey)[】\]]?\s*[:：]?\s*/i

export function splitGiftCodes(input: string): string[] {
  return String(input ?? '')
    .replace(/[\u3000\u00a0\u200b-\u200d\ufeff]/g, ' ')
    .split(/[\s,，、;；|]+/)
    .map(part => part.replace(LABEL_PREFIX, '').trim())
    .filter(Boolean)
}

export function validateGiftCodeBatch(codes: string[], accountCount: number): string {
  if (codes.length === 0)
    return '请输入口令码'
  if (codes.length > MAX_GIFT_CODES_PER_REQUEST)
    return `一次最多兑换 ${MAX_GIFT_CODES_PER_REQUEST} 个口令码（当前 ${codes.length} 个）`
  const tooLong = codes.findIndex(code => code.length > MAX_GIFT_CODE_LENGTH)
  if (tooLong >= 0)
    return `第 ${tooLong + 1} 个口令码超过 ${MAX_GIFT_CODE_LENGTH} 位`
  if (codes.length * accountCount > MAX_GIFT_REDEEM_REQUESTS)
    return `一次最多发起 ${MAX_GIFT_REDEEM_REQUESTS} 次兑换，请减少口令码或账号数量`
  return ''
}
