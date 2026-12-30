import { useEffect, useState } from 'react';
import { store } from '../store/index.js';
import { Field } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import ThemePicker from '../components/ThemePicker.jsx';
import { DEFAULT_SETTINGS } from '../lib/inventory.js';
import { applyTheme, savedTheme } from '../lib/theme.js';

const RESEND_SECONDS = 60;

function AuthShell({ children }) {
  return (
    <div className="auth-shell">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-brand">
          <span className="logo"><Icon name="pill" size={22} /></span>
          <span>PharmaStock <b>Smart</b></span>
        </div>
        <div className="auth-hero-copy">
          <h2>Inventory intelligence for independent pharmacies.</h2>
          <ul>
            <li><Icon name="expiry" size={18} /> Spot near-expiry batches before they become losses</li>
            <li><Icon name="cart" size={18} /> Know what to reorder, and how much</li>
            <li><Icon name="upload" size={18} /> Works alongside your existing billing software</li>
          </ul>
        </div>
        <small>Recommendations are estimates — purchasing decisions stay with your team.</small>
      </section>
      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-brand mobile">
            <span className="logo"><Icon name="pill" size={20} /></span>
            <span>PharmaStock <b>Smart</b></span>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}

function PasswordInput({ value, onChange, autoComplete, id }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-group">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        minLength={8}
        autoComplete={autoComplete}
        required
      />
      <button type="button" className="input-addon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
        <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  );
}

function Message({ msg }) {
  if (!msg) return null;
  return (
    <div className={`alert ${msg.type}`} role={msg.type === 'danger' ? 'alert' : 'status'}>
      {msg.text}
    </div>
  );
}

export function Login({ initialError = '' }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState(initialError ? { type: 'danger', text: initialError } : null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    applyTheme(savedTheme());
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const switchTo = (next) => {
    setMode(next);
    setMsg(null);
    setPassword('');
    setConfirm('');
  };

  const act = (fn) => async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (err) {
      setMsg({ type: 'danger', text: err.message || String(err) });
    }
    setBusy(false);
  };

  const sendReset = async () => {
    await store.requestPasswordReset(email.trim());
    setMode('sent');
    setCooldown(RESEND_SECONDS);
  };

  if (mode === 'forgot') {
    return (
      <AuthShell>
        <form className="auth-form" onSubmit={act(sendReset)}>
          <button type="button" className="link back-link" onClick={() => switchTo('signin')}>
            <Icon name="back" size={16} /> Back to sign in
          </button>
          <div className="auth-icon"><Icon name="lock" size={22} /></div>
          <h1>Forgot your password?</h1>
          <p className="muted">Enter the email you signed up with and we'll send you a link to reset your password.</p>
          <Field label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required />
          </Field>
          <Message msg={msg} />
          <button className="primary block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      </AuthShell>
    );
  }

  if (mode === 'sent') {
    return (
      <AuthShell>
        <div className="auth-form">
          <div className="auth-icon success"><Icon name="mail" size={22} /></div>
          <h1>Check your inbox</h1>
          <p className="muted">
            If an account exists for <b className="text">{email.trim()}</b>, you'll receive an email with a link to reset your
            password. The link can only be used once. Remember to check your spam folder.
          </p>
          <Message msg={msg} />
          <button type="button" className="primary block" onClick={() => switchTo('signin')}>Back to sign in</button>
          <button type="button" className="block" disabled={busy || cooldown > 0} onClick={act(sendReset)}>
            {cooldown > 0 ? `Resend link in ${cooldown}s` : busy ? 'Sending…' : 'Resend link'}
          </button>
          <button type="button" className="link" onClick={() => switchTo('forgot')}>Use a different email</button>
        </div>
      </AuthShell>
    );
  }

  const signup = mode === 'signup';
  return (
    <AuthShell>
      <form
        className="auth-form"
        onSubmit={act(async () => {
          if (signup) {
            if (password !== confirm) throw new Error('Passwords do not match');
            const res = await store.signUp(email.trim(), password);
            if (!res.session) {
              switchTo('signin');
              setMsg({ type: 'success', text: 'Account created. Check your email to confirm it, then sign in.' });
            }
          } else {
            await store.signIn(email.trim(), password);
          }
        })}
      >
        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{signup ? 'Start managing your pharmacy stock in minutes.' : 'Sign in to your pharmacy workspace.'}</p>
        <Field label="Email">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <div className="field">
          <div className="field-row">
            <label htmlFor="password">Password</label>
            {!signup && (
              <button type="button" className="link small" onClick={() => switchTo('forgot')}>Forgot password?</button>
            )}
          </div>
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? 'new-password' : 'current-password'}
          />
          {signup && <small>At least 8 characters.</small>}
        </div>
        {signup && (
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <PasswordInput id="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </div>
        )}
        <Message msg={msg} />
        <button className="primary block" disabled={busy}>
          {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
        </button>
        <p className="auth-switch">
          {signup ? 'Already have an account?' : 'New to PharmaStock Smart?'}{' '}
          <button type="button" className="link" onClick={() => switchTo(signup ? 'signin' : 'signup')}>
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </form>
    </AuthShell>
  );
}

export function ResetPassword({ onDone }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applyTheme(savedTheme());
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (password !== confirm) {
      setMsg({ type: 'danger', text: 'Passwords do not match' });
      return;
    }
    setBusy(true);
    try {
      await store.updatePassword(password);
      onDone();
    } catch (err) {
      setMsg({ type: 'danger', text: err.message || String(err) });
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-icon"><Icon name="lock" size={22} /></div>
        <h1>Set a new password</h1>
        <p className="muted">Choose a new password for your account. You'll stay signed in afterwards.</p>
        <div className="field">
          <label htmlFor="new-password">New password</label>
          <PasswordInput id="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <small>At least 8 characters.</small>
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <PasswordInput id="confirm-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </div>
        <Message msg={msg} />
        <button className="primary block" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
        <button type="button" className="link" onClick={() => store.signOut()}>Cancel and sign out</button>
      </form>
    </AuthShell>
  );
}

export function CreatePharmacy({ onDone }) {
  const [name, setName] = useState('');
  const [theme, setTheme] = useState(() => {
    const t = savedTheme();
    return { theme_mode: t.theme_mode || DEFAULT_SETTINGS.theme_mode, theme_color: t.theme_color || DEFAULT_SETTINGS.theme_color };
  });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await store.createPharmacy(name.trim(), theme);
      await onDone();
    } catch (err) {
      setMsg({ type: 'danger', text: err.message || String(err) });
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <form className="auth-form" onSubmit={submit}>
        <h1>Set up your pharmacy</h1>
        <p className="muted">You can change these later in Settings.</p>
        <Field label="Pharmacy name">
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus required />
        </Field>
        <div className="field">
          <span className="field-title">Appearance</span>
          <ThemePicker value={theme} onChange={setTheme} disabled={busy} />
        </div>
        <Message msg={msg} />
        <button className="primary block" disabled={busy}>{busy ? 'Creating…' : 'Create pharmacy'}</button>
        <button type="button" className="link" onClick={() => store.signOut()}>Sign out</button>
      </form>
    </AuthShell>
  );
}
