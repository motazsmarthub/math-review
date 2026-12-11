// THE MATHS HOOK for «مراجعة الرياضيات».
//
// askQuestion(context) is the ONE place where the review program can put a maths question inside the game
// (as a help or a reward). The game calls it and waits for the answer (a value or a Promise).
//
//   context = { reason: 'lost', wave, score }   today: called once when the team is lost, before the lost card
//   (more reasons can be added in js/screens/runner.js: search for "MATHS HOOK")
//
// Return null = nothing to ask (the game goes on as it is). Later, return e.g. { correct: true } and act on it
// at the call site. The host page can replace it: window.askQuestion = async (ctx) => { ... }.
export async function askQuestion(context) {
  if (typeof window.askQuestion === 'function') return window.askQuestion(context);
  return null;
}
