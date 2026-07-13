import { createContext, useCallback, useContext, useState } from 'react';

const ToasterContext = createContext({ push: () => {} });

export function useToast() {
  return useContext(ToasterContext);
}

export function ToasterProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToasterContext.Provider value={{ push }}>
      {children}
      <div className="toaster">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>
        ))}
      </div>
    </ToasterContext.Provider>
  );
}
