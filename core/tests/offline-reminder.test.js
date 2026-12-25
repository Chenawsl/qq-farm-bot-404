const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
    createReloginReminderService,
    formatAccountLabel,
    appendAccountLabel,
} = require('../dist/runtime/relogin-reminder');

const ROOT = path.resolve(__dirname, '../..');
function readRepoFile(relative) {
    return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

function createHarness(overrides = {}) {
    const sent = [];
    const logs = [];
    const cfg = {
        channel: 'wecombot',
        endpoint: '',
        token: 'test-token',
        secret: '',
        title: '账号下线提醒',
        msg: '账号下线',
        offlineDeleteSec: 0,
        ...(overrides.cfg || {}),
    };
    const service = createReloginReminderService({
        store: {
            getOfflineReminder: () => cfg,
            ...(overrides.store || {}),
        },
        sendPushooMessage: async (payload) => {
            sent.push(payload);
            return { ok: true, code: 0, msg: 'ok', raw: { errcode: 0 } };
        },
        log: (tag, msg, extra) => logs.push({ tag, msg, extra }),
    });
    return { service, sent, logs, cfg };
}

test('formatAccountLabel 优先展示账号名并附带 ID 以区分重名账号', () => {
    assert.equal(formatAccountLabel('喧嚣', '1'), '喧嚣（ID: 1）');
    assert.equal(formatAccountLabel('喧嚣', ''), '喧嚣');
    assert.equal(formatAccountLabel('', '1'), 'ID: 1');
    assert.equal(formatAccountLabel('   ', '  '), '');
});

test('appendAccountLabel 在推送正文追加账号标识且不重复', () => {
    assert.equal(appendAccountLabel('账号下线', '喧嚣', '1'), '账号下线\n账号：喧嚣（ID: 1）');
    assert.equal(appendAccountLabel('账号下线', '', '1'), '账号下线\n账号：ID: 1');
    assert.equal(appendAccountLabel('账号下线', '', ''), '账号下线');
    assert.equal(
        appendAccountLabel('账号下线\n账号：喧嚣（ID: 1）', '喧嚣', '1'),
        '账号下线\n账号：喧嚣（ID: 1）',
    );
    assert.equal(
        appendAccountLabel('喧嚣 触发了购买提醒', '喧嚣', '1'),
        '喧嚣 触发了购买提醒',
    );
});

test('下线提醒正文携带账号名称与 ID，兼容只发送 content 的推送渠道', async () => {
    const { service, sent } = createHarness();

    await service.triggerOfflineReminder({ accountId: '1', accountName: '喧嚣', reason: 'kickout:other' });

    assert.equal(sent.length, 1);
    assert.equal(sent[0].title, '账号下线提醒 喧嚣');
    assert.match(sent[0].content, /^账号下线\n账号：喧嚣（ID: 1）$/);
});

test('缺少账号名时下线提醒正文仍带账号 ID', async () => {
    const { service, sent } = createHarness();

    await service.triggerOfflineReminder({ accountId: '3', reason: 'disconnect:ws_close:unknown:1006' });

    assert.equal(sent.length, 1);
    assert.equal(sent[0].title, '账号下线提醒');
    assert.match(sent[0].content, /^账号下线\n账号：ID: 3$/);
});

test('普通事件推送同样在正文附带账号标识', async () => {
    const { service, sent } = createHarness();

    await service.sendConfiguredPush({
        title: '神秘商人到货',
        content: '神秘商人已到货',
        accountId: '2',
        accountName: '永远',
        logLabel: '事件提醒',
    });

    assert.equal(sent.length, 1);
    assert.equal(sent[0].title, '神秘商人到货 永远');
    assert.match(sent[0].content, /^神秘商人已到货\n账号：永远（ID: 2）$/);
});

test('下线提醒测试接口与设置页说明使用同一套账号标识', () => {
    const routes = readRepoFile('core/src/controllers/admin/account-routes.ts');
    assert.match(routes, /appendAccountLabel\([^\n]*sampleName, sampleId\)/);
    assert.match(routes, /formatAccountLabel\(sampleName, sampleId\)/);

    const card = readRepoFile('web/src/components/settings/OfflineReminderCard.vue');
    assert.match(card, /自动附带下线账号名称与 ID/);

    const reminder = readRepoFile('core/src/runtime/relogin-reminder.ts');
    assert.match(reminder, /function appendAccountLabel\(/);
    assert.match(reminder, /const content = appendAccountLabel\(/);
});
