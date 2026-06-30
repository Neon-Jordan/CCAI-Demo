import React, { useMemo, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { useAppConfig } from '../contexts/AppConfigContext';
import SearchableSelect from './SearchableSelect';
import UNDERGRADUATE_MAJORS from '../data/undergraduateMajors';
import '../styles/ProfileIntakeStep.css';

export const PROFILE_INTAKE_SKIP_KEY = 'profileIntakeSkipped';

export const isProfileIntakeSkipped = () => {
  try {
    return sessionStorage.getItem(PROFILE_INTAKE_SKIP_KEY) === 'true';
  } catch {
    return false;
  }
};

export const markProfileIntakeSkipped = () => {
  try {
    sessionStorage.setItem(PROFILE_INTAKE_SKIP_KEY, 'true');
  } catch {
    /* ignore */
  }
};

const DEFAULT_GRADE_LEVELS = [
  { value: 'incoming-freshman', label: 'Incoming Freshman' },
  { value: 'freshman', label: 'Freshman' },
  { value: 'sophomore', label: 'Sophomore' },
  { value: 'junior', label: 'Junior' },
  { value: 'senior', label: 'Senior' },
  { value: 'other', label: 'Other' },
];

const ProfileIntakeStep = ({ authToken, isGuest, onComplete, onSkip }) => {
  const { config } = useAppConfig();
  const intakeConfig = config?.profile_intake || {};
  const gradeLevels = intakeConfig.grade_levels?.length
    ? intakeConfig.grade_levels
    : DEFAULT_GRADE_LEVELS;

  const majorOptions = useMemo(() => UNDERGRADUATE_MAJORS, []);

  const [majorValue, setMajorValue] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedMajor = majorOptions.find((m) => m.value === majorValue);
  const canContinue = Boolean(majorValue && gradeLevel);

  const handleContinue = async () => {
    if (!canContinue || !authToken) return;
    setIsSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/auth/me`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          academic_stage: gradeLevel,
          research_area: selectedMajor?.label || majorValue,
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || 'Could not save your profile.');
      }
      const updatedUser = await response.json();
      onComplete(updatedUser);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    markProfileIntakeSkipped();
    onSkip();
  };

  return (
    <div className="profile-intake-overlay" role="dialog" aria-modal="true" aria-labelledby="profile-intake-title">
      <div className="profile-intake-card">
        <div className="profile-intake-icon" aria-hidden="true">
          <GraduationCap size={28} />
        </div>
        <h2 id="profile-intake-title" className="profile-intake-title">
          {intakeConfig.title || 'Quick personalization'}
        </h2>
        <p className="profile-intake-subtitle">
          {intakeConfig.subtitle || 'Help your advisors tailor guidance to you.'}
        </p>

        <div className="profile-intake-fields">
          <SearchableSelect
            label="Major"
            options={majorOptions}
            value={majorValue}
            onChange={setMajorValue}
            placeholder="Type to search majors…"
          />

          <div className="profile-intake-field">
            <label className="profile-intake-label" htmlFor="profile-grade-level">
              Grade level
            </label>
            <select
              id="profile-grade-level"
              className="profile-intake-select"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
            >
              <option value="">Select your year</option>
              {gradeLevels.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="profile-intake-error">{error}</p>}

        <div className="profile-intake-actions">
          <button
            type="button"
            className="profile-intake-continue"
            disabled={!canContinue || isSubmitting}
            onClick={handleContinue}
          >
            {isSubmitting ? 'Saving…' : 'Continue'}
          </button>
          <button
            type="button"
            className="profile-intake-skip"
            onClick={handleSkip}
            disabled={isSubmitting}
          >
            {isGuest ? 'Skip for now' : 'Skip'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileIntakeStep;
