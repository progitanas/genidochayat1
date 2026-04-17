/**
 * GeniDoc Babies - Shared UI & Auth Logic
 */

window.GENIDOC_LOGIN_PATH = "/frontend/src/public/auth/login.html";

window.redirectToLogin = () => {
  window.location.href = window.GENIDOC_LOGIN_PATH;
};

window.escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

window.formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

window.formatDateTime = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

window.computeAgeLabel = (birthDate) => {
  if (!birthDate) return "Âge indisponible";

  const bornAt = new Date(birthDate);
  const now = new Date();
  const totalMonths =
    (now.getFullYear() - bornAt.getFullYear()) * 12 +
    (now.getMonth() - bornAt.getMonth()) -
    (now.getDate() < bornAt.getDate() ? 1 : 0);

  if (Number.isNaN(totalMonths)) return "Âge indisponible";
  if (totalMonths < 24) return `${Math.max(totalMonths, 0)} mois`;

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  return months ? `${years} ans ${months} mois` : `${years} ans`;
};

window.getCurrentUser = () => {
  try {
    const rawUser = localStorage.getItem("user");
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
};

window.requireAuthenticatedShell = () => {
  const token = localStorage.getItem("token");
  const user = window.getCurrentUser();

  if (!token || !user) {
    window.redirectToLogin();
    return null;
  }

  return { token, user };
};

document.addEventListener("DOMContentLoaded", () => {
  const authContext = window.requireAuthenticatedShell();
  if (!authContext) return;

  const updateUI = (user) => {
    const nameTargets = [
      document.getElementById("ped_nom_value"),
      document.getElementById("admin_nom_value"),
      document.getElementById("tuteur_nom_value"),
    ].filter(Boolean);

    nameTargets.forEach((target) => {
      target.textContent =
        (user.role === "PEDIATRE" ? "Dr. " : "") +
        `${user.nom || ""} ${user.prenom || ""}`.trim();
    });
  };

  updateUI(authContext.user);

  if (window.genidocApi && window.genidocApi.getMe) {
    window.genidocApi
      .getMe()
      .then((data) => {
        if (data && data.user) {
          localStorage.setItem("user", JSON.stringify(data.user));
          updateUI(data.user);
        }
      })
      .catch((err) => console.error("Could not refresh user info", err));
  }

  document.querySelectorAll('a[href*="login.html"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.redirectToLogin();
    });
  });
});
