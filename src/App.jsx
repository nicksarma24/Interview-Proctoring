import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Interview from './pages/Interview'
import Report from './pages/Report'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <div className="app-header">
        <div className="brand">Focus & Object Proctor</div>
        <div className="nav">
          <Link to="/">Interview</Link>
          <Link to="/report">Report</Link>
        </div>
      </div>
      <Routes>
        <Route path="/" element={<Interview />} />
        <Route path="/report" element={<Report />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
