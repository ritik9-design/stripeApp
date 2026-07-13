import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { ToasterProvider } from './Toaster.jsx';

export default function Layout() {
  return (
    <ToasterProvider>
      <div className="app">
        <Sidebar />
        <main className="content">
          <Outlet />
        </main>
      </div>
    </ToasterProvider>
  );
}
