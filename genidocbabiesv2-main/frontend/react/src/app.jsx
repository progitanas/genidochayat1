import React, { useDeferredValue, useEffect, useState } from "react";
import {
  PATHS,
  api,
  clearSession,
  computeAgeLabel,
  formatDate,
  formatDateTime,
  loadSession,
  resolveInitialRoute,
  saveSession,
} from "./api.js";
import { buildCleanPath, resolveManifestRoute } from "./routeManifest.js";

function navigate(path) {
  const target = path.startsWith("/frontend") ? path : `/frontend${path}`;
  if (`${window.location.pathname}${window.location.search}` === target) return;
  window.history.pushState({}, "", target);
  window.dispatchEvent(new Event("genidoc:navigate"));
}

function replacePath(path) {
  const target = path.startsWith("/frontend") ? path : `/frontend${path}`;
  if (`${window.location.pathname}${window.location.search}` === target) return;
  window.history.replaceState({}, "", target);
  window.dispatchEvent(new Event("genidoc:navigate"));
}

function usePathname() {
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

function useRemote(loader, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });

  useEffect(() => {
    let alive = true;
    setState((current) => ({ ...current, loading: true, error: "" }));
    loader()
      .then((data) => {
        if (alive) setState({ loading: false, data, error: "" });
      })
      .catch((error) => {
        if (alive) setState({ loading: false, data: null, error: error.message });
      });
    return () => {
      alive = false;
    };
  }, deps);

  return state;
}

function iconPath(name) {
  const paths = {
    dashboard: "M4 5h7v7H4zm9 0h7v7h-7zM4 14h7v7H4zm9 0h7v7h-7z",
    patients: "M12 13a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm6 8v-1a5 5 0 0 0-5-5H11a5 5 0 0 0-5 5v1M19 8h2m-1-1v2",
    consult: "M4 12h5l2 7 4-14 2 7h3",
    analytics: "m4 18 6-6 4 4 6-8",
    settings: "M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5Zm7.4-3.5a7.5 7.5 0 0 0-.1-1l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-1.7-1l-.3-2.6h-4l-.3 2.6a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a7.5 7.5 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7.6 7.6 0 0 0 1.7 1l.3 2.6h4l.3-2.6a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.5-2-1.5c.1-.3.1-.7.1-1Z",
    bell: "M15 17H5l2-2v-4a5 5 0 0 1 10 0v4l2 2h-4M10 20a2 2 0 0 0 4 0",
    help: "M9.1 9a3 3 0 1 1 5.8 1c-.4 1.1-1.7 1.7-2.4 2.2-.5.3-.9.7-.9 1.3v.5M12 18h.01",
    scan: "M5 8V5h3M16 5h3v3M19 16v3h-3M8 19H5v-3M9 9h6v6H9z",
    archive: "M4 7h16v4H4zm2 4h12v8H6z",
    calendar: "M7 4v4M17 4v4M4 10h16M5 6h14v14H5z",
    shield: "M12 3 5 6v6c0 4.6 3 8.5 7 9 4-1 7-4.4 7-9V6z",
    plus: "M12 5v14M5 12h14",
    search: "m21 21-4.4-4.4M10.8 18a7.2 7.2 0 1 1 0-14.4 7.2 7.2 0 0 1 0 14.4Z",
  };
  return paths[name] || paths.dashboard;
}

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPath(name)} />
    </svg>
  );
}

function Logo() {
  return (
    <div className="brand-lockup">
      <div className="brand-mark">
        <div className="brand-mark__tile">
          <Icon name="shield" />
        </div>
      </div>
      <div>
        <div className="brand-name">GeniDoc Hayat</div>
        <div className="brand-subname">Clinical Atelier</div>
      </div>
    </div>
  );
}

