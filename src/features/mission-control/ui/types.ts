export interface IncidentView {
  readonly symptom: string;
  readonly right: string;
  readonly wrong: readonly string[];
  readonly parts: readonly { title: string; points: readonly string[] }[];
}

export interface RoundView {
  readonly round: string;
  readonly items: readonly IncidentView[];
}

export interface IncidentLabels {
  readonly title: string;
  readonly intro: string;
  readonly rounds: string;
  readonly list: string;
  readonly position: string;
  readonly ask: string;
  readonly right: string;
  readonly wrong: string;
  readonly next: string;
  readonly scoreEmpty: string;
  readonly score: string;
}

export interface MissionControlProps {
  readonly rounds: readonly RoundView[];
  readonly labels: IncidentLabels;
}
