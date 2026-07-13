import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Merchants from './pages/Merchants.jsx';
import Customers from './pages/Customers.jsx';
import Payments from './pages/Payments.jsx';
import PaymentDetail from './pages/PaymentDetail.jsx';
import NewPayment from './pages/NewPayment.jsx';
import Refunds from './pages/Refunds.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="/merchants" element={<Merchants />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/payments/new" element={<NewPayment />} />
        <Route path="/payments/:id" element={<PaymentDetail />} />
        <Route path="/refunds" element={<Refunds />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
