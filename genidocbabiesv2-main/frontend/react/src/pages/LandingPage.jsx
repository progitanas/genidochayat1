import React, { useEffect } from "react";
import { PATHS, resolveInitialRoute } from "../api.js";
import { navigate } from "../router.js";
import { Logo } from "../components/ui.jsx";

export function LandingPage({ session }) {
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
          <p>Le legacy HTML est remplacé par une SPA cohérente. Même visuel, même langage, mêmes parcours.</p>
          <div className="feature-list">
            <div className="feature-item"><strong>Dashboard calme</strong><span>Hiérarchie nette, cartes légères, planning central.</span></div>
            <div className="feature-item"><strong>Routes propres</strong><span>La navigation officielle passe uniquement par des URLs claires sans suffixe legacy.</span></div>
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
