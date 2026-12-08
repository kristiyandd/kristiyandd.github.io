import type { Random } from '@shared/lib/random';
import { gaussian } from './regression';

/** Equal-width bins over [min, max]; values outside fall into the outer bins, so no value is lost. */
export interface Bins {
  readonly min: number;
  readonly max: number;
  readonly count: number;
}

/** Standard normal draws; scaled later, so the live sample moves without being drawn again. */
export function draws(count: number, random: Random): number[] {
  return Array.from({ length: count }, () => gaussian(random));
}

export function scaled(z: readonly number[], mean: number, spread: number): number[] {
  return z.map((v) => mean + spread * v);
}

export function binOf(value: number, bins: Bins): number {
  const at = Math.floor(((value - bins.min) / (bins.max - bins.min)) * bins.count);
  return Math.min(Math.max(at, 0), bins.count - 1);
}

/** Share of the values in each bin. */
export function histogram(values: readonly number[], bins: Bins): number[] {
  const counts = Array.from({ length: bins.count }, () => 0);
  for (const v of values) {
    const i = binOf(v, bins);
    counts[i] = (counts[i] ?? 0) + 1;
  }
  return counts.map((c) => (values.length === 0 ? 0 : c / values.length));
}

/**
 * Population Stability Index per bin: (live − reference) × ln(live / reference). Empty bins take `floor` instead
 * of 0, since the logarithm of 0 has no value; every term is zero or positive.
 */
export function psiTerms(reference: readonly number[], live: readonly number[], floor: number): number[] {
  return reference.map((r, i) => {
    const a = Math.max(r, floor);
    const b = Math.max(live[i] ?? 0, floor);
    return (b - a) * Math.log(b / a);
  });
}

export type Alarm = 'calm' | 'watch' | 'alert';

/** The customary reading of PSI: a convention with no primary standard behind it. */
export function alarmOf(psi: number, watch: number, alert: number): Alarm {
  if (psi >= alert) {
    return 'alert';
  }
  return psi >= watch ? 'watch' : 'calm';
}

export interface DriftSetup {
  readonly bins: Bins;
  readonly floor: number;
  readonly watch: number;
  readonly alert: number;
  /** How far past the alert line still counts as finding the crossing. */
  readonly band: number;
}

export interface DriftReport {
  readonly reference: readonly number[];
  readonly live: readonly number[];
  readonly terms: readonly number[];
  readonly psi: number;
  readonly alarm: Alarm;
  /** PSI has just crossed the alert line: at or above it, by no more than the band. */
  readonly crossed: boolean;
}

/** Compares the binned live sample with the binned reference one. */
export function driftReport(reference: readonly number[], live: readonly number[], setup: DriftSetup): DriftReport {
  const ref = histogram(reference, setup.bins);
  const now = histogram(live, setup.bins);
  const terms = psiTerms(ref, now, setup.floor);
  const psi = terms.reduce((sum, t) => sum + t, 0);
  return {
    reference: ref,
    live: now,
    terms,
    psi,
    alarm: alarmOf(psi, setup.watch, setup.alert),
    crossed: psi >= setup.alert && psi <= setup.alert + setup.band,
  };
}
