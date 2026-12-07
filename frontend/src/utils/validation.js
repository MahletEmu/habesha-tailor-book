export const NAME_REGEX = /^[\u1200-\u137FA-Za-z\s]+$/;
export const PHONE_REGEX = /^(09|07)\d{8}$/;

export function validateCustomerName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) {
    return 'እባክዎ የደንበኛውን ሙሉ ስም ያስገቡ።';
  }
  if (!NAME_REGEX.test(trimmed)) {
    return 'ስም ቁጥር ወይም ምልክት መያዝ አይችልም፤ እባክዎ ፊደል ብቻ ያስገቡ።';
  }
  return '';
}

export function validateEthiopianPhone(phone) {
  const trimmed = String(phone || '').trim();
  if (!PHONE_REGEX.test(trimmed)) {
    return 'እባክዎ ትክክለኛ የስልክ ቁጥር (10 አሃዝ ቁጥር ብቻ) ያስገቡ።';
  }
  return '';
}

export function validateNonNegativeDecimal(raw, { required = false, label = 'ዋጋ' } = {}) {
  const str = String(raw ?? '').trim();
  if (str === '') {
    return required ? `እባክዎ ${label} ያስገቡ።` : '';
  }
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    return `${label} አዎንታዊ ቁጥር ብቻ መሆን አለበት።`;
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) {
    return `${label} አዎንታዊ ቁጥር ብቻ መሆን አለበት።`;
  }
  return '';
}

export function validateNonNegativeInteger(raw, { label = 'ቁጥር' } = {}) {
  const str = String(raw ?? '').trim();
  if (str === '') {
    return '';
  }
  if (!/^\d+$/.test(str)) {
    return `${label} አዎንታዊ ሙሉ ቁጥር ብቻ መሆን አለበት።`;
  }
  return '';
}
