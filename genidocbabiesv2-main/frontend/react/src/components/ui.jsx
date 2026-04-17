import React, { useState } from "react";
import { PATHS } from "../api.js";
import { navigate } from "../router.js";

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

export function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPath(name)} />
    </svg>
  );
}

export function Logo() {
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

export function sessionName(user) {
  if (!user) return "Invité";
  const prefix = user.role === "PEDIATRE" ? "Dr. " : "";
  return `${prefix}${user.prenom || ""} ${user.nom || ""}`.trim();
}

export function RoleShell({ user, active, title, subtitle, stats = [], children, action, onLogout }) {
  const menuByRole = {
    PEDIATRE: [
      { label: "Tableau de bord", path: PATHS.pediatreDashboard, icon: "dashboard", key: "index.html" },
      { label: "Patients", path: PATHS.pediatrePatients, icon: "patients", key: "patients.html" },
      { label: "Consultations", path: "/frontend/pediatre/rendezvous", icon: "consult", key: "rendezvous.html" },
      { label: "Analytique", path: "/frontend/pediatre/dossiers", icon: "analytics", key: "dossiers.html" },
      { label: "Paramètres", path: "/frontend/pediatre/settings", icon: "settings", key: "settings.html" },
    ],
    ADMIN: [
      { label: "Tableau de bord", path: PATHS.adminDashboard, icon: "dashboard", key: "index.html" },
      { label: "Organisation", path: "/frontend/admin/organisation", icon: "archive", key: "organisation.html" },
      { label: "Médecins", path: "/frontend/admin/medecins", icon: "patients", key: "medecins.html" },
      { label: "Validation", path: "/frontend/admin/validations", icon: "shield", key: "pediatres-validation.html" },
      { label: "Rapports", path: "/frontend/admin/rapports", icon: "analytics", key: "rapports.html" },
      { label: "Paramètres", path: "/frontend/admin/settings", icon: "settings", key: "settings.html" },
    ],
    TUTEUR: [
      { label: "Tableau de bord", path: PATHS.tuteurDashboard, icon: "dashboard", key: "index.html" },
      { label: "Enfants", path: "/frontend/tuteur/enfants", icon: "patients", key: "enfants.html" },
      { label: "Rendez-vous", path: "/frontend/tuteur/rendezvous", icon: "calendar", key: "rendezvous.html" },
      { label: "Carnet", path: "/frontend/tuteur/carnet", icon: "archive", key: "carnet-upload.html" },
      { label: "Profil", path: "/frontend/tuteur/profil", icon: "help", key: "profil.html" },
      { label: "Paramètres", path: "/frontend/tuteur/settings", icon: "settings", key: "settings.html" },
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

        <button className="side-cta" onClick={() => navigate(user.role === "PEDIATRE" ? PATHS.pediatrePatients : user.role === "ADMIN" ? "/frontend/admin/medecins" : "/frontend/tuteur/enfants")} type="button">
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

export function Panel({ title, kicker, action, children, dark = false, className = "" }) {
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

export function StatusPill({ tone = "neutral", children }) {
  return <span className={`status-pill status-pill--${tone}`}>{children}</span>;
}

export function EmptyState({ message }) {
  return <div className="empty-state">{message}</div>;
}

export function UploadStep({ title, subtitle, fields = [], onSubmit, multiple = false, buttonLabel = "Continuer" }) {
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
