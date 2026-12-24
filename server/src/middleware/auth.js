import { verifyToken } from "../lib/auth.js";

export function optionalAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    req.user = null;
    return next();
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, handle: payload.handle };
  } catch {
    req.user = null;
  }

  next();
}

export function requireAuth(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: "Kamu harus masuk dulu" });
    }
    next();
  });
}

export function requireOwner(getOwnerId) {
  return async (req, res, next) => {
    try {
      const ownerId = await getOwnerId(req);

      if (!ownerId) {
        return res.status(404).json({ error: "Data tidak ditemukan" });
      }

      if (ownerId !== req.user.id) {
        return res
          .status(403)
          .json({ error: "Kamu tidak punya akses ke sini" });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
