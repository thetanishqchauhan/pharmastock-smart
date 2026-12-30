import { buildDashboard } from '../lib/inventory.js';
import { inr } from '../lib/csv.js';
import { Card, Empty } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';

export default function Dashboard({ inventory, settings, go, openMedicine, store, run }) {
  const d = buildDashboard(inventory);

  if (!inventory.length) {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Dashboard</h1>
            <p className="page-sub">Your daily overview of stock, expiry risk and reorders.</p>
          </div>
        </div>
        <Empty>
          <div className="empty-icon"><Icon name="box" size={26} /></div>
          <p>No medicines yet. Start by importing your stock from a CSV/Excel export, or add medicines manually.</p>
          <div className="form-actions center-actions">
            <button className="primary" onClick={() => go('import')}>Import stock CSV</button>
            <button onClick={() => go('medicines')}>Add a medicine</button>
            {store.mode === 'demo' && (
              <button onClick={() => run(() => store.loadSample(), 'Fictional sample data loaded.')}>Load sample data</button>
            )}
          </div>
        </Empty>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="page-sub">Your daily overview of stock, expiry risk and reorders.</p>
        </div>
      </div>
      <div className="cards">
        <Card title="Products" value={d.products} icon={<Icon name="pill" />} onClick={() => go('medicines')} />
        <Card
          title="Low-stock items"
          value={d.lowStock}
          icon={<Icon name="box" />}
          tone={d.lowStock ? 'warning' : ''}
          onClick={() => go('reorder')}
        />
        <Card
          title={`Near-expiry batches (≤${settings.expiry_window_days}d)`}
          value={d.nearExpiry}
          icon={<Icon name="expiry" />}
          sub={`Cost exposure ${inr(d.nearExpiryExposure)}`}
          tone={d.nearExpiry ? 'warning' : ''}
          onClick={() => go('expiry')}
        />
        <Card
          title="Expired batches in stock"
          value={d.expired}
          icon={<Icon name="alert" />}
          sub={d.expired ? `Cost exposure ${inr(d.expiredExposure)}` : 'Nothing expired'}
          tone={d.expired ? 'danger' : ''}
          onClick={() => go('expiry')}
        />
        <Card title="Suggested orders" value={d.suggestedOrders} icon={<Icon name="cart" />} onClick={() => go('reorder')} />
      </div>

      <section className="panel section-panel">
        <div className="section-head">
          <h2>Today's action list</h2>
          <p>{d.actions.length ? `${d.actions.length} item${d.actions.length === 1 ? '' : 's'} need attention` : 'All clear'}</p>
        </div>
        {d.actions.length === 0 ? (
          <Empty>Nothing needs attention right now.</Empty>
        ) : (
          <ul className="actions">
            {d.actions.slice(0, 40).map((a, i) => (
              <li key={i} className={a.level}>
                <button type="button" onClick={() => openMedicine(a.medicineId)}>
                  <span className="action-dot" aria-hidden="true" />
                  <span>{a.text}</span>
                </button>
              </li>
            ))}
            {d.actions.length > 40 && <li className="more">…and {d.actions.length - 40} more</li>}
          </ul>
        )}
      </section>
      <p className="note">
        Exposure is the purchase cost of stock, not a guaranteed loss. Reorder suggestions are estimates based on recorded
        sales — authorised staff should review before purchasing.
      </p>
    </>
  );
}
