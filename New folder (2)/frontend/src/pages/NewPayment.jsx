import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { stripePromise, stripeConfigured } from '../stripe.js';
import {
  createPayment, extractError, listCustomers, listMerchants,
} from '../api.js';
import { useToast } from '../components/Toaster.jsx';

export default function NewPayment() {
  const { push } = useToast();
  const navigate = useNavigate();
  const [merchants, setMerchants] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({
    merchantId: '',
    customerId: '',
    amount: '10.00',
    currency: 'usd',
    description: '',
  });
  const [payment, setPayment] = useState(null); // response from POST /payments (contains clientSecret)
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [m, c] = await Promise.all([listMerchants(), listCustomers()]);
        setMerchants(m);
        setCustomers(c);
        if (m.length && !form.merchantId) setForm((f) => ({ ...f, merchantId: m[0].id }));
      } catch (err) {
        push(extractError(err), 'error');
      }
    })();
  }, []);

  const onCreateIntent = async (e) => {
    e.preventDefault();
    if (!form.merchantId) {
      push('Pick a merchant first', 'error');
      return;
    }
    setCreating(true);
    try {
      const payload = {
        merchantId: Number(form.merchantId),
        customerId: form.customerId ? Number(form.customerId) : null,
        amount: Number(form.amount),
        currency: form.currency,
        description: form.description || null,
      };
      const created = await createPayment(payload);
      setPayment(created);
      push('PaymentIntent created — enter card to complete', 'info');
    } catch (err) {
      push(extractError(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const options = useMemo(() => {
    if (!payment?.clientSecret) return null;
    return {
      clientSecret: payment.clientSecret,
      appearance: {
        theme: 'night',
        variables: {
          colorPrimary: '#7c3aed',
          colorBackground: '#0b1020',
          colorText: '#e6ecff',
          colorDanger: '#ef4444',
          borderRadius: '8px',
        },
      },
    };
  }, [payment]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>New payment</h1>
          <p className="page-subtitle">Create a Stripe PaymentIntent, then confirm the card on this page.</p>
        </div>
      </div>

      {!stripeConfigured && (
        <div className="alert warn">
          <strong>Stripe publishable key missing.</strong> Set <span className="mono">VITE_STRIPE_PUBLISHABLE_KEY</span> in
          <span className="mono"> frontend/.env.local</span> to enable the card form. You can still create PaymentIntents
          from the backend and confirm them elsewhere (Postman + <span className="mono">confirm_payment</span>).
        </div>
      )}

      <div className="grid grid-2">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>1. Payment details</h3>
          <form onSubmit={onCreateIntent}>
            <div className="form-row">
              <div>
                <label>Merchant *</label>
                <select value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value })}>
                  <option value="">Choose merchant...</option>
                  {merchants.map((m) => <option key={m.id} value={m.id}>{m.name} — {m.email}</option>)}
                </select>
              </div>
              <div>
                <label>Customer</label>
                <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                  <option value="">Guest checkout</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.email}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div>
                <label>Amount *</label>
                <input type="number" step="0.01" min="0.5" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <label>Currency</label>
                <input value={form.currency} maxLength={3} onChange={(e) => setForm({ ...form, currency: e.target.value.toLowerCase() })} />
              </div>
            </div>
            <div className="form-row single">
              <div>
                <label>Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="btn primary" disabled={creating || !!payment}>
              {payment ? 'PaymentIntent created' : creating ? 'Creating...' : 'Create PaymentIntent'}
            </button>
            {payment && (
              <button type="button" className="btn ghost" style={{ marginLeft: 8 }} onClick={() => { setPayment(null); }}>
                Start over
              </button>
            )}
          </form>
        </div>

        <div className="panel">
          <h3 style={{ marginTop: 0 }}>2. Card details</h3>
          {!payment ? (
            <div className="empty">
              <p>Create a PaymentIntent on the left to unlock the card form.</p>
            </div>
          ) : !stripeConfigured ? (
            <div className="alert warn">
              PaymentIntent created (<span className="mono">{payment.stripePaymentIntentId}</span>).
              To confirm it from the browser add a publishable key to <span className="mono">.env.local</span>.
            </div>
          ) : (
            <Elements stripe={stripePromise} options={options}>
              <ConfirmCardForm payment={payment} onDone={(pid) => navigate(`/payments/${pid}`)} />
            </Elements>
          )}
        </div>
      </div>

      <div style={{ height: 20 }} />
      <div className="alert info">
        Use Stripe's test cards: <span className="mono">4242 4242 4242 4242</span> (success),
        {' '}<span className="mono">4000 0025 0000 3155</span> (requires 3DS),
        {' '}<span className="mono">4000 0000 0000 9995</span> (declined).
      </div>
    </div>
  );
}

function ConfirmCardForm({ payment, onDone }) {
  const stripe = useStripe();
  const elements = useElements();
  const { push } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setMessage(null);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: 'if_required',
    });

    if (error) {
      setMessage(error.message);
      push(error.message || 'Payment failed', 'error');
    } else if (paymentIntent) {
      push(`Payment ${paymentIntent.status}`, 'success');
      setTimeout(() => onDone(payment.id), 600);
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={submit}>
      <div className="stripe-card-frame">
        <PaymentElement />
      </div>
      {message && <div className="alert warn" style={{ marginTop: 12 }}>{message}</div>}
      <button type="submit" className="btn primary" disabled={submitting || !stripe} style={{ marginTop: 16, width: '100%' }}>
        {submitting ? 'Processing...' : 'Pay now'}
      </button>
    </form>
  );
}
