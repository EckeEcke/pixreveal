const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vue = require('vue');

function load(file, bindings = {}) {
  const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const stripped = ts.factory.updateSourceFile(ast, ast.statements.filter(node => !ts.isImportDeclaration(node)));
  const code = ts.transpileModule(ts.createPrinter().printFile(stripped), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  new Function('exports', ...Object.keys(bindings), code)(exports, ...Object.values(bindings));
  return exports;
}
const behavior = load('src/data/partyBots.ts');
const partyScoring = load('src/utils/partyScoring.ts');
const powerupTypes = ['darken', 'freeze', 'xlz', 'devil', 'rotate', 'fart', 'angel', 'wheel'];
let nameIndex = 0;
const requestedNameLengths = [];
const { usePartyBots } = load('src/composables/usePartyBots.ts', {
  ref: vue.ref, getRandomUserName: maxLength => {
    requestedNameLengths.push(maxLength);
    return `RandomName${++nameIndex}`;
  },
  MAX_PLAYERS_PARTY_NON_HOST: 10, POWERUP_TYPES: powerupTypes, ...behavior,
});
const instant = {
  buzzChances: [{ revealed: .1, chance: 1 }], correctChance: 1, powerupChance: 1,
  buzzDelayMs: [100, 100], answerDelayMs: [500, 500],
};
function clock() {
  let now = 100000, nextId = 0;
  const original = Date.now;
  const tasks = new Map();
  Date.now = () => now;
  return {
    workerSetTimeout(fn, delay) { tasks.set(++nextId, { fn, at: now + delay }); return nextId; },
    workerSetInterval(fn, delay) { tasks.set(++nextId, { fn, at: now + delay, interval: delay }); return nextId; },
    workerClearTimeout: id => tasks.delete(id), workerClearInterval: id => tasks.delete(id),
    advance(ms) {
      const until = now + ms;
      for (;;) {
        const first = [...tasks].filter(([, task]) => task.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
        if (!first) break;
        const [id, task] = first;
        now = task.at;
        if (task.interval) task.at += task.interval; else tasks.delete(id);
        task.fn();
      }
      now = until;
    },
    restore() { Date.now = original; },
  };
}
function controller() {
  const state = { manage: true, running: true, round: 0, buzzer: 'open', active: null, ready: false,
    humans: ['Human'], frozen: new Set(), excluded: new Set(), answers: [], buzzes: [], powerups: [] };
  const api = usePartyBots({
    canManage: () => state.manage, canAct: () => state.running, getHumanNames: () => state.humans,
    getRoundIndex: () => state.round, getBuzzerState: () => state.buzzer, getActivePlayerId: () => state.active,
    isAnswerReady: () => state.ready, canParticipate: id => !state.excluded.has(id), isFrozen: id => state.frozen.has(id),
    getAnswerOptions: () => [{ title: 'Right', isCorrect: true }, { title: 'Wrong', isCorrect: false }],
    getCorrectChance: (_id, baseChance) => baseChance,
    buzz(id) { state.buzzes.push(id); state.active = id; state.buzzer = 'answering'; },
    answer(id, correct, title) { state.answers.push({ id, correct, title }); state.buzzer = 'locked'; },
    usePowerup(id, type) { state.powerups.push({ id, type }); return true; },
  });
  api.addBot();
  api.bots.value[0].behavior = structuredClone(instant);
  return { api, state, bot: api.bots.value[0] };
}

test('bots use random identities, obey the ten-player limit and cannot be managed during a game', () => {
  const h = controller();
  assert.match(h.bot.username, /^RandomName/);
  assert.ok(requestedNameLengths.every(length => length === 10));
  assert.match(h.bot.playerId, /^bot-/);
  assert.equal(h.bot.avatarSpriteSheet, 'classic');
  assert.ok(h.bot.avatarIndex >= 0 && h.bot.avatarIndex < 36);
  for (let i = 0; i < 15; i++) h.api.addBot();
  assert.equal(h.api.bots.value.length, 9);
  assert.equal(new Set(h.api.bots.value.map(bot => bot.playerId)).size, 9);
  h.state.manage = false;
  h.api.removeBot(h.bot.playerId);
  assert.equal(h.api.bots.value.length, 9);
  h.state.manage = true;
  h.api.removeBot(h.bot.playerId);
  assert.equal(h.api.bots.value.length, 8);
  assert.equal(h.api.bots.value.some(bot => bot.playerId === h.bot.playerId), false);
  h.state.humans = [];
  h.api.addBot(); h.api.addBot();
  assert.equal(h.api.bots.value.length, 9, 'one slot stays available for the first phone player');
});

test('each reveal checkpoint rolls only once, independent of tick frequency, and resets next round', () => {
  const h = controller(), time = clock(), random = Math.random;
  let calls = 0;
  Math.random = () => { calls++; return .5; };
  try {
    h.bot.behavior.buzzChances = [{ revealed: .1, chance: .01 }, { revealed: .2, chance: 1 }];
    h.api.tick(.1, true);
    const initialCalls = calls;
    for (let i = 0; i < 100; i++) h.api.tick(.1, true);
    assert.equal(calls, initialCalls);
    assert.equal(h.state.buzzes.length, 0);
    h.api.tick(.2, true); time.advance(99); h.api.tick(.2, true);
    assert.equal(h.state.buzzes.length, 0);
    time.advance(1); h.api.tick(.2, true);
    assert.equal(h.state.buzzes.length, 1);
    h.state.round++; h.state.buzzer = 'open'; h.state.active = null;
    h.api.tick(.1, true); time.advance(500); h.api.tick(.1, true);
    assert.equal(h.state.buzzes.length, 1);
  } finally { Math.random = random; time.restore(); }
});

test('bots wait for the buzz transition, answer delay and freeze, and use the configured accuracy', () => {
  const h = controller(), time = clock();
  try {
    h.api.tick(.2, true); time.advance(100); h.api.tick(.2, true);
    time.advance(3000); h.api.tick(.2, false);
    assert.equal(h.state.answers.length, 0);
    h.state.ready = true;
    h.api.tick(.2, false); time.advance(499); h.api.tick(.2, false);
    assert.equal(h.state.answers.length, 0);
    h.state.frozen.add(h.bot.playerId); time.advance(1); h.api.tick(.2, false);
    assert.equal(h.state.answers.length, 0);
    h.state.frozen.clear(); h.api.tick(.2, false);
    assert.deepEqual(h.state.answers, [{ id: h.bot.playerId, correct: true, title: 'Right' }]);
    assert.equal(behavior.choosePartyBotAnswer([{ title: 'Right', isCorrect: true }, { title: 'Wrong', isCorrect: false }], 0, () => .5).title, 'Wrong');
  } finally { time.restore(); }
});

test('paused reveals, excluded players, removed bots and stopped games cannot buzz', () => {
  const h = controller(), time = clock();
  try {
    h.api.tick(.5, false); time.advance(1000); h.api.tick(.5, false);
    assert.equal(h.state.buzzes.length, 0);
    h.state.excluded.add(h.bot.playerId); h.api.tick(.5, true); time.advance(1000); h.api.tick(.5, true);
    assert.equal(h.state.buzzes.length, 0);
    h.state.excluded.clear(); h.api.tick(.5, true);
    h.state.running = false; time.advance(1000); h.api.tick(.5, true);
    assert.equal(h.state.buzzes.length, 0);
    h.state.running = true; h.api.removeBot(h.bot.playerId); h.api.tick(1, true);
    assert.equal(h.state.buzzes.length, 0);
  } finally { time.restore(); }
});

test('bots spend only awarded powerups, try once per round and cannot act while frozen', () => {
  const h = controller(), time = clock();
  h.bot.behavior.buzzChances = [];
  try {
    h.api.tick(.9, true);
    assert.equal(h.state.powerups.length, 0);
    assert.equal(h.api.receivePowerup('human'), false);
    assert.equal(h.api.receivePowerup(h.bot.playerId), true);
    h.state.round++;
    h.state.frozen.add(h.bot.playerId); h.api.tick(.9, true);
    assert.equal(h.state.powerups.length, 0);
    h.state.frozen.clear(); h.api.tick(.9, true);
    assert.equal(h.state.powerups.length, 1);
    for (let i = 0; i < 100; i++) h.api.tick(1, true);
    assert.equal(h.state.powerups.length, 1);
    h.state.round++; h.api.tick(1, true);
    assert.equal(h.state.powerups.length, 1);
  } finally { time.restore(); }
});

function party() {
  const time = clock(), events = [], scope = vue.effectScope();
  const channel = vue.reactive({ isHost: true, mode: 'party', currentRoomId: 'E1234', playerId: 'host', onlineGameRunning: false,
    activeChannel: { bind() {}, unbind() {}, trigger: (...args) => events.push(args) },
    playersOnline: [{ playerId: 'human', username: 'Human', avatarIndex: 2, isOnline: true, isHost: false }],
    setGameRunning(value) { this.onlineGameRunning = value; },
  });
  const round = () => ({ answer: 'Right', data: [[1, 2], [3, 4]], options: [{ title: 'Right', isCorrect: true }, { title: 'Wrong', isCorrect: false }] });
  const game = vue.reactive({ currentRoundIndex: 0, rounds: [round(), round()], isGameOver: false, gameState: 'starting',
    get currentRound() { return this.rounds[this.currentRoundIndex]; },
    prepareGame() { this.currentRoundIndex = 0; this.isGameOver = false; }, setGameState(value) { this.gameState = value; },
    nextRound() { this.currentRoundIndex++; }, addSuddenDeathRound() { this.rounds.push(round()); this.currentRoundIndex = this.rounds.length - 1; },
  });
  const sound = { playSound() {} }, router = { push() {} };
  const config = vue.reactive({ revealTime: 15, maxRounds: 5, powerupAwardsEnabled: true });
  const { usePowerups } = load('src/composables/usePowerups.ts', { ref: vue.ref, computed: vue.computed, useSoundStore: () => sound, ...time });
  const { useSuddenDeath } = load('src/composables/useSuddenDeath.ts', { ref: vue.ref });
  const store = scope.run(() => load('src/stores/party.ts', {
    defineStore: (_, factory) => factory, ref: vue.ref, computed: vue.computed, watch: vue.watch,
    useChannelStore: () => channel, useGameStore: () => game, useConfigStore: () => config,
    useSoundStore: () => sound, useRouter: () => router, MAX_PLAYERS_PARTY_NON_HOST: 10,
    usePartyBots, usePowerups, useSuddenDeath, getPartyBotCorrectChance: behavior.getPartyBotCorrectChance,
    ...partyScoring,
    useBuzzerRetry: () => ({ reset() {} }), useAnswerRetry: () => ({ reset() {} }),
    usePartyHeartbeat: () => ({ markHostActivity() {}, start() {}, stop() {}, reset() {}, playerLastSeen: vue.ref({}) }),
    useAchievementsStore: () => ({ unlock() {} }),
    addCumulativeStars: () => 0,
    ...time,
  }).usePartyStore());
  return { store, channel, game, config, events, time, async flush() { await vue.nextTick(); },
    dispose() { store.reset(); scope.stop(); time.restore(); } };
}

test('party double points apply to correct answers in the last five rounds only for 10+ round games', () => {
  const { getPartyAnswerPoints, getPartyDoublePointsStartRound } = partyScoring;
  assert.equal(getPartyDoublePointsStartRound(9), null);
  assert.equal(getPartyDoublePointsStartRound(10), 6);
  assert.equal(getPartyDoublePointsStartRound(15), 11);
  assert.equal(getPartyAnswerPoints(true, 4, 10), 1);
  assert.equal(getPartyAnswerPoints(true, 5, 10), 2);
  assert.equal(getPartyAnswerPoints(true, 10, 15), 2);
  assert.equal(getPartyAnswerPoints(false, 5, 10), -2);
  assert.equal(getPartyAnswerPoints(true, 8, 9), 1);
});

test('a phone player and bot play through host scoring, exclusion, next round and replay', () => {
  const h = party();
  try {
    h.store.addBot();
    h.store.bots.value[0].behavior = { ...structuredClone(instant), correctChance: 0 };
    const id = h.store.bots.value[0].playerId;
    h.store.startGame(); h.store.openBuzzer();
    assert.equal(h.store.players.value.length, 2);
    h.store.tickBots(.2, true); h.time.advance(100); h.store.tickBots(.2, true);
    assert.equal(h.store.activePlayerId.value, id);
    h.store.startAnswerPhase(); h.store.tickBots(.2, false);
    h.time.advance(500); h.store.tickBots(.2, false);
    assert.equal(h.store.players.value.find(player => player.playerId === id).points, -2);
    assert.deepEqual(h.store.buzzedPlayerIds.value, [id]);
    assert.equal(h.store.buzzerState.value, 'open');
    h.store.tickBots(1, true); h.time.advance(1000); h.store.tickBots(1, true);
    assert.equal(h.store.activePlayerId.value, null);
    assert.equal(h.store.handleBuzz('human'), true);
    h.store.startAnswerPhase(); h.store.resolveAnswer('human', true, 'Right');
    assert.equal(h.store.players.value[0].points, 1);
    h.store.nextRound(); h.store.openBuzzer();
    assert.deepEqual(h.store.buzzedPlayerIds.value, []);
    h.store.bots.value[0].behavior.correctChance = 1;
    h.store.tickBots(.5, true); h.time.advance(100); h.store.tickBots(.5, true);
    h.store.startAnswerPhase(); h.store.tickBots(.5, false); h.time.advance(500); h.store.tickBots(.5, false);
    assert.equal(h.store.players.value.find(player => player.playerId === id).points, -1);
    h.store.endGame(); h.store.reset({ keepEvents: true });
    assert.equal(h.store.bots.value.length, 1);
    h.store.startGame();
    assert.equal(h.store.players.value.find(player => player.playerId === id).points, 0);
  } finally { h.dispose(); }
});

test('host guards forbid bot-only starts, invalid buzzes and capacity overflow', () => {
  const h = party();
  try {
    h.channel.playersOnline = [];
    h.store.addBot(); h.store.addBot(); h.store.startGame();
    assert.equal(h.channel.onlineGameRunning, false);
    h.channel.playersOnline = [{ playerId: 'human', username: 'Human', avatarIndex: 0, isOnline: true, isHost: false }];
    h.store.startGame(); h.store.openBuzzer();
    assert.equal(h.store.handleBuzz('unknown'), false);
    h.store.buzzedPlayerIds.value.push('human');
    assert.equal(h.store.handleBuzz('human'), false);
    h.store.buzzedPlayerIds.value = [];
    h.store.freezeUntilAt.value = Date.now() + 4000;
    h.store.freezeByPlayerId.value = h.store.bots.value[0].playerId;
    assert.equal(h.store.handleBuzz('human'), false);
    const { isLobbyOverCapacityAfterJoin } = load('src/composables/useMemberEvents.ts', { MAX_PLAYERS_PARTY_NON_HOST: 10, MAX_PLAYERS_REGULAR: 10 });
    assert.equal(isLobbyOverCapacityAfterJoin(h.channel.playersOnline, 'party', 9), false);
    assert.equal(isLobbyOverCapacityAfterJoin(h.channel.playersOnline, 'party', 10), true);
  } finally { h.dispose(); }
});

test('bots receive real last-place awards and apply powerups with their own identity', () => {
  const h = party();
  try {
    h.store.addBot(); const bot = h.store.bots.value[0];
    bot.behavior = { ...structuredClone(instant), buzzChances: [] };
    h.store.startGame(); h.store.openBuzzer();
    h.store.players.value.find(player => player.playerId === bot.playerId).points = -5;
    h.store.skipRound();
    assert.equal(h.events.some(([name]) => name === 'client-party-powerup-award'), false);
    h.store.nextRound(); h.store.openBuzzer(); h.store.tickBots(.9, true);
    const player = h.store.players.value.find(player => player.playerId === bot.playerId);
    assert.equal(player.powerupsUsed, 1);
    const state = h.events.filter(([name]) => name === 'client-party-state').at(-1)[1].state;
    assert.ok([state.darkenByPlayerId, state.freezeByPlayerId, state.xlzByPlayerId, state.devilByPlayerId, state.rotateByPlayerId, state.fartByPlayerId].includes(bot.playerId));
  } finally { h.dispose(); }
});

test('host can disable last-place power-up awards', () => {
  const h = party();
  try {
    h.config.powerupAwardsEnabled = false;
    h.store.startGame();
    h.store.skipRound();
    assert.equal(h.events.some(([name]) => name === 'client-party-powerup-award'), false);
  } finally { h.dispose(); }
});

test('sudden death bots respect eligibility and final failed survivor ends the round', () => {
  const h = party();
  try {
    h.store.addBot(); h.store.addBot();
    for (const bot of h.store.bots.value) bot.behavior = structuredClone(instant);
    h.store.startGame();
    const contenders = h.store.players.value.filter(player => player.playerId !== 'human');
    h.store.startSuddenDeath(contenders);
    const [first, second] = contenders;
    assert.equal(h.store.handleBuzz('human'), false);
    h.store.handleBuzz(first.playerId); h.store.startAnswerPhase();
    h.store.resolveAnswer(first.playerId, false, 'Wrong');
    assert.deepEqual(h.store.suddenDeathPlayerIds.value, [second.playerId]);
    assert.equal(h.store.handleBuzz(first.playerId), false);
    h.store.handleBuzz(second.playerId); h.store.startAnswerPhase();
    h.store.resolveAnswer(second.playerId, false, 'Wrong');
    assert.equal(h.store.roundResult.value, 'incorrect');
  } finally { h.dispose(); }
});

test('room changes clear bots and pending actions instead of leaking them into another room', async () => {
  const h = party();
  try {
    h.store.addBot(); await h.flush();
    h.channel.currentRoomId = 'E5678'; await h.flush();
    assert.equal(h.store.bots.value.length, 0);
  } finally { h.dispose(); }
});

test('active powerup penalties combine without permanently changing a bot profile', () => {
  const base = .85;
  for (const type of ['darken', 'rotate', 'xlz', 'devil', 'fart']) {
    assert.ok(behavior.getPartyBotCorrectChance(base, [type]) < base, type);
  }
  assert.equal(behavior.getPartyBotCorrectChance(base, ['xlz']), .5525);
  assert.ok(behavior.getPartyBotCorrectChance(base, ['xlz', 'devil']) < .5525);
  assert.equal(behavior.getPartyBotCorrectChance(base, []), base);
  assert.equal(behavior.getPartyBotCorrectChance(0, ['darken']), 0);
});

test('host bot answers use active sabotage at click time, then recover their normal accuracy', () => {
  const h = party(), random = Math.random;
  Math.random = () => .7;
  try {
    h.store.addBot();
    h.store.bots.value[0].behavior = { ...structuredClone(instant), correctChance: .85 };
    const id = h.store.bots.value[0].playerId;
    h.store.startGame(); h.store.openBuzzer();
    h.store.tickBots(.2, true); h.time.advance(100); h.store.tickBots(.2, true);
    h.store.startAnswerPhase(); h.store.tickBots(.2, false);
    h.store.triggerXlz(); // Added after buzzing: must still affect the answer.
    h.time.advance(500); h.store.tickBots(.2, false);
    assert.equal(h.store.players.value.find(player => player.playerId === id).wrongAnswers, 1);
    assert.equal(h.store.isXlzActive.value, false);
    h.store.nextRound(); h.store.openBuzzer();
    h.store.tickBots(.2, true); h.time.advance(100); h.store.tickBots(.2, true);
    h.store.startAnswerPhase(); h.store.tickBots(.2, false);
    h.time.advance(500); h.store.tickBots(.2, false);
    const player = h.store.players.value.find(player => player.playerId === id);
    assert.equal(player.correctAnswers, 1);
    assert.equal(h.store.bots.value[0].behavior.correctChance, .85);
  } finally { Math.random = random; h.dispose(); }
});

test('fart does not penalize its owner, and expired visual effects do not penalize later answers', () => {
  const random = Math.random;
  Math.random = () => .8;
  try {
    for (const scenario of ['fart-owner', 'fart-victim', 'expired-darken']) {
      const h = party();
      try {
        h.store.addBot();
        h.store.bots.value[0].behavior = { ...structuredClone(instant), correctChance: .85 };
        const id = h.store.bots.value[0].playerId;
        h.store.startGame(); h.store.openBuzzer();
        if (scenario === 'expired-darken') {
          h.store.triggerDarken(); h.time.advance(4001);
          assert.equal(h.store.isDarken.value, false);
        } else {
          h.store.fartCharges.value = 2;
          h.store.fartByPlayerId.value = scenario === 'fart-owner' ? id : 'human';
        }
        h.store.tickBots(.2, true); h.time.advance(100); h.store.tickBots(.2, true);
        h.store.startAnswerPhase(); h.store.tickBots(.2, false);
        h.time.advance(500); h.store.tickBots(.2, false);
        const player = h.store.players.value.find(player => player.playerId === id);
        assert.equal(player.correctAnswers, scenario === 'fart-victim' ? 0 : 1, scenario);
      } finally { h.dispose(); }
    }
  } finally { Math.random = random; }
});
