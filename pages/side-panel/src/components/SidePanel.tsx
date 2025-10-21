import { useState, useEffect, createElement } from 'react';
import './SidePanel.css';
import AgentPanel from './agents/AgentPanel';
import './agents/AgentPanel.css';

/**
 * Main side panel component for the NanoBrowser extension
 */
const SidePanel = () => {
  // State for authentication and panel slide-in
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isPanelVisible, setIsPanelVisible] = useState(false);

  // Show panel with animation after render
  useEffect(() => {
    setTimeout(() => {
      setIsPanelVisible(true);
    }, 100);
  }, []);
  
  // Handle login form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear any previous errors
    setIsError(false);
    setErrorMessage('');
    
    // Simple validation
    if (!email.trim() || !password.trim()) {
      setIsError(true);
      setErrorMessage('Please enter both email and password');
      return;
    }
    
    try {
      // In a real implementation, we would make an API call here
      // For now, just simulate authentication
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // For demo purposes, accept any non-empty credentials
      setIsAuthenticated(true);
      
      // Reset form fields
      setEmail('');
      setPassword('');
      
    } catch (error) {
      setIsError(true);
      setErrorMessage('Authentication failed. Please try again.');
      console.error('Login error:', error);
    }
  };
  
  // Handle logout
  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  // Login form component
  const renderLoginForm = () => {
    return createElement('div', { className: 'login-container' },
      createElement('div', { className: 'login-form-container' },
        createElement('h2', {}, 'NanoBrowser Agents'),
        createElement('p', { className: 'login-description' }, 
          'Sign in to access browser automation agents'
        ),
        
        isError && createElement('div', { className: 'error-message' }, errorMessage),
        
        createElement('form', { onSubmit: handleLogin, className: 'login-form' },
          createElement('div', { className: 'form-group' },
            createElement('label', { htmlFor: 'email' }, 'Email:'),
            createElement('input', {
              id: 'email',
              type: 'email',
              value: email,
              onChange: (e: any) => setEmail(e.target.value),
              placeholder: 'Enter your email'
            })
          ),
          
          createElement('div', { className: 'form-group' },
            createElement('label', { htmlFor: 'password' }, 'Password:'),
            createElement('input', {
              id: 'password',
              type: 'password',
              value: password,
              onChange: (e: any) => setPassword(e.target.value),
              placeholder: 'Enter your password'
            })
          ),
          
          createElement('button', { type: 'submit', className: 'login-button' }, 'Sign In')
        )
      ),
      
      createElement('div', { className: 'login-footer' },
        createElement('p', {}, 'Demo: Use any email/password')
      )
    );
  };

  // Main panel content component
  const renderPanelContent = () => {
    return createElement('div', { className: 'panel-content' },
      createElement('div', { className: 'panel-header' },
        createElement('h2', {}, 'NanoBrowser Agents'),
        createElement('button', { 
          className: 'logout-button',
          onClick: handleLogout
        }, 'Sign Out')
      ),
      
      // Agent panel component
      createElement(AgentPanel)
    );
  };

  // Using createElement for compatibility
  return createElement('div', { 
    className: `side-panel ${isPanelVisible ? 'panel-visible' : ''}` 
  },
    isAuthenticated ? renderPanelContent() : renderLoginForm()
  );
};

export default SidePanel;