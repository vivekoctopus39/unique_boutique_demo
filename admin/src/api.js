export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** fetch wrapper for the admin API. Throws ApiError with the server's message. */
export async function api(path, { method = "GET", body, form } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : form,
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && !path.startsWith("/auth/login")) {
    window.dispatchEvent(new Event("admin:unauthorized"));
  }
  if (!response.ok) throw new ApiError(data.error || `Request failed (${response.status})`, response.status);
  return data;
}

export function uploadImage(file) {
  const form = new FormData();
  form.append("image", file);
  return api("/uploads", { method: "POST", form });
}

export function uploadVideo(file) {
  const form = new FormData();
  form.append("video", file);
  return api("/uploads/video", { method: "POST", form });
}

export const qs = (params) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};
