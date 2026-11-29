// Product constants. Change these in one place.
export const APP_NAME = 'Staffroom';
export const PRICE_MONTHLY = 19;
export const TRIAL_DAYS = 7;
export const SESSION_MINUTES = 15;
// Placeholder allowance: confirm against therapist cost before launch.
export const INCLUDED_SESSIONS = 2;
export const EXTRA_SESSION_PRICE = 12;
// Free cancellation window before a session starts.
export const FREE_CANCEL_HOURS = 2;
// When true, "Join session" is available at any time so the call flow can be tested.
export const DEMO_MODE = true;

export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
