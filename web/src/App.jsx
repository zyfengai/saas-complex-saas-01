import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './store.jsx';
import Layout from './components/Layout.jsx';
import { PinModal } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Patients from './pages/Patients.jsx';
import PatientDetail from './pages/PatientDetail.jsx';
import TestsCatalog from './pages/TestsCatalog.jsx';
import Results from './pages/Results.jsx';
import Suppliers from './pages/Suppliers.jsx';
import Finance from './pages/Finance.jsx';
import Labels from './pages/Labels.jsx';
import Receipt from './pages/Receipt.jsx';
import Templates from './pages/Templates.jsx';
import Audit from './pages/Audit.jsx';
import Settings from './pages/Settings.jsx';

function Guard({ roles, children }) {
  const { user } = useAuth();
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, booted } = useAuth();
  if (!booted) return <div className="min-h-screen grid place-items-center text-stone-400">…</div>;
  if (!user) return <Routes><Route path="*" element={<Login />} /></Routes>;

  return (
    <>
      <PinModal />
      <Routes>
        <Route path="/receipt/:paymentId" element={<Receipt />} />
        <Route path="*" element={
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/patients" element={<Guard roles={['admin', 'subadmin', 'worker']}><Patients /></Guard>} />
              <Route path="/patients/:id" element={<Guard roles={['admin', 'subadmin', 'worker', 'technician', 'doctor']}><PatientDetail /></Guard>} />
              <Route path="/tests" element={<Guard roles={['admin', 'subadmin', 'worker']}><TestsCatalog /></Guard>} />
              <Route path="/results" element={<Results />} />
              <Route path="/suppliers" element={<Guard roles={['admin', 'subadmin', 'worker']}><Suppliers /></Guard>} />
              <Route path="/finance" element={<Guard roles={['admin', 'subadmin']}><Finance /></Guard>} />
              <Route path="/labels" element={<Labels />} />
              <Route path="/templates" element={<Templates />} />
              <Route path="/audit" element={<Guard roles={['admin']}><Audit /></Guard>} />
              <Route path="/settings" element={<Guard roles={['admin']}><Settings /></Guard>} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </>
  );
}
