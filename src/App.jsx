import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Projects from './pages/Projects'
import { WaterMonitoring } from './pages/project_capiz'
import WaterMonitoringV2 from './pages/project_capiz/WaterMonitoringV2'
import Login from './pages/trackey/pages/Login'
import Dashboard from './pages/trackey/pages/Dashboard'
import KeysTrackingMobile from './pages/trackey/pages/KeysTrackingMobile'
import ProtectedRoute from './pages/trackey/components/ProtectedRoute'
import StruxisLogin from './pages/Struxis/Login'
import Emission from './pages/Emission'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Projects />} />
        <Route path="/project-capiz-$2y$10$Op7CVkmQekB3MEaw15KxQuXU0.lLyIBTsfdQXIB8eEPTPS0r3MZyu" element={<WaterMonitoring />} />
        <Route path="/water-monitoring-v2" element={<WaterMonitoringV2 />} />
        <Route path="/trackey" element={<Login />} />
        <Route 
          path="/trackey/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/trackey/tracking-mobile" 
          element={
            <KeysTrackingMobile />

          } 
        />
        <Route path="/Struxis" element={<StruxisLogin />} />
        <Route path="/emission" element={<Emission />} />
      </Routes>
    </Router>
  )
}

export default App
