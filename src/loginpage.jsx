import React, { useState } from 'react';
import Navbar from './navbar';
import './loginpage.css';

const LoginForm = () => {

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);


  const login = async (username, password) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/login`, {

  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  credentials: 'include',
  body: JSON.stringify({ username, password })
});
      const data = await response.json();

      return { status: response.status, data };
    } catch (error) {
      throw error;
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setErrorMessage('');
  setIsLoading(true);

  const missingFields = [];
  if (!username.trim()) missingFields.push('username');
  if (!password.trim()) missingFields.push('password');

  if (missingFields.length > 0) {
    if (missingFields.length === 2) {
      setErrorMessage('Please enter your username and password');
    } else {
      setErrorMessage(`Please enter your ${missingFields[0]}`);
    }
    setIsLoading(false);
    return;
  }

  try {
    const { status, data } = await login(username, password);

    if (status === 200) {
      if (data.user_id) localStorage.setItem('user_id', data.user_id);
      if (data.partial_session) localStorage.setItem('partialSession', data.partial_session);
      if (data.token) localStorage.setItem('token', data.token);
      if (data.username) sessionStorage.setItem('username', data.username);

      window.location.href = '/data_overview';
    }else if (status === 401) {
      setErrorMessage(data.error || 'Invalid credentials.');
    } else if (status >= 500) {
      setErrorMessage('Server error. Please try again later.');
    } else {
      setErrorMessage(data.error || 'Login failed.');
    }
  } catch (error) {
    setErrorMessage('An error occurred during login. Please check your network connection.');
  } finally {
    setIsLoading(false);
  }
};


  return (
    <div className="login-container">
      <form onSubmit={handleSubmit} className="login-form">
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading}
        >
          {isLoading ? 'Logging in...' : 'Login'}
        </button>
        {errorMessage && (
          <div className="error-message" style={{ display: 'block', color: 'red', marginTop: '10px', textAlign: 'center' }}>
            {errorMessage}
          </div>
        )}
      </form>
    </div>
  );
};

const AboutSection = () => {
  return (
    <div className="col-lg-5 py-2 bg-dark" style={{ width: '40%', marginLeft: '15px' }}>
      <h2 className="mb-2 display-2 text-orange" style={{ fontSize: '30px' }}>About</h2>

      <div className="text-white fw-bold mb-3 font-helvetica" style={{ fontSize: '17px' }}>
        Auto EDA simplifies your data exploration with a code-free analysis, allowing you to uncover insights effortlessly. Empower your data journey with just a few clicks!
        <br /><br />
        Please login to continue.
      </div>

      <LoginForm />
    </div>
  );
};

function LoginPage() {
  return (
    <>

      <div className="text-bg-dark main-content border-dark border-bottom border-1 position-relative">
        <div className="d-flex">
          <AboutSection />

          <div style={{ width: '60%' }}>
            <img
              loading="lazy"
              className="object-fit-cover"
              alt=""
              src='Picture3.png'
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export default LoginPage;