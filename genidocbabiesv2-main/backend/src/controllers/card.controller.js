const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const db = require("../db");

const CARD_ISSUER = "GeniDoc Hayat";
const CARD_SECRET = process.env.CARD_JWT_SECRET || process.env.JWT_SECRET || "genidoc-secret-key-2024";

function getUserDbId(user) {
  return user?.genidoc_user_id || user?.user_id || null;
}

function getUserRole(user) {
  return String(user?.role || "").toUpperCase();
}

function buildExpiresAt(days = 365) {
  const value = Number(days);
  const ttlDays = Number.isFinite(value) && value > 0 ? Math.min(value, 3650) : 365;
  return new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
}

function buildSignedCardToken(card) {
  const expiresAt = Math.floor(new Date(card.expires_at).getTime() / 1000);
  return jwt.sign(
    {
      cid: card.card_uid,
      pid: card.genidoc_enfant_id,
      iss: CARD_ISSUER,
      scope: "digital-card",
      exp: expiresAt,
    },
    CARD_SECRET,
    { algorithm: "HS256" },
  );
}

function readOptionalViewer(req) {
  if (req.user) return req.user;

  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "genidoc-secret-key-2024");
  } catch {
    return null;
  }
}

async function userHasPatientAccess(user, patientId) {
  const role = getUserRole(user);
  const userId = getUserDbId(user);

  if (!userId || !patientId) return false;
  if (role === "ADMIN") return true;

  if (role === "PEDIATRE") {
    const [rows] = await db.execute(
      "SELECT 1 FROM genidoc_pediatre_enfant WHERE genidoc_user_id = :userId AND genidoc_enfant_id = :patientId LIMIT 1",
      { userId, patientId },
    );
    return rows.length > 0;
  }

  if (role === "TUTEUR") {
    const [rows] = await db.execute(
      "SELECT 1 FROM genidoc_tuteur_enfant WHERE genidoc_user_id = :userId AND genidoc_enfant_id = :patientId LIMIT 1",
      { userId, patientId },
    );
    return rows.length > 0;
  }

  return false;
}

async function getPatientIdentity(patientId) {
  const [rows] = await db.execute(
    "SELECT * FROM genidoc_enfant WHERE genidoc_enfant_id = :patientId LIMIT 1",
    { patientId },
  );

  return rows[0] || null;
}

async function getPatientContacts(patientId) {
  try {
    const [rows] = await db.execute(
      `SELECT au.nom, au.prenom, tp.telephone, te.relation
       FROM genidoc_tuteur_enfant te
       JOIN genidoc_auth_users au ON au.genidoc_user_id = te.genidoc_user_id
       LEFT JOIN genidoc_tuteur_profile tp ON tp.genidoc_user_id = te.genidoc_user_id
       WHERE te.genidoc_enfant_id = :patientId`,
      { patientId },
    );
    return rows;
  } catch (error) {
    console.warn("Unable to load patient contacts:", error.message);
    return [];
  }
}

async function getPatientTimeline(patientId) {
  const [vitals] = await db.execute(
    "SELECT * FROM genidoc_vital_enfant WHERE genidoc_enfant_id = :patientId ORDER BY measured_at DESC",
    { patientId },
  );
  const [consultations] = await db.execute(
    "SELECT * FROM genidoc_consultation WHERE genidoc_enfant_id = :patientId ORDER BY consulted_at DESC",
    { patientId },
  );
  const [vaccinations] = await db.execute(
    `SELECT ve.*, vc.vaccin_nom
     FROM genidoc_vaccination_enfant ve
     LEFT JOIN genidoc_vaccin_catalog vc ON vc.genidoc_vaccin_id = ve.genidoc_vaccin_id
     WHERE ve.genidoc_enfant_id = :patientId
     ORDER BY ve.vaccinated_at DESC`,
    { patientId },
  );

  return { vitals, consultations, vaccinations };
}

async function writeAuditLog({
  cardUid,
  patientId,
  viewer,
  accessLevel,
  context,
  eventName,
  outcome = "SUCCESS",
}) {
  try {
    await db.execute(
      `INSERT INTO genidoc_card_audit_logs
       (audit_id, card_uid, genidoc_enfant_id, viewer_user_id, viewer_role, access_level, scan_context, event_name, outcome, created_at)
       VALUES (:auditId, :cardUid, :patientId, :viewerUserId, :viewerRole, :accessLevel, :context, :eventName, :outcome, :createdAt)`,
      {
        auditId: crypto.randomUUID(),
        cardUid,
        patientId,
        viewerUserId: getUserDbId(viewer),
        viewerRole: getUserRole(viewer) || "ANONYMOUS",
        accessLevel,
        context,
        eventName,
        outcome,
        createdAt: new Date().toISOString(),
      },
    );
  } catch (error) {
    console.warn("Unable to write card audit log:", error.message);
  }
}

function resolveFrontendBase(req) {
  const forwardedHost = req.headers["x-forwarded-host"];
  const host = forwardedHost || req.headers.host;
  if (!host) return null;

  const protocol = req.headers["x-forwarded-proto"] || "https";
  return `${protocol}://${host}`;
}

