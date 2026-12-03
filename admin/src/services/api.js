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

function extractList(result, nestedKey = null) {
  if (nestedKey && Array.isArray(result?.data?.[nestedKey])) {
    return result.data[nestedKey];
  }
  if (Array.isArray(result?.data?.items)) {
    return result.data.items;
  }
  if (Array.isArray(result?.data)) {
    return result.data;
  }
  if (Array.isArray(result?.data?.data)) {
    return result.data.data;
  }
  return [];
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

  const token =
    result.data?.token ||
    result.data?.access_token ||
    result.token ||
    '';

  if (token) {
    setAdminToken(token);
  }

  if (result.data?.user) {
    setStoredAdminUser(result.data.user);
  }

  return result.data;
}

export async function fetchCurrentAdminUser() {
  const response = await fetch(`${API_BASE_URL}/user`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kullanıcı bilgisi alınamadı.');
  const user = result?.data ?? result;
  if (user && typeof user === 'object') {
    setStoredAdminUser(user);
  }
  return user;
}

export function adminLogout() {
  setAdminToken('');
  setStoredAdminUser(null);
}

export async function getProducts() {
  const response = await fetch(`${API_BASE_URL}/products`, {
    headers: { Accept: 'application/json' },
  });
  const result = await parseApiResponse(response, 'Ürünler yüklenemedi.');
  return extractList(result);
}

export async function createProduct(payload) {
  const response = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Ürün oluşturulamadı.');
  return result.data;
}

export async function updateProduct(productId, payload) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Ürün güncellenemedi.');
  return result.data;
}

export async function deleteProduct(productId) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Ürün silinemedi.');
  return result.data;
}

export async function getCategories() {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    headers: { Accept: 'application/json' },
  });
  const result = await parseApiResponse(response, 'Kategoriler yüklenemedi.');
  return extractList(result);
}

export async function createCategory(payload) {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Kategori oluşturulamadı.');
  return result.data;
}

export async function updateCategory(categoryId, payload) {
  const response = await fetch(`${API_BASE_URL}/categories/${categoryId}`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Kategori güncellenemedi.');
  return result.data;
}

export async function deleteCategory(categoryId) {
  const response = await fetch(`${API_BASE_URL}/categories/${categoryId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kategori silinemedi.');
  return result.data;
}

export async function getUsers() {
  const response = await fetch(`${API_BASE_URL}/admin/users`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kullanıcılar yüklenemedi.');
  return extractList(result);
}

export async function getAdminUserOrders(userId) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/orders`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kullanıcı siparişleri yüklenemedi.');
  return extractList(result, 'orders');
}

export async function updateAdminOrderStatus(orderId, status) {
  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify({ status }),
  });
  const result = await parseApiResponse(response, 'Sipariş durumu güncellenemedi.');
  return result.data ?? result;
}

export async function getCoupons() {
  const response = await fetch(`${API_BASE_URL}/coupons`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Kuponlar yüklenemedi.');
  return extractList(result);
}

export async function createCoupon(payload) {
  const response = await fetch(`${API_BASE_URL}/coupons`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Kupon oluşturulamadı.');
  return result.data;
}

export async function getAdminBanners() {
  const response = await fetch(`${API_BASE_URL}/admin/banners`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Bannerlar yüklenemedi.');
  return extractList(result);
}

export async function createBanner(payload) {
  const response = await fetch(`${API_BASE_URL}/banners`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Banner oluşturulamadı.');
  return result.data;
}

export async function updateBanner(bannerId, payload) {
  const response = await fetch(`${API_BASE_URL}/banners/${bannerId}`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Banner güncellenemedi.');
  return result.data;
}

export async function deleteBanner(bannerId) {
  const response = await fetch(`${API_BASE_URL}/banners/${bannerId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Banner silinemedi.');
  return result.data;
}

export async function getAdminPosts() {
  const response = await fetch(`${API_BASE_URL}/admin/posts`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Blog yazıları yüklenemedi.');
  return extractList(result);
}

export async function createPost(payload) {
  const response = await fetch(`${API_BASE_URL}/posts`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Blog yazısı oluşturulamadı.');
  return result.data;
}

export async function updatePost(postId, payload) {
  const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Blog yazısı güncellenemedi.');
  return result.data;
}

export async function deletePost(postId) {
  const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Blog yazısı silinemedi.');
  return result.data;
}

export async function getAdminPages() {
  const response = await fetch(`${API_BASE_URL}/admin/pages`, {
    headers: buildAuthHeaders(false),
  });
  const result = await parseApiResponse(response, 'Statik sayfalar yüklenemedi.');
  return extractList(result);
}

export async function createStaticPage(payload) {
  const response = await fetch(`${API_BASE_URL}/pages`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Statik sayfa oluşturulamadı.');
  return result.data;
}

export async function updateStaticPage(pageId, payload) {
  const response = await fetch(`${API_BASE_URL}/pages/${pageId}`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const result = await parseApiResponse(response, 'Statik sayfa güncellenemedi.');
  return result.data;
}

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
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email }),
  });
  return parseApiResponse(response, 'Şifre sıfırlama talebi gönderilemedi.');
}

export async function resetPassword(payload) {
  const response = await fetch(`${API_BASE_URL}/reset-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseApiResponse(response, 'Şifre sıfırlanamadı.');
}