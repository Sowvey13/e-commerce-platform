const API_BASE_URL = 'http://localhost:8080/api/v1';
const CART_TOKEN_KEY = 'mvp_cart_token';
const AUTH_TOKEN_KEY = 'mvp_auth_token';

export function getSavedCartToken() {
  return localStorage.getItem(CART_TOKEN_KEY);
}

export function saveCartToken(token) {
  if (token) {
    localStorage.setItem(CART_TOKEN_KEY, token);
  }
}

export function clearSavedCartToken() {
  localStorage.removeItem(CART_TOKEN_KEY);
}

export function getSavedAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function saveAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

function buildHeaders(extraHeaders = {}, includeCartToken = true) {
  const headers = {
    Accept: 'application/json',
    ...extraHeaders,
  };

  const authToken = getSavedAuthToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  if (includeCartToken) {
    const cartToken = getSavedCartToken();
    if (cartToken) {
      headers['X-Cart-Token'] = cartToken;
    }
  }

  return headers;
}

function extractList(resultData) {
  if (Array.isArray(resultData?.items)) {
    return resultData.items;
  }
  if (Array.isArray(resultData?.data)) {
    return resultData.data;
  }
  if (Array.isArray(resultData)) {
    return resultData;
  }
  return [];
}

function resolveCartTarget(itemOrProductId) {
  if (itemOrProductId && typeof itemOrProductId === 'object') {
    const productId =
      itemOrProductId.productId ??
      itemOrProductId.product_id ??
      itemOrProductId.product?.id ??
      itemOrProductId.variant?.product_id ??
      null;
    const variantId =
      itemOrProductId.variantId ??
      itemOrProductId.product_variant_id ??
      itemOrProductId.variant?.id ??
      null;
    return { productId, variantId };
  }
  return { productId: itemOrProductId ?? null, variantId: null };
}

async function parseApiResponse(response, fallbackMessage) {
  let result = {};
  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok || result.status === false || result.success === false) {
    throw new Error(result.message || fallbackMessage);
  }

  return result;
}

export async function getProducts({
  categoryId = '',
  search = '',
  minPrice = '',
  maxPrice = '',
  inStock = false,
  sort = '',
  page = 1,
  perPage = 10,
} = {}) {
  const params = new URLSearchParams();

  if (categoryId) {
    params.set('category_id', String(categoryId));
  }
  if (search && search.trim()) {
    params.set('search', search.trim());
  }
  if (minPrice !== '' && minPrice !== null && minPrice !== undefined) {
    params.set('min_price', String(minPrice));
  }
  if (maxPrice !== '' && maxPrice !== null && maxPrice !== undefined) {
    params.set('max_price', String(maxPrice));
  }
  if (inStock) {
    params.set('in_stock', '1');
  }
  if (sort) {
    params.set('sort', sort);
  }
  if (page) {
    params.set('page', String(page));
  }
  if (perPage) {
    params.set('per_page', String(perPage));
  }

  const queryString = params.toString();
  const url = queryString
    ? `${API_BASE_URL}/products?${queryString}`
    : `${API_BASE_URL}/products`;

  const response = await fetch(url, {
    headers: buildHeaders({}, false),
  });

  const result = await parseApiResponse(response, 'Ürünler yüklenemedi.');
  return {
    items: extractList(result.data),
    meta: result.data?.meta ?? null,
  };
}

export async function getProductById(productId) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    headers: buildHeaders({}, false),
  });

  const result = await parseApiResponse(response, 'Ürün detayı yüklenemedi.');
  return result.data?.product ?? result.data ?? result;
}

export async function getCategories() {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    headers: { Accept: 'application/json' },
  });

  const result = await parseApiResponse(response, 'Kategoriler yüklenemedi.');
  return extractList(result.data);
}

export async function getStorefrontSections() {
  try {
    const response = await fetch(`${API_BASE_URL}/storefront-sections`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.status === false) return [];
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.data?.items)) return result.data.items;
    return [];
  } catch {
    return [];
  }
}

export async function getCart() {
  const response = await fetch(`${API_BASE_URL}/cart`, {
    headers: buildHeaders(),
  });

  const result = await parseApiResponse(response, 'Sepet alınamadı.');

  if (result.data?.guest_token) {
    saveCartToken(result.data.guest_token);
  }

  return result.data;
}

