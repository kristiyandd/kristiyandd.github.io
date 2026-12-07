import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react';
import type { Mood } from '../domain/agentMap';
import type { AgentId, Outcome } from '../domain/run';
import { tonesOf, type Cue } from '../domain/sound';

const STORE_KEY = 'sound';

function playCue(audio: AudioContext, cue: Cue): void {
  const now = audio.currentTime;
  for (const tone of tonesOf(cue)) {
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = tone.wave;
    osc.frequency.value = tone.freq;
    amp.gain.setValueAtTime(0, now + tone.at);
    amp.gain.linearRampToValueAtTime(tone.gain, now + tone.at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + tone.at + tone.duration);
    osc.connect(amp).connect(audio.destination);
    osc.start(now + tone.at);
    osc.stop(now + tone.at + tone.duration + 0.02);
  }
}

interface Heard {
  readonly active: AgentId | null;
  readonly mood: Mood;
  readonly outcome: Outcome | null;
}

const CHANGED = 'sound-change';

function subscribe(onChange: () => void): () => void {
  addEventListener(CHANGED, onChange);
  addEventListener('storage', onChange);
  return () => {
    removeEventListener(CHANGED, onChange);
    removeEventListener('storage', onChange);
  };
}

const stored = () => localStorage.getItem(STORE_KEY) === 'on';
const onServer = () => false;

/**
 * Optional sound for the agents: off until the visitor turns it on (remembered on this device). Each agent step
 * ticks, an answer or a match chimes, an attack buzzes. Nothing plays before the visitor has interacted with the
 * page, so a shared link that asks a question on load stays silent.
 */
export function useSound({ active, mood, outcome }: Heard): { readonly on: boolean; readonly toggle: () => void } {
  const on = useSyncExternalStore(subscribe, stored, onServer);
  const audio = useRef<AudioContext | null>(null);

  const cue = useEffectEvent((next: Cue) => {
    if (!on || !navigator.userActivation.hasBeenActive) {
      return;
    }
    if (!audio.current) {
      audio.current = new AudioContext();
    }
    if (audio.current.state === 'running') {
      playCue(audio.current, next);
    } else {
      void audio.current.resume();
    }
  });

  const chime = useEffectEvent((nextMood: Mood) => {
    if (nextMood === 'alert') {
      cue({ kind: 'alert' });
    } else if (nextMood === 'speak') {
      cue({ kind: outcome?.kind === 'match' ? 'match' : 'answer' });
    }
  });

  useEffect(() => {
    if (active) {
      cue({ kind: 'tick', agent: active });
    }
  }, [active]);

  useEffect(() => {
    chime(mood);
  }, [mood]);

  function toggle() {
    const next = !on;
    if (next) {
      if (!audio.current) {
        audio.current = new AudioContext();
      }
      void audio.current.resume();
    }
    localStorage.setItem(STORE_KEY, next ? 'on' : 'off');
    dispatchEvent(new Event(CHANGED));
  }

  return { on, toggle };
}
