import { lazy, Suspense, useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { PrivacyBanner } from './components/privacy/PrivacyBanner';
import { Disclaimer } from './components/privacy/Disclaimer';
import type { AnalysisResult } from './engine/types';
import { AnalyzePage } from './pages/AnalyzePage';
import { HistoryPage } from './pages/HistoryPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';

const WorkspacePage = lazy(() => import('./pages/WorkspacePage'));

export function App(): JSX.Element {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  return (
    <HashRouter>
      <div className="app-shell">
        <a href="#main" className="skip-link" onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}>Skip to main content</a>
        <Header />
        <main id="main" tabIndex={-1} className="app-main">
          <PrivacyBanner />
          <Suspense fallback={<p role="status" className="workspace-page">Loading workspace…</p>}>
            <Routes>
              <Route path="/" element={<AnalyzePage result={result} setResult={setResult} />} />
              <Route path="/investigation" element={<AnalyzePage result={result} setResult={setResult} />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/overview" element={<WorkspacePage page="overview" />} />
              <Route path="/analytics" element={<WorkspacePage page="analytics" />} />
              <Route path="/settings" element={<WorkspacePage page="settings" />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          <Disclaimer />
        </main>
      </div>
    </HashRouter>
  );
}
