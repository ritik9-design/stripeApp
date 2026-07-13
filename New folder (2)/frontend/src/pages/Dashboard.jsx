import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listCustomers, listMerchants, listPayments, listRefunds } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';

const money = (amount, currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'USD').toUpperCase() }).format(amount || 0);

export default function Dashboard() {
  const [state, setState] = useState({
    payments: [],
    merchants: [],
    customers: [],
    refunds: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    (async () => {
      try {
        const [payments, merchants, customers, refunds] = await Promise.all([
          listPayments(),
          listMerchants(),
          listCustomers(),
          listRefunds(),
        ]);
        setState({ payments, merchants, customers, refunds, loading: false, error: null });
      } catch (err) {
        setState((s) => ({ ...s, loading: false, error: err.message }));
      }
    })();
  }, []);

  if (state.loading) return <div className="empty">Loading dashboard...</div>;
  if (state.error) return (
    <div className="empty">
      <h3>Could not reach the backend</h3>
      <p>{state.error}</p>
      <p className="muted">Is the Spring Boot server running on port 8080?</p>
    </div>
  );

  const success = state.payments.filter((p) => p.status === 'SUCCESS');
  const failed = state.payments.filter((p) => p.status === 'FAILED');
  const refunded = state.payments.filter((p) => p.status === 'REFUNDED' || p.status === 'PARTIALLY_REFUNDED');
  const totalVolume = success.reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const totalRefunds = state.refunds.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const recent = state.payments.slice(0, 8);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Live overview of your payment gateway</p>
        </div>
        <div className="hstack">
          <Link to="/payments/new" className="btn primary">+ New payment</Link>
        </div>
      </div>

      <div className="grid grid-4">
        <Stat label="Payments" value={state.payments.length} hint={`${success.length} succeeded · ${failed.length} failed`} />
        <Stat label="Volume (SUCCESS)" value={money(totalVolume, state.payments[0]?.currency)} hint="Sum of successful payments" />
        <Stat label="Refunds" value={state.refunds.length} hint={money(totalRefunds, state.refunds[0]?.currency)} />
        <Stat label="Merchants" value={state.merchants.length} hint={`${state.customers.length} customers`} />
      </div>

      <div style={{ height: 24 }} />

      <div className="panel">
        <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Recent payments</h3>
          <Link to="/payments" className="btn ghost">View all</Link>
        </div>

        {recent.length === 0 ? (
          <div className="empty">
            <h3>No payments yet</h3>
            <p>Create a merchant and take your first payment to get started.</p>
            <Link to="/payments/new" className="btn primary">Create payment</Link>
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
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/payments/${p.id}`}>#{p.id}</Link></td>
                    <td>{p.merchantName}</td>
                    <td>{p.customerName || <span className="muted">Guest</span>}</td>
                    <td>{money(p.amount, p.currency)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="muted mono">{new Date(p.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, hint }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}
