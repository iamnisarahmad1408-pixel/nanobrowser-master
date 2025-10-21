import { useState } from 'react';

interface LoginProps {
  onLogin: () => void;
}

const Login = ({ onLogin }: LoginProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    console.log("Login button clicked");
    // For demo purposes, accept any login
    onLogin();
    // Reset form fields
    setEmail('');
    setPassword('');
  };

  return (
    <div className="login-card">
      <div className="login-header">
        <h2>Login to Access Agents</h2>
      </div>
      <div className="login-form">
        {isError && <div className="error-message">{errorMessage}</div>}
        <div className="form-group">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (any)"
          />
        </div>
        <div className="form-group">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (any)"
          />
        </div>
        <button className="login-button" onClick={handleLogin}>
          Login with Demo Account
        </button>
      </div>
    </div>
  );
};

export default Login;
