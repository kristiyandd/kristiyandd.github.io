/**
 * `items[i]` where the caller has already bounded `i`, as loops over a known shape do. An index outside the array is
 * a bug, so it throws instead of passing a silent default on.
 */
export function at<T>(items: ArrayLike<T>, i: number): T {
  const value = items[i];
  if (value === undefined) {
    throw new RangeError(`index ${String(i)} is outside 0..${String(items.length - 1)}`);
  }
  return value;
}

/** `m[i][j]` of a matrix, checked as `at` checks. */
export function cell(m: ArrayLike<ArrayLike<number>>, i: number, j: number): number {
  return at(at(m, i), j);
}
