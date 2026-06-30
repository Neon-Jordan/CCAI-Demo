import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { AppConfigProvider } from './contexts/AppConfigContext';
import HomePage from './pages/HomePage';
import ChatPage from './pages/ChatPage';
import AuthPage from './pages/AuthPage';
import CanvasPage from './pages/CanvasPage';
import UserGuide from './components/UserGuide';
import './styles/components.css';

// Set REACT_APP_TESTING_ONBOARDING=true in your .env to force the onboarding
// tour to run on every page load. Leave unset in production — tour will only
// show once per user (localStorage).
export const TESTING_ONBOARDING = process.env.REACT_APP_TESTING_ONBOARDING === 'true';

function App() {
  const [currentView, setCurrentView] = useState('home');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [user, setUser] = useState(null);
  const [authToken, setAuthToken] = useState(null);

  const clearGuestStorage = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    sessionStorage.removeItem('authToken');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('profileIntakeSkipped');
  };

  // Restore registered users only — guest demos always start from the homepage CTA
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');

    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.is_guest) {
          clearGuestStorage();
          return;
        }
        setAuthToken(token);
        setUser(parsedUser);
        setIsAuthenticated(true);
        setIsGuest(false);
        setCurrentView('chat');
      } catch (error) {
        clearGuestStorage();
      }
    } else {
      // Drop stale guest sessions from prior builds that used localStorage
      clearGuestStorage();
    }
  }, []);

  const navigateToAuth = (signup = false) => {
    setCurrentView(signup ? 'auth-signup' : 'auth');
  };

  const navigateToCanvas = () => {
    if (!isGuest) {
      setCurrentView('canvas');
    }
  };

  const navigateToChat = () => {
    setCurrentView('chat');
  };

  const navigateToHome = () => {
    if (isGuest) {
      handleSignOut();
      return;
    }
    setCurrentView('home');
  };

  const handleAuthSuccess = (userData, token) => {
    setUser(userData);
    setAuthToken(token);
    setIsAuthenticated(true);
    setIsGuest(!!userData.is_guest);
    setCurrentView('chat');
  };

  const startGuestSession = async () => {
    const response = await fetch(`${process.env.REACT_APP_API_URL}/auth/guest`, {
      method: 'POST',
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Guest demo is not available right now.');
    }
    const data = await response.json();
    sessionStorage.setItem('authToken', data.access_token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
    handleAuthSuccess(data.user, data.access_token);
  };

  const handleUserUpdate = (updatedUser) => {
    setUser(updatedUser);
    setIsGuest(!!updatedUser.is_guest);
    const storage = updatedUser.is_guest ? sessionStorage : localStorage;
    storage.setItem('user', JSON.stringify(updatedUser));
  };

  const handleSignOut = () => {
    clearGuestStorage();
    setUser(null);
    setAuthToken(null);
    setIsAuthenticated(false);
    setIsGuest(false);
    setCurrentView('home');
  };

  const showAuth = currentView === 'auth' || currentView === 'auth-signup';

  return (
    <AppConfigProvider>
      <ThemeProvider>
        <div className="App">
          {currentView === 'home' && (
            <HomePage
              onTryGuest={startGuestSession}
              onNavigateToAuth={() => navigateToAuth(false)}
              onNavigateToSignup={() => navigateToAuth(true)}
              onNavigateToChat={navigateToChat}
              isAuthenticated={isAuthenticated}
              isGuest={isGuest}
            />
          )}
          {showAuth && (
            <AuthPage
              onAuthSuccess={handleAuthSuccess}
              initialSignup={currentView === 'auth-signup'}
            />
          )}
          {currentView === 'canvas' && isAuthenticated && !isGuest && (
            <CanvasPage
              user={user}
              authToken={authToken}
              onNavigateToChat={navigateToChat}
              onSignOut={handleSignOut}
            />
          )}
          {currentView === 'chat' && isAuthenticated && (
            <ChatPage
              user={user}
              authToken={authToken}
              isGuest={isGuest}
              onNavigateToHome={navigateToHome}
              onNavigateToCanvas={navigateToCanvas}
              onNavigateToSignup={() => navigateToAuth(true)}
              onSignOut={handleSignOut}
              onUserUpdate={handleUserUpdate}
            />
          )}
          <UserGuide />
        </div>
      </ThemeProvider>
    </AppConfigProvider>
  );
}

export default App;
