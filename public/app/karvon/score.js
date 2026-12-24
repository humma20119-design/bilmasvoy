// Karvon: yulduz va mukofot formulalari — telefon ham, server ham shu faylni ishlatadi. (SVU)

/** Yulduzlar: yechim ko'rilgan — 0; eng qisqa yo'l va maslahatsiz — 3; yaqin (≤ best+4) va ≤1 maslahat — 2; aks holda 1. */
export function starsFor({ steps, best, hints, sawSolution }) {
  if (sawSolution) return 0;
  if (hints === 0 && steps <= best) return 3;
  if (steps <= best + 4 && hints <= 1) return 2;
  return 1;
}

/** Birinchi yechilganda beriladigan tajriba va tanga (ci — shahar, li — daraja tartibi). */
export function rewardOf(ci, li, stars) {
  return { xp: Math.round((70 + ci * 25 + li * 12) * [0.5, 0.8, 1, 1.25][stars]), coins: 10 + stars * 5 };
}
