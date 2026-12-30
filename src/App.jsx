import { useCallback, useEffect, useMemo, useState } from 'react';
import { store } from './store/index.js';
import { buildInventory, DEFAULT_SETTINGS } from './lib/inventory.js';
import { todayISO } from './lib/dates.js';
import { applyTheme, normalizeTheme } from './lib/theme.js';
import { clearAuthRedirect } from './lib/authUrl.js';
import Icon from './components/Icon.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Medicines from './pages/Medicines.jsx';
import MedicineDetail from './pages/MedicineDetail.jsx';
import Expiry from './pages/Expiry.jsx';
import Reorder from './pages/Reorder.jsx';
import Import from './pages/Import.jsx';
import History from './pages/History.jsx';
import Settings from './pages/Settings.jsx';
import { Login, CreatePharmacy, ResetPassword } from './pages/Auth.jsx';

const NAV = [
  ['dashboard', 'Dashboard', 'dashboard'],
  ['medicines', 'Medicines', 'pill'],
  ['expiry', 'Expiry', 'expiry'],
  ['reorder', 'Reorder', 'cart'],
  ['import', 'Import CSV', 'upload'],
  ['history', 'History', 'history'],
  ['settings', 'Settings', 'settings'],
];
const SIDEBAR_KEY = 'pharmastock-sidebar-collapsed';

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

function readSidebarPref() {
  try {
    const v = localStorage.getItem(SIDEBAR_KEY);
    return v === null ? null : v === 'true';
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(store.mode === 'demo' ? 'demo' : undefined);
  const [recovery, setRecovery] = useState(Boolean(store.authRedirect?.isRecovery));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState('dashboard');
  const [medicineId, setMedicineId] = useState(null);
  const [collapsedPref, setCollapsedPref] = useState(readSidebarPref);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMobile = useMediaQuery('(max-width: 767px)');
  const isTablet = useMediaQuery('(max-width: 1199px)');
  const collapsed = !isMobile && (collapsedPref ?? isTablet);
  const today = todayISO();

  const reload = useCallback(async () => {
    try {
      setData(await store.load());
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (store.mode !== 'supabase') return undefined;
    store.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setRecovery(false);
      if (!store.authRedirect?.isRecovery) clearAuthRedirect();
    });
    const { data: sub } = store.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) reload();
    else setData(null);
  }, [session, reload]);

  useEffect(() => {
    if (!isMobile) setMenuOpen(false);
  }, [isMobile]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [menuOpen]);

  const settings = { ...DEFAULT_SETTINGS, ...(data?.settings || {}) };

  useEffect(() => {
    if (data?.pharmacy) applyTheme(settings);
  }, [data?.pharmacy, settings.theme_mode, settings.theme_color]);

  const inventory = useMemo(
    () => (data?.pharmacy ? buildInventory({ ...data, settings }, today) : []),
    [data, today],
  );

  const run = async (fn, successMessage) => {
    setError('');
    try {
      await fn();
      await reload();
      if (successMessage) setNotice(successMessage);
      return true;
    } catch (e) {
      setError(e.message || String(e));
      return false;
    }
  };

  const saveAppearance = (patch) => {
    const theme = normalizeTheme({ ...settings, ...patch });
    applyTheme(theme);
    return run(() => store.saveSettings({ ...settings, ...theme }));
  };

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsedPref(next);
    try {
      localStorage.setItem(SIDEBAR_KEY, String(next));
    } catch {
      // Preference just won't persist.
    }
  };

  if (store.mode === 'supabase' && session === undefined) return <div className="center"><div className="spinner" aria-label="Loading" /></div>;
  if (!session) return <Login initialError={store.authRedirect?.error} />;
  if (recovery) {
    return (
      <ResetPassword
        onDone={() => {
          clearAuthRedirect();
          setRecovery(false);
          setNotice('Your password has been updated.');
        }}
      />
    );
  }
  if (!data) return <div className="center">{error || <div className="spinner" aria-label="Loading inventory" />}</div>;
  if (!data.pharmacy) return <CreatePharmacy onDone={reload} />;

  const go = (p, { keepNotice = false } = {}) => {
    setPage(p);
    setMenuOpen(false);
    if (!keepNotice) setNotice('');
    setError('');
    window.scrollTo({ top: 0 });
  };
  const ctx = {
    data,
    inventory,
    settings,
    today,
    run,
    store,
    go,
    saveAppearance,
    openMedicine: (id) => {
      setMedicineId(id);
      go('medicine');
    },
  };
  const activeNav = page === 'medicine' ? 'medicines' : page;
  const dark = settings.theme_mode === 'dark';

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''} ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="sidebar" id="sidebar" aria-label="Main navigation">
        <div className="sidebar-head">
          <span className="logo"><Icon name="pill" size={20} /></span>
          <span className="brand-text">PharmaStock <b>Smart</b></span>
          <button className="icon-btn drawer-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>
        <nav className="nav">
          {NAV.map(([id, text, icon]) => (
            <button
              key={id}
              className={`nav-item ${activeNav === id ? 'active' : ''}`}
              aria-current={activeNav === id ? 'page' : undefined}
              data-tooltip={text}
              aria-label={collapsed ? text : undefined}
              onClick={() => go(id)}
            >
              <Icon name={icon} />
              <span className="nav-label">{text}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          {store.mode === 'demo' && (
            <div className="demo-tag" title="Demo mode · data stays in this browser">
              <span className="dot" aria-hidden="true" />
              <span className="nav-label">Demo mode · data stays in this browser</span>
            </div>
          )}
          <button
            className="nav-item collapse-toggle"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-controls="sidebar"
            data-tooltip="Expand sidebar"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} />
            <span className="nav-label">Collapse</span>
          </button>
        </div>
      </aside>
      <div className="scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />

      <div className="main-col">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="sidebar"
          >
            <Icon name="menu" />
          </button>
          <div className="topbar-title">
            <span className="pharmacy-name">{data.pharmacy.name}</span>
            <span className="crumb">{NAV.find(([id]) => id === activeNav)?.[1]}</span>
          </div>
          <div className="topbar-actions">
            <button
              className="icon-btn"
              onClick={() => saveAppearance({ theme_mode: dark ? 'light' : 'dark' })}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={dark ? 'Light mode' : 'Dark mode'}
            >
              <Icon name={dark ? 'sun' : 'moon'} />
            </button>
            {store.mode === 'supabase' && (
              <button className="icon-btn" onClick={() => store.signOut()} aria-label="Sign out" title="Sign out">
                <Icon name="logout" />
              </button>
            )}
          </div>
        </header>

        <main className="content">
          {error && (
            <div className="alert danger" role="alert">
              <span>{error}</span>
              <button className="dismiss" onClick={() => setError('')} aria-label="Dismiss"><Icon name="close" size={16} /></button>
            </div>
          )}
          {notice && (
            <div className="alert success" role="status">
              <span>{notice}</span>
              <button className="dismiss" onClick={() => setNotice('')} aria-label="Dismiss"><Icon name="close" size={16} /></button>
            </div>
          )}
          {page === 'dashboard' && <Dashboard {...ctx} />}
          {page === 'medicines' && <Medicines {...ctx} />}
          {page === 'medicine' && <MedicineDetail {...ctx} medicineId={medicineId} />}
          {page === 'expiry' && <Expiry {...ctx} />}
          {page === 'reorder' && <Reorder {...ctx} />}
          {page === 'import' && <Import {...ctx} />}
          {page === 'history' && <History {...ctx} />}
          {page === 'settings' && <Settings {...ctx} />}
        </main>
      </div>
    </div>
  );
}
