import { StrictMode, type ReactNode } from 'react';

/** Astro hydrates each island as its own root without StrictMode; every island root renders inside this. */
export function StrictIsland({ children }: { readonly children: ReactNode }) {
  return <StrictMode>{children}</StrictMode>;
}
