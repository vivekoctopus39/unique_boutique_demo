/** Small helpers shared by the route modules. */

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (message) => new HttpError(400, message);
export const notFound = (message = "Not found.") => new HttpError(404, message);

export function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key) out[key] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

export function pageParams(searchParams, defaultSize = 20) {
  const page = Math.max(1, Number.parseInt(searchParams.get("page"), 10) || 1);
  const size = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("size"), 10) || defaultSize));
  return { page, size, offset: (page - 1) * size };
}

/** Escapes LIKE wildcards in user search text. */
export function likePattern(value) {
  return `%${String(value).trim().replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

export function str(value, max = 200) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
}
