import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './styles/global.css';
import './styles/motion.css';
import './screens';
import { StoreProvider } from './store/store';
import { Showcase } from './shell/Showcase';
import { parseHash } from './shell/hashState';
import { ClubAutoApprove } from './screens/clubs/Clubs';
import { PitchApp } from './pitch/PitchPage';
import { OpenPage } from './pitch/OpenPage';

type Page = 'showcase' | 'pitch' | 'open';
const pageOf = (): Page => (/^#\/pitch/.test(window.location.hash) ? 'pitch' : /^#\/open/.test(window.location.hash) ? 'open' : 'showcase');

function Root() {
  const [page, setPage] = useState<Page>(pageOf);
  useEffect(() => {
    const on = () => setPage(pageOf());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (page === 'pitch') return <PitchApp />;
  if (page === 'open') return <OpenPage />;
  return (
    <>
      <ClubAutoApprove />
      <Showcase />
    </>
  );
}

const h = parseHash();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider initial={h.state}>
      <Root />
    </StoreProvider>
  </StrictMode>,
);
