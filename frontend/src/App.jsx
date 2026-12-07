import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { ToastProvider } from './contexts/ToastContext';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Painel from './pages/Painel';
import Startups from './pages/Startups';
import PerfilStartup from './pages/PerfilStartup';
import Checkpoints from './pages/Checkpoints';
import IrlOkrs from './pages/IrlOkrs';
import Mentorias from './pages/Mentorias';
import PerfilMentor from './pages/PerfilMentor';
import Workshops from './pages/Workshops';
import Ciclos from './pages/Ciclos';
import Documentos from './pages/Documentos';
import Usuarios from './pages/Usuarios';

function AreaAutenticada() {
  return (
    <DataProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Painel />} />
          <Route path="startups" element={<Startups />} />
          <Route path="startups/:id" element={<PerfilStartup />} />
          <Route path="checkpoints" element={<Checkpoints />} />
          <Route path="irl-okrs" element={<IrlOkrs />} />
          <Route path="mentorias" element={<Mentorias />} />
          <Route path="mentorias/:id" element={<PerfilMentor />} />
          <Route path="workshops" element={<Workshops />} />
          <Route path="ciclos" element={<Ciclos />} />
          <Route path="documentos" element={<Documentos />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}

function ControleAcesso() {
  const { user, loading } = useAuth();
  if (loading) return <div className="fullscreen-message"><div className="spinner" /></div>;
  return user ? <AreaAutenticada key={user.id} /> : <Login />;
}

// HashRouter: funciona em qualquer hospedagem estática sem configurar reescrita de rotas.
export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <ControleAcesso />
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}
