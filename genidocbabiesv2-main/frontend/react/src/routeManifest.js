export const ROUTE_MANIFEST = {
  "/src/public/index.html": { family: "landing", page: "index.html" },
  "/src/public/scan.html": { family: "scan", page: "scan.html" },

  "/src/public/auth/login.html": { family: "auth", page: "login" },
  "/src/public/auth/signup.html": { family: "auth", page: "signup" },
  "/src/public/auth/forgot-password.html": { family: "auth", page: "forgot" },
  "/src/public/auth/reset-password.html": { family: "auth", page: "reset" },

  "/src/public/dashboard/admin/index.html": { family: "admin", page: "index.html" },
  "/src/public/dashboard/admin/medecins.html": { family: "admin", page: "medecins.html" },
  "/src/public/dashboard/admin/organisation.html": { family: "admin", page: "organisation.html" },
  "/src/public/dashboard/admin/pediatres-validation.html": { family: "admin", page: "pediatres-validation.html" },
  "/src/public/dashboard/admin/rapports.html": { family: "admin", page: "rapports.html" },
  "/src/public/dashboard/admin/settings.html": { family: "admin", page: "settings.html" },

  "/src/public/dashboard/pediatre/index.html": { family: "pediatre", page: "index.html" },
  "/src/public/dashboard/pediatre/patients.html": { family: "pediatre", page: "patients.html" },
  "/src/public/dashboard/pediatre/patient_record.html": { family: "pediatre", page: "patient_record.html" },
  "/src/public/dashboard/pediatre/dossiers.html": { family: "pediatre", page: "dossiers.html" },
  "/src/public/dashboard/pediatre/profil.html": { family: "pediatre", page: "profil.html" },
  "/src/public/dashboard/pediatre/rendezvous.html": { family: "pediatre", page: "rendezvous.html" },
  "/src/public/dashboard/pediatre/settings.html": { family: "pediatre", page: "settings.html" },

  "/src/public/dashboard/tuteur/index.html": { family: "tuteur", page: "index.html" },
  "/src/public/dashboard/tuteur/enfants.html": { family: "tuteur", page: "enfants.html" },
  "/src/public/dashboard/tuteur/carnet-upload.html": { family: "tuteur", page: "carnet-upload.html" },
  "/src/public/dashboard/tuteur/profil.html": { family: "tuteur", page: "profil.html" },
  "/src/public/dashboard/tuteur/rendezvous.html": { family: "tuteur", page: "rendezvous.html" },
  "/src/public/dashboard/tuteur/settings.html": { family: "tuteur", page: "settings.html" },

  "/src/public/onboarding/admin/index.html": { family: "adminOnboarding", page: "index.html" },
  "/src/public/onboarding/admin/medecins.html": { family: "adminOnboarding", page: "medecins.html" },
  "/src/public/onboarding/admin/organisation.html": { family: "adminOnboarding", page: "organisation.html" },
  "/src/public/onboarding/admin/pediatres-detail.html": { family: "adminOnboarding", page: "pediatres-detail.html" },
  "/src/public/onboarding/admin/pediatres-validation.html": { family: "adminOnboarding", page: "pediatres-validation.html" },
  "/src/public/onboarding/admin/rapports.html": { family: "adminOnboarding", page: "rapports.html" },
  "/src/public/onboarding/admin/settings.html": { family: "adminOnboarding", page: "settings.html" },
  "/src/public/onboarding/admin/step1-organisation.html": { family: "adminOnboarding", page: "step1-organisation.html" },
  "/src/public/onboarding/admin/step2-documents-regles.html": { family: "adminOnboarding", page: "step2-documents-regles.html" },
  "/src/public/onboarding/admin/step3-gestion-medecins.html": { family: "adminOnboarding", page: "step3-gestion-medecins.html" },

  "/src/public/onboarding/pediatre/step1-profil.html": { family: "pediatreOnboarding", page: "step1-profil.html" },
  "/src/public/onboarding/pediatre/step2-documents.html": { family: "pediatreOnboarding", page: "step2-documents.html" },
  "/src/public/onboarding/pediatre/step3-status.html": { family: "pediatreOnboarding", page: "step3-status.html" },

  "/src/public/onboarding/tuteur/index.html": { family: "tuteurOnboarding", page: "index.html" },
  "/src/public/onboarding/tuteur/enfants.html": { family: "tuteurOnboarding", page: "enfants.html" },
  "/src/public/onboarding/tuteur/enfant-detail.html": { family: "tuteurOnboarding", page: "enfant-detail.html" },
  "/src/public/onboarding/tuteur/carnet-upload.html": { family: "tuteurOnboarding", page: "carnet-upload.html" },
  "/src/public/onboarding/tuteur/profil.html": { family: "tuteurOnboarding", page: "profil.html" },
  "/src/public/onboarding/tuteur/rendezvous.html": { family: "tuteurOnboarding", page: "rendezvous.html" },
  "/src/public/onboarding/tuteur/settings.html": { family: "tuteurOnboarding", page: "settings.html" },
  "/src/public/onboarding/tuteur/step1-profile.html": { family: "tuteurOnboarding", page: "step1-profile.html" },
  "/src/public/onboarding/tuteur/step2-profil.html": { family: "tuteurOnboarding", page: "step2-profil.html" },
  "/src/public/onboarding/tuteur/step3-profil.html": { family: "tuteurOnboarding", page: "step3-profil.html" },

  "/src/pages/index.html": { family: "landing", page: "index.html" },
  "/src/pages/landingpage.html": { family: "landing", page: "landingpage.html" },
  "/src/pages/patients.html": { family: "legacy", page: "patients.html" },
  "/src/pages/parametresgenidoc.html": { family: "legacy", page: "parametresgenidoc.html" },
  "/src/pages/notificationsgenidoc.html": { family: "legacy", page: "notificationsgenidoc.html" },
  "/src/pages/aidegenidoc.html": { family: "legacy", page: "aidegenidoc.html" },
};

