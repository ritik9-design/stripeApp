export default function StatusBadge({ status }) {
  const map = {
    SUCCESS: 'success',
    SUCCEEDED: 'success',
    PENDING: 'pending',
    PROCESSING: 'processing',
    FAILED: 'failed',
    CANCELED: 'failed',
    REFUNDED: 'refunded',
    PARTIALLY_REFUNDED: 'partial',
  };
  const cls = map[status] || '';
  return <span className={`badge ${cls}`}>{status}</span>;
}
