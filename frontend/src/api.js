const API_BASE = "/api";
const SELLER_TOKEN_KEY = "pathroze_seller_token";

export function getSellerToken() {
  try {
    return localStorage.getItem(SELLER_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setSellerToken(token) {
  try {
    if (token) {
      localStorage.setItem(SELLER_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(SELLER_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(path, options = {}, { auth = false } = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (auth) {
    const token = getSellerToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const detail = data?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail) && detail[0]?.msg
          ? detail[0].msg
          : `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export function formatPrice(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function fetchFilters() {
  return request("/filters");
}

export function fetchShirts(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "All") {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return request(`/shirts${qs ? `?${qs}` : ""}`);
}

export function fetchShirtBySlug(slug) {
  return request(`/shirts/${encodeURIComponent(slug)}`);
}

export function placeOrder(payload) {
  return request("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function lookupOrder(orderNumber) {
  return request(`/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}`);
}

export function subscribeNewsletter(email) {
  return request("/newsletter", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

// Seller Auth APIs
export async function sellerLogin(sellerId, password) {
  const data = await request("/seller/login", {
    method: "POST",
    body: JSON.stringify({ seller_id: sellerId, password }),
  });
  setSellerToken(data.token);
  return data;
}

export function fetchSellerMe() {
  return request("/seller/me", {}, { auth: true });
}

export async function sellerLogout() {
  try {
    await request("/seller/logout", { method: "POST" }, { auth: true });
  } finally {
    setSellerToken("");
  }
}

export function sellerChangePassword(currentPassword, newPassword) {
  return request(
    "/seller/change-password",
    {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    },
    { auth: true }
  );
}

// Protected Seller Admin APIs
export async function uploadShirtImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  const token = getSellerToken();
  const response = await fetch(`${API_BASE}/admin/upload-image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const err = new Error(data?.detail || `Image upload failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
}

export function fetchAdminOverview() {
  return request("/admin/overview", {}, { auth: true });
}

export function adminCreateShirt(payload) {
  return request(
    "/admin/shirts",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { auth: true }
  );
}

export function adminUpdateShirt(shirtId, payload) {
  return request(
    `/admin/shirts/${shirtId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    { auth: true }
  );
}

export function adminDeleteShirt(shirtId) {
  return request(`/admin/shirts/${shirtId}`, { method: "DELETE" }, { auth: true });
}

export function adminUpdateOrderStatus(orderNumber, status) {
  return request(
    `/admin/orders/${encodeURIComponent(orderNumber)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
    { auth: true }
  );
}
