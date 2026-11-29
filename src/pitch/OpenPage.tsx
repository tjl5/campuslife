import { useEffect, useState } from 'react';
import { useResolvedTheme } from '../lib/theme';
import leadersLogo from '../../assets/brand/leaders-logo.svg';
import logoDark from '../../assets/logo/logo-full-dark.svg';
import logoLight from '../../assets/logo/logo-full-light.svg';
import s from './Open.module.css';

const SITE = 'https://tjl5.github.io/campuslife/';

/** #/open: where the QR code on the pitch lands, on a student's phone. */
export function OpenPage() {
  const theme = useResolvedTheme('system');
  const [copied, setCopied] = useState(false);
  const [noShare, setNoShare] = useState(false);

  // On a laptop, skip this page and open the showcase.
  useEffect(() => {
    if (window.innerWidth >= 1024) window.location.replace('#/');
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copy this link', SITE);
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CampusLife', text: 'Open CampusLife on your laptop', url: SITE });
        return;
      } catch {
        /* cancelled */
        return;
      }
    }
    setNoShare(true);
  };

  return (
    <div className={s.page} data-theme={theme} style={{ backgroundImage: `url("./backgrounds/background-${theme}.jpg")` }}>
      <img src={theme === 'dark' ? logoDark : logoLight} alt="CampusLife" className={s.logo} />
      <p className={s.lead}>CampusLife works best on a bigger screen.</p>

      <div className={s.options}>
        <button className={`${s.option} ${s.primary}`} onClick={share}>
          <span className={s.icon}>💻</span>
          <span>
            <b>Send to my laptop</b>
            <small>Share the link to yourself</small>
          </span>
        </button>
        {noShare && (
          <div className={s.fallback}>
            <button onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>
            <a href={`mailto:?subject=${encodeURIComponent('CampusLife')}&body=${encodeURIComponent(SITE)}`}>Email it to me</a>
          </div>
        )}
        <button className={s.option} onClick={copy}>
          <span className={s.icon}>🔗</span>
          <span>
            <b>{copied ? 'Link copied ✓' : 'Copy link'}</b>
            <small>tjl5.github.io/campuslife</small>
          </span>
        </button>
        <a className={s.option} href="#/?device=full&start=returning">
          <span className={s.icon}>📱</span>
          <span>
            <b>Continue on this phone</b>
            <small>Opens the app full screen</small>
          </span>
        </a>
      </div>

      <div className={s.foot}>
        <img src={leadersLogo} alt="" />
        <span>Vote Team Leaders</span>
      </div>
    </div>
  );
}
