import { z } from "zod";

const genre = z.string().trim().min(1, "Pilih genre").max(60);

const tags = z
  .array(z.string().trim().min(1).max(40))
  .max(12, "Maksimal 12 tag")
  .default([]);

export const storyCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul minimal 3 karakter")
    .max(90, "Judul maksimal 90 karakter"),
  genre,
  synopsis: z
    .string()
    .trim()
    .min(30, "Sinopsis minimal 30 karakter")
    .max(400, "Sinopsis maksimal 400 karakter"),
  universeId: z.string().uuid().nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
  tags,
  tone: z.string().trim().max(20).optional(),
});

export const storyUpdateSchema = storyCreateSchema.partial().extend({
  featured: z.boolean().optional(),
});

export const chapterCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul bab wajib diisi")
    .max(120, "Judul bab maksimal 120 karakter"),
  content: z.string().default(""),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const chapterUpdateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  content: z.string().optional(),
  status: z.enum(["draft", "published"]).optional(),
  chapterNumber: z.number().int().min(1).max(999).optional(),
});

export const universeCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama universe minimal 3 karakter")
    .max(60, "Nama universe maksimal 60 karakter"),
  genre,
  description: z
    .string()
    .trim()
    .min(20, "Deskripsi minimal 20 karakter")
    .max(500, "Deskripsi maksimal 500 karakter"),
  visibility: z.enum(["private", "public"]).default("private"),
  tone: z.string().trim().max(20).optional(),
});

export const universeUpdateSchema = universeCreateSchema.partial();

export const loreCreateSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(120),
  category: z.enum([
    "Character",
    "Location",
    "Faction",
    "Artifact",
    "Mythology",
    "Event",
  ]),
  canon: z.enum(["canon", "legend", "draft"]).default("draft"),
  summary: z.string().trim().max(300).default(""),
  content: z.string().default(""),
  tags,
});

export const loreUpdateSchema = loreCreateSchema.partial();

export const eventCreateSchema = z.object({
  era: z.string().trim().min(1, "Era wajib diisi").max(80),
  dateLabel: z.string().trim().min(1, "Tanggal wajib diisi").max(40),
  title: z.string().trim().min(1, "Judul wajib diisi").max(120),
  description: z.string().trim().max(1000).default(""),
  canon: z.enum(["canon", "legend", "draft"]).default("canon"),
  sortKey: z.number().int().default(0),
});

export const eventUpdateSchema = eventCreateSchema.partial();
