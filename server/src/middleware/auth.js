import { verifyToken } from "../lib/auth.js";

/**
 * optionalAuth — membaca token kalau ada, tapi tidak menolak.
 * Dipakai di endpoint publik yang tampilannya berbeda saat login.
 */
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

/**
 * requireAuth — wajib login. Menolak dengan 401 kalau tidak ada identitas.
 */
export function requireAuth(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: "Kamu harus masuk dulu" });
    }
    next();
  });
}

/**
 * requireOwner — otorisasi per-baris.
 *
 * Menerima fungsi `getOwnerId(req)` yang mencari pemilik data, lalu
 * membandingkannya dengan user yang login. Dipakai setelah requireAuth.
 *
 * Keputusan: data yang tidak ada dibalas 404, bukan 403 — supaya penebak
 * ID tidak bisa membedakan "tidak ada" dari "ada tapi bukan milikmu".
 */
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
