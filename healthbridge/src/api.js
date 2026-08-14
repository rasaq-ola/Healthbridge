// ─── Shared API utility ───────────────────────────────────────────
// Handles token refresh automatically when access token expires

export function getToken()  { return localStorage.getItem("accessToken") || ""; }
export function getUser()   {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
}
export function saveUser(u) { localStorage.setItem("user", JSON.stringify(u)); }

export function logout() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  window.location.href = "/";
}

// Try to get a new access token using the refresh cookie
async function refreshAccessToken() {
  try {
    const res  = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = await res.json();
    localStorage.setItem("accessToken", data.accessToken);
    if (data.user) saveUser(data.user);
    return data.accessToken;
  } catch {
    return null;
  }
}

// Main fetch wrapper — retries once after refreshing the token
export async function apiFetch(path, options = {}) {
  const doRequest = (token) =>
    fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
      credentials: "include",
    });

  let res  = await doRequest(getToken());
  let data = await res.json();

  // If token expired, try to refresh once and retry
  if (res.status === 401 && data.code === "TOKEN_EXPIRED") {
    const newToken = await refreshAccessToken();
    if (!newToken) { logout(); return; }
    res  = await doRequest(newToken);
    data = await res.json();
  }

  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}