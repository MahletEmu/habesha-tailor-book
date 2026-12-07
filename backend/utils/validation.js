export const NAME_REGEX = /^[\u1200-\u137FA-Za-z\s]+$/;
export const PHONE_REGEX = /^(09|07)\d{8}$/;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCustomerName(name) {
  const trimmed = String(name || '').trim();
  return trimmed.length > 0 && NAME_REGEX.test(trimmed);
}

export function isValidEthiopianPhone(phone) {
  const trimmed = String(phone || '').trim();
  return PHONE_REGEX.test(trimmed);
}

export function parseStrictNonNegativeNumber(raw, { required = false, integer = false } = {}) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    if (required) {
      return { valid: false, value: null };
    }
    return { valid: true, value: 0 };
  }

  const str = String(raw).trim();
  const pattern = integer ? /^\d+$/ : /^\d+(\.\d+)?$/;
  if (!pattern.test(str)) {
    return { valid: false, value: null };
  }

  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) {
    return { valid: false, value: null };
  }
  if (integer && !Number.isInteger(num)) {
    return { valid: false, value: null };
  }

  return { valid: true, value: num };
}
