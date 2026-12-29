// What the Indonesian shop offers a buyer who is not a member yet (Dekito, 29 Dec 2026). Import-free:
// voucherValidation.js runs in the order endpoint too.
//
// The welcome code: 5% off the FIRST paid order of a signed-in account, never on top of a member price —
// the buyer gets whichever saving is larger. Its row lives in Studio → Voucher (5%, limit 1 per account);
// the two rules it has that Studio cannot express are applied in validateVoucher by this code.
// ponytail: one code named here; a Studio switch "khusus belanja pertama" when there is a second one.
export const WELCOME_VOUCHER_CODE = 'WANCIKAHURIPAN';
export const WELCOME_VOUCHER_PERCENT = 5;

// "Member hemat sampai 20%": the largest active community code in Studio → Kode member on 29 Dec 2026
// (Semarang, JFC2026, DFCSOLI26, all 20%). Change it here when a code goes higher.
export const MEMBER_SAVING_UP_TO_PERCENT = 20;

export const isWelcomeVoucher = (code) => (
  String(code || '').trim().toUpperCase().replace(/\s+/g, '') === WELCOME_VOUCHER_CODE
);

// A visitor who is not signed in taps "Pakai kode ini": they are sent to Google first, and the code goes on
// when they land back on the cart (29 Dec 2026: the tap only answered in red "Masuk dengan Google dulu", with
// no way to sign in beside it, to the very visitors the code is for). Per tab, read once.
const WELCOME_AFTER_SIGN_IN_KEY = 'solivagant.welcomeAfterSignIn.v1';
export const rememberWelcomeAfterSignIn = () => {
  try { window.sessionStorage.setItem(WELCOME_AFTER_SIGN_IN_KEY, '1'); } catch { /* not remembered */ }
};
export const takeWelcomeAfterSignIn = () => {
  try {
    const pending = window.sessionStorage.getItem(WELCOME_AFTER_SIGN_IN_KEY) === '1';
    window.sessionStorage.removeItem(WELCOME_AFTER_SIGN_IN_KEY);
    return pending;
  } catch { return false; }
};
