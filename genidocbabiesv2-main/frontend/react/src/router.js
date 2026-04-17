import { useEffect, useState } from "react";
import { resolveManifestRoute } from "./routeManifest.js";

export function navigate(path) {
  const target = path.startsWith("/frontend") ? path : `/frontend${path}`;
  if (`${window.location.pathname}${window.location.search}` === target) return;
  window.history.pushState({}, "", target);
  window.dispatchEvent(new Event("genidoc:navigate"));
}

export function replacePath(path) {
  const target = path.startsWith("/frontend") ? path : `/frontend${path}`;
  if (`${window.location.pathname}${window.location.search}` === target) return;
  window.history.replaceState({}, "", target);
  window.dispatchEvent(new Event("genidoc:navigate"));
}

export function usePathname() {
  const [location, setLocation] = useState({
    pathname: window.location.pathname,
    search: window.location.search,
  });

  useEffect(() => {
    const sync = () =>
      setLocation({
        pathname: window.location.pathname,
        search: window.location.search,
      });

    window.addEventListener("popstate", sync);
    window.addEventListener("genidoc:navigate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("genidoc:navigate", sync);
    };
  }, []);

  return location;
}

export function resolveView(pathname) {
  const exactRoute = resolveManifestRoute(pathname);
  if (exactRoute) return exactRoute;

  const path = pathname.replace(/^\/frontend/, "") || "/";
  const page = path.split("/").pop() || "";

  if (path === "/" || path === "" || path === "/index.html") {
    return { family: "landing" };
  }
  if (path === "/login") return { family: "auth", page: "login" };
  if (path === "/signup") return { family: "auth", page: "signup" };
  if (path === "/forgot-password") return { family: "auth", page: "forgot" };
  if (path === "/reset-password") return { family: "auth", page: "reset" };
  if (path === "/scan") return { family: "scan", page: "scan.html" };
  if (path === "/admin") return { family: "admin", page: "index.html" };
  if (path.startsWith("/admin/")) return { family: "admin", page: `${path.split("/").pop()}.html` };
  if (path === "/pediatre") return { family: "pediatre", page: "index.html" };
  if (path.startsWith("/pediatre/")) {
    const slug = path.split("/").pop();
    const pageMap = {
      patients: "patients.html",
      "patient-record": "patient_record.html",
      dossiers: "dossiers.html",
      profil: "profil.html",
      rendezvous: "rendezvous.html",
      settings: "settings.html",
    };
    return { family: "pediatre", page: pageMap[slug] || "index.html" };
  }
  if (path === "/tuteur") return { family: "tuteur", page: "index.html" };
  if (path.startsWith("/tuteur/")) {
    const slug = path.split("/").pop();
    const pageMap = {
      enfants: "enfants.html",
      carnet: "carnet-upload.html",
      profil: "profil.html",
      rendezvous: "rendezvous.html",
      settings: "settings.html",
      "enfant-detail": "enfant-detail.html",
    };
    return { family: "tuteur", page: pageMap[slug] || "index.html" };
  }
  if (path.startsWith("/onboarding/admin")) {
    const slug = path.split("/").pop();
    const pageMap = {
      admin: "index.html",
      organisation: "step1-organisation.html",
      documents: "step2-documents-regles.html",
      "gestion-medecins": "step3-gestion-medecins.html",
      medecins: "medecins.html",
      validations: "pediatres-validation.html",
      "pediatres-detail": "pediatres-detail.html",
      rapports: "rapports.html",
      settings: "settings.html",
    };
    return { family: "adminOnboarding", page: pageMap[slug] || "index.html" };
  }
  if (path.startsWith("/onboarding/pediatre")) {
    const slug = path.split("/").pop();
    const pageMap = {
      profil: "step1-profil.html",
      documents: "step2-documents.html",
      status: "step3-status.html",
    };
    return { family: "pediatreOnboarding", page: pageMap[slug] || "step1-profil.html" };
  }
  if (path.startsWith("/onboarding/tuteur")) {
    const slug = path.split("/").pop();
    const pageMap = {
      tuteur: "index.html",
      profil: "step1-profile.html",
      carnet: "step2-profil.html",
      confirmation: "step3-profil.html",
      enfants: "enfants.html",
      "enfant-detail": "enfant-detail.html",
      rendezvous: "rendezvous.html",
      settings: "settings.html",
    };
    return { family: "tuteurOnboarding", page: pageMap[slug] || "step1-profile.html" };
  }
  if (path.includes("/dashboard/pediatre/")) return { family: "pediatre", page };
  if (path.includes("/dashboard/admin/")) return { family: "admin", page };
  if (path.includes("/dashboard/tuteur/")) return { family: "tuteur", page };
  if (path.includes("/onboarding/admin/")) return { family: "adminOnboarding", page };
  if (path.includes("/onboarding/pediatre/")) return { family: "pediatreOnboarding", page };
  if (path.includes("/onboarding/tuteur/")) return { family: "tuteurOnboarding", page };
  if (path.includes("/src/pages/")) return { family: "legacy", page };
  return { family: "landing" };
}