function buildEmergencyPayload(patient, timeline, contacts) {
  const latestVital = timeline.vitals[0] || null;
  const latestConsultation = timeline.consultations[0] || null;

  return {
    patient: {
      id: patient.genidoc_enfant_id,
      nom: patient.nom,
      prenom: patient.prenom,
      sexe: patient.sexe,
      date_naissance: patient.date_naissance,
      groupe_sanguin: patient.groupe_sanguin || "Inconnu",
      age_label: patient.date_naissance ? null : null,
    },
    emergency_summary: {
      allergies: patient.allergies || patient.allergies_connues || null,
      groupe_sanguin: patient.groupe_sanguin || "Inconnu",
      latest_vital: latestVital,
      latest_consultation: latestConsultation
        ? {
            consulted_at: latestConsultation.consulted_at,
            motif: latestConsultation.motif,
            diagnostic: latestConsultation.diagnostic,
          }
        : null,
      contacts: contacts.map((contact) => ({
        nom: contact.nom,
        prenom: contact.prenom,
        relation: contact.relation,
        telephone: contact.telephone || "Non renseigné",
      })),
    },
  };
}

function buildClinicalPayload(patient, timeline, contacts) {
  const emergency = buildEmergencyPayload(patient, timeline, contacts);

  return {
    patient: {
      id: patient.genidoc_enfant_id,
      nom: patient.nom,
      prenom: patient.prenom,
      sexe: patient.sexe,
      date_naissance: patient.date_naissance,
      groupe_sanguin: patient.groupe_sanguin || "Inconnu",
    },
    emergency_summary: emergency.emergency_summary,
    vitals: timeline.vitals,
    consultations: timeline.consultations,
    vaccinations: timeline.vaccinations,
  };
}

async function attachCard(req, res) {
  const patientId = Number(req.body.patient_id || req.body.enfant_id);
  const expiresAt = buildExpiresAt(req.body.validity_days);
  const issuedBy = getUserDbId(req.user);

  if (!patientId) {
    return res.status(400).json({ message: "patient_id est obligatoire" });
  }

  const patient = await getPatientIdentity(patientId);
  if (!patient) {
    return res.status(404).json({ message: "Patient introuvable" });
  }

  const accessGranted = await userHasPatientAccess(req.user, patientId);
  if (!accessGranted && getUserRole(req.user) !== "ADMIN") {
    return res.status(403).json({ message: "Accès refusé pour cette carte" });
  }

  const cardUid = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    await db.execute(
      `UPDATE genidoc_cards
       SET status = 'REPLACED', updated_at = :updatedAt
       WHERE genidoc_enfant_id = :patientId AND status = 'ACTIVE'`,
      { patientId, updatedAt: now },
    );

    await db.execute(
      `INSERT INTO genidoc_cards
       (card_uid, genidoc_enfant_id, issued_by_user_id, card_label, status, expires_at, created_at, updated_at)
       VALUES (:cardUid, :patientId, :issuedBy, :cardLabel, 'ACTIVE', :expiresAt, :createdAt, :updatedAt)`,
      {
        cardUid,
        patientId,
        issuedBy,
        cardLabel: req.body.card_label || "Carte digitale GeniDoc Hayat",
        expiresAt: expiresAt.toISOString(),
        createdAt: now,
        updatedAt: now,
      },
    );
  } catch (error) {
    return res.status(500).json({
      message: "Impossible de créer la carte. Vérifiez que les tables cards sont bien créées.",
      error: error.message,
    });
  }

  const card = {
    card_uid: cardUid,
    genidoc_enfant_id: patientId,
    expires_at: expiresAt.toISOString(),
  };
  const token = buildSignedCardToken(card);
  const frontendBase = resolveFrontendBase(req);
  const scanUrl = frontendBase
    ? `${frontendBase}/frontend/scan?token=${encodeURIComponent(token)}`
    : `/frontend/scan?token=${encodeURIComponent(token)}`;

  await writeAuditLog({
    cardUid,
    patientId,
    viewer: req.user,
    accessLevel: "CARD_ISSUED",
    context: "attach",
    eventName: "CARD_ATTACHED",
  });

  return res.status(201).json({
    success: true,
    card: {
      card_uid: cardUid,
      patient_id: patientId,
      patient_name: `${patient.prenom} ${patient.nom}`,
      status: "ACTIVE",
      expires_at: expiresAt.toISOString(),
      scan_url: scanUrl,
    },
    token,
  });
}

async function getActiveCard(req, res) {
  const patientId = Number(req.params.patientId);
  if (!patientId) {
    return res.status(400).json({ message: "patientId invalide" });
  }

  const accessGranted = await userHasPatientAccess(req.user, patientId);
  if (!accessGranted && getUserRole(req.user) !== "ADMIN") {
    return res.status(403).json({ message: "Accès refusé" });
  }

  const [rows] = await db.execute(
    `SELECT * FROM genidoc_cards
     WHERE genidoc_enfant_id = :patientId AND status = 'ACTIVE'
     ORDER BY created_at DESC
     LIMIT 1`,
    { patientId },
  );

  const card = rows[0];
  if (!card) {
    return res.status(404).json({ message: "Aucune carte active trouvée" });
  }

  const frontendBase = resolveFrontendBase(req);
  const token = buildSignedCardToken(card);

  return res.json({
    success: true,
    card: {
      ...card,
      scan_url: frontendBase
        ? `${frontendBase}/frontend/scan?token=${encodeURIComponent(token)}`
        : `/frontend/scan?token=${encodeURIComponent(token)}`,
    },
    token,
  });
}

