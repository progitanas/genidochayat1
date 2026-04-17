const express = require("express");

const { auth } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");
const cardController = require("../controllers/card.controller");

const router = express.Router();
const safe = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch((error) => {
    console.error("Card route error:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  });

router.post("/scan", safe(cardController.processScan));
router.post("/attach", auth, requireRole("ADMIN", "PEDIATRE"), safe(cardController.attachCard));
router.get("/patient/:patientId/active", auth, requireRole("ADMIN", "PEDIATRE", "TUTEUR"), safe(cardController.getActiveCard));
router.delete("/:cardUid", auth, requireRole("ADMIN", "PEDIATRE", "TUTEUR"), safe(cardController.revokeCard));

module.exports = router;
