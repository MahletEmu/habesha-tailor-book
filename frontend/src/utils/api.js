const RAW_API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const API_BASE_URL = RAW_API_URL.endsWith('/api')
  ? RAW_API_URL
  : `${RAW_API_URL}/api`;

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

async function request(path, options = {}) {
  const normalizedPath = path.startsWith('/api') ? path.slice(4) : path;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, options);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(
      data?.message || 'ከሰርቨሩ ጋር መገናኘት አልተቻለም። እባክዎ ዳግም ይሞክሩ።'
    );
  }

  return data;
}

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BACKEND_ORIGIN}${normalized}`;
}

export function fetchOrders(params = {}) {
  const query = new URLSearchParams();
  if (params.status && params.status !== 'ሁሉም') query.set('status', params.status);
  if (params.search) query.set('search', params.search);
  if (params.cloth_type && params.cloth_type !== 'ሁሉም') {
    query.set('cloth_type', params.cloth_type);
  }
  if (params.urgent) query.set('urgent', 'true');

  const qs = query.toString();
  return request(`/orders${qs ? `?${qs}` : ''}`);
}

export function createOrder(formData) {
  return request('/orders', {
    method: 'POST',
    body: formData,
  });
}

export function updateOrder(orderId, payload) {
  const isFormData = payload instanceof FormData;
  const options = {
    method: 'PUT',
    body: isFormData ? payload : JSON.stringify(payload),
  };
  if (!isFormData) {
    options.headers = { 'Content-Type': 'application/json' };
  }
  return request(`/orders/${orderId}`, options);
}

export function updateOrderStatus(orderId, status) {
  return request(`/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
}

export function lookupCustomerByPhone(phone) {
  const query = new URLSearchParams({ phone });
  return request(`/customers?${query.toString()}`);
}

export function fetchCustomers(search = '') {
  const query = new URLSearchParams();
  if (search) query.set('search', search);
  const qs = query.toString();
  return request(`/customers${qs ? `?${qs}` : ''}`);
}

export function fetchMonthlyReport(monthKey, startDate, endDate) {
  const query = new URLSearchParams({ month: monthKey });
  if (startDate) query.set('startDate', startDate);
  if (endDate) query.set('endDate', endDate);
  return request(`/reports/monthly?${query.toString()}`);
}

export function saveMonthlyPayroll(payload) {
  return request('/reports/payroll', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
