export const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/app';
export const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret';
export const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
export const PORT = parseInt(process.env.PORT ?? '3000', 10);
export const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const TOKEN_TTL = '24h';
