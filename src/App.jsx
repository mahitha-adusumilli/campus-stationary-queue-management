import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import GenerateToken from './pages/GenerateToken';
import MyToken from './pages/MyToken';
import QueueStatus from './pages/QueueStatus';
import NowServingDisplay from './pages/NowServingDisplay';
import AdminDashboard from './pages/AdminDashboard';
import About from './pages/About';

function NotFound() {
  return (
    <div className="card empty-state">
      <h1>Page Not Found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link className="button-link btn-primary" to="/">
        Go to Dashboard
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Navbar />
        <main className="app-container">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/generate" element={<GenerateToken />} />
            <Route path="/my-token" element={<MyToken />} />
            <Route path="/queue" element={<QueueStatus />} />
            <Route path="/display" element={<NowServingDisplay />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
