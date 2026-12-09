import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const order = z.int().min(1);
const url = z.url();
export const missionId = z.enum(['search', 'inject', 'defect', 'gate', 'neuron']);
export const laneId = z.enum(['agents', 'genai', 'ml', 'web']);
const agentId = z.enum(['planner', 'guard', 'retriever', 'evaluator', 'vision']);
/** 1-based "round.item", e.g. "2.1". */
const incidentRef = z.string().regex(/^[1-9]\d*\.[1-9]\d*$/);

export const profile = z.object({
  name: text,
  role: text,
  availability: text,
  location: text,
  summary: text,
  facts: z.array(z.object({ label: text, value: text })).min(1),
  stats: z.array(z.object({ value: text, text })).length(4),
  education: z.array(z.object({ degree: text, school: text, years: text })).min(1),
  contact: z.object({
    email: z.email(),
    booking: url,
    linkedin: url,
    github: url,
    heading: text,
    text,
    glanceLink: text,
  }),
  footer: text,
});

/** The page a section renders on: `home` (short CV), `lab` (AI Lab) or `cv` (full CV, which keeps its own nav). */
export const sectionPage = z.enum(['home', 'lab', 'cv']);

export const section = z.object({
  order: z.int().min(1),
  id: text,
  page: sectionPage,
  nav: text,
  title: text,
  intro: text.optional(),
});

export const job = z.object({
  order,
  company: text,
  role: text,
  when: z.string().regex(/^[A-Z][a-z]{2} \d{4} – ([A-Z][a-z]{2} \d{4}|present)$/),
  lane: laneId,
  items: z.array(z.object({ title: text.optional(), text })),
});

export const project = z.object({
  order,
  name: text,
  role: text,
  url: url.optional(),
  urlLabel: text.optional(),
  summary: text,
  flow: z.array(text).min(2),
  highlight: text,
  /** The project's separate AI systems, each with its own flow. */
  systems: z
    .array(z.object({ name: text, status: text.optional(), text, flow: z.array(text).min(2) }))
    .min(2)
    .optional(),
});

export const moreProject = z.object({
  order,
  name: text,
  role: text,
  summary: text,
  url: url.optional(),
});

export const skillArea = z.object({
  order,
  area: text,
  hint: text,
  rows: z
    .array(
      z.object({
        name: text,
        items: z.array(text).min(1),
        /** The CV wording, with its ; groups. */
        text,
        /** Where the CV shows the skill in use: the project and its own words. */
        where: z.array(z.object({ project: text, text })).optional(),
      }),
    )
    .min(1),
});

export const pipeline = z.object({
  name: text,
  title: text,
  intro: text,
  where: z.array(text),
  insight: z.object({ title: text, text }).optional(),
  phases: z
    .array(z.object({ name: text, cadence: text, from: z.int().min(0), to: z.int().min(1), result: text }))
    .optional(),
  stages: z
    .array(
      z.object({
        name: text,
        title: text.optional(),
        how: text.optional(),
        hard: text,
        did: text.optional(),
        mission: missionId.optional(),
        example: text.optional(),
      }),
    )
    .min(1),
  example: text.optional(),
  glossary: z.array(z.object({ term: text, text, match: text, flags: z.string().regex(/^[imsu]*$/) })).optional(),
});

export const lesson = z.object({
  order: z.int().min(1),
  name: text,
  cards: z
    .array(
      z.object({
        title: text,
        problem: text,
        steps: z.array(z.object({ text, ref: text.optional() })).min(1),
        whereLabel: text.optional(),
        where: text,
        mission: missionId.optional(),
        incident: incidentRef.optional(),
        alternatives: text.optional(),
        checklist: text.optional(),
        /** The primary source a card's claim rests on, shown as a link under "where". */
        source: z.object({ name: text, url }).optional(),
      }),
    )
    .min(1),
});

export const incidentRound = z.object({
  order: z.int().min(1),
  round: text,
  items: z.array(
    z.object({
      symptom: text,
      right: text,
      wrong: z.array(text).length(2),
      parts: z.array(z.object({ title: text, points: z.array(text).min(1) })).min(1),
    }),
  ),
});

export const alternatives = z.object({
  byData: z.array(z.object({ data: text, choice: text })).min(1),
  howIDecide: text,
  groups: z.array(
    z.object({
      name: text,
      items: z.array(z.object({ tool: text, used: z.boolean(), useWhen: text, skipWhen: text })).min(1),
    }),
  ),
});

export const checklist = z.object({
  title: text,
  gains: z.array(text).min(1),
  against: z.array(text).min(1),
  codeItem: text,
  conflict: z.object({ gain: text, against: text, note: text }),
  verdicts: z.object({ code: text, empty: text, single: text, borderline: text, pays: text, weak: text }),
});

export const searchPassage = z.object({
  order,
  source: text,
  text,
});

export const searchConfig = z.object({
  fallbackTopic: text,
  topics: z.array(z.object({ name: text, words: z.array(text).min(1) })).min(1),
  synonyms: z.record(z.string(), text),
  stopwords: z.array(text),
  /** Words common in job ads that say nothing about a skill, skipped when matching a role. */
  jdStopwords: z.array(text),
  jdSynonyms: z.record(z.string(), text),
});

