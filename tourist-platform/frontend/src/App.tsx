import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { MotionConfig } from 'motion/react';
import { CaseDetailPage } from './pages/CaseDetailPage';
import { ComplaintSuccessPage } from './pages/ComplaintSuccessPage';
import { HomePage } from './pages/HomePage';
import { NewComplaintPage } from './pages/NewComplaintPage';
import { QueryPage } from './pages/QueryPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/complaint/new" element={<NewComplaintPage />} />
          <Route path="/complaint/success/:id" element={<ComplaintSuccessPage />} />
          <Route path="/query" element={<QueryPage />} />
          <Route path="/case/:id" element={<CaseDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            borderRadius: '9999px',
            border: '1px solid #DADCE0',
            background: '#202124',
            color: '#FFFFFF',
            fontSize: '14px',
          },
        }}
      />
    </MotionConfig>
  );
}

export default App;
