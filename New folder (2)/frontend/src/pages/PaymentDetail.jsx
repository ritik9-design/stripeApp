import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toaster.jsx';
import {
  createRefund, extractError, getPayment, listRefundsByPayment, syncPayment,
} from '../api.js';

const money = (amount, currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'USD').toUpperCase() }).format(amount || 0);

export default function PaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();
  const [payment, setPayment] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refundModal, setRefundModal] = useState(null);

  const load = async () => {
    try {
      const [p, r] = await Promise.all([getPayment(id), listRefundsByPayment(id)]);
      setPayment(p);
      setRefunds(r);
    } catch (err) {
      push(extractError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const onSync = async () => {
    try {
      const updated = await syncPayment(id);
      setPayment(updated);
      push(`Status refreshed: ${updated.status}`, 'success');
    } catch (err) {
      push(extractError(err), 'error');
    }
  };

  const onRefund = async () => {
    try {
      await createRefund({
        paymentId: Number(id),
        amount: refundModal.amount ? Number(refundModal.amount) : null,
        reason: refundModal.reason || null,
      });
      push('Refund created', 'success');
      setRefundModal(null);
      load();
    } catch (err) {
      push(extractError(err), 'error');
    }
  };

  if (loading) return <div className="empty">Loading...</div>;
  if (!payment) return <div className="empty">Payment not found.</div>;

  const refunded = Number(payment.refundedAmount) || 0;
  const remaining = Number(payment.amount) - refunded;
  const canRefund = ['SUCCESS', 'PARTIALLY_REFUNDED'].includes(payment.status) && remaining > 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Payment #{payment.id}</h1>
          <p className="page-subtitle">
            <span className="mono">{payment.stripePaymentIntentId}</span>
          </p>
        </div>
        <div className="hstack">
          <button className="btn" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn ghost" onClick={onSync}>Sync from Stripe</button>
          <button
            className="btn primary"
            disabled={!canRefund}
            title={canRefund ? '' : 'Nothing left to refund'}
            onClick={() => setRefundModal({ amount: remaining.toFixed(2), reason: '' })}
          >
            Refund
          </button>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Details</h3>
          <Row label="Status"><StatusBadge status={payment.status} /></Row>
          <Row label="Amount">{money(payment.amount, payment.currency)}</Row>
          <Row label="Refunded">{money(refunded, payment.currency)}</Row>
          <Row label="Remaining">{money(remaining, payment.currency)}</Row>
          <Row label="Description">{payment.description || <span className="muted">—</span>}</Row>
          <Row label="Merchant">#{payment.merchantId} — {payment.merchantName}</Row>
          <Row label="Customer">{payment.customerId ? `#${payment.customerId} — ${payment.customerName}` : <span className="muted">Guest</span>}</Row>
          <Row label="Created"><span className="mono">{new Date(payment.createdAt).toLocaleString()}</span></Row>
          <Row label="Updated"><span className="mono">{new Date(payment.updatedAt).toLocaleString()}</span></Row>
        </div>

        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Refunds ({refunds.length})</h3>
          {refunds.length === 0 ? (
            <div className="empty">No refunds yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Amount</th><th>Status</th><th>Reason</th><th>When</th></tr></thead>
                <tbody>
                  {refunds.map((r) => (
                    <tr key={r.id}>
                      <td>#{r.id}</td>
                      <td>{money(r.amount, r.currency)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>{r.reason || <span className="muted">—</span>}</td>
                      <td className="muted mono">{new Date(r.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {refundModal && (
        <Modal
          title="Issue refund"
          onClose={() => setRefundModal(null)}
          footer={
            <>
              <button className="btn" onClick={() => setRefundModal(null)}>Cancel</button>
              <button className="btn primary" onClick={onRefund}>Refund</button>
            </>
          }
        >
          <div className="form-row single">
            <div>
              <label>Amount (blank = full remaining)</label>
              <input
                type="number" step="0.01" min="0.01"
                value={refundModal.amount}
                onChange={(e) => setRefundModal({ ...refundModal, amount: e.target.value })}
              />
              <div className="muted" style={{ marginTop: 4, fontSize: 12 }}>
                Refundable: {money(remaining, payment.currency)}
              </div>
            </div>
          </div>
          <div className="form-row single">
            <div>
              <label>Reason (optional)</label>
              <select value={refundModal.reason} onChange={(e) => setRefundModal({ ...refundModal, reason: e.target.value })}>
                <option value="">—</option>
                <option value="requested_by_customer">Requested by customer</option>
                <option value="duplicate">Duplicate</option>
                <option value="fraudulent">Fraudulent</option>
              </select>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="muted" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      <div>{children}</div>
    </div>
  );
}
