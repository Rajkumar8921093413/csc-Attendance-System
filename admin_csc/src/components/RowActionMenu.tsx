import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

export interface RowActionItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'success' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  dividerBefore?: boolean;
  hidden?: boolean;
  title?: string;
}

interface RowActionMenuProps {
  items: RowActionItem[];
  ariaLabel?: string;
}

const RowActionMenu: React.FC<RowActionMenuProps> = ({ items, ariaLabel = 'Row actions' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: -9999, left: -9999 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const visibleItems = items.filter((item) => !item.hidden);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEscapeKey(isOpen, closeMenu);

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const menuEl = menuRef.current;
    if (!triggerEl || !menuEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const menuWidth = menuEl.offsetWidth || 200;
    const menuHeight = menuEl.offsetHeight || visibleItems.length * 38 + 16;

    const margin = 12;
    let left = triggerRect.right - menuWidth;
    if (left < margin) left = margin;
    if (left + menuWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - menuWidth - margin);
    }

    const spaceBelow = window.innerHeight - triggerRect.bottom - margin;
    const spaceAbove = triggerRect.top - margin;
    const openUp = spaceBelow < menuHeight + 6 && spaceAbove > spaceBelow;

    let top = openUp
      ? Math.max(margin, triggerRect.top - menuHeight - 6)
      : triggerRect.bottom + 6;

    if (top + menuHeight > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - menuHeight - margin);
    }

    setCoords({ top, left });
  }, [visibleItems.length]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleScrollOrResize = () => {
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideMouseDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen]);

  if (visibleItems.length === 0) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`icon-button row-action-trigger ${isOpen ? 'open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        style={{
          width: '32px',
          height: '32px',
          margin: '0 auto',
          borderRadius: '8px',
          borderColor: isOpen ? 'var(--primary)' : undefined,
          background: isOpen ? 'var(--primary-muted)' : undefined,
          color: isOpen ? 'var(--primary)' : undefined,
        }}
      >
        <MoreVertical size={16} />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="row-action-menu"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9999,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {visibleItems.map((item, idx) => {
              const isDisabled = Boolean(item.disabled || item.loading);
              const variantClass = item.variant && item.variant !== 'default' ? ` ${item.variant}` : '';
              return (
                <React.Fragment key={item.key}>
                  {item.dividerBefore && idx > 0 && <div className="row-action-divider" />}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isDisabled}
                    title={item.title || item.label}
                    className={`row-action-item${variantClass}${isDisabled ? ' disabled' : ''}`}
                    onClick={() => {
                      if (isDisabled) return;
                      setIsOpen(false);
                      item.onClick?.();
                    }}
                  >
                    {item.icon && <span className="row-action-icon">{item.icon}</span>}
                    <span className="row-action-label">{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

export default RowActionMenu;
