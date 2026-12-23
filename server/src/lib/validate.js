import { ZodError } from "zod";

export function parse(schema, data) {
  try {
    return { ok: true, data: schema.parse(data) };
  } catch (error) {
    if (error instanceof ZodError) {
      const errors = {};
      for (const issue of error.issues) {
        const field = issue.path.join(".") || "_";
        if (!errors[field]) errors[field] = issue.message;
      }
      return { ok: false, errors };
    }
    throw error;
  }
}
