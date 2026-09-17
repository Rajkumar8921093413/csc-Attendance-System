import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  isAsync?: boolean;
  onSearchChange?: (term: string) => void;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  name,
  disabled = false,
  isAsync = false,
  onSearchChange
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const optionsListRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [cachedLabel, setCachedLabel] = useState<string | null>(null);
  
  const selectedOption = options.find(opt => opt.value === value);

  useEffect(() => {
    if (selectedOption) {
      setCachedLabel(selectedOption.label);
    }
  }, [selectedOption]);

  const updatePosition = () => {
    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      document.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
    }
    return () => {
      document.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedInsideWrapper = wrapperRef.current?.contains(target);
      const clickedInsideDropdown = dropdownRef.current?.contains(target);
      
      if (!clickedInsideWrapper && !clickedInsideDropdown) {
        setIsOpen(false);
        setSearchTerm('');
        setFocusedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = isAsync 
    ? options 
    : options.filter(opt => opt.label.toLowerCase().includes(searchTerm.toLowerCase()));

  useEffect(() => {
    setFocusedIndex(-1);
    if (onSearchChange) {
      onSearchChange(searchTerm);
    }
  }, [searchTerm]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex(prev => {
        const next = prev < filteredOptions.length - 1 ? prev + 1 : prev;
        scrollToIndex(next);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex(prev => {
        const next = prev > 0 ? prev - 1 : 0;
        scrollToIndex(next);
        return next;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < filteredOptions.length) {
        onChange(filteredOptions[focusedIndex].value);
        setIsOpen(false);
        setSearchTerm('');
        setFocusedIndex(-1);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  const scrollToIndex = (index: number) => {
    if (optionsListRef.current) {
      const container = optionsListRef.current;
      const element = container.children[index] as HTMLElement;
      if (element) {
        const containerTop = container.scrollTop;
        const containerBottom = containerTop + container.clientHeight;
        const elementTop = element.offsetTop;
        const elementBottom = elementTop + element.clientHeight;

        if (elementTop < containerTop) {
          container.scrollTop = elementTop;
        } else if (elementBottom > containerBottom) {
          container.scrollTop = elementBottom - container.clientHeight;
        }
      }
    }
  };

  const dropdownContent = isOpen ? (
    <div
      ref={dropdownRef}
      style={{
        position: 'absolute',
        top: `${dropdownPos.top + 4}px`,
        left: `${dropdownPos.left}px`,
        width: `${dropdownPos.width}px`,
        background: 'var(--bg-panel)',
        backdropFilter: 'blur(16px)',
        border: '1px solid var(--border-glass)',
        borderRadius: '8px',
        zIndex: 999999,
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
        overflow: 'hidden'
      }}
    >
      <div style={{ padding: '8px', borderBottom: '1px solid var(--border-glass)' }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)'
            }}
          />
          <input
            ref={inputRef}
            type="text"
            autoFocus
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              width: '100%',
              padding: '8px 10px 8px 32px',
              background: 'var(--bg-main)',
              border: '1px solid var(--border-glass)',
              borderRadius: '6px',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none'
            }}
          />
        </div>
      </div>

      <div
        ref={optionsListRef}
        className="custom-scrollbar"
        style={{
          maxHeight: '200px',
          overflowY: 'auto',
          padding: '4px'
        }}
      >
        {filteredOptions.length > 0 ? (
          filteredOptions.map((opt, index) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                setIsOpen(false);
                setSearchTerm('');
                setFocusedIndex(-1);
              }}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                borderRadius: '4px',
                background: 
                  focusedIndex === index 
                    ? 'var(--border-glass)' 
                    : value === opt.value 
                      ? 'rgba(56, 189, 248, 0.2)' 
                      : 'transparent',
                color: value === opt.value ? 'var(--primary)' : 'var(--text-primary)',
                fontWeight: value === opt.value ? 'bold' : 'normal',
              }}
              onMouseEnter={() => setFocusedIndex(index)}
            >
              {opt.label}
            </div>
          ))
        ) : (
          <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            No options found
          </div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      {name && <input type="hidden" name={name} value={value} />}

      <div
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`glass-input ${disabled ? 'disabled' : ''}`}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          minHeight: '42px',
          padding: '0 12px'
        }}
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
      >
        <span style={{ color: (selectedOption || (value && cachedLabel)) ? 'var(--text-primary)' : 'rgba(255, 255, 255, 0.4)' }}>
          {selectedOption ? selectedOption.label : (value && cachedLabel ? cachedLabel : placeholder)}
        </span>
        <ChevronDown size={18} style={{ color: 'var(--text-muted)' }} />
      </div>

      {isOpen && createPortal(dropdownContent, document.body)}
    </div>
  );
};

export default SearchableSelect;
