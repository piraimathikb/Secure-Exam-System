
const StudentExamAttempt = require("../models/StudentExamAttempt");
const Examination = require("../models/Examination");
const Question = require("../models/Question");

// Start an examination
const startExam = async (req, res) => {
  try {
    const { examinationId } = req.params;
    const studentId = req.user.id;

    const examination = await Examination.findById(examinationId);

    if (!examination || examination.status !== "published") {
      return res.status(404).json({
        success: false,
        message: "Published examination not found",
      });
    }

    let attempt = await StudentExamAttempt.findOne({
      studentId,
      examinationId,
    });

    if (attempt) {
      return res.json({
        success: true,
        message: "Existing examination attempt retrieved",
        attempt,
      });
    }

    const questions = await Question.find({ examinationId }).select("_id");

    if (!questions.length) {
      return res.status(404).json({
        success: false,
        message: "No questions available",
      });
    }

    const questionOrder = questions.map((question) => question._id);

    // Shuffle question order
    for (let i = questionOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [questionOrder[i], questionOrder[j]] = [
        questionOrder[j],
        questionOrder[i],
      ];
    }

    const startedAt = new Date();
    const expiresAt = new Date(
      startedAt.getTime() + examination.duration * 60 * 1000
    );

    attempt = await StudentExamAttempt.create({
      studentId,
      examinationId,
      questionOrder,
      startedAt,
      expiresAt,
    });

    res.status(201).json({
      success: true,
      message: "Examination started successfully",
      attempt,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to start examination",
      error: error.message,
    });
  }
};


// Fetch examination questions securely
const getExamQuestions = async (req, res) => {
  try {
    const { examinationId } = req.params;
    const studentId = req.user.id;

    const attempt = await StudentExamAttempt.findOne({
      studentId,
      examinationId,
      status: "in_progress",
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "No active examination attempt found. Start the exam first.",
      });
    }

    if (new Date() >= attempt.expiresAt) {
      attempt.status = "expired";
      await attempt.save();

      return res.status(403).json({
        success: false,
        message: "Examination time has expired",
      });
    }

    // Fetch only student-visible question fields
    const questions = await Question.find({
      _id: { $in: attempt.questionOrder },
    }).select("_id questionText options marks");

    // Preserve randomized question order
    const orderedQuestions = attempt.questionOrder
      .map((id) =>
        questions.find((question) => question._id.equals(id))
      )
      .filter(Boolean);

    res.json({
      success: true,
      examinationId,
      expiresAt: attempt.expiresAt,
      questions: orderedQuestions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch examination questions",
      error: error.message,
    });
  }
};

// Save a student's answer
const saveAnswer = async (req, res) => {
  try {
    const { examinationId } = req.params;
    const { questionId, selectedAnswer } = req.body;
    const studentId = req.user.id;

    if (!questionId || typeof selectedAnswer !== "string") {
      return res.status(400).json({
        success: false,
        message: "Question ID and selected answer are required",
      });
    }

    const attempt = await StudentExamAttempt.findOne({
      studentId,
      examinationId,
      status: "in_progress",
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Active examination attempt not found",
      });
    }

    if (new Date() >= attempt.expiresAt) {
      attempt.status = "expired";
      await attempt.save();

      return res.status(403).json({
        success: false,
        message: "Examination time has expired",
      });
    }

    const question = await Question.findOne({
      _id: questionId,
      examinationId,
    });

    if (
      !question ||
      !attempt.questionOrder.some((id) => id.equals(question._id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid question for this examination",
      });
    }

    if (
      selectedAnswer !== "" &&
      !question.options.includes(selectedAnswer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid answer option",
      });
    }

    const existingAnswer = attempt.answers.find(
      (answer) => answer.questionId.equals(question._id)
    );

    if (existingAnswer) {
      existingAnswer.selectedAnswer = selectedAnswer;
    } else {
      attempt.answers.push({
        questionId: question._id,
        selectedAnswer,
      });
    }

    await attempt.save();

    res.json({
      success: true,
      message: "Answer saved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to save answer",
      error: error.message,
    });
  }
};


// Submit examination and calculate result
const submitExam = async (req, res) => {
  try {
    const { examinationId } = req.params;
    const studentId = req.user.id;

    const attempt = await StudentExamAttempt.findOne({
      studentId,
      examinationId,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Examination attempt not found",
      });
    }

    // Prevent duplicate submissions
    if (attempt.status === "submitted") {
      return res.json({
        success: true,
        message: "Examination already submitted",
        result: {
          score: attempt.score,
          totalMarks: attempt.totalMarks,
        },
      });
    }

    if (attempt.status !== "in_progress") {
      return res.status(403).json({
        success: false,
        message: "Examination attempt is no longer active",
      });
    }

    // Enforce examination expiry
    if (new Date() >= attempt.expiresAt) {
      attempt.status = "expired";
      await attempt.save();

      return res.status(403).json({
        success: false,
        message: "Examination time has expired",
      });
    }

    // Fetch original questions and correct answers internally
    const questions = await Question.find({
      _id: { $in: attempt.questionOrder },
    });

    let score = 0;
    let totalMarks = 0;

    questions.forEach((question) => {
      totalMarks += question.marks;

      const studentAnswer = attempt.answers.find(
        (answer) => answer.questionId.equals(question._id)
      );

      if (
        studentAnswer &&
        studentAnswer.selectedAnswer === question.correctAnswer
      ) {
        score += question.marks;
      }
    });

    // Save evaluated result
    attempt.score = score;
    attempt.totalMarks = totalMarks;
    attempt.status = "submitted";
    attempt.submittedAt = new Date();

    await attempt.save();

    res.json({
      success: true,
      message: "Examination submitted successfully",
      result: {
        score,
        totalMarks,
        submittedAt: attempt.submittedAt,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to submit examination",
      error: error.message,
    });
  }
};

module.exports = {
  startExam,
  getExamQuestions,
  saveAnswer,
  submitExam,
};

