import React, { useDeferredValue, useState } from "react";
import {
  PATHS,
  api,
  clearSession,
  computeAgeLabel,
  formatDate,
  formatDateTime,
} from "../api.js";
import { navigate } from "../router.js";
import { EmptyState, Panel, RoleShell, StatusPill, sessionName } from "../components/ui.jsx";
import { useRemote } from "../hooks/useRemote.js";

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
    navigate(`${PATHS.pediatreRecord}?id=${patientId}&refresh=${Date.now()}`);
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

export function DashboardPediatre({ session, page, search }) {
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
        subtitle="Chaque écran clinique dispose maintenant d'une vraie variante React dédiée."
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
              {!highlighted.length ? <EmptyState message="Aucun patient encore affecté à ce compte." /> : null}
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
                    <span>{index + 1}</span>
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
