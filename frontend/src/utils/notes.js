// Each module takes the colour of an Indian banknote denomination.
export const NOTE_BY_PATH = {
  "/": "sage",          // ₹500
  "/transactions": "lime", // ₹20
  "/budgets": "lav",    // ₹100
  "/predictions": "pink", // ₹2000
  "/analytics": "sky",  // ₹50
  "/savings": "sun"     // ₹200
};
export const noteFor = (pathname) => NOTE_BY_PATH[pathname] || "sage";
