// src/auth/auth.constants.ts
// Nilai dibaca dari environment variable. Fallback hanya untuk kemudahan
// menjalankan di lokal; di PRODUKSI, JWT_SECRET WAJIB berupa string acak panjang.
export const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-ganti-di-produksi';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1d';
