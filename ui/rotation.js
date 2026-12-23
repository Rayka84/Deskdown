/** Scene to show now. Slots follow the wall clock, so every display changes at the same moment. */
export function sceneAt(ids, chosen, rotateMinutes, since, now) {
  if (!rotateMinutes) return chosen;
  const slot = (t) => Math.floor(t / (rotateMinutes * 60000));
  return ids[(ids.indexOf(chosen) + slot(now) - slot(since)) % ids.length];
}