const matchCopy = z.object({
  tab: text,
  askTab: text,
  tabs: text,
  label: text,
  placeholder: text,
  button: text,
  sample: text,
  sampleText: text,
  note: text,
  fit: text,
  count: text,
  summary: text,
  levels: z.object({ strong: text, partial: text, gap: text }),
  evidence: text,
  missing: text,
  none: text,
  said: text,
  screening: text,
  blocked: text,
  status: z.object({
    blocked: text,
    split: text,
    found: text,
    missing: text,
    scored: text,
    ready: text,
    none: text,
  }),
});

export const ask = z.object({
  match: matchCopy,
  placeholder: text,
  button: text,
  suggestions: z.array(text).min(1),
  messages: z.object({ blocked: text, noMatch: text, route: text }),
  routes: z.array(z.object({ pattern: text, target: text, label: text })),
  caption: text,
  agents: z.array(z.object({ id: agentId, name: text, role: text })).length(5),
  status: z.object({
    route: text,
    screening: text,
    blocked: text,
    clean: text,
    plan: text,
    retrieved: text,
    noMatch: text,
    evaluated: text,
    ready: text,
  }),
  feed: z.object({ summary: text, note: text, online: text, you: text }),
  idle: z.object({
    reindex: z.object({ status: text, text }),
    frame: z.object({ status: text, text }),
    watch: z.object({ status: text, text }),
    topic: z.object({ status: text, text }),
    spot: z.object({ status: text, text }),
  }),
  quality: z.object({
    summary: text,
    note: text,
    sets: z.object({ tuned: text, held: text }),
    columns: z.object({ question: text, result: text, from: text }),
    ranks: z.array(text).length(3),
    missed: text,
  }),
  trace: z.object({
    summary: text,
    note: text,
    query: text,
    dropped: text,
    added: text,
    candidates: text,
    legend: text,
    keyword: text,
    spelling: text,
    fates: z.object({ answer: text, context: text, out: text, weak: text }),
  }),
  ui: z.object({
    figure: text,
    passages: text,
    from: text,
    timings: text,
    ms: text,
    agents: text,
    sound: text,
    share: text,
    shared: text,
    voice: z.object({
      ask: text,
      stop: text,
      note: text,
      listening: text,
      read: text,
      quiet: text,
      errors: z.object({ blocked: text, unavailable: text, silence: text, noMic: text, network: text }),
    }),
  }),
});

/** A question with the passage sources that would answer it well, for measuring the Ask search. */
export const searchEval = z.object({ q: text, accept: z.array(text).min(1) });
export const searchEvals = z.array(searchEval).min(1);

export const timeline = z.object({
  firstYear: z.int().min(1990),
  lanes: z.array(z.object({ id: laneId, label: text })).length(4),
  jumpLabel: text,
  lanesLabel: text,
});

export const labels = z.object({
  nav: z.object({
    mark: text,
    sections: text,
    ask: text,
    me: text,
    cv: text,
    lab: text,
    book: text,
    work: text,
    quick: text,
    contact: text,
  }),
  home: z.object({ title: text, cv: text, cvButton: text, lab: text, labButton: text }),
  lab: z.object({ kicker: text, title: text, intro: text, description: text }),
  notFound: z.object({ title: text, text, back: text }),
  cv: z.object({ title: text, back: text, about: text, nav: text, contact: text }),
  incidents: z.object({
    title: text,
    intro: text,
    rounds: text,
    list: text,
    position: text,
    ask: text,
    right: text,
    wrong: text,
    next: text,
    scoreEmpty: text,
    score: text,
  }),
  missions: z.object({ mission: text, idea: text, how: text, used: text, goal: text, done: text, pick: text }),
  skills: z.object({ caption: text, areas: text, all: text }),
  projects: z.object({ highlight: text, flow: text, systems: text, more: text, homeIntro: text, all: text }),
  profile: z.object({ stats: text }),
  experience: z.object({ education: text }),
  contact: z.object({ book: text, copy: text, copied: text, linkedin: text, github: text }),
  lessons: z.object({
    lesson: text,
    cards: text,
    brand: text,
    kicker: text,
    whereDefault: text,
    footerLeft: text,
    footerRight: text,
    play: text,
    incident: text,
    previous: text,
    next: text,
    hard: text,
    did: text,
    problem: text,
    storyLabel: text,
    stop: text,
    roledescription: text,
  }),
  alternatives: z.object({ summary: text, byData: text, useWhen: text, skipWhen: text, used: text }),
  checklist: z.object({ gains: text, against: text }),
  deep: z.object({
    hint: text,
    trace: text,
    stop: text,
    stageOf: text,
    how: text,
    example: text,
    hard: text,
    did: text,
    terms: text,
    mission: text,
    play: text,
    stages: text,
    missionMark: text,
  }),
});

export const mission = z.object({
  order,
  n: z.string().regex(/^\d{2}$/),
  concept: text,
  title: text,
  time: text,
  project: text,
  blurb: text,
  idea: text,
  steps: z.array(text).min(1),
  used: text,
  /** May mark emphasis with **double asterisks**. */
  goal: text,
  win: text,
  /** Game-specific data, validated by the game's own schema in features/missions. */
  data: z.unknown(),
});
