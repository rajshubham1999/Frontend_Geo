import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AlertsProvider } from './context/AlertsContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Geofences from './pages/Geofences';
import Vehicles from './pages/Vehicles';
import AlertRules from './pages/AlertRules';
import History from './pages/History';

export default function App() {
  return (
    <ToastProvider>
      <AlertsProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="geofences" element={<Geofences />} />
              <Route path="vehicles" element={<Vehicles />} />
              <Route path="alerts" element={<AlertRules />} />
              <Route path="history" element={<History />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AlertsProvider>
    </ToastProvider>
  );
}
