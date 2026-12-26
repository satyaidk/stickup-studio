'use client';

import { EditorProvider } from './editor';
import { Studio } from './components/Studio';

export default function Page() {
  return <EditorProvider>
    <Studio />
  </EditorProvider>;
}
