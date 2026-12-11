// The bank a SWIFT wire from abroad goes to (Dekito, 11 Dec 2026: "ganti ke BCA").
//
// The SAME BCA account Wise/Remitly/Western Union pay into, so the account number and holder still come
// from VITE_PAY_BANK_ACCOUNT / VITE_PAY_BANK_HOLDER (never from this file). What lives here is published
// by BCA itself: its legal name, SWIFT code and head-office address — what a wire form asks for.
//
// Until 11 Dec 2026 wires went to a Jenius (SMBC) USD account set in VITE_PAY_WIRE_*. Those four Vercel
// variables are no longer read; changing them in Vercel needs an emailed code, so the switch was made here.
//
// Import-free: the browser (cart, /pay page, Studio export screen) and the order endpoint all read it.
export const WIRE_BANK = Object.freeze({
  name: 'PT Bank Central Asia Tbk (BCA)',
  swift: 'CENAIDJA',
  address: 'Menara BCA, Grand Indonesia, Jl. M.H. Thamrin No. 1, Jakarta 10310, Indonesia',
});
