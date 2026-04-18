import React from "react";
import { PATHS, api, loadSession, saveSession } from "../api.js";
import { navigate } from "../router.js";
import { UploadStep } from "../components/ui.jsx";
import { DashboardAdmin } from "./AdminPages.jsx";
import { DashboardTuteur } from "./TuteurPages.jsx";

export function OnboardingAdmin({ page }) {
  if (page === "index.html" || page === "medecins.html" || page === "organisation.html" || page === "pediatres-validation.html" || page === "pediatres-detail.html" || page === "rapports.html" || page === "settings.html") {
    const session = loadSession();
    return <DashboardAdmin session={session} page={page} />;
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
          navigate("/frontend/onboarding/admin/documents");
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
          navigate("/frontend/onboarding/admin/gestion-medecins");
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

export function OnboardingPediatre({ page }) {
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
          navigate("/frontend/onboarding/pediatre/documents");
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
          navigate("/frontend/onboarding/pediatre/status");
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

export function OnboardingTuteur({ page }) {
  if (page === "index.html" || page === "enfants.html" || page === "enfant-detail.html" || page === "carnet-upload.html" || page === "profil.html" || page === "rendezvous.html" || page === "settings.html") {
    const session = loadSession();
    return <DashboardTuteur session={session} page={page} />;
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
          navigate("/frontend/onboarding/tuteur/carnet");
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
          navigate("/frontend/onboarding/tuteur/confirmation");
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
