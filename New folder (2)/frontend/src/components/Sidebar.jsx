import { NavLink } from 'react-router-dom';

const items = [
  { to: '/', label: 'Dashboard', icon: '▦' },
  { to: '/merchants', label: 'Merchants', icon: '⌂' },
  { to: '/customers', label: 'Customers', icon: '☺' },
  { to: '/payments', label: 'Payments', icon: '⇄' },
  { to: '/refunds', label: 'Refunds', icon: '↺' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-badge">₽</div>
        <div>PayGate</div>
      </div>
      <nav className="nav">
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.to === '/'}>
            <span>{it.icon}</span>
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
