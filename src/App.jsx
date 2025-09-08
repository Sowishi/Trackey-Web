import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './components/Home'
import WaterMonitoring from './components/WaterMonitoring'
import Login from './components/Login'
import Loading from './components/Loading'
import './App.css'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
      setShowLogin(true);
    }, 3000); // 3 seconds loading

    return () => clearTimeout(timer);
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
    setShowLogin(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setShowLogin(true);
  };

  // Show loading screen initially
  if (isLoading) {
    return <Loading />;
  }

  // Show login screen if not authenticated
  if (showLogin && !isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  // Show main app if authenticated
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home onLogout={handleLogout} />} />
        <Route path="/project-capiz" element={<WaterMonitoring onLogout={handleLogout} />} />
      </Routes>
    </Router>
  )
}

export default App