function resolveView(pathname) {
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

function sessionName(user) {
  if (!user) return "Invité";
  const prefix = user.role === "PEDIATRE" ? "Dr. " : "";
  return `${prefix}${user.prenom || ""} ${user.nom || ""}`.trim();
}

function RoleShell({ user, active, title, subtitle, stats = [], children, action, onLogout }) {
  const menuByRole = {
    PEDIATRE: [
      { label: "Tableau de bord", path: PATHS.pediatreDashboard, icon: "dashboard", key: "index.html" },
      { label: "Patients", path: PATHS.pediatrePatients, icon: "patients", key: "patients.html" },
      { label: "Consultations", path: "/frontend/src/public/dashboard/pediatre/rendezvous.html", icon: "consult", key: "rendezvous.html" },
      { label: "Analytique", path: "/frontend/src/public/dashboard/pediatre/dossiers.html", icon: "analytics", key: "dossiers.html" },
      { label: "Paramètres", path: "/frontend/src/public/dashboard/pediatre/settings.html", icon: "settings", key: "settings.html" },
    ],
    ADMIN: [
      { label: "Tableau de bord", path: PATHS.adminDashboard, icon: "dashboard", key: "index.html" },
      { label: "Organisation", path: "/frontend/src/public/dashboard/admin/organisation.html", icon: "archive", key: "organisation.html" },
      { label: "Médecins", path: "/frontend/src/public/dashboard/admin/medecins.html", icon: "patients", key: "medecins.html" },
      { label: "Validation", path: "/frontend/src/public/dashboard/admin/pediatres-validation.html", icon: "shield", key: "pediatres-validation.html" },
      { label: "Rapports", path: "/frontend/src/public/dashboard/admin/rapports.html", icon: "analytics", key: "rapports.html" },
      { label: "Paramètres", path: "/frontend/src/public/dashboard/admin/settings.html", icon: "settings", key: "settings.html" },
    ],
    TUTEUR: [
      { label: "Tableau de bord", path: PATHS.tuteurDashboard, icon: "dashboard", key: "index.html" },
      { label: "Enfants", path: "/frontend/src/public/dashboard/tuteur/enfants.html", icon: "patients", key: "enfants.html" },
      { label: "Rendez-vous", path: "/frontend/src/public/dashboard/tuteur/rendezvous.html", icon: "calendar", key: "rendezvous.html" },
      { label: "Carnet", path: "/frontend/src/public/dashboard/tuteur/carnet-upload.html", icon: "archive", key: "carnet-upload.html" },
      { label: "Profil", path: "/frontend/src/public/dashboard/tuteur/profil.html", icon: "help", key: "profil.html" },
      { label: "Paramètres", path: "/frontend/src/public/dashboard/tuteur/settings.html", icon: "settings", key: "settings.html" },
    ],
  };

  const items = menuByRole[user.role] || [];

  return (
    <div className="app-shell">
      <aside className="side-rail">
        <Logo />
        <div className="profile-badge">
          <div className="avatar-circle">{(user.prenom || "G")[0]}</div>
          <div>
            <div className="eyebrow">Session active</div>
            <strong>{sessionName(user)}</strong>
            <div className="muted-line">{user.email}</div>
          </div>
        </div>

        <nav className="side-nav">
          {items.map((item) => (
            <button
              key={item.path}
              className={`side-nav__item ${active === item.key ? "is-active" : ""}`}
              onClick={() => navigate(item.path)}
              type="button"
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button className="side-cta" onClick={() => navigate(user.role === "PEDIATRE" ? PATHS.pediatrePatients : user.role === "ADMIN" ? "/frontend/src/public/dashboard/admin/medecins.html" : "/frontend/src/public/dashboard/tuteur/enfants.html")} type="button">
          <Icon name="plus" />
          <span>{user.role === "PEDIATRE" ? "Nouveau patient" : user.role === "ADMIN" ? "Inviter un médecin" : "Ajouter un enfant"}</span>
        </button>

        <button className="side-logout" onClick={onLogout} type="button">
          Déconnexion
        </button>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="searchbar">
            <Icon name="search" />
            <input readOnly value="Rechercher un dossier..." />
          </div>

          <div className="topbar__tabs">
            <button type="button">Urgences</button>
            <button type="button" className="is-current">Planning</button>
            <button type="button">Archives</button>
          </div>

          <div className="topbar__actions">
            <button type="button" className="icon-button"><Icon name="bell" /></button>
            <button type="button" className="icon-button"><Icon name="help" /></button>
            {action ? (
              <button className="scan-button" type="button" onClick={action.onClick}>
                <Icon name="scan" />
                <span>{action.label}</span>
              </button>
            ) : null}
            <div className="avatar-mini">{(user.nom || "H")[0]}</div>
          </div>
        </header>

        <section className="hero-row">
          <div>
            <div className="eyebrow">{user.role === "ADMIN" ? "Pilotage" : user.role === "PEDIATRE" ? "Atelier clinique" : "Espace famille"}</div>
            <h1>{title}</h1>
            <p className="hero-subtitle">{subtitle}</p>
          </div>
          <div className="hero-stats">
            {stats.map((stat) => (
              <div className="hero-stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {children}
      </main>
    </div>
  );
}

function Panel({ title, kicker, action, children, dark = false, className = "" }) {
  return (
    <section className={`panel ${dark ? "panel--dark" : ""} ${className}`.trim()}>
      {(title || kicker || action) ? (
        <div className="panel__head">
          <div>
            {kicker ? <div className="eyebrow">{kicker}</div> : null}
            {title ? <h2>{title}</h2> : null}
          </div>
          {action ? <button type="button" className="text-action" onClick={action.onClick}>{action.label}</button> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

function StatusPill({ tone = "neutral", children }) {
  return <span className={`status-pill status-pill--${tone}`}>{children}</span>;
}

function EmptyState({ message }) {
  return <div className="empty-state">{message}</div>;
}

function AuthPage({ mode, onSuccess }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    genidoc_nom: "",
    genidoc_prenom: "",
    genidoc_email: "",
    genidoc_password: "",
    genidoc_confirm_password: "",
    genidoc_role: "PEDIATRE",
    org_code: "",
  });

  const isLogin = mode === "login";
  const isSignup = mode === "signup";

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (isLogin) {
        const data = await api.auth.login(form.genidoc_email, form.genidoc_password);
        saveSession(data);
        onSuccess(data);
        return;
      }

      const data = await api.auth.signup(form);
      saveSession(data);
      onSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (mode === "forgot" || mode === "reset") {
    return (
      <div className="auth-shell">
        <div className="auth-stage">
          <div className="auth-brand-panel">
            <Logo />
            <h1>Un frontend React propre, partout.</h1>
            <p>Le parcours de récupération peut être branché dès que les endpoints backend seront activés. Le thème et la structure sont déjà unifiés.</p>
          </div>
          <div className="auth-card">
            <div className="eyebrow">Sécurité</div>
            <h2>{mode === "forgot" ? "Réinitialisation bientôt connectée" : "Définir un nouveau mot de passe"}</h2>
            <p className="muted-block">Les routes backend `forgot/reset password` ne sont pas encore implémentées dans cette base. Le shell React est prêt, mais le flux doit être branché côté API pour être opérationnel.</p>
            <div className="stack">
              <button className="primary-button" type="button" onClick={() => navigate(PATHS.login)}>Retour à la connexion</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-stage">
        <div className="auth-brand-panel">
          <Logo />
          <div className="eyebrow">Clinical Atelier</div>
          <h1>Une interface calme, clinique et précise.</h1>
          <p>Le nouveau frontend React remplace les pages HTML disparates par une seule expérience cohérente, inspirée directement du visuel de référence.</p>
          <div className="feature-list">
            <div className="feature-item"><strong>Planning opératoire</strong><span>Vue respirante, priorités lisibles, décisions rapides.</span></div>
            <div className="feature-item"><strong>Accès dossier instantané</strong><span>Cartes patient, scan sécurisé, historique structuré.</span></div>
            <div className="feature-item"><strong>Socle full-stack propre</strong><span>Auth, onboarding, dashboards, patient record et scan unifiés.</span></div>
          </div>
        </div>

        <form className="auth-card" onSubmit={submit}>
          <div className="tab-strip">
            <button className={isLogin ? "is-active" : ""} type="button" onClick={() => navigate(PATHS.login)}>Connexion</button>
            <button className={isSignup ? "is-active" : ""} type="button" onClick={() => navigate(PATHS.signup)}>Créer un compte</button>
          </div>

          <div className="eyebrow">{isLogin ? "Authentification" : "Inscription"}</div>
          <h2>{isLogin ? "Accéder à votre atelier clinique" : "Ouvrir un espace Hayat"}</h2>
          <p className="muted-block">{isLogin ? "Connectez-vous avec votre compte local." : "Créez un compte admin, pédiatre ou tuteur avec le bon code clinique."}</p>

          {isSignup ? (
            <div className="form-grid">
              <label>
                <span>Nom</span>
                <input value={form.genidoc_nom} onChange={(event) => setForm({ ...form, genidoc_nom: event.target.value })} required />
              </label>
              <label>
                <span>Prénom</span>
                <input value={form.genidoc_prenom} onChange={(event) => setForm({ ...form, genidoc_prenom: event.target.value })} required />
              </label>
            </div>
          ) : null}

          <label>
            <span>Email</span>
            <input type="email" value={form.genidoc_email} onChange={(event) => setForm({ ...form, genidoc_email: event.target.value })} required />
          </label>

          {isSignup ? (
            <label>
              <span>Rôle</span>
              <select value={form.genidoc_role} onChange={(event) => setForm({ ...form, genidoc_role: event.target.value })}>
                <option value="PEDIATRE">Pédiatre</option>
                <option value="TUTEUR">Tuteur</option>
                <option value="ADMIN">Admin clinique</option>
              </select>
            </label>
          ) : null}

          {!isLogin && form.genidoc_role !== "ADMIN" ? (
            <label>
              <span>Code organisation</span>
              <input value={form.org_code} onChange={(event) => setForm({ ...form, org_code: event.target.value })} placeholder="Ex: CLINIC01" required />
            </label>
          ) : null}

          <div className="form-grid">
            <label>
              <span>Mot de passe</span>
              <input type="password" value={form.genidoc_password} onChange={(event) => setForm({ ...form, genidoc_password: event.target.value })} required />
            </label>
            {isSignup ? (
              <label>
                <span>Confirmation</span>
                <input type="password" value={form.genidoc_confirm_password} onChange={(event) => setForm({ ...form, genidoc_confirm_password: event.target.value })} required />
              </label>
            ) : null}
          </div>

          {error ? <div className="error-banner">{error}</div> : null}

          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "Traitement..." : isLogin ? "Entrer dans l'espace" : "Créer le compte"}
          </button>

          <button className="secondary-button" type="button" onClick={() => navigate(PATHS.forgot)}>
            Mot de passe oublié
          </button>
        </form>
      </div>
    </div>
  );
}

function LandingPage({ session }) {
  useEffect(() => {
    if (session.token && session.user) {
      navigate(resolveInitialRoute(session.user, session.onboarding));
    }
  }, [session]);

  return (
    <div className="auth-shell">
      <div className="auth-stage auth-stage--wide">
        <div className="auth-brand-panel">
          <Logo />
          <div className="eyebrow">Nouvelle expérience</div>
          <h1>Un cockpit clinique React, appliqué partout.</h1>
          <p>Le legacy HTML est remplacé par une SPA cohérente. Même visuel, même langage, mêmes parcours, avec compatibilité des anciennes URLs.</p>
          <div className="feature-list">
            <div className="feature-item"><strong>Dashboard calme</strong><span>Hiérarchie nette, cartes légères, planning central.</span></div>
            <div className="feature-item"><strong>Routes conservées</strong><span>Les anciennes URLs `.html` restent valides via le shell React.</span></div>
            <div className="feature-item"><strong>Backend inchangé</strong><span>Le frontend consomme les APIs existantes sans casser le socle local.</span></div>
          </div>
        </div>
        <div className="auth-card">
          <div className="eyebrow">Accès</div>
          <h2>Choisir un parcours</h2>
          <p className="muted-block">Le projet bascule vers une base frontend unique. Les dashboards admin, pédiatre, tuteur, onboarding et scan sont intégrés.</p>
          <div className="stack">
            <button className="primary-button" type="button" onClick={() => navigate(PATHS.login)}>Se connecter</button>
            <button className="secondary-button" type="button" onClick={() => navigate(PATHS.signup)}>Créer un compte</button>
            <button className="secondary-button" type="button" onClick={() => navigate(PATHS.scan)}>Tester le scan patient</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardPediatre({ session, page, search }) {
  const patientsState = useRemote(() => api.pediatre.patients(), []);
  const patients = patientsState.data?.patients || [];
  const highlighted = patients.slice(0, 3);

  if (page === "patients.html") {
    return <PatientsWorkspace session={session} patientsState={patientsState} />;
  }
  if (page === "patient_record.html") {
    return <PatientRecordWorkspace session={session} search={search} />;
  }
  if (page === "profil.html" || page === "settings.html" || page === "rendezvous.html" || page === "dossiers.html") {
    const titles = {
      "profil.html": "Profil praticien.",
      "settings.html": "Réglages cliniques.",
      "rendezvous.html": "Planning clinique.",
      "dossiers.html": "Vue dossiers.",
    };
    return (
      <RoleShell
        user={session.user}
        active={page}
        title={titles[page]}
        subtitle="Chaque ancien écran HTML dispose maintenant d'une variante React dédiée, tout en partageant le même langage visuel."
        stats={[
          { value: String(patients.length).padStart(2, "0"), label: "Patients" },
          { value: String(highlighted.length).padStart(2, "0"), label: "Focus" },
        ]}
        action={{ label: "Scan patient", onClick: () => navigate(PATHS.scan) }}
        onLogout={() => {
          clearSession();
          navigate(PATHS.login);
        }}
      >
        <div className="content-grid">
          <Panel title={page === "rendezvous.html" ? "Journée médicale" : page === "dossiers.html" ? "Parcours patients" : page === "profil.html" ? "Identité professionnelle" : "Configuration"}>
            <div className="metric-grid">
              <div className="metric-box"><strong>{sessionName(session.user)}</strong><span>Praticien</span></div>
              <div className="metric-box"><strong>{patients.length}</strong><span>Patients suivis</span></div>
              <div className="metric-box"><strong>{formatDate(new Date())}</strong><span>Date</span></div>
            </div>
          </Panel>
          <Panel title="Flux clinique">
            <div className="table-list">
              {highlighted.map((patient) => (
                <div className="table-row" key={patient.genidoc_enfant_id}>
                  <div>
                    <strong>{patient.prenom} {patient.nom}</strong>
                    <span>{computeAgeLabel(patient.date_naissance)}</span>
                  </div>
                  <button className="ghost-button" type="button" onClick={() => navigate(`${PATHS.pediatreRecord}?id=${patient.genidoc_enfant_id}`)}>Ouvrir</button>
                </div>
              ))}
              {!highlighted.length ? <EmptyState message="Cette vue React est prête, mais aucun patient n'est encore affecté." /> : null}
            </div>
          </Panel>
        </div>
      </RoleShell>
    );
  }

  return (
    <RoleShell
      user={session.user}
      active={page}
      title={`Bonjour, ${sessionName(session.user)}.`}
      subtitle="Voici un aperçu de votre journée clinique. Le calme est la clé d'un diagnostic précis."
      stats={[
        { value: String(patients.length).padStart(2, "0"), label: "Patients suivis" },
        { value: String(highlighted.length).padStart(2, "0"), label: "Priorités" },
      ]}
      action={{ label: "Scan patient", onClick: () => navigate(PATHS.scan) }}
      onLogout={() => {
        clearSession();
        navigate(PATHS.login);
      }}
    >
      <div className="content-grid">
        <div className="content-stack">
          <Panel title="Alertes prioritaires" kicker="3 actives">
            <div className="alert-list">
              {highlighted.length ? highlighted.map((patient, index) => (
                <article className="alert-card" key={patient.genidoc_enfant_id}>
                  <div className={`alert-card__icon alert-card__icon--${index % 3}`}>
                    <Icon name={index === 0 ? "analytics" : index === 1 ? "help" : "shield"} />
                  </div>
                  <div>
                    <h3>{patient.prenom} {patient.nom}</h3>
                    <p>{index === 0 ? "Résultats à interpréter." : index === 1 ? "Suivi à confirmer." : "Fenêtre de vaccination."}</p>
                    <button type="button" className="text-action" onClick={() => navigate(`${PATHS.pediatreRecord}?id=${patient.genidoc_enfant_id}`)}>Consulter</button>
                  </div>
                </article>
              )) : <EmptyState message="Aucun patient assigné pour le moment." />}
            </div>
          </Panel>

          <Panel title="Scanner une carte vitale" kicker="Outil rapide" dark>
            <div className="scan-utility">
              <p>Intégration instantanée au dossier patient avec audit sécurisé et niveau d'accès contextualisé.</p>
              <button className="primary-button primary-button--light" type="button" onClick={() => navigate(PATHS.scan)}>Démarrer</button>
            </div>
          </Panel>
        </div>

        <Panel title="Prochains rendez-vous" action={{ label: "Voir les patients", onClick: () => navigate(PATHS.pediatrePatients) }}>
          <div className="timeline">
            {highlighted.length ? highlighted.map((patient, index) => (
              <div className="timeline-row" key={patient.genidoc_enfant_id}>
                <div className="timeline-hour">
                  <strong>{["09:30", "10:15", "11:00"][index] || "14:00"}</strong>
                  <span>{index === 0 ? "En cours" : index === 1 ? "Arrivée" : "A venir"}</span>
                </div>
                <div className="timeline-dot" />
                <article className="appointment-card">
                  <div className="avatar-square">{patient.prenom?.[0]}{patient.nom?.[0]}</div>
                  <div className="appointment-card__body">
                    <h3>{patient.prenom} {patient.nom} ({computeAgeLabel(patient.date_naissance)})</h3>
                    <p>{index === 0 ? "Suivi post-opératoire" : index === 1 ? "Vaccination routine" : "Consultation spécialisée"}</p>
                  </div>
                  <StatusPill tone={index === 0 ? "neutral" : index === 1 ? "success" : "warning"}>
                    {index === 0 ? "Suivi" : index === 1 ? "Préventif" : "Expertise"}
                  </StatusPill>
                </article>
              </div>
            )) : <EmptyState message="Le planning s'activera dès qu'un patient sera lié à ce compte." />}
          </div>
        </Panel>
      </div>
    </RoleShell>
  );
}

function PatientsWorkspace({ session, patientsState }) {
  const [query, setQuery] = useState("");
  const [cardState, setCardState] = useState({ loading: false, error: "", data: null, patientId: null });
  const deferredQuery = useDeferredValue(query);
  const patients = patientsState.data?.patients || [];
  const filtered = patients.filter((patient) =>
    `${patient.prenom} ${patient.nom}`.toLowerCase().includes(deferredQuery.toLowerCase()),
  );

  async function openCard(patientId) {
    setCardState({ loading: true, error: "", data: null, patientId });
    try {
      const active = await api.cards.active(patientId).catch(() => null);
      if (active?.card) {
        setCardState({ loading: false, error: "", data: active, patientId });
        return;
      }
      const payload = await api.cards.attach({ patient_id: patientId });
      setCardState({ loading: false, error: "", data: payload, patientId });
    } catch (error) {
      setCardState({ loading: false, error: error.message, data: null, patientId });
    }
  }

  async function revokeCard() {
    if (!cardState.data?.card?.card_uid) return;
    await api.cards.revoke(cardState.data.card.card_uid);
    setCardState({ loading: false, error: "", data: null, patientId: null });
  }

  return (
    <RoleShell
      user={session.user}
      active="patients.html"
      title="Patients."
      subtitle="Un registre lisible, des accès carte sécurisés et une bascule immédiate vers le dossier clinique."
      stats={[
        { value: String(patients.length).padStart(2, "0"), label: "Patients" },
        { value: String(filtered.length).padStart(2, "0"), label: "Affichés" },
      ]}
      action={{ label: "Scan patient", onClick: () => navigate(PATHS.scan) }}
      onLogout={() => {
        clearSession();
        navigate(PATHS.login);
      }}
    >
      <div className="content-grid">
        <Panel title="Base patients" kicker="Registre clinique">
          <div className="list-toolbar">
            <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un patient..." />
          </div>
          <div className="table-list">
            {patientsState.loading ? <EmptyState message="Chargement du registre..." /> : null}
            {!patientsState.loading && !filtered.length ? <EmptyState message="Aucun patient trouvé." /> : null}
            {filtered.map((patient) => (
              <div className="table-row" key={patient.genidoc_enfant_id}>
                <div>
                  <strong>{patient.prenom} {patient.nom}</strong>
                  <span>{computeAgeLabel(patient.date_naissance)} · {patient.sexe || "Sexe non renseigné"}</span>
                </div>
                <div className="table-row__actions">
                  <button className="ghost-button" type="button" onClick={() => navigate(`${PATHS.pediatreRecord}?id=${patient.genidoc_enfant_id}`)}>Dossier</button>
                  <button className="ghost-button" type="button" onClick={() => openCard(patient.genidoc_enfant_id)}>Carte</button>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Carte active" kicker="Scan / NFC">
          {cardState.loading ? <EmptyState message="Préparation de la carte..." /> : null}
          {cardState.error ? <div className="error-banner">{cardState.error}</div> : null}
          {cardState.data?.card ? (
            <div className="card-sheet">
              <div className="token-label">UID</div>
              <div className="token-box">{cardState.data.card.card_uid}</div>
              <div className="token-label">Lien de scan</div>
              <div className="token-box">{cardState.data.scan_url}</div>
              <div className="stack stack--row">
                <button className="primary-button" type="button" onClick={() => navigate(cardState.data.scan_url.replace(window.location.origin, ""))}>Ouvrir le scan</button>
                <button className="secondary-button" type="button" onClick={revokeCard}>Révoquer</button>
              </div>
            </div>
          ) : !cardState.loading ? <EmptyState message="Sélectionne un patient pour émettre ou récupérer une carte active." /> : null}
        </Panel>
      </div>
    </RoleShell>
  );
}

function PatientRecordWorkspace({ session, search }) {
  const patientId = new URLSearchParams(search).get("id");
  const detailsState = useRemote(() => api.pediatre.patientDetails(patientId), [patientId]);
  const growthState = useRemote(() => api.pediatre.growth(patientId), [patientId]);
  const scheduleState = useRemote(() => api.pediatre.schedule(patientId), [patientId]);
  const vaccinsState = useRemote(() => api.pediatre.vaccins(), []);
  const [message, setMessage] = useState("");

  async function submitForm(event, mode) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    payload.enfant_id = Number(patientId);

    if (mode === "vital") await api.pediatre.addVital(payload);
    if (mode === "consultation") await api.pediatre.addConsultation(payload);
    if (mode === "vaccination") await api.pediatre.addVaccination(payload);

    setMessage("Enregistrement effectué.");
    window.dispatchEvent(new Event("genidoc:navigate"));
  }

  const enfant = detailsState.data?.enfant;

  return (
    <RoleShell
      user={session.user}
      active="patient_record.html"
      title={enfant ? `${enfant.prenom} ${enfant.nom}.` : "Dossier patient."}
      subtitle={enfant ? `${computeAgeLabel(enfant.date_naissance)} · Groupe ${enfant.groupe_sanguin || "inconnu"} · Dossier longitudinal` : "Chargement du dossier clinique."}
      stats={[
        { value: String(detailsState.data?.consultations?.length || 0).padStart(2, "0"), label: "Consultations" },
        { value: String(detailsState.data?.vaccins?.length || 0).padStart(2, "0"), label: "Vaccins" },
      ]}
      action={{ label: "Retour patients", onClick: () => navigate(PATHS.pediatrePatients) }}
      onLogout={() => {
        clearSession();
        navigate(PATHS.login);
      }}
    >
      {message ? <div className="success-banner">{message}</div> : null}
      <div className="record-grid">
        <div className="content-stack">
          <Panel title="Mesures récentes" kicker="Suivi vital">
            <div className="table-list">
              {(detailsState.data?.vitals || []).slice(0, 4).map((vital, index) => (
                <div className="table-row" key={`${vital.measured_at}-${index}`}>
                  <div>
                    <strong>{formatDateTime(vital.measured_at)}</strong>
                    <span>{vital.poids_kg || "—"} kg · {vital.taille_cm || "—"} cm · {vital.temperature_c || "—"} °C</span>
                  </div>
                </div>
              ))}
              {!detailsState.data?.vitals?.length ? <EmptyState message="Aucune mesure enregistrée." /> : null}
            </div>
          </Panel>

          <Panel title="Consultations" kicker="Historique clinique">
            <div className="table-list">
              {(detailsState.data?.consultations || []).slice(0, 4).map((consultation, index) => (
                <div className="table-row" key={`${consultation.consulted_at}-${index}`}>
                  <div>
                    <strong>{consultation.motif || "Consultation"}</strong>
                    <span>{consultation.diagnostic || "Diagnostic à renseigner"} · {formatDateTime(consultation.consulted_at)}</span>
                  </div>
                </div>
              ))}
              {!detailsState.data?.consultations?.length ? <EmptyState message="Aucune consultation enregistrée." /> : null}
            </div>
          </Panel>

          <Panel title="Vaccinations" kicker="Calendrier">
            <div className="table-list">
              {(scheduleState.data?.schedule || []).slice(0, 6).map((item) => (
                <div className="table-row" key={item.genidoc_vaccin_id}>
                  <div>
                    <strong>{item.vaccin_nom}</strong>
                    <span>{item.age_recommande_mois} mois · {item.status}</span>
                  </div>
                  <StatusPill tone={item.status === "DONE" ? "success" : item.status === "LATE" ? "danger" : "neutral"}>
                    {item.status}
                  </StatusPill>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="content-stack">
          <Panel title="Ajouter des mesures" kicker="Entrée rapide">
            <form className="stack" onSubmit={(event) => submitForm(event, "vital")}>
              <div className="form-grid">
                <label><span>Poids kg</span><input name="poids_kg" /></label>
                <label><span>Taille cm</span><input name="taille_cm" /></label>
              </div>
              <div className="form-grid">
                <label><span>Température</span><input name="temperature_c" /></label>
                <label><span>Notes</span><input name="notes" /></label>
              </div>
              <button className="primary-button" type="submit">Enregistrer</button>
            </form>
          </Panel>

          <Panel title="Nouvelle consultation" kicker="Synthèse">
            <form className="stack" onSubmit={(event) => submitForm(event, "consultation")}>
              <label><span>Motif</span><input name="motif" required /></label>
              <label><span>Diagnostic</span><input name="diagnostic" /></label>
              <label><span>Ordonnance</span><input name="ordonnance" /></label>
              <button className="primary-button" type="submit">Ajouter</button>
            </form>
          </Panel>

          <Panel title="Administrer un vaccin" kicker="Vaccinothèque">
            <form className="stack" onSubmit={(event) => submitForm(event, "vaccination")}>
              <label>
                <span>Vaccin</span>
                <select name="vaccin_id" defaultValue="">
                  <option value="" disabled>Choisir</option>
                  {(vaccinsState.data?.catalog || []).map((vaccin) => (
                    <option key={vaccin.genidoc_vaccin_id} value={vaccin.genidoc_vaccin_id}>{vaccin.vaccin_nom}</option>
                  ))}
                </select>
              </label>
              <div className="form-grid">
                <label><span>Dose</span><input name="dose_no" /></label>
                <label><span>Lot</span><input name="lot" /></label>
              </div>
              <button className="primary-button" type="submit">Valider</button>
            </form>
          </Panel>
        </div>
      </div>
    </RoleShell>
  );
}

function DashboardAdmin({ session, page }) {
  const statsState = useRemote(() => api.admin.stats(), []);
  const pendingState = useRemote(() => api.admin.pending(), []);
  const invitationsState = useRemote(() => api.admin.invitations(), []);
  const [notice, setNotice] = useState("");

  async function invite(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.admin.invite(payload);
    setNotice("Invitation envoyée.");
    event.currentTarget.reset();
  }

  async function updateStatus(pediatreId, status) {
    await api.admin.updatePediatreStatus(pediatreId, status);
    window.dispatchEvent(new Event("genidoc:navigate"));
  }

  const commonProps = {
    user: session.user,
    active: page,
    title: "Pilotage clinique.",
    subtitle: "Validez les praticiens, suivez les capacités de la clinique et gardez une vue calme sur l'organisation.",
    stats: [
      { value: String(statsState.data?.stats?.totalPediatres || 0).padStart(2, "0"), label: "Actifs" },
      { value: String(statsState.data?.stats?.pendingPediatres || 0).padStart(2, "0"), label: "En attente" },
    ],
    action: { label: "Inviter", onClick: () => navigate("/frontend/src/public/dashboard/admin/medecins.html") },
    onLogout: () => {
      clearSession();
      navigate(PATHS.login);
    },
  };

  if (page === "medecins.html" || page === "pediatres-validation.html" || page === "pediatres-detail.html") {
    return (
      <RoleShell {...commonProps} active={page}>
        {notice ? <div className="success-banner">{notice}</div> : null}
        <div className="content-grid">
          <Panel title="Médecins en attente" kicker="Validation">
            <div className="table-list">
              {(pendingState.data?.pediatres || []).map((pediatre) => (
                <div className="table-row" key={pediatre.genidoc_user_id}>
                  <div>
                    <strong>Dr. {pediatre.prenom} {pediatre.nom}</strong>
                    <span>{pediatre.specialite || "Spécialité"} · {pediatre.numero_ordre || "Ordre non renseigné"}</span>
                  </div>
                  <div className="table-row__actions">
                    <button className="ghost-button" type="button" onClick={() => updateStatus(pediatre.genidoc_user_id, "ACTIVE")}>Activer</button>
                    <button className="ghost-button" type="button" onClick={() => updateStatus(pediatre.genidoc_user_id, "REJECTED")}>Refuser</button>
                  </div>
                </div>
              ))}
              {!pendingState.data?.pediatres?.length ? <EmptyState message="Aucun médecin en attente." /> : null}
            </div>
          </Panel>

          <Panel title="Inviter un pédiatre" kicker="Accès organisation">
            <form className="stack" onSubmit={invite}>
              <div className="form-grid">
                <label><span>Nom</span><input name="nom" /></label>
                <label><span>Prénom</span><input name="prenom" /></label>
              </div>
              <label><span>Email</span><input type="email" name="email" required /></label>
              <button className="primary-button" type="submit">Envoyer l'invitation</button>
            </form>
          </Panel>
        </div>
      </RoleShell>
    );
  }

  if (page === "organisation.html" || page === "rapports.html" || page === "settings.html") {
    return (
      <RoleShell {...commonProps}>
        <div className="content-grid">
          <Panel title={page === "organisation.html" ? "Organisation" : page === "rapports.html" ? "Rapports" : "Paramètres"} kicker="Vue synthèse">
            <div className="metric-grid">
              <div className="metric-box"><strong>{session.membership?.org_nom || "Organisation locale"}</strong><span>Structure liée</span></div>
              <div className="metric-box"><strong>{session.membership?.org_code || localStorage.getItem("org_code") || "LOCAL"}</strong><span>Code clinique</span></div>
              <div className="metric-box"><strong>{statsState.data?.stats?.totalPediatres || 0}</strong><span>Collaborateurs actifs</span></div>
            </div>
          </Panel>
          <Panel title="Invitations récentes" kicker="Traçabilité">
            <div className="table-list">
              {(invitationsState.data?.invitations || []).map((item) => (
                <div className="table-row" key={item.genidoc_admin_invitation_id || `${item.invite_email}-${item.created_at}`}>
                  <div>
                    <strong>{item.invite_prenom || ""} {item.invite_nom || ""}</strong>
                    <span>{item.invite_email} · {formatDateTime(item.created_at)}</span>
                  </div>
                  <StatusPill tone="neutral">{item.status}</StatusPill>
                </div>
              ))}
              {!invitationsState.data?.invitations?.length ? <EmptyState message="Aucune invitation émise." /> : null}
            </div>
          </Panel>
        </div>
      </RoleShell>
    );
  }

  return (
    <RoleShell {...commonProps}>
      <div className="content-grid">
        <Panel title="Validation prioritaire" kicker="Praticiens">
          <div className="table-list">
            {(pendingState.data?.pediatres || []).slice(0, 4).map((pediatre) => (
              <div className="table-row" key={pediatre.genidoc_user_id}>
                <div>
                  <strong>Dr. {pediatre.prenom} {pediatre.nom}</strong>
                  <span>{pediatre.specialite || "Spécialité"} · {pediatre.email}</span>
                </div>
                <StatusPill tone="warning">En attente</StatusPill>
              </div>
            ))}
            {!pendingState.data?.pediatres?.length ? <EmptyState message="Aucune validation en attente." /> : null}
          </div>
        </Panel>
        <Panel title="Dernières invitations" kicker="Réseau">
          <div className="table-list">
            {(invitationsState.data?.invitations || []).slice(0, 4).map((item) => (
              <div className="table-row" key={item.genidoc_admin_invitation_id || `${item.invite_email}-${item.created_at}`}>
                <div>
                  <strong>{item.invite_email}</strong>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
                <StatusPill tone="neutral">{item.status}</StatusPill>
              </div>
            ))}
            {!invitationsState.data?.invitations?.length ? <EmptyState message="Aucune invitation récente." /> : null}
          </div>
        </Panel>
      </div>
    </RoleShell>
  );
}

function DashboardTuteur({ session, page }) {
  const childrenState = useRemote(() => api.tuteur.enfants(), []);
  const notificationsState = useRemote(() => api.tuteur.notifications(), []);
  const [notice, setNotice] = useState("");
  const firstChild = childrenState.data?.enfants?.[0];

  async function createUrgence(event) {
    event.preventDefault();
    if (!firstChild) return;
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    payload.enfant_id = firstChild.genidoc_enfant_id;
    await api.tuteur.urgence(payload);
    setNotice("Alerte transmise.");
  }

  const shellProps = {
    user: session.user,
    active: page,
    title: "Espace famille.",
    subtitle: "Un suivi simple, lisible et rassurant pour les enfants reliés à votre compte.",
    stats: [
      { value: String(childrenState.data?.enfants?.length || 0).padStart(2, "0"), label: "Enfants" },
      { value: String(notificationsState.data?.notifications?.length || 0).padStart(2, "0"), label: "Alertes" },
    ],
    action: { label: "Scanner", onClick: () => navigate(PATHS.scan) },
    onLogout: () => {
      clearSession();
      navigate(PATHS.login);
    },
  };

  if (page === "enfants.html" || page === "carnet-upload.html" || page === "enfant-detail.html") {
    return (
      <RoleShell {...shellProps}>
        {notice ? <div className="success-banner">{notice}</div> : null}
        <div className="content-grid">
          <Panel title="Mes enfants" kicker="Suivi">
            <div className="table-list">
              {(childrenState.data?.enfants || []).map((child) => (
                <div className="table-row" key={child.genidoc_enfant_id}>
                  <div>
                    <strong>{child.prenom} {child.nom}</strong>
                    <span>{computeAgeLabel(child.date_naissance)} · Relation {child.relation}</span>
                  </div>
                </div>
              ))}
              {!childrenState.data?.enfants?.length ? <EmptyState message="Aucun enfant enregistré." /> : null}
            </div>
          </Panel>

          <Panel title="Alerte urgente" kicker="Contact clinique">
            <form className="stack" onSubmit={createUrgence}>
              <label><span>Niveau</span>
                <select name="severity" defaultValue="HIGH">
                  <option value="LOW">Faible</option>
                  <option value="MEDIUM">Moyen</option>
                  <option value="HIGH">Élevé</option>
                </select>
              </label>
              <label><span>Motif</span><input name="reason" required /></label>
              <label><span>Notes</span><input name="notes" /></label>
              <button className="primary-button" type="submit" disabled={!firstChild}>Déclencher</button>
            </form>
          </Panel>
        </div>
      </RoleShell>
    );
  }

  if (page === "rendezvous.html" || page === "profil.html" || page === "settings.html") {
    return (
      <RoleShell {...shellProps}>
        <div className="content-grid">
          <Panel title="Notifications santé" kicker="Prévention">
            <div className="table-list">
              {(notificationsState.data?.notifications || []).map((item, index) => (
                <div className="table-row" key={`${item.type}-${index}`}>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.message}</span>
                  </div>
                  <StatusPill tone="warning">{item.priority}</StatusPill>
                </div>
              ))}
              {!notificationsState.data?.notifications?.length ? <EmptyState message="Aucune alerte de prévention." /> : null}
            </div>
          </Panel>
          <Panel title="Profil lié" kicker="Compte">
            <div className="metric-grid">
              <div className="metric-box"><strong>{sessionName(session.user)}</strong><span>Tuteur principal</span></div>
              <div className="metric-box"><strong>{session.user.email}</strong><span>Email</span></div>
              <div className="metric-box"><strong>{childrenState.data?.enfants?.length || 0}</strong><span>Profils enfants</span></div>
            </div>
          </Panel>
        </div>
      </RoleShell>
    );
  }

  return (
    <RoleShell {...shellProps}>
      <div className="content-grid">
        <Panel title="Enfants suivis" kicker="Famille">
          <div className="table-list">
            {(childrenState.data?.enfants || []).slice(0, 4).map((child) => (
              <div className="table-row" key={child.genidoc_enfant_id}>
                <div>
                  <strong>{child.prenom} {child.nom}</strong>
                  <span>{computeAgeLabel(child.date_naissance)} · {child.relation}</span>
                </div>
              </div>
            ))}
            {!childrenState.data?.enfants?.length ? <EmptyState message="Aucun enfant disponible." /> : null}
          </div>
        </Panel>
        <Panel title="Alertes & prévention" kicker="Vaccination">
          <div className="table-list">
            {(notificationsState.data?.notifications || []).slice(0, 4).map((item, index) => (
              <div className="table-row" key={`${item.type}-${index}`}>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.message}</span>
                </div>
              </div>
            ))}
            {!notificationsState.data?.notifications?.length ? <EmptyState message="Aucune alerte active." /> : null}
          </div>
        </Panel>
      </div>
    </RoleShell>
  );
}

function UploadStep({ title, subtitle, fields = [], onSubmit, multiple = false, buttonLabel = "Continuer" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit(event.currentTarget);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wizard-shell">
      <Logo />
      <div className="wizard-card">
        <div className="eyebrow">Onboarding</div>
        <h1>{title}</h1>
        <p className="muted-block">{subtitle}</p>
        <form className="stack" onSubmit={submit}>
          {fields.map((field) => (
            <label key={field.name}>
              <span>{field.label}</span>
              {field.type === "select" ? (
                <select name={field.name} defaultValue={field.defaultValue || ""}>
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              ) : field.type === "file" ? (
                <input type="file" name={field.name} multiple={multiple} />
              ) : (
                <input name={field.name} type={field.type || "text"} defaultValue={field.defaultValue || ""} required={field.required} />
              )}
            </label>
          ))}
          {error ? <div className="error-banner">{error}</div> : null}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? "Traitement..." : buttonLabel}</button>
        </form>
      </div>
    </div>
  );
}

function OnboardingAdmin({ page }) {
  if (page === "index.html" || page === "medecins.html" || page === "organisation.html" || page === "pediatres-validation.html" || page === "pediatres-detail.html" || page === "rapports.html" || page === "settings.html") {
    const session = loadSession();
    return <DashboardAdmin session={session} page={page === "index.html" ? "index.html" : page} />;
  }

  if (page === "step1-organisation.html") {
    return (
      <UploadStep
        title="Créer votre structure clinique"
        subtitle="Le parcours React conserve le backend existant mais remplace l'ancienne succession de pages par une expérience cohérente."
        fields={[
          { name: "org_nom", label: "Nom de l'organisation", required: true },
          { name: "org_type", label: "Type", required: true },
          { name: "org_ville", label: "Ville", required: true },
          { name: "org_adresse", label: "Adresse" },
          { name: "org_telephone", label: "Téléphone" },
          { name: "org_email", label: "Email" },
          { name: "validation_mode", label: "Mode validation", type: "select", options: [{ value: "OBLIGATOIRE", label: "Validation obligatoire" }, { value: "AUTO", label: "Validation automatique" }] },
        ]}
        onSubmit={async (form) => {
          const payload = Object.fromEntries(new FormData(form).entries());
          const data = await api.admin.step1(payload);
          if (data.organisation?.org_code) localStorage.setItem("org_code", data.organisation.org_code);
          navigate("/frontend/src/public/onboarding/admin/step2-documents-regles.html");
        }}
      />
    );
  }

  if (page === "step2-documents-regles.html") {
    return (
      <UploadStep
        title="Documents & règles internes"
        subtitle="Déposez les pièces utiles et verrouillez vos règles de validation."
        fields={[
          { name: "documents", label: "Documents", type: "file" },
          { name: "validation_mode", label: "Mode validation", type: "select", options: [{ value: "OBLIGATOIRE", label: "Validation obligatoire" }, { value: "AUTO", label: "Validation automatique" }] },
          { name: "domaines_email", label: "Domaines email autorisés" },
          { name: "note_interne", label: "Note interne" },
        ]}
        multiple
        onSubmit={async (form) => {
          const fd = new FormData(form);
          const files = form.querySelector('input[type="file"]').files;
          Array.from(files).forEach((file) => fd.append("documents", file));
          await api.admin.step2(fd);
          navigate("/frontend/src/public/onboarding/admin/step3-gestion-medecins.html");
        }}
      />
    );
  }

  return (
    <UploadStep
      title="Clôturer l'onboarding admin"
      subtitle="Dernière étape avant de basculer sur le cockpit de pilotage."
      fields={[]}
      buttonLabel="Accéder au dashboard"
      onSubmit={async () => {
        await api.admin.step3();
        const session = loadSession();
        saveSession({ ...session, onboarding: { current_step: 3, is_completed: 1 } });
        navigate(PATHS.adminDashboard);
      }}
    />
  );
}

function OnboardingPediatre({ page }) {
  if (page === "step1-profil.html") {
    return (
      <UploadStep
        title="Profil pédiatre"
        subtitle="Renseignez les éléments nécessaires pour activer votre atelier clinique."
        fields={[
          { name: "numero_ordre", label: "Numéro d'ordre", required: true },
          { name: "telephone_pro", label: "Téléphone professionnel" },
          { name: "specialite", label: "Spécialité", required: true },
          { name: "type_structure", label: "Type de structure" },
          { name: "nom_structure", label: "Nom de structure" },
          { name: "ville", label: "Ville", required: true },
          { name: "email_pro", label: "Email professionnel" },
          { name: "adresse", label: "Adresse" },
        ]}
        onSubmit={async (form) => {
          await api.pediatre.step1(Object.fromEntries(new FormData(form).entries()));
          navigate("/frontend/src/public/onboarding/pediatre/step2-documents.html");
        }}
      />
    );
  }

  if (page === "step2-documents.html") {
    return (
      <UploadStep
        title="Documents de validation"
        subtitle="Chargez les pièces demandées pour finaliser votre activation."
        fields={[{ name: "documents", label: "Documents", type: "file" }]}
        multiple
        onSubmit={async (form) => {
          const fd = new FormData();
          Array.from(form.querySelector('input[type="file"]').files).forEach((file) => fd.append("documents", file));
          await api.pediatre.step2(fd);
          navigate("/frontend/src/public/onboarding/pediatre/step3-status.html");
        }}
      />
    );
  }

  return (
    <UploadStep
      title="Activation en attente"
      subtitle="Votre dossier est prêt. Validez pour basculer vers le dashboard clinique."
      fields={[]}
      buttonLabel="Terminer"
      onSubmit={async () => {
        await api.pediatre.step3();
        const session = loadSession();
        saveSession({ ...session, onboarding: { current_step: 3, is_completed: 1 } });
        navigate(PATHS.pediatreDashboard);
      }}
    />
  );
}

function OnboardingTuteur({ page }) {
  if (page === "index.html" || page === "enfants.html" || page === "enfant-detail.html" || page === "carnet-upload.html" || page === "profil.html" || page === "rendezvous.html" || page === "settings.html") {
    const session = loadSession();
    return <DashboardTuteur session={session} page={page === "index.html" ? "index.html" : page} />;
  }

  if (page === "step1-profile.html" || page === "step1-profil.html") {
    return (
      <UploadStep
        title="Premier enfant à relier"
        subtitle="Commencez par enregistrer le profil enfant principal."
        fields={[
          { name: "nom", label: "Nom", required: true },
          { name: "prenom", label: "Prénom", required: true },
          { name: "date_naissance", label: "Date de naissance", type: "date", required: true },
          { name: "sexe", label: "Sexe", type: "select", options: [{ value: "F", label: "F" }, { value: "M", label: "M" }] },
          { name: "groupe_sanguin", label: "Groupe sanguin" },
          { name: "relation", label: "Relation", type: "select", options: [{ value: "mere", label: "Mère" }, { value: "pere", label: "Père" }] },
        ]}
        onSubmit={async (form) => {
          await api.tuteur.step1(Object.fromEntries(new FormData(form).entries()));
          navigate("/frontend/src/public/onboarding/tuteur/step2-profil.html");
        }}
      />
    );
  }

  if (page === "step2-profil.html") {
    return (
      <UploadStep
        title="Carnet de santé"
        subtitle="Choisissez le mode de gestion et chargez le document si nécessaire."
        fields={[
          { name: "mode", label: "Mode", type: "select", options: [{ value: "UPLOAD", label: "Upload manuel" }, { value: "DIGITAL", label: "Carnet digital" }] },
          { name: "carnet", label: "Document", type: "file" },
        ]}
        onSubmit={async (form) => {
          const fd = new FormData(form);
          const file = form.querySelector('input[type="file"]').files[0];
          if (file) fd.set("carnet", file);
          await api.tuteur.step2(fd);
          navigate("/frontend/src/public/onboarding/tuteur/step3-profil.html");
        }}
      />
    );
  }

  return (
    <UploadStep
      title="Validation finale"
      subtitle="Votre espace famille est prêt."
      fields={[]}
      buttonLabel="Accéder à l'espace famille"
      onSubmit={async () => {
        await api.tuteur.step3();
        const session = loadSession();
        saveSession({ ...session, onboarding: { current_step: 3, is_completed: 1 } });
        navigate(PATHS.tuteurDashboard);
      }}
    />
  );
}

function ScanWorkspace({ session, search }) {
  const token = new URLSearchParams(search).get("token") || "";
  const [manualToken, setManualToken] = useState(token);
  const [result, setResult] = useState({ loading: false, error: "", data: null });

  async function scanCurrentToken(value = manualToken) {
    if (!value) return;
    setResult({ loading: true, error: "", data: null });
    try {
      const data = await api.cards.scan(value, session.token ? "clinical" : "emergency");
      setResult({ loading: false, error: "", data });
    } catch (error) {
      setResult({ loading: false, error: error.message, data: null });
    }
  }

  useEffect(() => {
    if (token) scanCurrentToken(token);
  }, [token]);

  return (
    <div className="scan-shell">
      <Logo />
      <div className="scan-layout">
        <Panel title="Scanner un patient" kicker="QR / NFC" className="scan-panel">
          <div className="stack">
            <label>
              <span>Token signé</span>
              <input value={manualToken} onChange={(event) => setManualToken(event.target.value)} placeholder="Coller le token de carte..." />
            </label>
            <button className="primary-button" type="button" onClick={() => scanCurrentToken()}>Analyser la carte</button>
            {result.error ? <div className="error-banner">{result.error}</div> : null}
            {!result.data && !result.loading ? <div className="muted-block">Le scan adapte automatiquement le niveau d'accès selon le rôle connecté.</div> : null}
          </div>
        </Panel>

        <Panel title="Résultat" kicker={result.data?.access_level || "Niveau d'accès"}>
          {result.loading ? <EmptyState message="Analyse sécurisée en cours..." /> : null}
          {result.data?.data ? (
            <div className="content-stack">
              <div className="metric-grid">
                <div className="metric-box"><strong>{result.data.data.patient.prenom} {result.data.data.patient.nom}</strong><span>Patient</span></div>
                <div className="metric-box"><strong>{computeAgeLabel(result.data.data.patient.date_naissance)}</strong><span>Age</span></div>
                <div className="metric-box"><strong>{result.data.access_level}</strong><span>Accès</span></div>
              </div>
              <Panel title="Résumé urgence">
                <div className="table-list">
                  <div className="table-row"><div><strong>Groupe sanguin</strong><span>{result.data.data.emergency_summary.groupe_sanguin}</span></div></div>
                  {(result.data.data.emergency_summary.contacts || []).map((contact, index) => (
                    <div className="table-row" key={`${contact.telephone}-${index}`}>
                      <div>
                        <strong>{contact.prenom} {contact.nom}</strong>
                        <span>{contact.relation} · {contact.telephone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
              {result.data.redirect_path ? (
                <button className="primary-button" type="button" onClick={() => navigate(result.data.redirect_path)}>Ouvrir le dossier</button>
              ) : null}
            </div>
          ) : !result.loading ? <EmptyState message="Aucune donnée scannée pour le moment." /> : null}
        </Panel>
      </div>
    </div>
  );
}

function LegacyPage({ session, page }) {
  if (page === "patients.html") {
    return <DashboardPediatre session={session} page="patients.html" search="" />;
  }

  if (page === "parametresgenidoc.html" || page === "notificationsgenidoc.html") {
    return <DashboardTuteur session={session} page={page === "parametresgenidoc.html" ? "settings.html" : "index.html"} />;
  }

  if (page === "aidegenidoc.html") {
    return <DashboardAdmin session={session} page="settings.html" />;
  }

  return <LandingPage session={session} />;
}

export default function App() {
  const location = usePathname();
  const [session, setSession] = useState(loadSession());
  const view = resolveView(location.pathname);

  useEffect(() => {
    const explicit = resolveManifestRoute(location.pathname);
    if (!explicit) return;
    const cleanTarget = buildCleanPath(explicit);
    if (cleanTarget !== location.pathname) {
      replacePath(`${cleanTarget}${location.search || ""}`);
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (session.token && !session.user) {
      api.auth.me()
        .then((data) => {
          saveSession({ user: data.user });
          setSession(loadSession());
        })
        .catch(() => {
          clearSession();
          setSession(loadSession());
        });
    }
  }, [session.token, session.user]);

  useEffect(() => {
    const protectedArea = ["pediatre", "admin", "tuteur", "adminOnboarding", "pediatreOnboarding", "tuteurOnboarding"];
    if (protectedArea.includes(view.family) && !session.token) {
      navigate(PATHS.login);
    }
  }, [view.family, session.token]);

  const authSuccess = (data) => {
    setSession(loadSession());
    navigate(resolveInitialRoute(data.user, data.onboarding));
  };

  if (view.family === "auth") {
    return <AuthPage mode={view.page} onSuccess={authSuccess} />;
  }

  if (view.family === "landing") {
    return <LandingPage session={session} />;
  }

  if (view.family === "scan") {
    return <ScanWorkspace session={session} search={location.search} />;
  }

  if (!session.token || !session.user) {
    return <AuthPage mode="login" onSuccess={authSuccess} />;
  }

  if (view.family === "pediatre") {
    return <DashboardPediatre session={session} page={view.page} search={location.search} />;
  }

  if (view.family === "admin") {
    return <DashboardAdmin session={session} page={view.page} />;
  }

  if (view.family === "tuteur") {
    return <DashboardTuteur session={session} page={view.page} />;
  }

  if (view.family === "adminOnboarding") {
    return <OnboardingAdmin page={view.page} />;
  }

  if (view.family === "pediatreOnboarding") {
    return <OnboardingPediatre page={view.page} />;
  }

  if (view.family === "tuteurOnboarding") {
    return <OnboardingTuteur page={view.page} />;
  }

  if (view.family === "legacy") {
    return <LegacyPage session={session} page={view.page} />;
  }

  return <LandingPage session={session} />;
}
