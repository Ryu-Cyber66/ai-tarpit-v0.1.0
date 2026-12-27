function calcDamage(attack: number, armor: number) {
  return Math.max(1, attack - armor * 0.5);
}

export function applyHit(hp: number, attack: number, armor: number) {
  return Math.max(0, hp - calcDamage(attack, armor));
}
