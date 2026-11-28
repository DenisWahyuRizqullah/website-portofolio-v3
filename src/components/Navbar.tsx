import React, { useCallback, useEffect, useRef } from 'react';
import { ThemeToggle } from './ThemeToggle';

export interface NavbarProps {
  name: string;
  isNotFound?: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

export const Navbar: React.FC<NavbarProps> = ({
  name,
  isNotFound = false,
  isOpen,
  onOpenChange,
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const scrollLockRef = useRef({
    locked: false,
    htmlOverflow: '',
    htmlScrollbarGutter: '',
    bodyOverflow: '',
    bodyPaddingRight: '',
  });

  const navLinks = [
    { label: 'Projects', href: isNotFound ? '/#systems' : '#systems' },
    { label: 'Career', href: isNotFound ? '/#career' : '#career' },
    { label: 'Capabilities', href: isNotFound ? '/#capabilities' : '#capabilities' },
    { label: 'Ethos', href: isNotFound ? '/#ethos' : '#ethos' },
    { label: 'Contact', href: isNotFound ? '/#contact' : '#contact' },
  ];

  const releaseScrollLock = useCallback(() => {
    const state = scrollLockRef.current;
    if (!state.locked) return;
    document.documentElement.style.overflow = state.htmlOverflow;
    document.documentElement.style.scrollbarGutter = state.htmlScrollbarGutter;
    document.body.style.overflow = state.bodyOverflow;
    document.body.style.paddingRight = state.bodyPaddingRight;
    state.locked = false;
  }, []);

  const applyScrollLock = useCallback(() => {
    const state = scrollLockRef.current;
    if (state.locked) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    state.htmlOverflow = document.documentElement.style.overflow;
    state.htmlScrollbarGutter = document.documentElement.style.scrollbarGutter;
    state.bodyOverflow = document.body.style.overflow;
    state.bodyPaddingRight = document.body.style.paddingRight;
    if (scrollbarWidth > 0) {
      if (typeof CSS !== 'undefined' && CSS.supports('scrollbar-gutter', 'stable')) {
        // Keep root layout viewport width stable so fixed header/dock do not shift
        document.documentElement.style.scrollbarGutter = 'stable';
      } else {
        const currentPaddingRight = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
        document.body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
      }
    }
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    state.locked = true;
  }, []);

  // Auto-reset open mobile menu when viewport crosses to desktop (>= 768px)
  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const syncDesktopState = (matchesDesktop: boolean) => {
      if (matchesDesktop && isOpen) {
        releaseScrollLock();
        onOpenChange(false);
      }
    };

    syncDesktopState(mediaQuery.matches);
    const handleChange = (e: MediaQueryListEvent) => syncDesktopState(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [isOpen, onOpenChange, releaseScrollLock]);

  // Manage mobile scroll lock and Escape key dismissal
  useEffect(() => {
    if (!isOpen || window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      releaseScrollLock();
      return;
    }

    applyScrollLock();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        releaseScrollLock();
        onOpenChange(false);
        requestAnimationFrame(() => {
          buttonRef.current?.focus();
        });
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      releaseScrollLock();
    };
  }, [isOpen, onOpenChange, applyScrollLock, releaseScrollLock]);

  const handleClose = () => {
    // Release overflow synchronously so same-page hash navigation scrolls immediately
    releaseScrollLock();
    onOpenChange(false);
  };

  const handleMobileNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) {
      handleClose();
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (!target) {
      handleClose();
      return;
    }

    // Bypass native hash jump against <main> transform: scale(0.97)
    e.preventDefault();
    handleClose();

    let offsetTop = 0;
    let node: HTMLElement | null = target;
    while (node) {
      offsetTop += node.offsetTop;
      if (node.offsetParent instanceof HTMLElement) {
        offsetTop += node.offsetParent.clientTop;
      }
      node = node.offsetParent as HTMLElement | null;
    }

    const scrollMarginTop = parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
    const targetScrollTop = Math.max(0, offsetTop - scrollMarginTop);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({
      top: targetScrollTop,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });

    if (window.location.hash !== href) {
      window.history.pushState(null, '', href);
    }
  };

