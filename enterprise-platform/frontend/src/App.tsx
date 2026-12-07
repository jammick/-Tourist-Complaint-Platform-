import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { CaseResponsePage } from './pages/CaseResponsePage';
import { CasesInboxPage } from './pages/CasesInboxPage';
import { useEnterpriseStore } from './store/useEnterpriseStore';

export function App() {
  const initialized = useEnterpriseStore((s) => s.initialized);
  const loadCases = useEnterpriseStore((s) => s.loadCases);

  useEffect(() => {
    if (!initialized) {
      void loadCases();
    }
  }, [initialized, loadCases]);

  return (
    <BrowserRouter>
      <WorkspaceLayout>
        <Routes>
          <Route path="/" element={<CasesInboxPage />} />
          <Route path="/cases" element={<CasesInboxPage />} />
          <Route path="/respond/:token" element={<CaseResponsePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </WorkspaceLayout>
      <Toaster position="top-right" richColors closeButton />
    </BrowserRouter>
  );
}
