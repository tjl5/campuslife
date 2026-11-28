import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { student } from '../../data';
import { mkRoute, useNav, useRoute } from '../../app/nav';
import { UNIVERSITY_DOMAIN } from '../../config';
import { t, useT } from '../../lib/i18n';
import { useStore } from '../../store/store';
import { Icon, LogoSymbol, logoUrl } from '../../ui/Icon';
import { Button, Checkbox, TextField } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import s from './Start.module.css';

/** After a successful sign-in: onboarding for new students, Home for returning ones. */
function useFinishSignIn() {
  const { state, update } = useStore();
  const nav = useNav();
  return () => {
    update((x) => ({ ...x, signedIn: true }));
    if (!state.onboarded) nav.reset([mkRoute('O1')]);
    else nav.reset([mkRoute('H1')]);
  };
}

function MsLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <rect width="9.2" height="9.2" fill="#F25022" />
      <rect x="10.8" width="9.2" height="9.2" fill="#7FBA00" />
      <rect y="10.8" width="9.2" height="9.2" fill="#00A4EF" />
      <rect x="10.8" y="10.8" width="9.2" height="9.2" fill="#FFB900" />
    </svg>
  );
}

function MsButton({ onDone, badge }: { onDone: () => void; badge?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="secondary"
      full
      size="lg"
      loading={busy}
      onClick={() => {
        setBusy(true);
        window.setTimeout(onDone, 1000);
      }}
    >
      {!busy && <MsLogo />}
      {busy ? 'Signing in with Microsoft…' : t('Continue with Microsoft 365')}
      {badge && !busy && <span className={s.badge}>Recommended</span>}
    </Button>
  );
}
function Or() {
  return (
    <div className={s.or}>
      <span />
      or
      <span />
    </div>
  );
}

/* ---------- A1 Splash ---------- */
export function SplashScreen() {
  const nav = useNav();
  const route = useRoute();
  const { state } = useStore();
  useEffect(() => {
    if (route.params.stay) return;
    const id = window.setTimeout(() => nav.reset([mkRoute(state.signedIn && state.onboarded ? 'H1' : 'A2')]), 1700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={s.splash}>
      <LogoSymbol size={140} animate />
      <motion.img className={s.wordLight} src={logoUrl('logo-full-light')} alt="CampusLife" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.4 }} />
      <motion.img className={s.wordDark} src={logoUrl('logo-full-dark')} alt="" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.4 }} />
    </div>
  );
}

/* ---------- A2 Sign in ---------- */
export function SignInScreen() {
  const nav = useNav();
  const finish = useFinishSignIn();
  useT();
  const [email, setEmail] = useState(student.email);
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = () => {
    if (!email.toLowerCase().endsWith('@' + UNIVERSITY_DOMAIN) && !email.toLowerCase().endsWith('.uob.edu.bh')) {
      setErr(`Use your university email (…@${UNIVERSITY_DOMAIN})`);
      return;
    }
    setErr(null);
    setBusy(true);
    window.setTimeout(finish, 900);
  };
  return (
    <Page noHeader>
      <div className={s.form}>
        <div className={s.brand}>
          <LogoSymbol size={110} />
          <h1>{t('Welcome to CampusLife')}</h1>
          <p>Sign in with your university account</p>
        </div>
        <MsButton onDone={finish} />
        <Or />
        <TextField label={t('University email')} value={email} onChange={(v) => { setEmail(v); setErr(null); }} placeholder={`name@${UNIVERSITY_DOMAIN}`} type="email" inputMode="email" />
        <TextField
          label={t('Password')}
          value={pw}
          onChange={setPw}
          type={show ? 'text' : 'password'}
          placeholder="••••••••"
          error={err}
          right={
            <button className={s.show} onClick={() => setShow((x) => !x)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? 'Hide' : 'Show'}
            </button>
          }
        />
        <button className={s.forgot} onClick={() => nav.push('A3')}>
          {t('Forgot password?')}
        </button>
        <Button full size="lg" disabled={!email || !pw} loading={busy} onClick={submit}>
          {t('Sign in')}
        </Button>
        <p className={s.hint}>Prototype: any password works.</p>
        <button className={s.bottomLink} onClick={() => nav.push('A4')}>
          New here? <b>{t('Create an account')}</b>
        </button>
      </div>
    </Page>
  );
}

/* ---------- password rules ---------- */
function rules(pw: string) {
  return [
    { ok: pw.length >= 8, label: '8+ characters' },
    { ok: /\d/.test(pw), label: 'A number' },
    { ok: /[a-z]/i.test(pw), label: 'A letter' },
  ];
}
function Rules({ pw }: { pw: string }) {
  return (
    <div className={s.rules}>
      {rules(pw).map((r) => (
        <span key={r.label} className={r.ok ? s.ruleOk : undefined}>
          <Icon name={r.ok ? 'check' : 'dash'} size={14} stroke={3} /> {r.label}
        </span>
      ))}
    </div>
  );
}

