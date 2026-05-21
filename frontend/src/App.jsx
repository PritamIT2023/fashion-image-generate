import React from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import GeneratePage from './pages/GeneratePage';
import HistoryPage from './pages/HistoryPage';

export default function App() {
  return (
    <>
      <header className="app-header">
        <h1>Fashion Image Generator</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <NavLink
            to="/"
            className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            end
          >
            Generate
          </NavLink>
          <NavLink
            to="/history"
            className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
          >
            History
          </NavLink>
          <span className="built-on" style={{ marginLeft: 20 }}>Built on NNP</span>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<GeneratePage />} />
        <Route path="/history" element={<HistoryPage />} />
      </Routes>
    </>
  );
}
