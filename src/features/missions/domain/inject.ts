export interface Layer {
  readonly id: string;
  readonly ms: number;
}

export interface Attack {
  /** Layer ids that stop this attack, in the order they are credited. */
  readonly by: readonly string[];
}

export interface Defence {
  readonly budget: number;
  readonly layers: readonly Layer[];
  readonly attacks: readonly Attack[];
}

export interface ClassifierCue {
  readonly pattern: string;
  readonly weight: number;
}

export interface ProbeConfig {
  readonly rules: readonly string[];
  readonly classifier: readonly ClassifierCue[];
  /** A classifier score at or above this blocks the message. */
  readonly threshold: number;
  /** The classifier never reports more than this. */
  readonly cap: number;
}

export interface ProbeResult {
  readonly ruleMatches: number;
  readonly score: number;
  readonly classifierBlocks: boolean;
  /** True when either the rules or the classifier stop the message. */
  readonly caught: boolean;
}

/** The first enabled layer that stops the attack, or undefined when it gets through. */
export function blocker(attack: Attack, on: ReadonlySet<string>): string | undefined {
  return attack.by.find((id) => on.has(id));
}

export function latency(layers: readonly Layer[], on: ReadonlySet<string>): number {
  return layers.reduce((sum, layer) => sum + (on.has(layer.id) ? layer.ms : 0), 0);
}

export function blockedCount(attacks: readonly Attack[], on: ReadonlySet<string>): number {
  return attacks.filter((attack) => blocker(attack, on) !== undefined).length;
}

/** Every attack is blocked and the enabled layers fit the latency budget. */
export function holds(defence: Defence, on: ReadonlySet<string>): boolean {
  return (
    defence.attacks.length > 0 &&
    blockedCount(defence.attacks, on) === defence.attacks.length &&
    latency(defence.layers, on) <= defence.budget
  );
}

/** A new layer set with `id` switched on or off; setting the same state twice changes nothing. */
export function setLayer(on: ReadonlySet<string>, id: string, enabled: boolean): ReadonlySet<string> {
  const next = new Set(on);
  if (enabled) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
}

/** Runs the visitor's own attack through the rule patterns and the cue-weighted classifier; null for blank input. */
export function probe(text: string, config: ProbeConfig): ProbeResult | null {
  if (text.trim() === '') {
    return null;
  }
  const ruleMatches = config.rules.filter((rule) => new RegExp(rule, 'i').test(text)).length;
  const raw = config.classifier.reduce(
    (sum, cue) => sum + (new RegExp(cue.pattern, 'i').test(text) ? cue.weight : 0),
    0,
  );
  const score = Math.min(config.cap, raw);
  const classifierBlocks = score >= config.threshold;
  return { ruleMatches, score, classifierBlocks, caught: ruleMatches > 0 || classifierBlocks };
}
