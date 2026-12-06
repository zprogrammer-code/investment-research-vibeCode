import { Navigate, Route, Routes } from 'react-router-dom';
import DocumentsPage from './pages/DocumentsPage.jsx';
import FamousEquationsPage from './pages/FamousEquationsPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ResearchProjectPage from './pages/ResearchProjectPage.jsx';
import ScenariosPage from './pages/ScenariosPage.jsx';
import WatchlistPage from './pages/WatchlistPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/watchlist" element={<WatchlistPage />} />
      <Route path="/watchlist/:ticker" element={<WatchlistPage />} />
      <Route path="/documents" element={<DocumentsPage />} />
      <Route path="/documents/:ticker" element={<DocumentsPage />} />
      <Route path="/scenarios" element={<ScenariosPage />} />
      <Route path="/equations" element={<FamousEquationsPage />} />
      <Route path="/research/:projectId" element={<ResearchProjectPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
