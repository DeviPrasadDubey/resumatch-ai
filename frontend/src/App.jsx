import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import Footer from './components/layout/Footer.jsx';
import Landing from './pages/Landing.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Analyzer from './pages/Analyzer.jsx';
import Compare from './pages/Compare.jsx';
import Optimizer from './pages/Optimizer.jsx';
import Report from './pages/Report.jsx';
import AIChatBot from './components/ai/AIChatBot.jsx';

/**
 * Root application layout and routing.
 */
export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        <Navbar />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/analyzer" element={<Analyzer />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/optimizer" element={<Optimizer />} />
            <Route path="/report" element={<Report />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
      {/* Floating AI chat assistant — available on every page */}
      <AIChatBot />
    </div>
  );
}
