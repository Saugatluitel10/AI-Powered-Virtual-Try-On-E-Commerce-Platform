// Only fictional sample card details are accepted; never collect real PANs or CVVs.
export function normalizeNepaliDigits(value: string) {
  return value.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966));
}

export function isValidDemoCard(card: {
  name: string;
  number: string;
  expiry: string;
  cvv: string;
}) {
  return (
    Boolean(card.name.trim()) &&
    normalizeNepaliDigits(card.number).replace(/\s/g, "") === "4242424242424242" &&
    normalizeNepaliDigits(card.expiry).trim() === "12/30" &&
    normalizeNepaliDigits(card.cvv).trim() === "123"
  );
}
