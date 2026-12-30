import { useState } from 'react';
import { Field } from '../components/ui.jsx';
import ThemePicker from '../components/ThemePicker.jsx';

const RULES = {
  expiry_window_days: [1, 730, 'Expiry warning window'],
  lookback_days: [1, 365, 'Sales look-back'],
  cover_days: [0, 180, 'Order cover'],
  default_lead_time_days: [0, 90, 'Default supplier lead time'],
};

export default function Settings({ settings, store, run, saveAppearance }) {
  const [f, setF] = useState(settings);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const clean = {};
      for (const [k, [min, max, label]] of Object.entries(RULES)) {
        const v = Number(f[k]);
        if (!Number.isInteger(v) || v < min || v > max) throw new Error(`${label} must be a whole number between ${min} and ${max}`);
        clean[k] = v;
      }
      // Appearance is saved separately, so keep its latest saved values.
      await store.saveSettings({ ...settings, ...clean });
    }, 'Settings saved.');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="page-sub">Personalise the app and tune how alerts and suggestions are calculated.</p>
        </div>
      </div>

      <section className="panel settings-section">
        <div className="section-head">
          <h2>Appearance</h2>
          <p>Changes apply instantly and are saved for your pharmacy.</p>
        </div>
        <ThemePicker value={settings} onChange={saveAppearance} />
      </section>

      <form className="panel settings-section" onSubmit={save}>
        <div className="section-head">
          <h2>Inventory rules</h2>
          <p>Used for expiry alerts and reorder suggestions.</p>
        </div>
        <div className="grid">
          <Field label="Expiry warning window (days)" hint="Batches expiring within this many days are flagged">
            <input type="number" inputMode="numeric" value={f.expiry_window_days} onChange={set('expiry_window_days')} />
          </Field>
          <Field label="Sales look-back (days)" hint="Period used to calculate average daily sales">
            <input type="number" inputMode="numeric" value={f.lookback_days} onChange={set('lookback_days')} />
          </Field>
          <Field label="Order cover (days)" hint="Extra days of stock a suggested order should cover">
            <input type="number" inputMode="numeric" value={f.cover_days} onChange={set('cover_days')} />
          </Field>
          <Field label="Default supplier lead time (days)" hint="Used when a medicine has no lead time set">
            <input type="number" inputMode="numeric" value={f.default_lead_time_days} onChange={set('default_lead_time_days')} />
          </Field>
        </div>
        <div className="form-actions">
          <button className="primary">Save inventory rules</button>
        </div>
      </form>

      {store.mode === 'demo' ? (
        <section className="panel settings-section">
          <div className="section-head">
            <h2>Demo data</h2>
            <p>You are in demo mode: data is stored only in this browser. Connect Supabase (see README) for login and cloud backup.</p>
          </div>
          <div className="form-actions">
            <button onClick={() => run(() => store.loadSample(), 'Fictional sample data loaded.')}>Load fictional sample data</button>
            <button
              className="danger"
              onClick={() => window.confirm('Delete ALL demo data in this browser?') && run(() => store.reset(), 'Demo data cleared.')}
            >
              Clear all demo data
            </button>
          </div>
        </section>
      ) : (
        <section className="panel settings-section">
          <div className="section-head">
            <h2>Account</h2>
            <p>Sign out of this device.</p>
          </div>
          <div className="form-actions">
            <button onClick={() => store.signOut()}>Sign out</button>
          </div>
        </section>
      )}
    </>
  );
}
