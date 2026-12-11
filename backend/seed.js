// Optional demo data: node seed.js   (creates demo@finsmart.test / Demo@12345)
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Transaction from "./models/Transaction.js";
import Budget from "./models/Budget.js";
import SavingsGoal from "./models/SavingsGoal.js";
import { monthKey } from "./utils/dates.js";
import { getMongoUri } from "./config/env.js";

await mongoose.connect(getMongoUri());

const email = "demo@finsmart.test";
await User.deleteOne({ email });
const user = await User.create({ name: "Demo User", email, password: await bcrypt.hash("Demo@12345", 12) });
const userId = user._id;

const cats = { Food: [3500, 5200], Transport: [1200, 2400], Rent: [15000, 15000], Shopping: [1500, 6000], Bills: [2500, 3500], Entertainment: [800, 2500] };
const tx = [];
const now = new Date();
for (let i = 5; i >= 0; i--) {
  const y = now.getFullYear(), m = now.getMonth() - i;
  tx.push({ userId, title: "Salary", amount: 50000 + (5 - i) * 1000, type: "income", category: "Salary", date: new Date(y, m, 1) });
  for (const [category, [min, max]] of Object.entries(cats)) {
    const parts = category === "Rent" ? 1 : 3;
    for (let p = 0; p < parts; p++) {
      const amount = Math.round((min + Math.random() * (max - min)) / parts);
      tx.push({ userId, title: `${category} expense`, amount, type: "expense", category, date: new Date(y, m, 2 + p * 8) });
    }
  }
}
await Transaction.insertMany(tx.filter(t => t.date <= now));

const month = monthKey(now);
await Budget.insertMany([["Food", 5000], ["Transport", 2000], ["Shopping", 3000], ["Entertainment", 2000], ["Rent", 15000]]
  .map(([category, limit]) => ({ userId, category, limit, month })));
await SavingsGoal.create([
  { userId, name: "Emergency fund", targetAmount: 100000, savedAmount: 40000, contributions: [{ amount: 40000, note: "Starting balance" }], deadline: new Date(now.getFullYear() + 1, 5, 1) },
  { userId, name: "Goa trip", targetAmount: 30000, savedAmount: 30000, contributions: [{ amount: 30000, note: "Done" }] }
]);
console.log("Seeded. Login: demo@finsmart.test / Demo@12345");
await mongoose.disconnect();
