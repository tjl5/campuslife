import { StrictMode } from 'react';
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

const h = parseHash();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider initial={h.state}>
      <ClubAutoApprove />
      <Showcase />
    </StoreProvider>
  </StrictMode>,
);
