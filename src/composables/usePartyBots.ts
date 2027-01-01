import { ref } from "vue";
import { getRandomUserName } from "@/utils/random";
import { MAX_PLAYERS_PARTY_NON_HOST } from "@/stores/channel.constants";
import { POWERUP_TYPES, type PowerupType } from "@/composables/usePowerups";
import { PARTY_BOT_BEHAVIORS, choosePartyBotAnswer, type PartyBot } from "@/data/partyBots";
import type { RoundOption } from "@/types/game";

interface PartyBotsOptions {
  canManage: () => boolean;
  canAct: () => boolean;
  getHumanNames: () => string[];
  getRoundIndex: () => number;
  getBuzzerState: () => string;
  getActivePlayerId: () => string | null;
  isAnswerReady: () => boolean;
  canParticipate: (id: string) => boolean;
  isFrozen: (id: string) => boolean;
  getAnswerOptions: () => RoundOption[];
  getCorrectChance: (id: string, baseChance: number) => number;
  buzz: (id: string) => void;
  answer: (id: string, correct: boolean, title: string) => void;
  usePowerup: (id: string, type: PowerupType) => boolean;
}

interface BotRoundState {
  checkpoint: number;
  wantsToBuzz: boolean;
  buzzAt: number | null;
  answerAt: number | null;
  powerupChecked: boolean;
  powerupAt: number;
}

export function usePartyBots(options: PartyBotsOptions) {
  const bots = ref<PartyBot[]>([]);
  const inventories = new Map<string, PowerupType[]>();
  const states = new Map<string, BotRoundState>();
  const botNameMaxLength = 10;
  let roundIndex: number | null = null;
  const delay = ([min, max]: [number, number]) => min + Math.random() * (max - min);

  const resetActions = () => {
    states.clear();
    roundIndex = null;
  };
  const resetMatch = () => {
    resetActions();
    inventories.clear();
  };
  const clear = () => {
    resetMatch();
    bots.value = [];
  };
  const addBot = () => {
    const humans = options.getHumanNames();
    if (!options.canManage() || Math.max(1, humans.length) + bots.value.length >= MAX_PLAYERS_PARTY_NON_HOST) return;
    const names = new Set([...humans, ...bots.value.map(bot => bot.username)].map(name => name.toLowerCase()));
    let username = getRandomUserName(botNameMaxLength);
    for (let attempt = 0; names.has(username.toLowerCase()) && attempt < 20; attempt++) {
      username = getRandomUserName(botNameMaxLength);
    }
    const behavior = PARTY_BOT_BEHAVIORS[Math.floor(Math.random() * PARTY_BOT_BEHAVIORS.length)]!;
    bots.value.push({
      playerId: `bot-${crypto.randomUUID()}`,
      username,
      avatarIndex: Math.floor(Math.random() * 36),
      avatarSpriteSheet: "classic",
      behavior: structuredClone(behavior),
    });
  };
  const removeBot = (id: string) => {
    if (!options.canManage()) return;
    bots.value = bots.value.filter(bot => bot.playerId !== id);
    inventories.delete(id);
    states.delete(id);
  };
  const receivePowerup = (id: string, allowWheel = false) => {
    if (!bots.value.some(bot => bot.playerId === id)) return false;
    const inventory = inventories.get(id) ?? [];
    const available = POWERUP_TYPES.filter(
      type => !inventory.includes(type) && (type !== "wheel" || allowWheel),
    );
    const type = available[Math.floor(Math.random() * available.length)];
    if (type) inventories.set(id, [...inventory, type].slice(-3));
    return true;
  };

  // Called by the host screen with the canvas's actual visible-pixel ratio.
  const tick = (revealed: number, canReveal: boolean) => {
    if (!options.canAct()) {
      resetActions();
      return;
    }
    if (roundIndex !== options.getRoundIndex()) {
      resetActions();
      roundIndex = options.getRoundIndex();
    }
    const now = Date.now();
    const due: PartyBot[] = [];
    for (const bot of bots.value) {
      let state = states.get(bot.playerId);
      if (!state) {
        state = { checkpoint: 0, wantsToBuzz: false, buzzAt: null, answerAt: null,
          powerupChecked: false, powerupAt: 0.15 + Math.random() * 0.5 };
        states.set(bot.playerId, state);
      }
      const eligible = options.canParticipate(bot.playerId);
      const frozen = options.isFrozen(bot.playerId);

      if (options.getBuzzerState() === "answering" && options.getActivePlayerId() === bot.playerId && options.isAnswerReady()) {
        if (state.answerAt === null) state.answerAt = now + delay(bot.behavior.answerDelayMs);
        if (!frozen && eligible && now >= state.answerAt) {
          const chance = options.getCorrectChance(bot.playerId, bot.behavior.correctChance);
          const answer = choosePartyBotAnswer(options.getAnswerOptions(), chance);
          if (answer) options.answer(bot.playerId, answer.isCorrect, answer.title);
          state.answerAt = null;
        }
      } else {
        state.answerAt = null;
      }

      if (!canReveal || options.getBuzzerState() !== "open" || !eligible || frozen) {
        state.buzzAt = null;
        continue;
      }
      if (!state.powerupChecked && revealed >= state.powerupAt) {
        state.powerupChecked = true;
        if (Math.random() < bot.behavior.powerupChance) {
          const inventory = inventories.get(bot.playerId) ?? [];
          const available = [...inventory];
          // One attempt per round; temporarily unavailable effects stay in the inventory.
          while (available.length) {
            const index = Math.floor(Math.random() * available.length);
            const type = available.splice(index, 1)[0]!;
            if (options.usePowerup(bot.playerId, type)) {
              inventory.splice(inventory.indexOf(type), 1);
              break;
            }
          }
        }
      }
      // A freeze used earlier in this tick applies immediately to the remaining bots.
      if (options.isFrozen(bot.playerId)) {
        state.buzzAt = null;
        continue;
      }
      while (!state.wantsToBuzz && state.checkpoint < bot.behavior.buzzChances.length) {
        const checkpoint = bot.behavior.buzzChances[state.checkpoint]!;
        if (revealed < checkpoint.revealed) break;
        state.checkpoint++;
        if (Math.random() < checkpoint.chance) state.wantsToBuzz = true;
      }
      if (state.wantsToBuzz) {
        if (state.buzzAt === null) state.buzzAt = now + delay(bot.behavior.buzzDelayMs);
        if (now >= state.buzzAt) due.push(bot);
      }
    }
    const ready = due.filter(bot => !options.isFrozen(bot.playerId) && options.canParticipate(bot.playerId));
    if (ready.length && options.getBuzzerState() === "open" && canReveal) {
      options.buzz(ready[Math.floor(Math.random() * ready.length)]!.playerId);
    }
  };

  return { bots, addBot, removeBot, receivePowerup, tick, resetActions, resetMatch, clear };
}
