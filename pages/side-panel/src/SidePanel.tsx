import { useState, useEffect } from 'react';
import './SidePanel.css';
import AgentPanel from './components/agents/AgentPanel';
import Login from './components/Login';

const SidePanel = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  return (
    <div className="side-panel visible">
      <div className="login-container">
        <h1>NanoBrowser Extension</h1>
        {isAuthenticated ? <AgentPanel /> : <Login onLogin={handleLogin} />}
      </div>
    </div>
  );
};

export default SidePanel;