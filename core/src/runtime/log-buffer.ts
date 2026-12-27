export {};

/** 日志模块归一化：与 web/src/utils/runtime-log.ts 的 LOG_TAG_MODULE 保持一致。 */
export const LOG_TAG_MODULE: Record<string, string> = {
    '农场': 'farm', '好友': 'friend', '仓库': 'warehouse',
    '牧场': 'ranch', '任务': 'task', '系统': 'system', '错误': 'system',
    'QQ机器人': 'qqbot',
};

/** 每个模块在内存日志缓冲区里各自保留的最大条数。 */
export const MODULE_LOG_LIMIT = 500;

export function getLogModule(entry: any): string {
    const metaModule = String((entry && entry.meta && entry.meta.module) || '').trim().toLowerCase();
    if (metaModule) return metaModule;
    const tag = String((entry && entry.tag) || '').trim();
    return LOG_TAG_MODULE[tag] || tag || 'system';
}

/**
 * 按模块分桶裁剪内存日志：每个模块各自保留最近 limit 条，
 * 避免 system/activity/farm 的高频日志把 ranch 等低频模块挤出缓冲区。
 * 原地修改传入数组，保持所有持有者的引用不变。
 */
export function pruneLogsByModule(logs: any[], limit = MODULE_LOG_LIMIT): void {
    if (!Array.isArray(logs) || logs.length <= limit) return;
    const counts = new Map<string, number>();
    for (const entry of logs) {
        const key = getLogModule(entry);
        counts.set(key, (counts.get(key) || 0) + 1);
    }
    if ([...counts.values()].every(count => count <= limit)) return;

    const kept: any[] = [];
    const seen = new Map<string, number>();
    for (let i = logs.length - 1; i >= 0; i--) {
        const key = getLogModule(logs[i]);
        const count = (seen.get(key) || 0) + 1;
        if (count > limit) continue;
        seen.set(key, count);
        kept.push(logs[i]);
    }
    kept.reverse();
    logs.length = 0;
    for (const entry of kept) logs.push(entry);
}
