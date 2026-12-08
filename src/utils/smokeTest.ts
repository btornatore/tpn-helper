export function mgToMeq(mg: number, atomicWeight: number, valence: number): number {
  return mg / atomicWeight * valence;
}