  const handleToggle = () => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      handleClose();
      return;
    }
    if (isOpen) {
      handleClose();
    } else {
      onOpenChange(true);
    }
  };

  return (
    <>
      <header className="navbar-header fixed top-0 inset-x-0 z-[60] h-16 border-b border-stone-200/80 dark:border-stone-800/80">
        <div className="max-w-5xl h-full mx-auto px-6 sm:px-10 flex items-center justify-between gap-3">
          {/* Brand identity */}
          <a
            href="/"
            onClick={isOpen ? handleClose : undefined}
            className="flex items-center gap-2.5 sm:gap-3 min-w-0 group focus:outline-none focus-visible:ring-1 focus-visible:ring-stone-900 dark:focus-visible:ring-stone-100 rounded-sm"
            aria-label={`${name} — Home`}
          >
            <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-stone-900 dark:bg-stone-100 group-hover:scale-110 transition-transform" />
            <span className="font-semibold text-sm tracking-tight text-stone-950 dark:text-stone-100 truncate">
              {name}
            </span>
          </a>

          {/* Right side navigation & theme switch (>= 768px) */}
          <div className="hidden md:flex items-center gap-6 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-6 text-xs font-mono tracking-wider uppercase text-stone-500 dark:text-stone-400"
            >
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="hover:text-stone-950 dark:hover:text-stone-100 transition-colors py-1 underline-offset-4 hover:underline whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <span className="h-4 w-px bg-stone-200 dark:bg-stone-800" aria-hidden="true" />

            {/* Minimalist Theme Toggle */}
            <ThemeToggle />
          </div>

          {/* Mobile controls (<= 767px) */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <ThemeToggle />
            <button
              ref={buttonRef}
              type="button"
              onClick={handleToggle}
              aria-expanded={isOpen}
              aria-controls="mobile-nav-menu"
              aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="hamburger-btn w-11 h-11 min-w-[44px] min-h-[44px] -mr-2.5 flex items-center justify-center rounded-md text-stone-800 dark:text-stone-200 hover:text-stone-950 dark:hover:text-stone-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-stone-900 dark:focus-visible:ring-stone-100 cursor-pointer"
            >
              <span className="hamburger-box" aria-hidden="true">
                <span className="hamburger-line hamburger-line-top" />
                <span className="hamburger-line hamburger-line-mid" />
                <span className="hamburger-line hamburger-line-bot" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Backdrop Scrim */}
      <div
        className={`mobile-backdrop md:hidden${isOpen ? ' is-open' : ''}`}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Mobile Frosted Glass Dropdown */}
      <nav
        id="mobile-nav-menu"
        aria-label="Mobile navigation"
        aria-hidden={!isOpen}
        className={`mobile-menu md:hidden${isOpen ? ' is-open' : ''}`}
      >
        <ul className="flex flex-col divide-y divide-stone-900/[0.06] dark:divide-stone-100/[0.08]">
          {navLinks.map((item, idx) => (
            <li
              key={item.href}
              className="mobile-nav-item"
              style={{ '--item-index': idx } as React.CSSProperties}
            >
              <a
                href={item.href}
                tabIndex={isOpen ? 0 : -1}
                onClick={(e) => handleMobileNavClick(e, item.href)}
                className="min-h-[45px] px-4 py-3 flex items-center justify-between font-mono text-xs uppercase tracking-[0.16em] text-stone-900 dark:text-stone-100 hover:bg-stone-950/[0.04] dark:hover:bg-white/[0.05] rounded-md transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-stone-900 dark:focus-visible:ring-stone-100"
              >
                <span>{item.label}</span>
                <span
                  className="text-[11px] tabular-nums text-stone-600 dark:text-stone-400"
                  aria-hidden="true"
                >
                  0{idx + 1}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
};
