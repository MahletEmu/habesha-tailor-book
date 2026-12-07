const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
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
  return `${API_BASE}${path}`;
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
  return request(`/api/orders${qs ? `?${qs}` : ''}`);
}

export function createOrder(formData) {
  return request('/api/orders', {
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
  return request(`/api/orders/${orderId}`, options);
}

export function updateOrderStatus(orderId, status) {
  return request(`/api/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
}

export function lookupCustomerByPhone(phone) {
  const query = new URLSearchParams({ phone });
  return request(`/api/customers?${query.toString()}`);
}

export function fetchCustomers(search = '') {
  const query = new URLSearchParams();
  if (search) query.set('search', search);
  const qs = query.toString();
  return request(`/api/customers${qs ? `?${qs}` : ''}`);
}

export function fetchMonthlyReport(monthKey, startDate, endDate) {
  const query = new URLSearchParams({ month: monthKey });
  if (startDate) query.set('startDate', startDate);
  if (endDate) query.set('endDate', endDate);
  return request(`/api/reports/monthly?${query.toString()}`);
}

export function saveMonthlyPayroll(payload) {
  return request('/api/reports/payroll', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
