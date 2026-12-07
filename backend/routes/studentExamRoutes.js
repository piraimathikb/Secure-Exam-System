
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  startExam,
  getExamQuestions,
  saveAnswer,
  submitExam
} = require("../controllers/studentExamController");

// Start an examination (students only)
router.post(
  "/:examinationId/start",
  protect,
  allowRoles("student"),
  startExam
);

// Fetch examination questions
router.get(
  "/:examinationId/questions",
  protect,
  allowRoles("student"),
  getExamQuestions
);

// Save student answers
router.post(
  "/:examinationId/save-answer",
  protect,
  allowRoles("student"),
  saveAnswer
);

// Submit exam
router.post(
  "/:examinationId/submit",
  protect,
  allowRoles("student"),
  submitExam
);

module.exports = router;
