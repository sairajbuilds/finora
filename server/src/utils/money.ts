
/**
 * Convert rupees to integer paise.
 * Reject amounts that cannot be represented safely.
 */
export const toPaise = (rupees: number): number => {
  if (!Number.isFinite(rupees) || rupees < 0) {
    throw new Error("Invalid monetary amount. Amount cannot be negative.");
  }

  const paise = Math.round(rupees * 100);

  if (!Number.isSafeInteger(paise)) {
    throw new Error("Monetary amount exceeds the supported limit");
  }

  return paise;
};

/**
 * Convert integer paise to rupees.
 */
export const fromPaise = (paise: number): number => {
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Invalid paise amount");
  }

  return paise / 100;
};

/**
 * Convert paise to a two-decimal-place rupee amount.
 */
export const roundRupees = (paise: number): number => {
  return Number(fromPaise(paise).toFixed(2));
};
