import { useEffect, useEffectEvent, useRef } from 'react';
import { questionFrom } from '../domain/share';

/**
 * Asks the question a shared link carries (`/?q=…`) once the hero is ready. The ref keeps StrictMode's second
 * setup from asking it twice.
 */
export function useSharedQuestion(ask: (question: string) => void): void {
  const asked = useRef(false);
  const askShared = useEffectEvent(ask);
  useEffect(() => {
    const question = questionFrom(location.search);
    if (question && !asked.current) {
      asked.current = true;
      askShared(question);
    }
  }, []);
}
