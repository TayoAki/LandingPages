// Billing boundary. The app only calls these functions, so swapping the mock for
// RevenueCat (react-native-purchases) or StoreKit touches this file alone.
//
// TODO(production): replace the bodies with Purchases.purchasePackage / restorePurchases
// and drive `sub` in the store from the entitlement, not from local state.

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function purchaseMonthly(): Promise<{ ok: boolean }> {
  await wait(900);
  return { ok: true };
}

export async function restorePurchases(): Promise<{ ok: boolean; found: boolean }> {
  await wait(700);
  return { ok: true, found: false };
}
