const DEPLOYED_BACKEND_API_URL = "https://backend-gamma-nine-86.vercel.app";

export const PATHS = {
  landing: "/frontend",
  login: "/frontend/login",
  signup: "/frontend/signup",
  forgot: "/frontend/forgot-password",
  reset: "/frontend/reset-password",
  scan: "/frontend/scan",
  pediatreDashboard: "/frontend/pediatre",
  pediatrePatients: "/frontend/pediatre/patients",
  pediatreRecord: "/frontend/pediatre/patient-record",
  adminDashboard: "/frontend/admin",
  tuteurDashboard: "/frontend/tuteur",
  adminOnboarding: "/frontend/onboarding/admin/organisation",
  pediatreOnboarding: "/frontend/onboarding/pediatre/profil",
  tuteurOnboarding: "/frontend/onboarding/tuteur/profil",
};

export function resolveApiBase() {
  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return "http://localhost:5000";
  }

  if (window.location.hostname.includes("genidochayat.ma") || window.location.hostname.includes("genidoc.ma")) {
    return DEPLOYED_BACKEND_API_URL;
  }

  return DEPLOYED_BACKEND_API_URL;
}

export const API_BASE = resolveApiBase();

export function loadSession() {
  try {
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    const rawMembership = localStorage.getItem("membership");
    const rawOnboarding = localStorage.getItem("onboarding");
    return {
      token,
      user: rawUser ? JSON.parse(rawUser) : null,
      membership: rawMembership ? JSON.parse(rawMembership) : null,
      onboarding: rawOnboarding ? JSON.parse(rawOnboarding) : null,
    };
  } catch {
    return { token: null, user: null, membership: null, onboarding: null };
  }
}

export function saveSession(payload) {
  if (payload.token) localStorage.setItem("token", payload.token);
  if (payload.user) localStorage.setItem("user", JSON.stringify(payload.user));
  if (payload.membership) localStorage.setItem("membership", JSON.stringify(payload.membership));
  if (payload.onboarding) localStorage.setItem("onboarding", JSON.stringify(payload.onboarding));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("membership");
  localStorage.removeItem("onboarding");
  localStorage.removeItem("org_code");
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : { message: await response.text() };

  if (response.status === 401) {
    clearSession();
  }

  if (!response.ok) {
    throw new Error(data.message || "Erreur serveur");
  }

  return data;
}

export const api = {
  auth: {
    login: (email, password) =>
      request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          genidoc_email: email,
          genidoc_password: password,
        }),
      }),
    signup: (payload) =>
      request("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    me: () => request("/api/auth/profile"),
  },
  admin: {
    step1: (payload) =>
      request("/api/admin/onboarding/step1", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    step2: (formData) =>
      request("/api/admin/onboarding/step2", {
        method: "POST",
        body: formData,
      }),
    step3: () =>
      request("/api/admin/onboarding/step3", {
        method: "POST",
      }),
    stats: () => request("/api/admin/dashboard/stats"),
    pending: () => request("/api/admin/pediatres/pending"),
    pediatres: () => request("/api/admin/pediatres"),
    invitations: () => request("/api/admin/invitations"),
    invite: (payload) =>
      request("/api/admin/invitations/send", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updatePediatreStatus: (pediatre_id, status) =>
      request("/api/admin/pediatres/update-status", {
        method: "POST",
        body: JSON.stringify({ pediatre_id, status }),
      }),
  },
  pediatre: {
    step1: (payload) =>
      request("/api/pediatre/onboarding/step1", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    step2: (formData) =>
      request("/api/pediatre/onboarding/step2", {
        method: "POST",
        body: formData,
      }),
    step3: () =>
      request("/api/pediatre/onboarding/step3", {
        method: "POST",
      }),
    patients: () => request("/api/pediatre/patients"),
    patientDetails: (id) => request(`/api/pediatre/patients/${id}`),
    growth: (id) => request(`/api/pediatre/patients/${id}/growth`),
    schedule: (id) => request(`/api/pediatre/patients/${id}/schedule`),
    vaccins: () => request("/api/pediatre/catalog/vaccins"),
    addVital: (payload) =>
      request("/api/pediatre/patients/vitals", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    addConsultation: (payload) =>
      request("/api/pediatre/patients/consultations", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    addVaccination: (payload) =>
      request("/api/pediatre/patients/vaccinations", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
  tuteur: {
    step1: (payload) =>
      request("/api/tuteur/onboarding/step1", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    step2: (formData) =>
      request("/api/tuteur/onboarding/step2", {
        method: "POST",
        body: formData,
      }),
    step3: () =>
      request("/api/tuteur/onboarding/step3", {
        method: "POST",
      }),
    enfants: () => request("/api/tuteur/enfants"),
    carnet: (id) => request(`/api/tuteur/enfants/${id}/carnet`),
    notifications: () => request("/api/tuteur/notifications"),
    urgence: (payload) =>
      request("/api/tuteur/urgences", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
  cards: {
    active: (patientId) => request(`/api/cards/patient/${patientId}/active`),
    attach: (payload) =>
      request("/api/cards/attach", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    scan: (token, context) =>
      request("/api/cards/scan", {
        method: "POST",
        body: JSON.stringify({ token, context }),
      }),
    revoke: (cardUid) =>
      request(`/api/cards/${cardUid}`, {
        method: "DELETE",
      }),
  },
};

export function formatDate(value) {
  if (!value) return "Non renseigné";
  return new Date(value).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "Non renseigné";
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function computeAgeLabel(birthDate) {
  if (!birthDate) return "Age indisponible";
  const bornAt = new Date(birthDate);
  const now = new Date();
  const totalMonths =
    (now.getFullYear() - bornAt.getFullYear()) * 12 +
    (now.getMonth() - bornAt.getMonth()) -
    (now.getDate() < bornAt.getDate() ? 1 : 0);

  if (Number.isNaN(totalMonths)) return "Age indisponible";
  if (totalMonths < 24) return `${Math.max(totalMonths, 0)} mois`;
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  return months ? `${years} ans ${months} mois` : `${years} ans`;
}

export function resolveInitialRoute(user, onboarding) {
  if (!user) return PATHS.login;

  if (!onboarding?.is_completed) {
    if (user.role === "ADMIN") return PATHS.adminOnboarding;
    if (user.role === "PEDIATRE") return PATHS.pediatreOnboarding;
    return PATHS.tuteurOnboarding;
  }

  if (user.role === "ADMIN") return PATHS.adminDashboard;
  if (user.role === "PEDIATRE") return PATHS.pediatreDashboard;
  return PATHS.tuteurDashboard;
}
