import React, { useState } from "react";
import { api, clearSession, formatDateTime } from "../api.js";
import { navigate } from "../router.js";
import { EmptyState, Panel, RoleShell, StatusPill } from "../components/ui.jsx";
import { useRemote } from "../hooks/useRemote.js";

export function DashboardAdmin({ session, page }) {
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
    navigate(`${window.location.pathname}?refresh=${Date.now()}`);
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
    action: { label: "Inviter", onClick: () => navigate("/frontend/admin/medecins") },
    onLogout: () => {
      clearSession();
      navigate("/frontend/login");
    },
  };

  if (page === "medecins.html" || page === "pediatres-validation.html" || page === "pediatres-detail.html") {
    return (
      <RoleShell {...commonProps}>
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
