import type {
  CyclingProtocol,
  CyclingResult,
  CyclingScheduleStep,
} from '../types/pn';

export interface CyclingCalculationInput {
  protocol: CyclingProtocol;
  totalVolumeMl: number;
  durationHours: number;
  weightKg: number;
  dextroseHydrousGrams: number;
  ileInBagGrams: number;
  potassiumMeq: number;
  pumpStepMlHr?: number;
}

function roundToStep(value: number, step: number): number {
  if (step <= 0) {
    return value;
  }
  return Math.round(value / step) * step;
}

/**
 * Cyclic PN Ramp Calculator (Stanford / ASPEN Fail-Safe 2-hr Ramp & 1-hr Half-Rate Taper).
 * Stanford 2-hr Ramp (T >= 6 hr): F = V / (4T - 10); Hr 1: 1F, Hr 2: 2F, Peak (T-4 hr): 4F, Hr T-1: 2F, Hr T: 1F.
 * Adult 1-hr Half-Rate (T >= 4 hr): P = V / (T - 1); Hr 1: 0.5P, Peak (T-2 hr): P, Hr T: 0.5P.
 * Sources: Longhurst et al., Nutr Clin Pract 2003;18:517-520; ASPEN 2017 Appropriateness.
 */
export function calculateCyclingSchedule(
  input: CyclingCalculationInput,
): CyclingResult {
  const V = Math.max(0, input.totalVolumeMl);
  const T = Math.max(1, input.durationHours);
  const step = input.pumpStepMlHr ?? 0.1;

  const scheduleSteps: CyclingScheduleStep[] = [];
  let basalRateF_MlHr = 0;
  let peakRateMlHr = 0;
  let roundedPeakRateMlHr = 0;

  if (input.protocol === 'continuous_24h') {
    const exactRate = V / T;
    const roundedRate = roundToStep(exactRate, step);
    basalRateF_MlHr = exactRate;
    peakRateMlHr = exactRate;
    roundedPeakRateMlHr = roundedRate;
    scheduleSteps.push({
      hourStart: 0,
      hourEnd: T,
      phase: 'continuous',
      exactRateMlHr: exactRate,
      roundedRateMlHr: roundedRate,
    });
  } else if (input.protocol === 'stanford_2hr_ramp') {
    if (T < 6) {
      throw new Error('Stanford 2-hr ramp protocol requires durationHours >= 6.');
    }
    const F = V / (4 * T - 10);
    basalRateF_MlHr = F;
    peakRateMlHr = 4 * F;

    const r1 = roundToStep(F, step);
    const r2 = roundToStep(2 * F, step);
    const peakHours = T - 4;
    roundedPeakRateMlHr = roundToStep((V - 2 * (r1 + r2)) / peakHours, step);

    scheduleSteps.push(
      { hourStart: 0, hourEnd: 1, phase: 'step_up_1', exactRateMlHr: F, roundedRateMlHr: r1 },
      { hourStart: 1, hourEnd: 2, phase: 'step_up_2', exactRateMlHr: 2 * F, roundedRateMlHr: r2 },
      {
        hourStart: 2,
        hourEnd: T - 2,
        phase: 'peak',
        exactRateMlHr: 4 * F,
        roundedRateMlHr: roundedPeakRateMlHr,
      },
      {
        hourStart: T - 2,
        hourEnd: T - 1,
        phase: 'step_down_2',
        exactRateMlHr: 2 * F,
        roundedRateMlHr: r2,
      },
      {
        hourStart: T - 1,
        hourEnd: T,
        phase: 'step_down_1',
        exactRateMlHr: F,
        roundedRateMlHr: r1,
      },
    );
  } else if (input.protocol === 'ramp_2hr_up_1hr_down') {
    if (T < 5) {
      throw new Error('2-hr ramp-up / 1-hr ramp-down protocol requires durationHours >= 5.');
    }
    // 0.25P + 0.50P + P*(T - 3) + 0.50P = P*(T - 1.75) = V
    const F = V / (4 * T - 7);
    const P = 4 * F;
    basalRateF_MlHr = F;
    peakRateMlHr = P;

    const rUp1 = roundToStep(F, step);
    const rUp2 = roundToStep(2 * F, step);
    const rDown1 = roundToStep(2 * F, step);
    const peakHours = T - 3;
    roundedPeakRateMlHr = roundToStep((V - (rUp1 + rUp2 + rDown1)) / peakHours, step);

    scheduleSteps.push(
      { hourStart: 0, hourEnd: 1, phase: 'step_up_1', exactRateMlHr: F, roundedRateMlHr: rUp1 },
      { hourStart: 1, hourEnd: 2, phase: 'step_up_2', exactRateMlHr: 2 * F, roundedRateMlHr: rUp2 },
      {
        hourStart: 2,
        hourEnd: T - 1,
        phase: 'peak',
        exactRateMlHr: P,
        roundedRateMlHr: roundedPeakRateMlHr,
      },
      {
        hourStart: T - 1,
        hourEnd: T,
        phase: 'step_down_1',
        exactRateMlHr: 2 * F,
        roundedRateMlHr: rDown1,
      },
    );
  } else {
    // adult_1hr_halfrate
    if (T < 4) {
      throw new Error('1-hr half-rate taper protocol requires durationHours >= 4.');
    }
    const P = V / (T - 1);
    basalRateF_MlHr = 0.5 * P;
    peakRateMlHr = P;

    const rTaper = roundToStep(0.5 * P, step);
    const peakHours = T - 2;
    roundedPeakRateMlHr = roundToStep((V - 2 * rTaper) / peakHours, step);

    scheduleSteps.push(
      {
        hourStart: 0,
        hourEnd: 1,
        phase: 'step_up_1',
        exactRateMlHr: 0.5 * P,
        roundedRateMlHr: rTaper,
      },
      {
        hourStart: 1,
        hourEnd: T - 1,
        phase: 'peak',
        exactRateMlHr: P,
        roundedRateMlHr: roundedPeakRateMlHr,
      },
      {
        hourStart: T - 1,
        hourEnd: T,
        phase: 'step_down_1',
        exactRateMlHr: 0.5 * P,
        roundedRateMlHr: rTaper,
      },
    );
  }

  const totalDeliveredVolumeMl = scheduleSteps.reduce(
    (sum, s) => sum + s.roundedRateMlHr * (s.hourEnd - s.hourStart),
    0,
  );
  const volumeErrorPercent =
    V > 0 ? (Math.abs(totalDeliveredVolumeMl - V) / V) * 100 : 0;

  const peakFractionPerHr = V > 0 ? peakRateMlHr / V : 0;
  const peakGirMgKgMin =
    input.weightKg > 0
      ? (input.dextroseHydrousGrams * peakFractionPerHr * 1000) / (input.weightKg * 60)
      : 0;
  const peakIleRateGKgHr =
    input.weightKg > 0 ? (input.ileInBagGrams * peakFractionPerHr) / input.weightKg : 0;
  const peakPotassiumRateMeqHr = input.potassiumMeq * peakFractionPerHr;

  return {
    protocol: input.protocol,
    totalVolumeMl: V,
    durationHours: T,
    basalRateF_MlHr,
    peakRateMlHr,
    roundedPeakRateMlHr,
    totalDeliveredVolumeMl,
    volumeErrorPercent,
    peakGirMgKgMin,
    peakIleRateGKgHr,
    peakPotassiumRateMeqHr,
    scheduleSteps,
  };
}
