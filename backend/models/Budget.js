import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  category: { type: String, required: true, trim: true },
  limit: { type: Number, required: true, min: 1 },
  month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ } // YYYY-MM
}, { timestamps: true });

// One budget per category per month per user
budgetSchema.index({ userId: 1, month: 1, category: 1 }, { unique: true });

export default mongoose.model("Budget", budgetSchema);
