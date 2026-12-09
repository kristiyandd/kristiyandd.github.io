/** Number formats shared by the exercises' readings and win texts. */
export const percent = (v: number): string => `${(v * 100).toFixed(1)}%`;
export const points = (v: number): string => `${(v * 100).toFixed(1)} pp`;
export const whole = (v: number): string => String(v);
