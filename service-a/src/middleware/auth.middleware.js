export function requireAuth(req, res, next) {
  next();
}

export const authMiddleware = requireAuth;
export default requireAuth;