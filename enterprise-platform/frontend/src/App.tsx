import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { CaseResponsePage } from './pages/CaseResponsePage';
import { CasesInboxPage } from './pages/CasesInboxPage';
import { DashboardPage } from './pages/DashboardPage';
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
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <WorkspaceLayout>
          <Routes>
            <Route path="/" element={<CasesInboxPage />} />
            <Route path="/cases" element={<CasesInboxPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/respond/:token" element={<CaseResponsePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </WorkspaceLayout>
        <Toaster
          position="bottom-right"
          closeButton
          toastOptions={{
            classNames: {
              toast: 'rounded-lg border border-line bg-surface text-ink shadow-md text-[14px]',
            },
          }}
        />
      </BrowserRouter>
    </MotionConfig>
  );
}
