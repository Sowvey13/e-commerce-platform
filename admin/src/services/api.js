const API_BASE_URL = 'http://localhost:8080/api/v1';
const ADMIN_TOKEN_KEY = 'admin_auth_token';
const ADMIN_USER_KEY = 'admin_auth_user';

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

export function getStoredAdminUser() {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredAdminUser(user) {
  if (user) {
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(ADMIN_USER_KEY);
  }
}

function buildAuthHeaders(includeJson = true) {
  const token = getAdminToken();
  const headers = {
    Accept: 'application/json',
  };

  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function hasFilePayload(payload) {
  if (!payload || typeof payload !== 'object') return false;
  if (payload instanceof FormData) return true;
  return Object.values(payload).some(
    (val) => val instanceof File || val instanceof Blob
  );
}

function toFormData(payload, methodOverride = null) {
  if (payload instanceof FormData) {
    if (methodOverride && !payload.has('_method')) {
      payload.append('_method', methodOverride);
    }
    return payload;
  }

  const fd = new FormData();
  Object.entries(payload || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item, idx) => {
        if (item instanceof File || item instanceof Blob) {
          fd.append(`${key}[${idx}]`, item);
        } else if (item !== undefined && item !== null) {
          fd.append(`${key}[${idx}]`, String(item));
        }
      });
    } else if (value instanceof File || value instanceof Blob) {
      fd.append(key, value);
    } else if (typeof value === 'boolean') {
      fd.append(key, value ? '1' : '0');
    } else {
      fd.append(key, String(value));
    }
  });

  if (methodOverride) {
    fd.append('_method', methodOverride);
  }

  return fd;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function extractList(result, nestedKey = null) {
  if (nestedKey && Array.isArray(result?.data?.[nestedKey])) {
    return result.data[nestedKey];
  }
  if (Array.isArray(result?.data?.items)) {
    return result.data.items;
  }
  if (Array.isArray(result?.data?.data)) {
    return result.data.data;
  }
  if (Array.isArray(result?.data)) {
    return result.data;
  }
  return [];
}

function extractPagination(result) {
  const src = result?.data?.meta ? result.data.meta : result?.data;
  return {
    currentPage: Number(src?.current_page ?? 1),
    lastPage: Number(src?.last_page ?? 1),
    perPage: Number(src?.per_page ?? 15),
    total: Number(src?.total ?? 0),
  };
}

async function parseApiResponse(response, fallbackMessage) {
  let result = {};
  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok || result.status === false) {
    throw new Error(result.message || fallbackMessage);
  }

  return result;
}

