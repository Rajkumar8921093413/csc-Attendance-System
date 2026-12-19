import { useEffect, useState, type RefObject } from 'react';

/**
 * Coordinates smooth two-stage scrolling between the outer `.content-viewport`
 * (which houses page title & KPI cards) and an inner sticky table scroll container.
 */
export function useStickyTableScroll(
  cardRef: RefObject<HTMLElement | null>,
  tableScrollRef: RefObject<HTMLElement | null>,
  reattachKey: unknown = true
) {
  const [isTableScrolled, setIsTableScrolled] = useState(false);

  useEffect(() => {
    const tableScrollEl = tableScrollRef.current;
    const cardEl = cardRef.current;
    if (!tableScrollEl || !cardEl) {
      setIsTableScrolled(false);
      return;
    }

    const handleScroll = () => {
      setIsTableScrolled(tableScrollEl.scrollTop > 2);
    };

    const handleWheel = (e: WheelEvent) => {
      // Allow horizontal-dominant trackpad/wheel gestures unobstructed
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      const viewport = cardEl.closest('.content-viewport') as HTMLElement | null;
      if (!viewport) return;

      const deltaY =
        e.deltaMode === 1
          ? e.deltaY * 16
          : e.deltaMode === 2
          ? e.deltaY * viewport.clientHeight
          : e.deltaY;

      if (deltaY === 0) return;

      const cardRect = cardEl.getBoundingClientRect();
      const viewportRect = viewport.getBoundingClientRect();
      const gap = cardRect.top - viewportRect.top;

      if (deltaY > 0) {
        const canViewportScrollDown =
          viewport.scrollTop + 1 < viewport.scrollHeight - viewport.clientHeight;
        if (gap > 2 && canViewportScrollDown) {
          e.preventDefault();
          viewport.scrollTop += deltaY;
        }
      } else if (deltaY < 0) {
        if (tableScrollEl.scrollTop <= 0 && viewport.scrollTop > 0) {
          e.preventDefault();
          viewport.scrollTop += deltaY;
        }
      }
    };

    handleScroll();
    tableScrollEl.addEventListener('scroll', handleScroll, { passive: true });
    tableScrollEl.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      tableScrollEl.removeEventListener('scroll', handleScroll);
      tableScrollEl.removeEventListener('wheel', handleWheel);
    };
  }, [cardRef, tableScrollRef, reattachKey]);

  return { isTableScrolled };
}