export async function addToCart(productId, quantity = 1, variantId = null) {
  const payload = {
    product_id: productId,
    quantity,
  };

  if (variantId) {
    payload.product_variant_id = variantId;
  }

  const response = await fetch(`${API_BASE_URL}/cart`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Ürün sepete eklenemedi.');

  if (result.data?.guest_token) {
    saveCartToken(result.data.guest_token);
  }

  return result.data;
}

export async function updateCartItem(itemOrProductId, quantity) {
  const { productId, variantId } = resolveCartTarget(itemOrProductId);
  if (productId === null || productId === undefined || productId === '') {
    throw new Error('Güncellenecek ürün kimliği bulunamadı.');
  }

  const body = { quantity };
  if (variantId !== null && variantId !== undefined && variantId !== '') {
    body.product_variant_id = variantId;
  }

  const response = await fetch(`${API_BASE_URL}/cart/${productId}`, {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });

  const result = await parseApiResponse(response, 'Sepet güncellenemedi.');

  if (result.data?.guest_token) {
    saveCartToken(result.data.guest_token);
  }

  return result.data;
}

export async function removeCartItem(itemOrProductId) {
  const { productId, variantId } = resolveCartTarget(itemOrProductId);
  if (productId === null || productId === undefined || productId === '') {
    throw new Error('Silinecek ürün kimliği bulunamadı.');
  }

  const params = new URLSearchParams();
  if (variantId !== null && variantId !== undefined && variantId !== '') {
    params.set('variant_id', String(variantId));
  }
  const query = params.toString();
  const url = query
    ? `${API_BASE_URL}/cart/${productId}?${query}`
    : `${API_BASE_URL}/cart/${productId}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: buildHeaders(),
  });

  const result = await parseApiResponse(response, 'Ürün sepetten silinemedi.');

  if (result.data?.guest_token) {
    saveCartToken(result.data.guest_token);
  }

  return result.data;
}

export async function mergeGuestCart(guestToken) {
  const token = getSavedAuthToken();
  if (!token || !guestToken) return null;

  const response = await fetch(`${API_BASE_URL}/cart/merge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Cart-Token': guestToken,
    },
    body: JSON.stringify({ guest_token: guestToken }),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.status === false || result.success === false) {
    return null;
  }

  clearSavedCartToken();
  return result.data;
}

export async function previewCoupon(code, subtotal) {
  const response = await fetch(`${API_BASE_URL}/coupons/preview`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ code, subtotal }),
  });

  const result = await parseApiResponse(response, 'Kupon doğrulanamadı.');
  return result.data ?? result;
}

export async function loginUser(credentials) {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  const result = await parseApiResponse(response, 'Giriş yapılamadı.');

  if (result.data?.token) {
    saveAuthToken(result.data.token);
  }

  return result.data;
}

export async function registerUser(payload) {
  const response = await fetch(`${API_BASE_URL}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Kayıt olunamadı.');

  if (result.data?.token) {
    saveAuthToken(result.data.token);
  }

  return result.data;
}

export async function getCurrentUser() {
  const token = getSavedAuthToken();
  if (!token) return null;

  const response = await fetch(`${API_BASE_URL}/user`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    clearAuthToken();
    return null;
  }

  const data = await response.json().catch(() => ({}));
  return data?.data?.user ?? data?.data ?? data;
}

export async function logoutUser() {
  const token = getSavedAuthToken();
  if (token) {
    try {
      await fetch(`${API_BASE_URL}/logout`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      return;
    }
  }
  clearAuthToken();
}

export async function updateProfile(payload) {
  const token = getSavedAuthToken();
  if (!token) {
    throw new Error('Profil güncellemek için giriş yapmalısın.');
  }

  const response = await fetch(`${API_BASE_URL}/profile`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Profil güncellenemedi.');
  return result.data?.user ?? result.data;
}

export async function sendVerificationEmail() {
  const token = getSavedAuthToken();
  if (!token) {
    throw new Error('Doğrulama kodu için giriş yapmalısın.');
  }

  const response = await fetch(`${API_BASE_URL}/email/verification-notification`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  return parseApiResponse(response, 'Doğrulama kodu gönderilemedi.');
}

export async function verifyEmail(code) {
  const token = getSavedAuthToken();
  if (!token) {
    throw new Error('E-posta doğrulamak için giriş yapmalısın.');
  }

  const response = await fetch(`${API_BASE_URL}/email/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ code }),
  });

  const result = await parseApiResponse(response, 'Doğrulama kodu hatalı veya süresi dolmuş.');
  return result.data?.user ?? result.data;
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

export async function getAddresses() {
  const response = await fetch(`${API_BASE_URL}/addresses`, {
    headers: buildHeaders(),
  });

  const result = await parseApiResponse(response, 'Adresler yüklenemedi.');
  return extractList(result.data);
}

