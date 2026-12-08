import { createContext, useCallback, useState } from 'react';

export const AuthContext = createContext(null);

const STORAGE = window.sessionStorage;

const getStoredCustomer = () => {
  try {
    const raw = STORAGE.getItem('swiftparcel_customer');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [customer, setCustomer] = useState(getStoredCustomer);
  const [token, setToken] = useState(() => STORAGE.getItem('swiftparcel_token'));
  const [role, setRole] = useState(() => STORAGE.getItem('swiftparcel_role'));

  const login = useCallback(({ customer: customerData, token: jwtToken, role: userRole }) => {
    const resolvedRole = userRole || customerData?.role || 'customer';
    setCustomer(customerData);
    setToken(jwtToken);
    setRole(resolvedRole);

    STORAGE.setItem('swiftparcel_customer', JSON.stringify(customerData));
    STORAGE.setItem('swiftparcel_token', jwtToken);
    STORAGE.setItem('swiftparcel_role', resolvedRole);
  }, []);

  const logout = useCallback(() => {
    setCustomer(null);
    setToken(null);
    setRole(null);

    STORAGE.removeItem('swiftparcel_customer');
    STORAGE.removeItem('swiftparcel_token');
    STORAGE.removeItem('swiftparcel_role');
  }, []);

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
