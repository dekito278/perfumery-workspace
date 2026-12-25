import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslate } from '@/hooks/useTranslate.js';

// One line under every order button: what the buyer agrees to, with the pages one tap away. They open in a
// new tab so a half-filled form is never lost.
const OrderAgreement = () => {
  const { t } = useTranslate();
  return (
    <p className="m-0 text-sm leading-relaxed text-ng-dust">
      {t('legal.agree')}{' '}
      <Link to="/terms" target="_blank" className="underline underline-offset-4">{t('nav.terms')}</Link>{' '}
      {t('legal.and')}{' '}
      <Link to="/privacy" target="_blank" className="underline underline-offset-4">{t('nav.privacy')}</Link>.
    </p>
  );
};

export default OrderAgreement;
