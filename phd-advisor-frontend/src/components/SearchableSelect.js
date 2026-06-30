import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import '../styles/SearchableSelect.css';

const SearchableSelect = ({
  options,
  value,
  onChange,
  placeholder = 'Search…',
  label,
  id: idProp,
  disabled = false,
}) => {
  const autoId = useId();
  const inputId = idProp || autoId;
  const listId = `${inputId}-list`;
  const containerRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery(selected?.label || '');
    }
  }, [selected, open]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
        setQuery(selected?.label || '');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selected]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, open]);

  const selectOption = (opt) => {
    onChange(opt.value);
    setQuery(opt.label);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter' && filtered[highlightIndex]) {
      event.preventDefault();
      selectOption(filtered[highlightIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setQuery(selected?.label || '');
    }
  };

  return (
    <div className="searchable-select" ref={containerRef}>
      {label && (
        <label className="searchable-select-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className={`searchable-select-control ${open ? 'open' : ''}`}>
        <input
          id={inputId}
          type="text"
          className="searchable-select-input"
          value={open ? query : (selected?.label || '')}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          onFocus={() => {
            setOpen(true);
            setQuery(selected?.label || '');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (!e.target.value.trim()) {
              onChange('');
            }
          }}
          onKeyDown={handleKeyDown}
        />
        {open && filtered.length > 0 && (
          <ul id={listId} className="searchable-select-list" role="listbox">
            {filtered.slice(0, 80).map((opt, index) => (
              <li
                key={opt.value}
                role="option"
                aria-selected={opt.value === value}
                className={`searchable-select-option ${
                  index === highlightIndex ? 'highlighted' : ''
                } ${opt.value === value ? 'selected' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlightIndex(index)}
                onClick={() => selectOption(opt)}
              >
                {opt.label}
              </li>
            ))}
          </ul>
        )}
        {open && filtered.length === 0 && (
          <div className="searchable-select-empty">No matches</div>
        )}
      </div>
    </div>
  );
};

export default SearchableSelect;
