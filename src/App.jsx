import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './components/Home'
import WaterMonitoring from './components/WaterMonitoring'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/project-capiz" element={<WaterMonitoring />} />
      </Routes>
    </Router>
  )
}

export default App
