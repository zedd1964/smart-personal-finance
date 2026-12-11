import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema({
  amount: { type: Number, required: true }, // positive = deposit, negative = withdrawal
  note: { type: String, default: "", trim: true },
  date: { type: Date, default: Date.now }
}, { _id: true });

const savingsGoalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  targetAmount: { type: Number, required: true, min: 1 },
  savedAmount: { type: Number, default: 0, min: 0 },
  deadline: { type: Date },
  notes: { type: String, default: "", trim: true },
  contributions: { type: [contributionSchema], default: [] }
}, { timestamps: true });

export default mongoose.model("SavingsGoal", savingsGoalSchema);
