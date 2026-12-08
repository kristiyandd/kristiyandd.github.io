import { emphasis } from '@shared/lib/emphasis';

/** Copy with **double asterisks** marking the words to stress, rendered as bold. */
export function Rich({ text }: { readonly text: string }) {
  return emphasis(text).map((s, i) =>
    s.strong ? (
      <b key={`${s.text}-${String(i)}`} className="font-semibold text-fg">
        {s.text}
      </b>
    ) : (
      s.text
    ),
  );
}
