import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge.jsx';
import { listRefunds, extractError } from '../api.js';
import { useToast } from '../components/Toaster.jsx';

const money = (amount, currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'USD').toUpperCase() }).format(amount || 0);

export default function Refunds() {
  const { push } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setItems(await listRefunds());
      } catch (err) {
        push(extractError(err), 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Refunds</h1>
          <p className="page-subtitle">All refunds issued through the gateway</p>
        </div>
      </div>

      <div className="panel">
        {loading ? <div className="empty">Loading...</div> :
          items.length === 0 ? (
            <div className="empty">
              <h3>No refunds yet</h3>
              <p>Refunds appear here after you issue them from a payment's detail page.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Payment</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Reason</th>
                    <th>Stripe id</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td>#{r.id}</td>
                      <td><Link to={`/payments/${r.paymentId}`}>#{r.paymentId}</Link></td>
                      <td>{money(r.amount, r.currency)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>{r.reason || <span className="muted">—</span>}</td>
                      <td className="mono muted">{r.stripeRefundId?.slice(0, 18)}...</td>
                      <td className="muted mono">{new Date(r.createdAt).toLocaleString()}</td>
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
