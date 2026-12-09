import { seeded, type Random } from '@shared/lib/random';
import { at } from './checked';
import { gaussian } from './regression';
import { fitStreets, logSpaced, meanAbsoluteError } from './splitsModel';

/** One listing: size m², rooms and age years, the street it is on, its price in k€, and the house it shows. */
export interface House {
  readonly x: readonly [number, number, number];
  readonly street: number;
  readonly price: number;
  /** Listings of the same house share a group; a near-duplicate is a second listing of a house. */
  readonly group: number;
}

export interface SplitsSpec {
  readonly houses: number;
  /** Near-duplicate listings planted among the houses: the same house listed again, its size rounded. */
  readonly duplicates: number;
  /** Fresh houses on the same streets, held back as the "future": never split, never used to choose. */
  readonly future: number;
  readonly streets: number;
  /** Standard deviations of the true street effect and of the price noise, k€. */
  readonly spread: { readonly street: number; readonly noise: number };
  /** Share of the listings kept for validation. */
  readonly validation: number;
  /** The searched street-effect shrinkage values λ, log-spaced from `from` to `to`. */
  readonly search: { readonly from: number; readonly to: number; readonly count: number };
}

export type Selector = 'validation' | 'test';

export const SELECTORS: readonly Selector[] = ['validation', 'test'];

export interface SplitsSetting {
  readonly testShare: number;
  readonly dedupe: boolean;
  readonly select: Selector;
}

const PRICE = { intercept: 40, size: 2.2, rooms: 9, age: -0.8 };

function house(spec: SplitsSpec, streets: readonly number[], group: number, random: Random): House {
  const size = 40 + 160 * random();
  const rooms = Math.min(7, Math.max(1, Math.round(1 + (size - 40) / 35 + 0.7 * gaussian(random))));
  const age = 80 * random();
  const street = Math.floor(random() * spec.streets);
  const mean = PRICE.intercept + PRICE.size * size + PRICE.rooms * rooms + PRICE.age * age + at(streets, street);
  return { x: [size, rooms, age], street, price: mean + spec.spread.noise * gaussian(random), group };
}

/** A second listing of the same house: the size rounded a little, the asking price a touch different. */
function relist(original: House, spec: SplitsSpec, random: Random): House {
  const [size, rooms, age] = original.x;
  const price = original.price + 0.05 * spec.spread.noise * gaussian(random);
  return { ...original, x: [size + random() - 0.5, rooms, age], price };
}

export interface SplitsData {
  /** Houses and their planted near-duplicates, in a seeded random order. */
  readonly listings: readonly House[];
  readonly future: readonly House[];
}

export function splitsData(spec: SplitsSpec, seed: number): SplitsData {
  const random = seeded(seed);
  const world = Array.from({ length: spec.streets }, () => spec.spread.street * gaussian(random));
  const base = Array.from({ length: spec.houses }, (_, i) => house(spec, world, i, random));
  const copies = Array.from({ length: spec.duplicates }, () => base[Math.floor(random() * base.length)])
    .filter((h): h is House => h !== undefined)
    .map((h) => relist(h, spec, random));
  const listings = [...base, ...copies]
    .map((h) => ({ h, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ h }) => h);
  const future = Array.from({ length: spec.future }, (_, i) => house(spec, world, spec.houses + i, random));
  return { listings, future };
}

export interface Split {
  readonly train: readonly House[];
  readonly validation: readonly House[];
  readonly test: readonly House[];
  /** Held-out listings dropped because the same house is already in an earlier split. */
  readonly removed: number;
}

/** Test first, then validation; the rest trains. Dedupe drops held-out listings of a house already in train (or validation). */
export function split(listings: readonly House[], testShare: number, validationShare: number, dedupe: boolean): Split {
  const nTest = Math.round(testShare * listings.length);
  const nValidation = Math.round(validationShare * listings.length);
  const test = listings.slice(0, nTest);
  const validation = listings.slice(nTest, nTest + nValidation);
  const train = listings.slice(nTest + nValidation);
  if (!dedupe) {
    return { train, validation, test, removed: 0 };
  }
  const seen = new Set(train.map((h) => h.group));
  const keptValidation = validation.filter((h) => !seen.has(h.group));
  keptValidation.forEach((h) => seen.add(h.group));
  const keptTest = test.filter((h) => !seen.has(h.group));
  return {
    train,
    validation: keptValidation,
    test: keptTest,
    removed: validation.length - keptValidation.length + test.length - keptTest.length,
  };
}

export interface SplitsReport {
  readonly sizes: { readonly train: number; readonly validation: number; readonly test: number };
  readonly removed: number;
  /** The searched shrinkage values λ. */
  readonly lambdas: readonly number[];
  /** Validation, test and future MAE of the model fitted with each λ. */
  readonly curves: { readonly validation: number[]; readonly test: number[]; readonly future: number[] };
  /** Index of the chosen λ. */
  readonly chosen: number;
  readonly train: number;
  readonly validation: number;
  readonly reported: number;
  readonly future: number;
  /** |reported − future| / future. */
  readonly gap: number;
  /** The test split played no part in the choice. */
  readonly honest: boolean;
  readonly reached: boolean;
}

function argmin(values: readonly number[]): number {
  return values.reduce((best, v, i) => (v < at(values, best) ? i : best), 0);
}

/**
 * Fits one model per λ on train, picks the λ with the lowest MAE on the chosen split and reports its test MAE. The
 * goal needs the report within `tolerance` of the future MAE from a test split that played no part in the choice:
 * a choice made on test can land near the future by luck, but it is biased in expectation.
 */
export function splitsReport(
  data: SplitsData,
  spec: SplitsSpec,
  setting: SplitsSetting,
  tolerance: number,
): SplitsReport {
  const s = split(data.listings, setting.testShare, spec.validation, setting.dedupe);
  const lambdas = logSpaced(spec.search.from, spec.search.to, spec.search.count);
  const models = lambdas.map((l) => fitStreets(s.train, l));
  const curves = {
    validation: models.map((m) => meanAbsoluteError(m, s.validation)),
    test: models.map((m) => meanAbsoluteError(m, s.test)),
    future: models.map((m) => meanAbsoluteError(m, data.future)),
  };
  const chosen = argmin(setting.select === 'validation' ? curves.validation : curves.test);
  const model = at(models, chosen);
  const reported = at(curves.test, chosen);
  const future = at(curves.future, chosen);
  const gap = future === 0 ? 0 : Math.abs(reported - future) / future;
  return {
    sizes: { train: s.train.length, validation: s.validation.length, test: s.test.length },
    removed: s.removed,
    lambdas,
    curves,
    chosen,
    train: meanAbsoluteError(model, s.train),
    validation: at(curves.validation, chosen),
    reported,
    future,
    gap,
    honest: setting.select === 'validation',
    reached: setting.select === 'validation' && gap <= tolerance,
  };
}
