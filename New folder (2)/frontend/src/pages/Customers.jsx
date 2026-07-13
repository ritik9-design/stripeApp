import { useEffect, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toaster.jsx';
import {
  createCustomer, deleteCustomer, extractError, listCustomers, updateCustomer,
} from '../api.js';

const empty = { name: '', email: '', phone: '' };

export default function Customers() {
  const { push } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await listCustomers());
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
        await createCustomer(modal.form);
        push('Customer created', 'success');
      } else {
        await updateCustomer(modal.id, modal.form);
        push('Customer updated', 'success');
      }
      setModal(null);
      load();
    } catch (err) {
      push(extractError(err), 'error');
    }
  };

  const onDelete = async (c) => {
    if (!confirm(`Delete customer "${c.name}"?`)) return;
    try {
      await deleteCustomer(c.id);
      push('Customer deleted', 'success');
      load();
    } catch (err) {
      push(extractError(err), 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p className="page-subtitle">People who pay through the gateway</p>
        </div>
        <button className="btn primary" onClick={() => setModal({ mode: 'create', form: { ...empty } })}>
          + Add customer
        </button>
      </div>

      <div className="panel">
        {loading ? <div className="empty">Loading...</div> :
          items.length === 0 ? (
            <div className="empty">
              <h3>No customers yet</h3>
              <p>Add customers so their receipts include their email.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td>#{c.id}</td>
                      <td>{c.name}</td>
                      <td>{c.email}</td>
                      <td>{c.phone || <span className="muted">—</span>}</td>
                      <td className="muted mono">{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="hstack">
                          <button className="btn ghost" onClick={() => setModal({ mode: 'edit', id: c.id, form: { ...c } })}>Edit</button>
                          <button className="btn danger" onClick={() => onDelete(c)}>Delete</button>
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
          title={modal.mode === 'create' ? 'New customer' : `Edit customer #${modal.id}`}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn primary" onClick={onSave}>Save</button>
            </>
          }
        >
          <div className="form-row">
            <div>
              <label>Name *</label>
              <input value={modal.form.name} onChange={(e) => setModal({ ...modal, form: { ...modal.form, name: e.target.value } })} />
            </div>
            <div>
              <label>Email *</label>
              <input value={modal.form.email} onChange={(e) => setModal({ ...modal, form: { ...modal.form, email: e.target.value } })} />
            </div>
          </div>
          <div className="form-row single">
            <div>
              <label>Phone</label>
              <input value={modal.form.phone || ''} onChange={(e) => setModal({ ...modal, form: { ...modal.form, phone: e.target.value } })} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
