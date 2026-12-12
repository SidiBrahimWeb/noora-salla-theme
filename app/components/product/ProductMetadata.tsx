import { useCallback, useEffect, useRef, useState } from 'react';
import { SallaMetadata } from '@salla.sa/twilight-components-react/metadata';

interface ProductMetadataProps {
  /** Extra classes on the wrapper (used for the responsive show/hide). */
  className?: string;
}

function setOpenClassName(el: HTMLElement, isOpen: boolean) {
  const tokens = el.className.split(/\s+/).filter(Boolean);
  const hasOpen = tokens.includes('is-open');
  if (isOpen && !hasOpen) {
    el.className = [...tokens, 'is-open'].join(' ');
  } else if (!isOpen && hasOpen) {
    el.className = tokens.filter((t) => t !== 'is-open').join(' ');
  }
}

/**
 * `<SallaMetadata>` (product specs) rendered as collapsible accordion groups.
 *
 * The web component emits static `.s-metadata-box` blocks — React state
 * (`openIndices`) tracks which groups are expanded (defaulting to index 0) and
 * syncs `.is-open` + `aria-expanded` / keyboard accessibility onto the
 * rendered headers. A MutationObserver re-syncs when specs arrive asynchronously.
 */
export function ProductMetadata({ className }: ProductMetadataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  const syncBoxes = useCallback((openList: number[]) => {
    const root = rootRef.current;
    if (!root) return;

    const openSet = new Set(openList);
    const boxes = root.querySelectorAll<HTMLElement>('.s-metadata-box');
    boxes.forEach((box, idx) => {
      const isOpen = openSet.has(idx);
      setOpenClassName(box, isOpen);
      const header = box.querySelector<HTMLElement>('.s-metadata-box-header');
      if (header) {
        if (!header.hasAttribute('role')) {
          header.setAttribute('role', 'button');
          header.setAttribute('tabindex', '0');
        }
        header.setAttribute('aria-expanded', String(isOpen));
      }
    });
  }, []);

  useEffect(() => {
    syncBoxes(openIndices);
  }, [openIndices, syncBoxes]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const observer = new MutationObserver(() => {
      setOpenIndices((prev) => {
        syncBoxes(prev);
        return prev;
      });
    });
    observer.observe(root, { childList: true, subtree: true });

    const headerOf = (event: Event) => {
      const header = (event.target as HTMLElement).closest('.s-metadata-box-header');
      return header && root.contains(header) ? header : null;
    };

    const toggleHeader = (header: Element) => {
      const boxes = Array.from(root.querySelectorAll<HTMLElement>('.s-metadata-box'));
      const box = header.parentElement as HTMLElement | null;
      const idx = box ? boxes.indexOf(box) : -1;
      if (idx < 0) return;

      setOpenIndices((prev) =>
        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
      );
    };

    const onClick = (event: MouseEvent) => {
      const header = headerOf(event);
      if (header) toggleHeader(header);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const header = headerOf(event);
      if (!header) return;
      // Space would otherwise scroll the page.
      event.preventDefault();
      toggleHeader(header);
    };

    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeyDown);

    return () => {
      observer.disconnect();
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeyDown);
    };
  }, [syncBoxes]);

  return (
    <div ref={rootRef} className={`product-metadata${className ? ` ${className}` : ''}`}>
      <SallaMetadata />
    </div>
  );
}
