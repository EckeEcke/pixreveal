import { computed, ref } from "vue";
import type { ComputedRef, Ref } from "vue";

export type UseBonusRoundsOptions = {
  currentRoundIndex: Ref<number> | ComputedRef<number>;
  maxRounds: Ref<number> | ComputedRef<number>;
};

export const useBonusRounds = (opts: UseBonusRoundsOptions) => {
  const isBonusRound = computed(() => {
    const roundIndex = opts.currentRoundIndex.value;
    const maxRounds = opts.maxRounds.value;
    if (maxRounds >= 10 && roundIndex === 4) return true;
    if (maxRounds >= 15 && roundIndex === 9) return true;
    if (maxRounds >= 20 && roundIndex === 14) return true;
    return false;
  });

  const isFinalRound = computed(
    () => opts.currentRoundIndex.value === opts.maxRounds.value - 1,
  );

  const showFinalRoundTransition = ref(false);
  const finalRoundTransitionShown = ref(false);
  const showBonusRoundTransition = ref(false);
  const bonusRoundTransitionShownByIndex = ref<Record<number, boolean>>({});

  const handleFinalRoundDone = () => {
    finalRoundTransitionShown.value = true;
    showFinalRoundTransition.value = false;
  };

  const handleBonusRoundDone = () => {
    const idx = opts.currentRoundIndex.value;
    bonusRoundTransitionShownByIndex.value = {
      ...bonusRoundTransitionShownByIndex.value,
      [idx]: true,
    };
    showBonusRoundTransition.value = false;
  };

  const shouldShowTransitionOnRevealing = () => {
    if (isFinalRound.value && !finalRoundTransitionShown.value) return "final" as const;
    const idx = opts.currentRoundIndex.value;
    if (isBonusRound.value && !bonusRoundTransitionShownByIndex.value[idx]) return "bonus" as const;
    return null;
  };

  return {
    isBonusRound,
    isFinalRound,
    showFinalRoundTransition,
    showBonusRoundTransition,
    handleFinalRoundDone,
    handleBonusRoundDone,
    shouldShowTransitionOnRevealing,
  };
};
