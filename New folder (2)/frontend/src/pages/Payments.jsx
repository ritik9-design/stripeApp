import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge.jsx';
import { listPayments, listPaymentsByStatus, extractError } from '../api.js';
import { useToast } from '../components/Toaster.jsx';

const STATUSES = ['ALL', 'PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'];

const money = (amount, currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'USD').toUpperCase() }).format(amount || 0);

export default function Payments() {
  const { push } = useToast();
  const [filter, setFilter] = useState('ALL');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = filter === 'ALL' ? await listPayments() : await listPaymentsByStatus(filter);
      setItems(data);
    } catch (err) {
      push(extractError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Payments</h1>
          <p className="page-subtitle">All PaymentIntents ever created through the gateway</p>
        </div>
        <Link to="/payments/new" className="btn primary">+ New payment</Link>
      </div>

      <div className="panel">
        <div className="hstack" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          {STATUSES.map((s) => (
            <button
              key={s}
              className={`btn ${filter === s ? 'primary' : 'ghost'}`}
              onClick={() => setFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? <div className="empty">Loading...</div> :
          items.length === 0 ? (
            <div className="empty">
              <h3>No payments{filter !== 'ALL' ? ` with status ${filter}` : ''}</h3>
              <Link to="/payments/new" className="btn primary">Create one</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Merchant</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Refunded</th>
                    <th>Status</th>
                    <th>Stripe intent</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id}>
                      <td><Link to={`/payments/${p.id}`}>#{p.id}</Link></td>
                      <td>{p.merchantName}</td>
                      <td>{p.customerName || <span className="muted">Guest</span>}</td>
                      <td>{money(p.amount, p.currency)}</td>
                      <td>{Number(p.refundedAmount) > 0 ? money(p.refundedAmount, p.currency) : <span className="muted">—</span>}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td className="mono muted">{p.stripePaymentIntentId?.slice(0, 18)}...</td>
                      <td className="muted mono">{new Date(p.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </div>
    </div>
  );
}
