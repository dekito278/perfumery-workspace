import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { instagramUrl } from '@/data/brandProfile.js';
import { isWelcomePage, WELCOME_SHOWN_EVENT, WELCOME_THIS_VISIT_KEY } from '@/utils/welcomeCard.js';

// Remembered for good once it has been shown, so it greets a visitor once and not every visit.
const WELCOME_SEEN_KEY = 'solivagant.welcomeSeen.v1';
// While it is on screen it follows the visitor from page to page in this tab, until they close it.
const WELCOME_OPEN_KEY = 'solivagant.welcomeOpen.v1';
const WELCOME_SCROLL_AWAY_SCREENS = 1.5;

const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };
const write = (store, key, value) => { try { if (value) store.setItem(key, value); else store.removeItem(key); } catch { /* private mode */ } };

/**
 * A small card in the bottom corner for a first-time visitor (Dekito, 1 Dec 2026): not a modal over the
 * page. It waits until the visitor has read a little (scrolled 400 px or 15 s), says the free-vial rule
 * and where the Instagram is, and never comes back once closed.
 */
const WelcomeCard = () => {
  const { t, region } = useTranslate();
  const { pathname } = useLocation();
  const onBrowsePage = isWelcomePage(pathname);
  const [open, setOpen] = useState(() => typeof window !== 'undefined' && read(window.sessionStorage, WELCOME_OPEN_KEY) === '1');

  useEffect(() => {
    if (open || !onBrowsePage || read(window.localStorage, WELCOME_SEEN_KEY)) return undefined;
    const show = () => {
      write(window.localStorage, WELCOME_SEEN_KEY, '1');
      write(window.sessionStorage, WELCOME_OPEN_KEY, '1');
      write(window.sessionStorage, WELCOME_THIS_VISIT_KEY, '1');
      window.dispatchEvent(new Event(WELCOME_SHOWN_EVENT));
      setOpen(true);
    };
    const onScroll = () => { if (window.scrollY > 400) show(); };
    const timer = window.setTimeout(show, 15000);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open, onBrowsePage]);

  const close = () => {
    write(window.sessionStorage, WELCOME_OPEN_KEY, '');
    setOpen(false);
  };

  // Read and passed (29 Dec 2026): it covered the doors and bottles on every screen of Home until closed.
  // Once the visitor has scrolled on another screen and a half, it has been seen — it goes by itself.
  useEffect(() => {
    if (!open || !onBrowsePage) return undefined;
    const from = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) > window.innerHeight * WELCOME_SCROLL_AWAY_SCREENS) close();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [open, onBrowsePage]);

  if (!open || !onBrowsePage) return null;
  const instagram = instagramUrl();

  // Into <body>, not where it is mounted: the shop header slides itself away with a transform when the
  // visitor scrolls down, and a fixed box inside a transformed one rides along — the card sat 220 px
  // above the screen at exactly the moment it was meant to appear.
  return createPortal(
    <aside className="ng-welcome" aria-labelledby="ng-welcome-title">
      <button type="button" className="ng-welcome__close" onClick={close} aria-label={t('firstVisit.close')}>
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      <p id="ng-welcome-title" className="ng-welcome__title">{t('firstVisit.title')}</p>
      <p className="ng-welcome__body">{t('firstVisit.body')}</p>
      {/* The welcome code, Indonesian shop only: abroad there is no member price and no voucher (29 Dec 2026). */}
      {region === 'en' ? null : <p className="ng-welcome__body">{t('price.welcomeHint')}</p>}
      <div className="ng-welcome__actions">
        <Link to="/catalog" className="ng-btn" onClick={close}>{t('firstVisit.cta')}</Link>
        {instagram ? (
          <a href={instagram} target="_blank" rel="noopener noreferrer" className="ng-link" onClick={close}>
            {t('firstVisit.instagram')}
          </a>
        ) : null}
      </div>
    </aside>,
    document.body,
  );
};

export default WelcomeCard;
