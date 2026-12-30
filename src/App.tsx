import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AskViitAssistant } from './components/AskViitAssistant';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CampusDataProvider } from './context/CampusDataContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { Campus360Explorer } from './pages/Campus360Explorer';
import { DashboardPage } from './pages/DashboardPage';
import { DemoGuidePage } from './pages/DemoGuidePage';
import { FloorPlansPage } from './pages/FloorPlansPage';
import { LocationsPage } from './pages/LocationsPage';
import { QrCodesPage } from './pages/QrCodesPage';
import { UnifiedNavigatePage } from './pages/UnifiedNavigatePage';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AdminAuthProvider>
        <CampusDataProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
              <Navbar />
              <div id="main-content" tabIndex={-1} className="flex-1 flex flex-col focus:outline-none">
                <Routes>
                  <Route path="/" element={<DashboardPage key="dashboard" defaultTab="explore" />} />
                  <Route path="/map" element={<DashboardPage key="route-map" defaultTab="route" />} />
                  <Route path="/explore" element={<Campus360Explorer />} />
                  <Route path="/explore/:sceneId" element={<Campus360Explorer />} />
                  <Route path="/locations" element={<LocationsPage />} />
                  <Route path="/floor-plans" element={<FloorPlansPage />} />
                  <Route path="/navigate" element={<UnifiedNavigatePage />} />
                  <Route path="/qr-codes" element={<QrCodesPage />} />
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/about" element={<DemoGuidePage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
              <AskViitAssistant />
            </div>
          </BrowserRouter>
        </CampusDataProvider>
      </AdminAuthProvider>
    </ErrorBoundary>
  );
};

export default App;
