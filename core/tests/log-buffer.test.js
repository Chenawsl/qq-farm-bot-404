const test = require('node:test');
const assert = require('node:assert/strict');
const { getLogModule, pruneLogsByModule, MODULE_LOG_LIMIT } = require('../dist/runtime/log-buffer');
const { createRuntimeState } = require('../dist/runtime/runtime-state');
const { createWorkerManager } = require('../dist/runtime/worker-manager');
const { createDataProvider } = require('../dist/runtime/data-provider');

// 静态契约：core/src/runtime/log-buffer.ts、core/src/runtime/runtime-state.ts、
// core/src/runtime/worker-manager.ts、core/src/runtime/data-provider.ts、
// web/src/stores/status.ts、web/src/utils/runtime-log.ts 共同使用按模块分桶的日志裁剪。

function entry(module, i) {
    return { ts: i, tag: module === 'ranch' ? '牧场' : '系统', msg: `${module}-${i}`, meta: { module }, accountId: '1' };
}

test('模块归一化：优先 meta.module，其次按 tag 映射', () => {
    assert.equal(getLogModule(entry('ranch', 1)), 'ranch');
    assert.equal(getLogModule({ tag: '牧场', meta: {} }), 'ranch');
    assert.equal(getLogModule({ tag: '农场', meta: {} }), 'farm');
    assert.equal(getLogModule({ tag: '未知模块', meta: {} }), '未知模块');
    assert.equal(getLogModule({ tag: '', meta: {} }), 'system');
});

test('按模块分桶：高频模块不挤掉低频牧场日志，各模块保留最近 limit 条', () => {
    const logs = [];
    for (let i = 0; i < 1200; i++) logs.push(entry('system', i));
    for (let i = 0; i < 1200; i++) logs.push(entry('activity', i));
    for (let i = 0; i < 8; i++) logs.push(entry('ranch', i));
    pruneLogsByModule(logs);

    assert.equal(logs.length, 2 * MODULE_LOG_LIMIT + 8);
    assert.equal(logs.filter(l => l.meta.module === 'ranch').length, 8);
    assert.deepEqual(logs.filter(l => l.meta.module === 'ranch').map(l => l.msg), Array.from({ length: 8 }, (_, i) => `ranch-${i}`));
    assert.equal(logs.filter(l => l.meta.module === 'system').length, MODULE_LOG_LIMIT);
    assert.equal(logs.filter(l => l.meta.module === 'system')[0].msg, `system-${1200 - MODULE_LOG_LIMIT}`);
    assert.equal(logs.filter(l => l.meta.module === 'activity').length, MODULE_LOG_LIMIT);
    assert.equal(logs.filter(l => l.meta.module === 'activity').at(-1).msg, 'activity-1199');
});

test('按模块分桶：同一数组引用原地裁剪，且按时间顺序保留', () => {
    const logs = [];
    for (let i = 0; i < 700; i++) logs.push(entry('system', i));
    const ref = logs;
    pruneLogsByModule(logs, 100);
    assert.equal(logs, ref);
    assert.equal(logs.length, 100);
    assert.deepEqual(logs.map(l => l.ts), Array.from({ length: 100 }, (_, i) => 600 + i));
});

test('runtime-state 写入日志时按模块分桶，getLogs 仍能按模块取到牧场日志', () => {
    const state = createRuntimeState({ store: { getConfigSnapshot: () => ({}) }, operationKeys: [] });
    for (let i = 0; i < 1200; i++) {
        state.log('系统', `sys-${i}`, { module: 'system', accountId: '1' });
    }
    for (let i = 0; i < 6; i++) {
        state.log('牧场', `ranch-${i}`, { module: 'ranch', event: 'ranch_clean', accountId: '1' });
    }
    const provider = createDataProvider({
        workers: {},
        globalLogs: state.globalLogs,
        accountLogs: state.accountLogs,
        store: {},
        getAccounts: () => [],
        callWorkerApi: async () => null,
        buildDefaultStatus: () => ({}),
        normalizeStatusForPanel: data => data,
        filterLogs: state.filterLogs,
        addAccountLog: state.addAccountLog,
        nextConfigRevision: state.nextConfigRevision,
        broadcastConfigToWorkers: () => {},
        buildConfigSnapshotForAccount: state.buildConfigSnapshotForAccount,
        startWorker: () => false,
        stopWorker: () => {},
        restartWorker: () => {},
    });
    const ranchLogs = provider.getLogs('1', { limit: 500, module: 'ranch' });
    assert.equal(ranchLogs.length, 6);
    assert.deepEqual(ranchLogs.map(l => l.msg), Array.from({ length: 6 }, (_, i) => `ranch-${i}`));
    assert.equal(provider.getLogs('1', { limit: 500, module: 'system' }).length, MODULE_LOG_LIMIT);
    assert.equal(typeof createWorkerManager, 'function');
});
