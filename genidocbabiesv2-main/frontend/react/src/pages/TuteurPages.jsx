import React, { useState } from "react";
import { api, clearSession, computeAgeLabel } from "../api.js";
import { navigate } from "../router.js";
import { EmptyState, Panel, RoleShell, StatusPill, sessionName } from "../components/ui.jsx";
import { useRemote } from "../hooks/useRemote.js";

export function DashboardTuteur({ session, page }) {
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
    action: { label: "Scanner", onClick: () => navigate("/frontend/scan") },
    onLogout: () => {
      clearSession();
      navigate("/frontend/login");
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