export function resolveManifestRoute(pathname) {
  const path = pathname.replace(/^\/frontend/, "") || "/";
  return ROUTE_MANIFEST[path] || null;
}

export function buildCleanPath(route) {
  if (!route) return "/frontend";

  if (route.family === "landing") return "/frontend";
  if (route.family === "scan") return "/frontend/scan";

  if (route.family === "auth") {
    const authMap = {
      login: "/frontend/login",
      signup: "/frontend/signup",
      forgot: "/frontend/forgot-password",
      reset: "/frontend/reset-password",
    };
    return authMap[route.page] || "/frontend/login";
  }

  if (route.family === "admin") {
    const pageMap = {
      "index.html": "/frontend/admin",
      "medecins.html": "/frontend/admin/medecins",
      "organisation.html": "/frontend/admin/organisation",
      "pediatres-validation.html": "/frontend/admin/validations",
      "rapports.html": "/frontend/admin/rapports",
      "settings.html": "/frontend/admin/settings",
      "pediatres-detail.html": "/frontend/admin/pediatres-detail",
    };
    return pageMap[route.page] || "/frontend/admin";
  }

  if (route.family === "pediatre") {
    const pageMap = {
      "index.html": "/frontend/pediatre",
      "patients.html": "/frontend/pediatre/patients",
      "patient_record.html": "/frontend/pediatre/patient-record",
      "dossiers.html": "/frontend/pediatre/dossiers",
      "profil.html": "/frontend/pediatre/profil",
      "rendezvous.html": "/frontend/pediatre/rendezvous",
      "settings.html": "/frontend/pediatre/settings",
    };
    return pageMap[route.page] || "/frontend/pediatre";
  }

  if (route.family === "tuteur") {
    const pageMap = {
      "index.html": "/frontend/tuteur",
      "enfants.html": "/frontend/tuteur/enfants",
      "carnet-upload.html": "/frontend/tuteur/carnet",
      "profil.html": "/frontend/tuteur/profil",
      "rendezvous.html": "/frontend/tuteur/rendezvous",
      "settings.html": "/frontend/tuteur/settings",
      "enfant-detail.html": "/frontend/tuteur/enfant-detail",
    };
    return pageMap[route.page] || "/frontend/tuteur";
  }

  if (route.family === "adminOnboarding") {
    const pageMap = {
      "index.html": "/frontend/onboarding/admin",
      "medecins.html": "/frontend/onboarding/admin/medecins",
      "organisation.html": "/frontend/onboarding/admin/organisation",
      "pediatres-detail.html": "/frontend/onboarding/admin/pediatres-detail",
      "pediatres-validation.html": "/frontend/onboarding/admin/validations",
      "rapports.html": "/frontend/onboarding/admin/rapports",
      "settings.html": "/frontend/onboarding/admin/settings",
      "step1-organisation.html": "/frontend/onboarding/admin/organisation",
      "step2-documents-regles.html": "/frontend/onboarding/admin/documents",
      "step3-gestion-medecins.html": "/frontend/onboarding/admin/gestion-medecins",
    };
    return pageMap[route.page] || "/frontend/onboarding/admin";
  }

  if (route.family === "pediatreOnboarding") {
    const pageMap = {
      "step1-profil.html": "/frontend/onboarding/pediatre/profil",
      "step2-documents.html": "/frontend/onboarding/pediatre/documents",
      "step3-status.html": "/frontend/onboarding/pediatre/status",
    };
    return pageMap[route.page] || "/frontend/onboarding/pediatre/profil";
  }

  if (route.family === "tuteurOnboarding") {
    const pageMap = {
      "index.html": "/frontend/onboarding/tuteur",
      "enfants.html": "/frontend/onboarding/tuteur/enfants",
      "enfant-detail.html": "/frontend/onboarding/tuteur/enfant-detail",
      "carnet-upload.html": "/frontend/onboarding/tuteur/carnet",
      "profil.html": "/frontend/onboarding/tuteur/profil",
      "rendezvous.html": "/frontend/onboarding/tuteur/rendezvous",
      "settings.html": "/frontend/onboarding/tuteur/settings",
      "step1-profile.html": "/frontend/onboarding/tuteur/profil",
      "step2-profil.html": "/frontend/onboarding/tuteur/carnet",
      "step3-profil.html": "/frontend/onboarding/tuteur/confirmation",
    };
    return pageMap[route.page] || "/frontend/onboarding/tuteur/profil";
  }

  if (route.family === "legacy") {
    const pageMap = {
      "patients.html": "/frontend/pediatre/patients",
      "parametresgenidoc.html": "/frontend/tuteur/settings",
      "notificationsgenidoc.html": "/frontend/tuteur",
      "aidegenidoc.html": "/frontend/admin/settings",
      "landingpage.html": "/frontend",
      "index.html": "/frontend",
    };
    return pageMap[route.page] || "/frontend";
  }

  return "/frontend";
}
