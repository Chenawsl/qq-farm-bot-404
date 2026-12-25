export {};

/**
 * 本地魔改（QQ 可复用凭据）：
 * QQ 区账号的 Code 是一次性的，掉线/被拒（WS 400）后无法像微信那样用 refresh_token 自动换票。
 * 这里把「常驻登录在 NapCat 里的 QQ 会话」当可复用凭据：
 * 掉线时调用 qq-miniapp-auth（已登录时其登录接口直接确认，无需扫码）现签一张新 Code，
 * 写回账号并重启 Worker。配合 qq-miniapp-auth 的 KEEP_QQ_LOGIN=1（取码后不注销 QQ）生效。
 */

const { createScheduler } = require('../services/scheduler');

const RELOGIN_DELAYS_MS = [5_000, 15_000, 30_000, 60_000, 120_000];

interface QqCodeRecoveryDeps {
    store: any;
    startWorker: (account: any) => boolean;
    isAccountRunning?: (accountId: string) => boolean;
    log?: (tag: string, msg: string, extra?: any) => void;
    addAccountLog?: (action: string, msg: string, accountId?: string, accountName?: string, extra?: any) => void;
}

function createQqCodeRecoveryService(deps: QqCodeRecoveryDeps) {
    const { store, startWorker, isAccountRunning } = deps;
    const scheduler = createScheduler('qq_code_recovery');
    const log = typeof deps.log === 'function' ? deps.log : () => {};
    const addAccountLog = typeof deps.addAccountLog === 'function' ? deps.addAccountLog : () => {};

    const pending = new Set<string>();
    const inFlight = new Map<string, Promise<boolean>>();
    const attemptsByAccount = new Map<string, number>();

    function safeLog(tag: string, msg: string, extra: any = {}): void {
        try { log(tag, msg, extra); } catch {}
    }

    function safeAccountLog(action: string, msg: string, accountId: string, accountName: string, extra: any = {}): void {
        try { addAccountLog(action, msg, accountId, accountName, extra); } catch {}
    }

    function findAccount(accountId: string): any {
        try {
            const data = store.getAccounts();
            const accounts = Array.isArray(data?.accounts) ? data.accounts : [];
            return accounts.find((item: any) => String(item?.id || '') === accountId) || null;
        } catch {
            return null;
        }
    }

    function isQqAccount(account: any): boolean {
        return String(account?.platform || '').trim().toLowerCase() === 'qq';
    }

    function running(accountId: string): boolean {
        return typeof isAccountRunning === 'function' ? !!isAccountRunning(accountId) : false;
    }

    async function issueFreshCode(): Promise<{ code: string; nickname?: string; uin?: string }> {
        const qqLogin = require('../services/qq-login/service');
        const task = await qqLogin.createLoginTask();
        if (String(task?.status || '') !== 'confirmed') {
            throw new Error('NapCat 里的 QQ 未登录，需要重新扫码登录 QQ');
        }
        const result = await qqLogin.getMiniappCode(task.taskId);
        if (!result?.code) throw new Error('NapCat 未返回新的 QQ 授权 Code');
        return result;
    }

    async function doRelogin(accountId: string, reason: string): Promise<boolean> {
        const key = String(accountId || '').trim();
        const account = findAccount(key);
        if (!account || !isQqAccount(account)) return false;
        if (running(key)) return true;
        try {
            const result = await issueFreshCode();
            const code = String(result.code || '').trim();
            if (!code) throw new Error('NapCat 未返回新的 QQ 授权 Code');
            if (code === String(account.code || '')) throw new Error('NapCat 返回的 QQ Code 与旧 Code 相同');
            store.addOrUpdateAccount({ id: key, code, autoStart: true });
            const persisted = findAccount(key);
            if (!persisted || String(persisted.code || '') !== code) throw new Error('QQ Code 保存失败');
            if (running(key)) return true;
            const started = startWorker(persisted);
            if (started === false) throw new Error('账号启动被拒绝');
            attemptsByAccount.delete(key);
            safeAccountLog('qq_code_relogin', `已自动换取新的 QQ Code 并重新连接: ${account.name}`, key, account.name, { reason });
            safeLog('系统', `账号 ${account.name} 已自动换取新的 QQ Code 并重新连接`, { accountId: key, accountName: account.name, reason });
            return true;
        } catch (error: any) {
            const message = String(error?.message || error || '');
            safeAccountLog('qq_code_relogin_failed', `QQ 自动换 Code 失败: ${message}`, key, account.name, { reason });
            safeLog('错误', `账号 ${account.name} QQ 自动换 Code 失败: ${message}`, { accountId: key, accountName: account.name, reason });
            return false;
        }
    }

    function scheduleQqRelogin(accountId: string, reason: string): boolean {
        const key = String(accountId || '').trim();
        const account = findAccount(key);
        if (!account || !isQqAccount(account)) return false;
        if (pending.has(key) || inFlight.has(key)) return true;
        const attempt = attemptsByAccount.get(key) || 0;
        if (attempt >= RELOGIN_DELAYS_MS.length) {
            safeAccountLog('qq_code_relogin_blocked', 'QQ 自动换 Code 已重试多次仍失败，需要手动处理或重新扫码', key, account.name, { reason });
            return false;
        }
        const delayMs = RELOGIN_DELAYS_MS[attempt];
        const taskName = `qq_relogin_${key}`;
        pending.add(key);
        scheduler.clear(taskName);
        scheduler.setTimeoutTask(taskName, delayMs, async () => {
            pending.delete(key);
            attemptsByAccount.set(key, attempt + 1);
            let promise = inFlight.get(key);
            if (!promise) {
                promise = doRelogin(key, reason).finally(() => {
                    if (inFlight.get(key) === promise) inFlight.delete(key);
                });
                inFlight.set(key, promise);
            }
            const ok = await promise;
            if (ok) return;
            const latest = findAccount(key);
            if (!latest || !isQqAccount(latest) || running(key)) return;
            if (attempt + 1 < RELOGIN_DELAYS_MS.length) scheduleQqRelogin(key, reason);
            else attemptsByAccount.delete(key);
        });
        return true;
    }

    function onTerminalEvent(accountId: string, kind: string, payload: any = {}): boolean {
        const key = String(accountId || '').trim();
        const account = findAccount(key);
        if (!account || !isQqAccount(account)) return false;
        if (kind === 'ws_400' || kind === 'kickout' || kind === 'disconnect') {
            return scheduleQqRelogin(key, String(kind || 'terminal'));
        }
        return false;
    }

    function clearAccount(accountId: string): void {
        const key = String(accountId || '').trim();
        pending.delete(key);
        attemptsByAccount.delete(key);
        scheduler.clear(`qq_relogin_${key}`);
    }

    return {
        onTerminalEvent,
        onManualStart: clearAccount,
        onManualStop: clearAccount,
        forgetAccount: clearAccount,
        shutdown: () => { for (const id of pending) scheduler.clear(`qq_relogin_${id}`); pending.clear(); },
    };
}

module.exports = { createQqCodeRecoveryService };