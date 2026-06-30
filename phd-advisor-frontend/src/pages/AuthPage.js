import React, { useEffect, useState } from 'react';
import Login from '../components/Login';
import Signup from '../components/Signup';

const AuthPage = ({ onAuthSuccess, initialSignup = false }) => {
  const [isLogin, setIsLogin] = useState(!initialSignup);

  useEffect(() => {
    setIsLogin(!initialSignup);
  }, [initialSignup]);

  const handleNavigateToLogin = () => setIsLogin(true);
  const handleNavigateToSignup = () => setIsLogin(false);

  return (
    <>
      {isLogin ? (
        <Login
          onNavigateToSignup={handleNavigateToSignup}
          onNavigateToHome={onAuthSuccess}
        />
      ) : (
        <Signup
          onNavigateToLogin={handleNavigateToLogin}
          onNavigateToHome={onAuthSuccess}
        />
      )}
    </>
  );
};

export default AuthPage;
