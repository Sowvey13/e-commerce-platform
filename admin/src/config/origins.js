function normalizeOrigin(value, fallback) {
  const raw = String(value || fallback).trim();
  return raw.replace(/\/+$/, '');
}

export const API_ORIGIN = normalizeOrigin(
  import.meta.env.VITE_API_ORIGIN,
  'http://localhost:8080'
);

export const STOREFRONT_ORIGIN = normalizeOrigin(
  import.meta.env.VITE_STOREFRONT_ORIGIN,
  'http://localhost:5175'
);