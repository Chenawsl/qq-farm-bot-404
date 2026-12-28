// 本测试文件覆盖以下源文件（供契约测试追踪）：
// core/src/controllers/admin/giftcode-routes.ts
const assert = require('node:assert/strict');
const test = require('node:test');

// 用轻量桩替换鉴权中间件，只验证批量调度的顺序、上限与结果字段，不连真实服务端。
const middlewarePath = require.resolve('../dist/controllers/admin/middleware');
require.cache[middlewarePath] = {
    id: middlewarePath,
    filename: middlewarePath,
    loaded: true,
    exports: {
        createAuthRequired: () => (_req, _res, next) => next(),
        getAccId: (_ctx, req) => req.headers['x-account-id'] || 'acc-default',
        handleApiError: (res, error) => res.status(500).json({ ok: false, error: String(error?.message || 'error') }),
    },
};
const { mountGiftCodeRoutes } = require('../dist/controllers/admin/giftcode-routes');

function makeHarness(handler) {
    const routes = new Map();
    const app = {
        post(route, ...handlers) {
            routes.set(route, handlers);
        },
    };
    const calls = [];
    const ctx = {
        provider: {
            redeemGiftCode: async (accountId, code) => {
                calls.push(`${accountId}:${code}`);
                return handler(accountId, code);
            },
        },
    };
    mountGiftCodeRoutes(app, ctx);

    async function request(body, headers = {}) {
        const handlers = routes.get('/api/giftcode/redeem');
        assert.ok(handlers, '批量兑换路由未挂载');
        const req = { body, headers };
        let statusCode = 200;
        let payload;
        const res = {
            status(code) {
                statusCode = code;
                return this;
            },
            json(data) {
                payload = data;
                return this;
            },
        };
        for (const fn of handlers) {
            await new Promise((resolve, reject) => {
                const maybe = fn(req, res, err => err ? reject(err) : resolve());
                if (maybe && typeof maybe.then === 'function') maybe.then(resolve, reject);
            });
        }
        return { statusCode, payload };
    }
    return { calls, request };
}

test('codes 数组按「先码后号」串行展开，单条失败不影响后续且带 giftCode', async () => {
    const { calls, request } = makeHarness((accountId, code) => {
        if (code === 'BAD') throw Object.assign(new Error('礼包码无效或不存在'), { code: '1048002', serverCode: 1048002 });
        return { code, items: [], message: '兑换成功' };
    });
    const { statusCode, payload } = await request({
        codes: ['AAA', 'BAD'],
        accountIds: ['acc1', 'acc2'],
    });
    assert.equal(statusCode, 200);
    assert.equal(payload.ok, true);
    assert.deepEqual(calls, ['acc1:AAA', 'acc2:AAA', 'acc1:BAD', 'acc2:BAD']);
    assert.equal(payload.data.total, 4);
    assert.equal(payload.data.successCount, 2);
    assert.equal(payload.data.failedCount, 2);
    assert.equal(payload.data.codes.join(','), 'AAA,BAD');
    assert.equal(payload.data.code, 'AAA');
    assert.deepEqual(payload.data.results.map(item => [item.accountId, item.giftCode, item.ok]), [
        ['acc1', 'AAA', true],
        ['acc2', 'AAA', true],
        ['acc1', 'BAD', false],
        ['acc2', 'BAD', false],
    ]);
    // 旧字段兼容：成功时 code 是口令，失败时 code 是错误标识。
    assert.equal(payload.data.results[0].code, 'AAA');
    assert.equal(payload.data.results[2].code, '1048002');
});

test('只传 code 时行为向后兼容，默认取当前账号', async () => {
    const { calls, request } = makeHarness((_accountId, code) => ({ code, items: [], message: '兑换成功' }));
    const { statusCode, payload } = await request({ code: ' SINGLE ' }, { 'x-account-id': 'acc-current' });
    assert.equal(statusCode, 200);
    assert.deepEqual(calls, ['acc-current:SINGLE']);
    assert.equal(payload.data.code, 'SINGLE');
    assert.deepEqual(payload.data.codes, ['SINGLE']);
    assert.equal(payload.data.results[0].giftCode, 'SINGLE');
});

test('批量上限与非法口令在发出任何请求前就拒绝', async () => {
    const { calls, request } = makeHarness((_accountId, code) => ({ code, items: [], message: '兑换成功' }));
    const manyCodes = await request({ codes: Array.from({ length: 21 }, (_, i) => `C${i}`), accountIds: ['acc1'] });
    assert.equal(manyCodes.statusCode, 400);
    assert.match(manyCodes.payload.error, /最多兑换 20 个口令码/);

    const tooLong = await request({ codes: ['OK', 'X'.repeat(65)], accountIds: ['acc1'] });
    assert.equal(tooLong.statusCode, 400);
    assert.match(tooLong.payload.error, /第 2 个口令码/);

    const tooManyRequests = await request({
        codes: Array.from({ length: 20 }, (_, i) => `C${i}`),
        accountIds: Array.from({ length: 20 }, (_, i) => `acc${i}`),
    });
    assert.equal(tooManyRequests.statusCode, 400);
    assert.match(tooManyRequests.payload.error, /最多发起 100 次兑换/);
    assert.equal(calls.length, 0, '校验失败时不能发出任何兑换请求');
});
