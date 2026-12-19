import { useEffect, useRef, type RefObject } from 'react';

interface UseInfiniteScrollOptions {
  hasMore?: boolean;
  isLoading?: boolean;
  onLoadMore?: () => void;
  enabled?: boolean;
  rootMargin?: string;
  rootRef?: RefObject<HTMLElement | null>;
}

/**
 * Automatically triggers onLoadMore when the sentinel element approaches the viewport or scroll root.
 */
export function useInfiniteScroll<T extends HTMLElement = HTMLDivElement>({
  hasMore = false,
  isLoading = false,
  onLoadMore,
  enabled = true,
  rootMargin = '200px',
  rootRef,
}: UseInfiniteScrollOptions) {
  const observerRef = useRef<T | null>(null);
  const loadMoreRef = useRef(onLoadMore);

  useEffect(() => {
    loadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !enabled || !hasMore || isLoading) return;

    const root = rootRef?.current ?? null;
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting && loadMoreRef.current) {
          loadMoreRef.current();
        }
      },
      { root, rootMargin, threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoading, enabled, rootMargin, rootRef]);

  return observerRef;
}
