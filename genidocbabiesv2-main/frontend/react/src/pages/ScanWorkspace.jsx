import React, { useEffect, useState } from "react";
import { api, computeAgeLabel } from "../api.js";
import { navigate } from "../router.js";
import { EmptyState, Logo, Panel } from "../components/ui.jsx";

export function ScanWorkspace({ session, search }) {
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
