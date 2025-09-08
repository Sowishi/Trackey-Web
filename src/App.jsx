import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Projects from './pages/Projects'
import { WaterMonitoring } from './pages/project_capiz'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Projects />} />
        <Route path="/project-capiz" element={<WaterMonitoring />} />
      </Routes>
    </Router>
  )
}

export default App