export async function createAddress(payload) {
  const response = await fetch(`${API_BASE_URL}/addresses`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Adres eklenemedi.');
  return result.data ?? result;
}

export async function updateAddress(id, payload) {
  const response = await fetch(`${API_BASE_URL}/addresses/${id}`, {
    method: 'PUT',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Adres güncellenemedi.');
  return result.data ?? result;
}

export async function deleteAddress(id) {
  const response = await fetch(`${API_BASE_URL}/addresses/${id}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });

  return parseApiResponse(response, 'Adres silinemedi.');
}

export async function getOrders() {
  const response = await fetch(`${API_BASE_URL}/orders`, {
    headers: buildHeaders(),
  });

  const result = await parseApiResponse(response, 'Siparişler yüklenemedi.');
  return extractList(result.data);
}

export async function createOrder(payload) {
  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Sipariş oluşturulamadı.');
  return result.data ?? result;
}

export async function payOrder(orderId, payload = { payment_method: 'mock' }) {
  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/pay`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Ödeme işlemi başarısız.');
  return result.data ?? result;
}

export async function cancelOrder(orderId) {
  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/cancel`, {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
  });

  const result = await parseApiResponse(response, 'Sipariş iptal edilemedi.');
  return result.data ?? result;
}

export async function getFavorites() {
  const response = await fetch(`${API_BASE_URL}/favorites`, {
    headers: buildHeaders(),
  });

  const result = await parseApiResponse(response, 'Favoriler yüklenemedi.');
  return extractList(result.data);
}

export async function addFavorite(productId) {
  const response = await fetch(`${API_BASE_URL}/favorites`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ product_id: productId }),
  });

  const result = await parseApiResponse(response, 'Favorilere eklenemedi.');
  return result.data ?? result;
}

export async function removeFavorite(productId) {
  const response = await fetch(`${API_BASE_URL}/favorites/${productId}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });

  return parseApiResponse(response, 'Favorilerden çıkarılamadı.');
}

export async function moveFavoriteToCart(productId, quantity = 1) {
  const response = await fetch(`${API_BASE_URL}/favorites/${productId}/move-to-cart`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ quantity }),
  });

  const result = await parseApiResponse(response, 'Favori sepete taşınamadı.');
  return result.data ?? result;
}

export async function getProductReviews(productId) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}/reviews`, {
    headers: { Accept: 'application/json' },
  });

  const result = await parseApiResponse(response, 'Yorumlar yüklenemedi.');
  return result.data ?? result;
}

export async function createProductReview(productId, payload) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}/reviews`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Yorum kaydedilemedi.');
  return result.data ?? result;
}

export async function deleteProductReview(productId) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}/reviews`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });

  return parseApiResponse(response, 'Yorum silinemedi.');
}

export async function getBanners() {
  const response = await fetch(`${API_BASE_URL}/banners`, {
    cache: 'no-store',
    headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
  });

  const result = await parseApiResponse(response, 'Bannerlar yüklenemedi.');
  return extractList(result.data);
}

export async function getPosts() {
  const response = await fetch(`${API_BASE_URL}/posts`, {
    headers: { Accept: 'application/json' },
  });

  const result = await parseApiResponse(response, 'Blog yazıları yüklenemedi.');
  return extractList(result.data);
}

export async function getPostBySlug(slug) {
  const response = await fetch(`${API_BASE_URL}/posts/${slug}`, {
    headers: { Accept: 'application/json' },
  });

  const result = await parseApiResponse(response, 'Blog yazısı bulunamadı.');
  return result.data?.post ?? result.data ?? result;
}

export async function createPost(payload) {
  const response = await fetch(`${API_BASE_URL}/posts`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Blog yazısı eklenemedi.');
  return result.data?.post ?? result.data ?? result;
}

export async function deletePost(postId) {
  const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });

  return parseApiResponse(response, 'Blog yazısı silinemedi.');
}

export async function getPages() {
  const response = await fetch(`${API_BASE_URL}/pages`, {
    headers: { Accept: 'application/json' },
  });

  const result = await parseApiResponse(response, 'Sayfalar yüklenemedi.');
  return extractList(result.data);
}

export async function getPageBySlug(slug) {
  const response = await fetch(`${API_BASE_URL}/pages/${slug}`, {
    headers: { Accept: 'application/json' },
  });

  const result = await parseApiResponse(response, 'Sayfa bulunamadı.');
  return result.data?.page ?? result.data ?? result;
}

export async function updateProduct(productId, payload) {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: 'PUT',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const result = await parseApiResponse(response, 'Ürün güncellenemedi.');
  return result.data?.product ?? result.data ?? result;
}