async function sendMutation(url, method, payload, fallbackMessage) {
  const useMultipart = hasFilePayload(payload);
  const response = await fetch(url, {
    method: useMultipart && method !== 'POST' ? 'POST' : method,
    headers: buildAuthHeaders(!useMultipart),
    body: useMultipart
      ? toFormData(payload, method !== 'POST' ? method : null)
      : JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, fallbackMessage);
  return result.data ?? result;
}

export async function adminLogin(credentials) {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  const result = await parseApiResponse(response, 'Giriş yapılamadı.');
  const token = result.data?.token || result.data?.access_token || result.token || '';
  if (token) setAdminToken(token);
  if (result.data?.user) setStoredAdminUser(result.data.user);
  return result.data;
}

export async function fetchCurrentAdminUser() {
  const response = await fetch(`${API_BASE_URL}/user`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kullanıcı bilgisi alınamadı.');
  const user = result?.data ?? result;
  if (user && typeof user === 'object') setStoredAdminUser(user);
  return user;
}

export function adminLogout() {
  setAdminToken('');
  setStoredAdminUser(null);
}

export async function getProducts(params = {}) {
  const response = await fetch(`${API_BASE_URL}/products${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Ürünler yüklenemedi.');
  return {
    items: extractList(result),
    pagination: extractPagination(result),
  };
}

export async function getProduct(productId) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Ürün detayı alınamadı.');
  return result.data ?? result;
}

export const createProduct = (payload) =>
  sendMutation(`${API_BASE_URL}/products`, 'POST', payload, 'Ürün oluşturulamadı.');

export const updateProduct = (productId, payload) =>
  sendMutation(`${API_BASE_URL}/products/${productId}`, 'PATCH', payload, 'Ürün güncellenemedi.');

export async function deleteProduct(productId) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Ürün silinemedi.');
  return result.data;
}

export async function getProductVariants(productId, params = {}) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/variants${buildQuery(params)}`,
    { headers: buildAuthHeaders(false) }
  );
  const result = await parseApiResponse(response, 'Varyantlar yüklenemedi.');
  return {
    items: extractList(result),
    pagination: extractPagination(result),
  };
}

export async function getVariant(variantId) {
  const response = await fetch(`${API_BASE_URL}/variants/${variantId}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Varyant detayı alınamadı.');
  return result.data ?? result;
}

export const createProductVariant = (productId, payload) =>
  sendMutation(
    `${API_BASE_URL}/products/${productId}/variants`,
    'POST',
    payload,
    'Varyant oluşturulamadı.'
  );

export const updateProductVariant = (variantId, payload) =>
  sendMutation(
    `${API_BASE_URL}/variants/${variantId}`,
    'PATCH',
    payload,
    'Varyant güncellenemedi.'
  );

export async function deleteProductVariant(variantId) {
  const response = await fetch(`${API_BASE_URL}/variants/${variantId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Varyant silinemedi.');
  return result.data;
}

export async function getCategories(params = {}) {
  const response = await fetch(`${API_BASE_URL}/categories${buildQuery(params)}`, {
    headers: { Accept: 'application/json' },
  });
  const result = await parseApiResponse(response, 'Kategoriler yüklenemedi.');
  return extractList(result);
}

export const createCategory = (payload) =>
  sendMutation(`${API_BASE_URL}/categories`, 'POST', payload, 'Kategori oluşturulamadı.');

export const updateCategory = (categoryId, payload) =>
  sendMutation(`${API_BASE_URL}/categories/${categoryId}`, 'PATCH', payload, 'Kategori güncellenemedi.');

export async function deleteCategory(categoryId) {
  const response = await fetch(`${API_BASE_URL}/categories/${categoryId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kategori silinemedi.');
  return result.data;
}

export async function getUsers(params = {}) {
  const response = await fetch(`${API_BASE_URL}/admin/users${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kullanıcılar yüklenemedi.');
  return extractList(result);
}

export const getAdminUsers = getUsers;

export async function getAdminUserOrders(userId) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/orders`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kullanıcı siparişleri yüklenemedi.');
  return extractList(result, 'orders');
}

export async function getAdminOrders(params = {}) {
  const response = await fetch(`${API_BASE_URL}/admin/orders${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });

  if (response.ok) {
    const result = await parseApiResponse(response, 'Siparişler yüklenemedi.');
    return extractList(result, 'orders');
  }

  
  const users = await getUsers({ per_page: 200 });
  const orderLists = await Promise.all(
    users.map(async (u) => {
      try {
        const orders = await getAdminUserOrders(u.id);
        return orders.map((o) => ({
          ...o,
          user: o.user ?? { id: u.id, name: u.name, email: u.email },
        }));
      } catch {
        return [];
      }
    })
  );

  return orderLists
    .flat()
    .sort((a, b) => Number(b?.id ?? 0) - Number(a?.id ?? 0));
}

export async function updateAdminOrderStatus(orderId, statusOrPayload) {
  const status =
    typeof statusOrPayload === 'string'
      ? statusOrPayload
      : statusOrPayload?.status;

  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify({ status }),
  });
  const result = await parseApiResponse(response, 'Sipariş durumu güncellenemedi.');
  return result.data ?? result;
}

export async function getCoupons(params = {}) {
  const response = await fetch(`${API_BASE_URL}/admin/coupons${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kuponlar yüklenemedi.');
  return {
    items: extractList(result),
    pagination: extractPagination(result),
  };
}

export const createCoupon = (payload) =>
  sendMutation(`${API_BASE_URL}/coupons`, 'POST', payload, 'Kupon oluşturulamadı.');

export const updateCoupon = (couponId, payload) =>
  sendMutation(`${API_BASE_URL}/coupons/${couponId}`, 'PATCH', payload, 'Kupon güncellenemedi.');

export async function deleteCoupon(couponId) {
  const response = await fetch(`${API_BASE_URL}/coupons/${couponId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kupon silinemedi.');
  return result.data;
}

export async function getAdminBanners(params = {}) {
  const response = await fetch(`${API_BASE_URL}/admin/banners${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Bannerlar yüklenemedi.');
  return {
    items: extractList(result),
    pagination: extractPagination(result),
  };
}

export const createBanner = (payload) =>
  sendMutation(`${API_BASE_URL}/banners`, 'POST', payload, 'Banner oluşturulamadı.');

export const updateBanner = (bannerId, payload) =>
  sendMutation(`${API_BASE_URL}/banners/${bannerId}`, 'PATCH', payload, 'Banner güncellenemedi.');

export async function deleteBanner(bannerId) {
  const response = await fetch(`${API_BASE_URL}/banners/${bannerId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Banner silinemedi.');
  return result.data;
}

export async function getAdminPosts(params = {}) {
  const response = await fetch(`${API_BASE_URL}/admin/posts${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Blog yazıları yüklenemedi.');
  return {
    items: extractList(result),
    pagination: extractPagination(result),
  };
}

export const createPost = (payload) =>
  sendMutation(`${API_BASE_URL}/posts`, 'POST', payload, 'Blog yazısı oluşturulamadı.');

export const updatePost = (postId, payload) =>
  sendMutation(`${API_BASE_URL}/posts/${postId}`, 'PATCH', payload, 'Blog yazısı güncellenemedi.');

export async function deletePost(postId) {
  const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Blog yazısı silinemedi.');
  return result.data;
}

export async function getAdminPages(params = {}) {
  const response = await fetch(`${API_BASE_URL}/admin/pages${buildQuery(params)}`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Statik sayfalar yüklenemedi.');
  return {
    items: extractList(result),
    pagination: extractPagination(result),
  };
}

export const createStaticPage = (payload) =>
  sendMutation(`${API_BASE_URL}/pages`, 'POST', payload, 'Statik sayfa oluşturulamadı.');

export const updateStaticPage = (pageId, payload) =>
  sendMutation(`${API_BASE_URL}/pages/${pageId}`, 'PATCH', payload, 'Statik sayfa güncellenemedi.');

export async function deleteStaticPage(pageId) {
  const response = await fetch(`${API_BASE_URL}/pages/${pageId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Statik sayfa silinemedi.');
  return result.data;
}

export async function forgotPassword(email) {
  const response = await fetch(`${API_BASE_URL}/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email }),
  });
  return parseApiResponse(response, 'Şifre sıfırlama talebi gönderilemedi.');
}

export async function resetPassword(payload) {
  const response = await fetch(`${API_BASE_URL}/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseApiResponse(response, 'Şifre sıfırlanamadı.');
}

export async function getAdminDashboard() {
  const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Dashboard verileri alınamadı.');
  return result.data ?? result;
}

export async function getAdminStorefrontSections(params = {}) {
  const response = await fetch(
    `${API_BASE_URL}/admin/storefront-sections${buildQuery(params)}`,
    { headers: buildAuthHeaders(false) }
  );
  const result = await parseApiResponse(response, 'Vitrin blokları alınamadı.');
  return extractList(result);
}

export const createStorefrontSection = (payload) =>
  sendMutation(
    `${API_BASE_URL}/storefront-sections`,
    'POST',
    payload,
    'Vitrin bloğu oluşturulamadı.'
  );

export const updateStorefrontSection = (sectionId, payload) =>
  sendMutation(
    `${API_BASE_URL}/storefront-sections/${sectionId}`,
    'PATCH',
    payload,
    'Vitrin bloğu güncellenemedi.'
  );

export async function deleteStorefrontSection(sectionId) {
  const response = await fetch(
    `${API_BASE_URL}/storefront-sections/${sectionId}`,
    {
      method: 'DELETE',
      headers: buildAuthHeaders(false),
    }
  );
  const result = await parseApiResponse(response, 'Vitrin bloğu silinemedi.');
  return result.data;
}

export async function getFeaturedProducts(params = {}) {
  return getProducts({ per_page: 100, ...params });
}

export async function setProductFeatured(productId, isFeatured) {
  return updateProduct(productId, { is_featured: Boolean(isFeatured) });
}

export async function reorderFeaturedProducts(orderedIds) {
  return Promise.all(
    orderedIds.map((id, index) =>
      updateProduct(id, {
        is_featured: true,
        featured_order: index + 1,
      })
    )
  );
}
export async function reorderStorefrontSections(orderedIds) {
  return Promise.all(
    orderedIds.map((id, index) =>
      updateStorefrontSection(id, { sort_order: index + 1 })
    )
  );
}