async function processScan(req, res) {
  const { token, context = "clinical" } = req.body || {};
  if (!token) {
    return res.status(400).json({ message: "token est obligatoire" });
  }

  let payload;
  try {
    payload = jwt.verify(token, CARD_SECRET);
  } catch (error) {
    await writeAuditLog({
      cardUid: null,
      patientId: null,
      viewer: readOptionalViewer(req),
      accessLevel: "DENIED",
      context,
      eventName: "CARD_SCAN_FAILED",
      outcome: "INVALID_SIGNATURE",
    });
    return res.status(403).json({ message: "Signature de carte invalide" });
  }

  const cardUid = payload.cid;
  const patientId = Number(payload.pid);
  const viewer = readOptionalViewer(req);
  const viewerRole = getUserRole(viewer);

  const [cards] = await db.execute(
    "SELECT * FROM genidoc_cards WHERE card_uid = :cardUid LIMIT 1",
    { cardUid },
  );
  const card = cards[0];

  if (!card) {
    return res.status(404).json({ message: "Carte introuvable" });
  }

  if (card.status !== "ACTIVE") {
    await writeAuditLog({
      cardUid,
      patientId,
      viewer,
      accessLevel: "DENIED",
      context,
      eventName: "CARD_SCAN_FAILED",
      outcome: "REVOKED",
    });
    return res.status(403).json({
      message:
        "Cette carte a été révoquée pour des raisons de sécurité. Veuillez contacter l'administration.",
    });
  }

  if (card.expires_at && new Date(card.expires_at).getTime() < Date.now()) {
    return res.status(403).json({ message: "Carte expirée" });
  }

  const patient = await getPatientIdentity(patientId);
  if (!patient) {
    return res.status(404).json({ message: "Patient introuvable" });
  }

  const contacts = await getPatientContacts(patientId);
  const timeline = await getPatientTimeline(patientId);

  let accessLevel = "EMERGENCY";
  let data = buildEmergencyPayload(patient, timeline, contacts);

  if (viewerRole === "ADMIN" || viewerRole === "PEDIATRE") {
    const accessGranted = await userHasPatientAccess(viewer, patientId);
    if (accessGranted || viewerRole === "ADMIN") {
      accessLevel = "CLINICAL";
      data = buildClinicalPayload(patient, timeline, contacts);
    }
  } else if (viewerRole === "TUTEUR") {
    const accessGranted = await userHasPatientAccess(viewer, patientId);
    if (accessGranted) {
      accessLevel = "GUARDIAN";
      data = buildClinicalPayload(patient, timeline, contacts);
    }
  } else if (String(context).toLowerCase() === "clinical") {
    accessLevel = "EMERGENCY";
  }

  await db.execute(
    "UPDATE genidoc_cards SET last_scanned_at = :scannedAt, updated_at = :updatedAt WHERE card_uid = :cardUid",
    {
      cardUid,
      scannedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  );

  await writeAuditLog({
    cardUid,
    patientId,
    viewer,
    accessLevel,
    context,
    eventName: "CARD_SCANNED",
  });

  return res.json({
    success: true,
    access_level: accessLevel,
    scan_context: context,
    redirect_path:
      accessLevel === "CLINICAL" || accessLevel === "GUARDIAN"
        ? `/frontend/pediatre/patient-record?id=${patientId}`
        : null,
    data,
  });
}

async function revokeCard(req, res) {
  const cardUid = req.params.cardUid;
  if (!cardUid) {
    return res.status(400).json({ message: "Identifiant de carte manquant" });
  }

  const [rows] = await db.execute(
    "SELECT * FROM genidoc_cards WHERE card_uid = :cardUid LIMIT 1",
    { cardUid },
  );
  const card = rows[0];

  if (!card) {
    return res.status(404).json({ message: "Carte introuvable" });
  }

  const accessGranted = await userHasPatientAccess(req.user, card.genidoc_enfant_id);
  if (!accessGranted && getUserRole(req.user) !== "ADMIN") {
    return res.status(403).json({ message: "Accès refusé" });
  }

  await db.execute(
    `UPDATE genidoc_cards
     SET status = 'REVOKED', revoked_at = :revokedAt, updated_at = :updatedAt
     WHERE card_uid = :cardUid`,
    {
      cardUid,
      revokedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  );

  await writeAuditLog({
    cardUid,
    patientId: card.genidoc_enfant_id,
    viewer: req.user,
    accessLevel: "REVOKED",
    context: "revoke",
    eventName: "CARD_REVOKED",
  });

  return res.json({ success: true, message: "Carte révoquée" });
}

module.exports = {
  attachCard,
  getActiveCard,
  processScan,
  revokeCard,
};
