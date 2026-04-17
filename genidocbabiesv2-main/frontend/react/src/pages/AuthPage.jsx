import React, { useState } from "react";
import { PATHS, api, saveSession } from "../api.js";
import { navigate } from "../router.js";
import { Logo } from "../components/ui.jsx";

export function AuthPage({ mode, onSuccess }) {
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
            <p>Le parcours de récupération peut être branché dès que les endpoints backend seront activés.</p>
          </div>
          <div className="auth-card">
            <div className="eyebrow">Sécurité</div>
            <h2>{mode === "forgot" ? "Réinitialisation bientôt connectée" : "Définir un nouveau mot de passe"}</h2>
            <p className="muted-block">Les routes backend `forgot/reset password` ne sont pas encore implémentées dans cette base.</p>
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
          <p>Le nouveau frontend React remplace les pages HTML disparates par une seule expérience cohérente.</p>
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
