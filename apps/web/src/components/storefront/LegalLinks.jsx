import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslate } from '@/hooks/useTranslate.js';

// Terms and privacy, side by side: in every footer and on the Help page. Each link is 44 px tall.
const LegalLinks = ({ linkClassName = 'underline underline-offset-4' }) => {
  const { t } = useTranslate();
  return (
    <span className="flex flex-wrap gap-x-6">
      <Link to="/terms" className={`inline-flex min-h-[44px] items-center ${linkClassName}`}>{t('nav.terms')}</Link>
      <Link to="/privacy" className={`inline-flex min-h-[44px] items-center ${linkClassName}`}>{t('nav.privacy')}</Link>
    </span>
  );
};

export default LegalLinks;
