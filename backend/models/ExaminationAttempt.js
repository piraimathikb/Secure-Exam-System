
const mongoose = require("mongoose");

const examinationAttemptSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    examinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Examination",
      required: true,
      index: true,
    },

    answers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },

        selectedAnswer: {
          type: String,
          default: "",
        },
      },
    ],

    startedAt: {
      type: Date,
      default: Date.now,
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    obtainedMarks: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["in-progress", "submitted", "evaluated"],
      default: "in-progress",
    },
  },
  {
    timestamps: true,
  }
);

examinationAttemptSchema.index(
  { studentId: 1, examinationId: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "ExaminationAttempt",
  examinationAttemptSchema
);
