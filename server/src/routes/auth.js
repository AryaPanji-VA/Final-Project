import { Router } from "express";

import { query } from "../db.js";
import { hashPassword, signToken, verifyPassword } from "../lib/auth.js";
import { parse } from "../lib/validate.js";
import { loginSchema, registerSchema } from "../schemas/auth.js";

const router = Router();

const PUBLIC_COLUMNS = `
  id, email, name, handle, bio, location,
  created_at AS "createdAt", updated_at AS "updatedAt"
`;

function makeHandle(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

async function uniqueHandle(base) {
  let handle = base || "keeper";
  let attempt = 0;

  while (attempt < 20) {
    const { rows } = await query("SELECT 1 FROM users WHERE handle = $1", [
      handle,
    ]);

    if (rows.length === 0) return handle;

    attempt += 1;
    handle = `${base}-${attempt}`;
  }

  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

router.post("/register", async (req, res) => {
  const result = parse(registerSchema, req.body);

  if (!result.ok) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: result.errors });
  }

  const { name, email, password } = result.data;

  try {
    const existing = await query("SELECT 1 FROM users WHERE email = $1", [
      email,
    ]);

    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: "Email sudah terdaftar",
        fields: { email: "Email ini sudah dipakai" },
      });
    }

    const passwordHash = await hashPassword(password);
    const handle = await uniqueHandle(makeHandle(name));

    const { rows } = await query(
      `INSERT INTO users (email, password_hash, name, handle) VALUES($1, $2, $3, $4)
      RETURNING ${PUBLIC_COLUMNS}`,
      [email, passwordHash, name, handle],
    );

    const user = rows[0];

    return res.status(201).json({ token: signToken(user), user });
  } catch (error) {
    console.error("REGISTER ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mendaftarkan akun" });
  }
});

router.post("/login", async (req, res) => {
  const result = parse(loginSchema, req.body);

  if (!result.ok) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: result.errors });
  }

  const { email, password } = result.data;

  try {
    const { rows } = await query(
      `SELECT ${PUBLIC_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
      [email],
    );

    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: "Email atau password salah" });
    }

    const valid = await verifyPassword(password, user.passwordHash);

    if (!valid) {
      return res.status(401).json({ error: "Email atau password salah" });
    }

    delete user.passwordHash;

    return res.json({ token: signToken(user), user });
  } catch (error) {
    console.error("LOGIN ERROR:", error.message);
    return res.status(500).json({ error: "Gagal masuk" });
  }
});

export default router;
