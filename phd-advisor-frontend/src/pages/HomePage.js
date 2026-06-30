import React from 'react';
import { MessageCircle, ArrowRight, LogIn } from 'lucide-react';
import AdvisorCard from '../components/AdvisorCard';
import ThemeToggle from '../components/ThemeToggle';
import CopyrightNotice from '../components/CopyrightNotice';
import { useAppConfig } from '../contexts/AppConfigContext';

const HomePage = ({
  onTryGuest,
  onNavigateToAuth,
  onNavigateToSignup,
  onNavigateToChat,
  isAuthenticated,
  isGuest,
}) => {
  const { config, advisors, resolveIcon } = useAppConfig();
  const guestEnabled = config?.guest?.enabled;

  const UsersIcon = resolveIcon('Users');

  const handlePrimaryCta = async () => {
    if (isAuthenticated && !isGuest) {
      onNavigateToChat();
      return;
    }
    if (guestEnabled) {
      try {
        await onTryGuest();
      } catch (err) {
        console.error(err);
        alert(err.message || 'Could not start demo session.');
      }
      return;
    }
    onNavigateToAuth();
  };

  return (
    <div className="homepage">
      <header className="header">
        <div className="header-content">
          <div className="header-left">
            <div className="logo-container">
              <UsersIcon className="logo-icon" />
            </div>
            <div>
              <h1 className="logo-title">{config.app.title}</h1>
              <p className="logo-subtitle">{config.app.subtitle}</p>
            </div>
          </div>
          <div className="header-right">
            {!isAuthenticated && (
              <button type="button" className="header-auth-link" onClick={onNavigateToAuth}>
                Sign in
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="main">
        <div className="hero-section">
          <h2 className="hero-title">
            {config.homepage.headline_prefix}{' '}
            <span className="hero-highlight">{config.homepage.headline_highlight}</span>
          </h2>
          <p className="hero-subtitle">
            {config.homepage.description}
          </p>
          <div className="hero-cta-row">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="cta-button"
            >
              <MessageCircle className="cta-icon" />
              <span>
                {isAuthenticated && !isGuest
                  ? 'Continue Conversation'
                  : guestEnabled
                    ? 'Try it now — no account'
                    : 'Start Conversation'}
              </span>
              <ArrowRight className="cta-arrow" />
            </button>
            {guestEnabled && !isAuthenticated && (
              <button
                type="button"
                onClick={onNavigateToSignup}
                className="cta-button cta-button-secondary"
              >
                <LogIn className="cta-icon" />
                <span>Create account</span>
              </button>
            )}
          </div>
        </div>

        <div className="advisors-grid">
          {Object.entries(advisors).map(([id, advisor]) => (
            <AdvisorCard key={id} advisor={advisor} advisorId={id} />
          ))}
        </div>

        <div className="features-section">
          <h3 className="features-title">{config.homepage.features_title}</h3>
          <div className="features-grid">
            {(config.homepage.features || []).map((feature, index) => {
              const FeatureIcon = resolveIcon(feature.icon);
              return (
                <div key={index} className="feature-card">
                  <div className="feature-icon">
                    <FeatureIcon />
                  </div>
                  <h4 className="feature-title">{feature.title}</h4>
                  <p className="feature-description">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </main>
      <footer className="footer">
        <div className="footer-content">
          <CopyrightNotice />
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
