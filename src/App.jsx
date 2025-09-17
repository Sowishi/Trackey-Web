import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Projects from './pages/Projects'
import { WaterMonitoring } from './pages/project_capiz'
import Login from './trackey/pages/Login'
import Dashboard from './trackey/pages/Dashboard'
import ProtectedRoute from './trackey/components/ProtectedRoute'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Projects />} />
        <Route path="/project-capiz-$2y$10$Op7CVkmQekB3MEaw15KxQuXU0.lLyIBTsfdQXIB8eEPTPS0r3MZyu" element={<WaterMonitoring />} />
        <Route path="/trackey" element={<Login />} />
        <Route 
          path="/trackey/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </Router>
  )
}

export default App
