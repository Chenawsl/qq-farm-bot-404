const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const workerSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'core', 'worker.ts'), 'utf8');
const automationSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'ranch', 'automation.ts'), 'utf8');

test('牧场 getRoutineState 分别下发总巡查与好友巡查的唤醒时间，并单独给出好友互动配额重置时间', () => {
    assert.match(automationSource, /if \(!isUnlocked\(\)\) return \{ doneToday: true, nextCheckAt: Infinity, ownNextCheckAt: Infinity, friendNextCheckAt: Infinity, friendQuotaResetAt: 0 \};/);
    assert.match(automationSource, /ownNextCheckAt: ownPending \? nextCheckAt : Infinity,/);
    assert.match(automationSource, /friendNextCheckAt: friendOn && \(friendWork \|\| !!pendingFriend\) \? nextFriendCheckAt : Infinity,/);
    assert.match(automationSource, /friendQuotaResetAt: Number\.isFinite\(friendQuotaResetAt\) \? friendQuotaResetAt : 0,/);
});

test('syncStatus 把两条牧场巡查剩余秒数与好友配额重置时间放进 nextChecks，无排期下发 -1', () => {
    assert.match(workerSource, /const ranchRoutine = ranchAutomation\.getRoutineState\(\);/);
    assert.match(workerSource, /const ranchRemainSec = Number\.isFinite\(ranchOwnNext\) \? Math\.max\(0, Math\.ceil\(\(ranchOwnNext - nowMs\) \/ 1000\)\) : -1;/);
    assert.match(workerSource, /const ranchFriendRemainSec = Number\.isFinite\(ranchFriendNext\) \? Math\.max\(0, Math\.ceil\(\(ranchFriendNext - nowMs\) \/ 1000\)\) : -1;/);
    assert.match(workerSource, /ranchRemainSec,\n        ranchFriendRemainSec,\n        ranchFriendQuotaResetAt:/);
});

test('启动与重启/重连重新随机好友巡查倒计时，且不在重启后立即触发好友清理', () => {
    assert.match(automationSource, /if \(!nextFriendCheckAt\) nextFriendCheckAt = Date\.now\(\) \+ rollFriendCheckInterval\(auto\);/);
    assert.match(automationSource, /resetSchedule: \(\) => \{[\s\S]{0,200}nextFriendCheckAt = Date\.now\(\) \+ rollFriendCheckInterval\(getAutomation\(\)\);/);
    assert.match(automationSource, /nextFriendCheckAt = Date\.now\(\) \+ rollFriendCheckInterval\(auto\);/);
});

test('好友巡查遍历全部符合要求的牧场好友，不再限制每轮三位', () => {
    assert.doesNotMatch(automationSource, /friendVisits < Math\.min\(3, friends\.length\)/);
    assert.match(automationSource, /for \(let friendIndex = startIndex; friendIndex < friends\.length; friendIndex\+\+\)/);
});
