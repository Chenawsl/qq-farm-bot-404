/** 牧场今日统计的归一化视图模型；数据来自 /api/operation-ledger?scene=ranch&days=1。 */
export interface RanchTodayAction {
  key: string
  label: string
  times: number
  exp: number
  income: number
  expense: number
}

export interface RanchTodayStats {
  /** 服务端时区下的自然日 YYYY-MM-DD；空串表示后端未下发，前端不自行猜测时区。 */
  date: string
  times: number
  exp: number
  income: number
  expense: number
  net: number
  actions: RanchTodayAction[]
}

function nonNegativeNumber(value: unknown): number {
  const num = Number(value)
  return Number.isFinite(num) && num > 0 ? num : 0
}

/**
 * 流水接口用 days=1 + limit=1 时，summary 覆盖当天全部记录且不受分页影响。
 * 读取失败返回 null，让页面区分「今日无操作」与「统计读取失败」。
 */
export function normalizeRanchTodayStats(payload: any): RanchTodayStats | null {
  const data = payload?.data
  if (!payload?.ok || !data || typeof data !== 'object')
    return null

  const total = data.summary?.total
  const times = nonNegativeNumber(total?.times)
  const exp = nonNegativeNumber(total?.exp)
  const income = nonNegativeNumber(total?.income)
  const expense = nonNegativeNumber(total?.expense)
  const actions: RanchTodayAction[] = Array.isArray(data.summary?.actions)
    ? data.summary.actions
        .filter((item: any) => item && typeof item.key === 'string' && item.key)
        .map((item: any) => ({
          key: item.key,
          label: typeof item.label === 'string' && item.label ? item.label : item.key,
          times: nonNegativeNumber(item.times),
          exp: nonNegativeNumber(item.exp),
          income: nonNegativeNumber(item.income),
          expense: nonNegativeNumber(item.expense),
        }))
        .sort((a: RanchTodayAction, b: RanchTodayAction) => b.times - a.times || a.key.localeCompare(b.key))
    : []

  return {
    date: typeof data.today === 'string' ? data.today : '',
    times,
    exp,
    income,
    expense,
    net: income - expense,
    actions,
  }
}
