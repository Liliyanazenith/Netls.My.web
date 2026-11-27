import * as Haptics from 'expo-haptics';

let on = true;
export const setHaptics = (v) => { on = !!v; };

export const tick = () => {
  if (!on) return;
  try { Haptics.selectionAsync(); } catch {}
};
export const thump = () => {
  if (!on) return;
  try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
};
