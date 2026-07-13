import { useEffect, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toaster.jsx';
import {
  createMerchant, deleteMerchant, extractError, listMerchants, updateMerchant,
} from '../api.js';

const empty = { name: '', email: '', phone: '', businessName: '', stripeAccountId: '' };

export default function Merchants() {
  const { push } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // {mode: 'create'|'edit', form}

  const load = async () => {
    setLoading(true);
    try {
      setItems(await listMerchants());
    } catch (err) {
      push(extractError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onSave = async () => {
    try {
      if (modal.mode === 'create') {
        await createMerchant(modal.form);
        push('Merchant created', 'success');
      } else {
        await updateMerchant(modal.id, modal.form);
        push('Merchant updated', 'success');
      }
      setModal(null);
      load();
    } catch (err) {
      push(extractError(err), 'error');
    }
  };

  const onDelete = async (m) => {
    if (!confirm(`Delete merchant "${m.name}"?`)) return;
    try {
      await deleteMerchant(m.id);
      push('Merchant deleted', 'success');
      load();
    } catch (err) {
      push(extractError(err), 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Merchants</h1>
          <p className="page-subtitle">Businesses accepting payments through the gateway</p>
        </div>
        <button className="btn primary" onClick={() => setModal({ mode: 'create', form: { ...empty } })}>
          + Add merchant
        </button>
      </div>

      <div className="panel">
        {loading ? <div className="empty">Loading...</div> :
          items.length === 0 ? (
            <div className="empty">
              <h3>No merchants yet</h3>
              <p>Add your first merchant to start accepting payments.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Business</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((m) => (
                    <tr key={m.id}>
                      <td>#{m.id}</td>
                      <td>{m.name}</td>
                      <td>{m.businessName || <span className="muted">—</span>}</td>
                      <td>{m.email}</td>
                      <td>{m.phone || <span className="muted">—</span>}</td>
                      <td className="muted mono">{new Date(m.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="hstack">
                          <button className="btn ghost" onClick={() => setModal({ mode: 'edit', id: m.id, form: { ...m } })}>Edit</button>
                          <button className="btn danger" onClick={() => onDelete(m)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </div>

      {modal && (
        <Modal
          title={modal.mode === 'create' ? 'New merchant' : `Edit merchant #${modal.id}`}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn primary" onClick={onSave}>Save</button>
            </>
          }
        >
          <MerchantForm form={modal.form} onChange={(patch) => setModal({ ...modal, form: { ...modal.form, ...patch } })} />
        </Modal>
      )}
    </div>
  );
}

function MerchantForm({ form, onChange }) {
  return (
    <>
      <div className="form-row">
        <div>
          <label>Name *</label>
          <input value={form.name} onChange={(e) => onChange({ name: e.target.value })} />
        </div>
        <div>
          <label>Email *</label>
          <input value={form.email} onChange={(e) => onChange({ email: e.target.value })} />
        </div>
      </div>
      <div className="form-row">
        <div>
          <label>Phone</label>
          <input value={form.phone || ''} onChange={(e) => onChange({ phone: e.target.value })} />
        </div>
        <div>
          <label>Business name</label>
          <input value={form.businessName || ''} onChange={(e) => onChange({ businessName: e.target.value })} />
        </div>
      </div>
      <div className="form-row single">
        <div>
          <label>Stripe account id (optional)</label>
          <input value={form.stripeAccountId || ''} placeholder="acct_..." onChange={(e) => onChange({ stripeAccountId: e.target.value })} />
        </div>
      </div>
    </>
  );
}
