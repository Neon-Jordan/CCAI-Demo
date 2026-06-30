import React from 'react';
import { X, UserPlus } from 'lucide-react';
import '../styles/GuestSignupPrompt.css';

const DISMISS_KEY = 'guestSignupDismissed';

export const isGuestSignupDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === 'true';
  } catch {
    return false;
  }
};

export const dismissGuestSignupPrompt = () => {
  try {
    localStorage.setItem(DISMISS_KEY, 'true');
  } catch {
    /* ignore */
  }
};

const GuestSignupPrompt = ({ onCreateAccount, onDismiss, variant = 'banner' }) => (
  <div className={`guest-signup-prompt guest-signup-prompt--${variant}`} role="note">
    <div className="guest-signup-prompt-content">
      <UserPlus size={16} className="guest-signup-prompt-icon" aria-hidden="true" />
      <p className="guest-signup-prompt-text">
        {variant === 'limit'
          ? "You've reached the demo message limit. Create a free account to keep chatting and save your history."
          : 'Create an account to save your chats and pick up where you left off.'}
      </p>
    </div>
    <div className="guest-signup-prompt-actions">
      <button type="button" className="guest-signup-prompt-cta" onClick={onCreateAccount}>
        Create account
      </button>
      <button
        type="button"
        className="guest-signup-prompt-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    </div>
  </div>
);

export default GuestSignupPrompt;