/** Six code boxes that auto-advance and accept paste. */
export function CodeInput({ onComplete }: { onComplete: (code: string) => void }) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    refs.current[0]?.focus();
  }, []);
  const setAt = (i: number, v: string) => {
    const clean = v.replace(/\D/g, '');
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split('');
      const arr = Array(6)
        .fill('')
        .map((_, k) => next[k] ?? '');
      setDigits(arr);
      refs.current[Math.min(5, next.length)]?.focus();
      if (next.length >= 6) onComplete(arr.join(''));
      return;
    }
    const arr = [...digits];
    arr[i] = clean;
    setDigits(arr);
    if (clean && i < 5) refs.current[i + 1]?.focus();
    if (arr.every((d) => d)) onComplete(arr.join(''));
  };
  return (
    <div className={s.code} onPaste={(e) => { e.preventDefault(); setAt(0, e.clipboardData.getData('text')); }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d}
          inputMode="numeric"
          maxLength={6}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => setAt(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}
function Resend() {
  const [left, setLeft] = useState(30);
  const nav = useNav();
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);
  return (
    <button className={s.resend} disabled={left > 0} onClick={() => { setLeft(30); nav.toast({ text: 'New code sent' }); }}>
      {left > 0 ? `Resend code in 0:${String(left).padStart(2, '0')}` : 'Resend code'}
    </button>
  );
}

/* ---------- A3 Forgot password ---------- */
export function ForgotScreen() {
  const nav = useNav();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState(student.email);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const ok = rules(pw).every((r) => r.ok) && pw === pw2;
  const done = () => {
    nav.pop();
    nav.toast({ text: 'Password updated. Sign in with your new password.' });
  };
  return (
    <Page title="Forgot password" onBack={step > 0 ? () => setStep(step - 1) : undefined}>
      <div className={s.steps}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className={s.form} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.25 }}>
            {step === 0 && (
              <>
                <h1 className={s.h1}>Reset your password</h1>
                <p className={s.p}>Enter your university email and we'll send you a 6-digit code.</p>
                <TextField label={t('University email')} value={email} onChange={setEmail} type="email" />
                <Button full size="lg" disabled={!email.includes('@')} onClick={() => setStep(1)}>
                  Send code
                </Button>
              </>
            )}
            {step === 1 && (
              <>
                <h1 className={s.h1}>Check your email</h1>
                <p className={s.p}>
                  Enter the code we sent to <b>{email}</b>
                </p>
                <CodeInput onComplete={() => window.setTimeout(() => setStep(2), 250)} />
                <p className={s.hint}>Prototype: any 6 digits work.</p>
                <Resend />
              </>
            )}
            {step === 2 && (
              <>
                <h1 className={s.h1}>Set a new password</h1>
                <TextField label="New password" value={pw} onChange={setPw} type="password" />
                <Rules pw={pw} />
                <TextField label="Confirm password" value={pw2} onChange={setPw2} type="password" error={pw2 && pw !== pw2 ? "Passwords don't match" : null} />
                <Button full size="lg" disabled={!ok} onClick={done}>
                  Save password
                </Button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Page>
  );
}

/* ---------- A4 Create account ---------- */
export function CreateAccountScreen() {
  const nav = useNav();
  const { update } = useStore();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [agree, setAgree] = useState(false);
  const [touched, setTouched] = useState(false);
  const emailOk = email.toLowerCase().endsWith('@' + UNIVERSITY_DOMAIN) && email.indexOf('@') > 0;
  const ok = emailOk && rules(pw).every((r) => r.ok) && agree;
  return (
    <Page title="">
      <div className={s.form}>
        <h1 className={s.h1}>Create your account</h1>
        <p className={s.p}>Your name, student ID and major come from the university, so this takes a minute.</p>
        <MsButton
          badge
          onDone={() => {
            update((x) => ({ ...x, signedIn: true }));
            nav.reset([mkRoute('O1')]);
          }}
        />
        <Or />
        <TextField
          label={t('University email')}
          value={email}
          onChange={setEmail}
          onBlur={() => setTouched(true)}
          placeholder={`2023xxxxx@${UNIVERSITY_DOMAIN}`}
          type="email"
          error={touched && email && !emailOk ? `Use your university email (…@${UNIVERSITY_DOMAIN})` : null}
        />
        <TextField label={t('Password')} value={pw} onChange={setPw} type="password" />
        <Rules pw={pw} />
        <Checkbox checked={agree} onChange={setAgree}>
          I agree to the Terms and Privacy Policy
        </Checkbox>
        <Button full size="lg" disabled={!ok} onClick={() => nav.push('A5', { email })}>
          Create account
        </Button>
        <button className={s.bottomLink} onClick={nav.pop}>
          Already have an account? <b>{t('Sign in')}</b>
        </button>
      </div>
    </Page>
  );
}

/* ---------- A5 Verify email ---------- */
export function VerifyScreen() {
  const nav = useNav();
  const route = useRoute();
  const { update } = useStore();
  const [ok, setOk] = useState(false);
  return (
    <Page title="">
      <div className={s.form}>
        <div className={s.mail}>
          <Icon name="mail" size={40} />
        </div>
        <h1 className={s.h1}>Verify your email</h1>
        <p className={s.p}>
          Enter the code we sent to <b>{route.params.email ?? student.email}</b>
        </p>
        <CodeInput
          onComplete={() => {
            setOk(true);
            window.setTimeout(() => {
              update((x) => ({ ...x, signedIn: true }));
              nav.reset([mkRoute('O1')]);
            }, 500);
          }}
        />
        {ok && (
          <p className={s.verified}>
            <Icon name="check" size={16} stroke={3} /> Verified
          </p>
        )}
        <p className={s.hint}>Prototype: any 6 digits work.</p>
        <Resend />
        <button className={s.bottomLink} onClick={nav.pop}>
          Wrong email? <b>Change it</b>
        </button>
      </div>
    </Page>
  );
}
