import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WattWiseProvider } from './store/WattWiseContext';
import { AppShell } from './components/layout/AppShell';
import { PresentationOverlay } from './components/common/PresentationOverlay';
import { NotificationToastProvider, SkeletonLoader } from './components/ui';

const CampusOverviewPage = lazy(() =>
  import('./pages/CampusOverviewPage').then((m) => ({ default: m.CampusOverviewPage }))
);
const CampusExplorerPage = lazy(() =>
  import('./pages/CampusExplorerPage').then((m) => ({ default: m.CampusExplorerPage }))
);
const EnergyMonitoringPage = lazy(() =>
  import('./pages/EnergyMonitoringPage').then((m) => ({ default: m.EnergyMonitoringPage }))
);
const TimetableOccupancyPage = lazy(() =>
  import('./pages/TimetableOccupancyPage').then((m) => ({ default: m.TimetableOccupancyPage }))
);
const AnomalyDetectionPage = lazy(() =>
  import('./pages/AnomalyDetectionPage').then((m) => ({ default: m.AnomalyDetectionPage }))
);
const AiInsightsPage = lazy(() =>
  import('./pages/AiInsightsPage').then((m) => ({ default: m.AiInsightsPage }))
);
const ActionWorkspacePage = lazy(() =>
  import('./pages/ActionWorkspacePage').then((m) => ({ default: m.ActionWorkspacePage }))
);
const GreenLedgerPage = lazy(() =>
  import('./pages/GreenLedgerPage').then((m) => ({ default: m.GreenLedgerPage }))
);
const MvEnginePage = lazy(() =>
  import('./pages/MvEnginePage').then((m) => ({ default: m.MvEnginePage }))
);
const HardwareGatewayPage = lazy(() =>
  import('./pages/HardwareGatewayPage').then((m) => ({ default: m.HardwareGatewayPage }))
);
const DataQualityPage = lazy(() =>
  import('./pages/DataQualityPage').then((m) => ({ default: m.DataQualityPage }))
);
const ReportsAnalyticsPage = lazy(() =>
  import('./pages/ReportsAnalyticsPage').then((m) => ({ default: m.ReportsAnalyticsPage }))
);
const AdminConfigPage = lazy(() =>
  import('./pages/AdminConfigPage').then((m) => ({ default: m.AdminConfigPage }))
);
const CommercialCalculatorPage = lazy(() =>
  import('./pages/CommercialCalculatorPage').then((m) => ({ default: m.CommercialCalculatorPage }))
);
const DemoControlCentrePage = lazy(() =>
  import('./pages/DemoControlCentrePage').then((m) => ({ default: m.DemoControlCentrePage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="space-y-4">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <SkeletonLoader variant="card" />
      <SkeletonLoader variant="card" />
      <SkeletonLoader variant="card" />
    </div>
    <SkeletonLoader variant="chart" />
  </div>
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <NotificationToastProvider>
        <WattWiseProvider>
          <AppShell presentationOverlay={<PresentationOverlay />}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<CampusOverviewPage />} />
              <Route path="/explorer" element={<CampusExplorerPage />} />
              <Route path="/monitoring" element={<EnergyMonitoringPage />} />
              <Route path="/timetable" element={<TimetableOccupancyPage />} />
              <Route path="/anomalies" element={<AnomalyDetectionPage />} />
              <Route path="/ai-insights" element={<AiInsightsPage />} />
              <Route path="/actions" element={<ActionWorkspacePage />} />
              <Route path="/ledger" element={<GreenLedgerPage />} />
              <Route path="/mv-engine" element={<MvEnginePage />} />
              <Route path="/hardware" element={<HardwareGatewayPage />} />
              <Route path="/data-quality" element={<DataQualityPage />} />
              <Route path="/reports" element={<ReportsAnalyticsPage />} />
              <Route path="/admin" element={<AdminConfigPage />} />
              <Route path="/commercial" element={<CommercialCalculatorPage />} />
              <Route path="/demo-controls" element={<DemoControlCentrePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppShell>
      </WattWiseProvider>
      </NotificationToastProvider>
    </BrowserRouter>
  );
};

export default App;
