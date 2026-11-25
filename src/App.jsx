import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';

// Heavier / less-used pages are code-split
const Deals = lazy(() => import('./pages/Deals'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Clients = lazy(() => import('./pages/Clients'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));

const Loading = () => <div className="page muted small">Loading…</div>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="pipeline" element={<Pipeline />} />
        {[['deals', Deals], ['calendar', Calendar], ['tasks', Tasks], ['clients', Clients], ['analytics', Analytics], ['settings', Settings]].map(([p, C]) => (
          <Route key={p} path={p} element={<Suspense fallback={<Loading />}><C /></Suspense>} />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
