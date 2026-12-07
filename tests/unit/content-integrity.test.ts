import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { z } from 'astro/zod';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import * as schemas from '@shared/content/schemas';

const ROOT = join(import.meta.dirname, '..', '..', 'src', 'content');

function parse<S extends z.ZodType>(schema: S, path: string): z.infer<S> {
  return schema.parse(load(readFileSync(join(ROOT, path), 'utf8')));
}

/** Entries of a folder collection keyed by file name, which is how Astro's glob loader names them. */
function folder<S extends z.ZodType>(schema: S, dir: string): Map<string, z.infer<S>> {
  const files = readdirSync(join(ROOT, dir))
    .filter((f) => f.endsWith('.yaml'))
    .sort();
  return new Map(files.map((f) => [basename(f, '.yaml'), parse(schema, join(dir, f))]));
}

const pipelines = folder(schemas.pipeline, 'lab/pipelines');
const lessons = [...folder(schemas.lesson, 'lab/lessons').values()];
const rounds = [...folder(schemas.incidentRound, 'lab/incidents').values()];
const alternatives = folder(schemas.alternatives, 'lab/alternatives');
const checklists = folder(schemas.checklist, 'lab/checklists');
const cards = lessons.flatMap((l) => l.cards);

function incidentExists(ref: string): boolean {
  const [round, item] = ref.split('.').map(Number);
  return rounds.find((r) => r.order === round)?.items[(item ?? 0) - 1] !== undefined;
}

function refResolves(ref: string): boolean {
  const [kind, rest = ''] = ref.split('/');
  if (kind === 'inc') {
    return incidentExists(rest);
  }
  return pipelines.get(kind ?? '')?.stages.some((st) => st.name === rest) ?? false;
}

describe('content integrity', () => {
  it('every lesson step reference points at a real stage or incident', () => {
    const refs = cards.flatMap((c) => c.steps.flatMap((st) => (st.ref ? [st.ref] : [])));
    expect(refs.length).toBeGreaterThan(0);
    expect(refs.filter((r) => !refResolves(r))).toEqual([]);
  });

  it('every card link to an incident, a comparison or a checklist exists', () => {
    expect(cards.filter((c) => c.incident !== undefined && !incidentExists(c.incident))).toEqual([]);
    expect(cards.filter((c) => c.alternatives !== undefined && !alternatives.has(c.alternatives))).toEqual([]);
    expect(cards.filter((c) => c.checklist !== undefined && !checklists.has(c.checklist))).toEqual([]);
  });

  it('lessons and incident rounds are numbered 1..n without gaps', () => {
    expect(lessons.map((l) => l.order)).toEqual(lessons.map((_, i) => i + 1));
    expect(rounds.map((r) => r.order)).toEqual(rounds.map((_, i) => i + 1));
  });

  it('pipeline phases are non-empty and cover every stage exactly once, in order', () => {
    for (const p of [...pipelines.values()].filter((x) => x.phases)) {
      const phases = p.phases ?? [];
      expect(phases[0]?.from).toBe(0);
      expect(phases.at(-1)?.to).toBe(p.stages.length);
      phases.forEach((ph, i) => {
        expect(ph.from).toBeLessThan(ph.to);
        if (i > 0) {
          expect(ph.from).toBe(phases[i - 1]?.to);
        }
      });
    }
  });

  it('stage names are unique within each pipeline', () => {
    for (const p of pipelines.values()) {
      const names = p.stages.map((st) => st.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('the checklist conflict pair names real items', () => {
    for (const c of checklists.values()) {
      expect(c.gains).toContain(c.conflict.gain);
      expect(c.against).toContain(c.conflict.against);
    }
  });

  it('jobs are listed newest first, so timeline links and job cards share ids', () => {
    const jobs = parse(schemas.job.array(), 'me/jobs.yaml').sort((a, b) => a.order - b.order);
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const start = (when: string) => {
      const [month = '', year = ''] = when.split(' ');
      return Number(year) * 12 + MONTHS.indexOf(month);
    };
    const starts = jobs.map((j) => start(j.when));
    expect(starts).toEqual([...starts].sort((a, b) => b - a));
  });

  it('the search fallback topic exists', () => {
    const config = parse(schemas.searchConfig, 'me/search/config.yaml');
    expect(config.topics.map((t) => t.name)).toContain(config.fallbackTopic);
  });

  it('the hero copy and routes are valid', () => {
    const ask = parse(schemas.ask, 'me/ask.yaml');
    for (const r of ask.routes) {
      expect(() => new RegExp(r.pattern, 'i')).not.toThrow();
    }
  });

  it('every Ask route lands on a section of the home page or a section of another page', () => {
    const ask = parse(schemas.ask, 'me/ask.yaml');
    const sections = parse(schemas.section.array(), 'sections.yaml');
    const home = new Set(['top', 'contact', ...sections.filter((s) => s.page === 'home').map((s) => s.id)]);
    const lab = new Set(sections.filter((s) => s.page === 'lab').map((s) => s.id));
    const lands = (target: string) => {
      const [path, id = ''] = target.split('#');
      if (path === '/lab/') {
        return lab.has(id);
      }
      return path === '/cv/' ? id === 'education' || id === 'experience' : home.has(target);
    };
    expect(ask.routes.filter((r) => !lands(r.target)).map((r) => r.target)).toEqual([]);
  });

  it('Veloveto shows its four AI systems, with only the unbuilt one marked by a status', () => {
    const projects = parse(schemas.project.array(), 'me/projects.yaml');
    const systems = projects.find((p) => p.name === 'Veloveto')?.systems ?? [];
    expect(systems.map((s) => s.name)).toEqual([
      'Generation pipeline',
      'Grounding',
      'Route planner agent',
      'Multi-agent planner',
    ]);
    expect(systems.filter((s) => s.status !== undefined).map((s) => s.name)).toEqual(['Multi-agent planner']);
  });
});
