import { getCollection, getEntry } from 'astro:content';
import { required } from '@shared/content/entries';
import { byOrder } from '@shared/content/order';
import { buildPassages } from '../domain/corpus';
import type { AskHeroProps } from './AskHero';

/** Assembles everything the hero island needs at build time; the island receives plain serialisable props. */
export async function loadAsk(): Promise<Omit<AskHeroProps, 'children'>> {
  const [askEntry, configEntry, jobs, projects, more, skills, extra] = await Promise.all([
    getEntry('ask', 'ask'),
    getEntry('searchConfig', 'search/config'),
    getCollection('jobs'),
    getCollection('projects'),
    getCollection('moreProjects'),
    getCollection('skills'),
    getCollection('searchPassages'),
  ]);
  const ask = required(askEntry, 'ask').data;
  const config = required(configEntry, 'search/config').data;
  const passages = buildPassages({
    jobs: jobs.sort(byOrder).map((j) => j.data),
    projects: projects.sort(byOrder).map((p) => p.data),
    moreProjects: more.sort(byOrder).map((p) => p.data),
    skillRows: skills.sort(byOrder).flatMap((s) => s.data.rows),
    extra: extra.sort(byOrder).map((e) => e.data),
    topics: { list: config.topics, fallback: config.fallbackTopic },
  });
  return {
    passages,
    topics: config.topics.map((t) => t.name),
    search: { synonyms: config.synonyms, stopwords: config.stopwords },
    matchConfig: { stopwords: config.stopwords, jdStopwords: config.jdStopwords, jdSynonyms: config.jdSynonyms },
    match: ask.match,
    routes: ask.routes,
    copy: { ...ask.messages, status: ask.status },
    agents: ask.agents,
    console: {
      placeholder: ask.placeholder,
      button: ask.button,
      suggestions: ask.suggestions,
      route: ask.messages.route,
      from: ask.ui.from,
      timings: ask.ui.timings,
      ms: ask.ui.ms,
      share: ask.ui.share,
      shared: ask.ui.shared,
      voice: ask.ui.voice,
      trace: ask.trace,
    },
    idle: ask.idle,
    feed: ask.feed,
    figure: {
      label: ask.ui.figure,
      caption: ask.caption,
      passages: ask.ui.passages,
      agents: ask.ui.agents,
      sound: ask.ui.sound,
    },
  };
}
