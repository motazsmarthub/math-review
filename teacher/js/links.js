// The link with the pupils' review program (same site, its own folders g6/ and g7/). Later the two may become tabs of one app.
const SITE = 'https://motazsmarthub.github.io/math-review/';
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
export const REVIEW_GRADES = ['6', '7'];
export function reviewBase() { return LOCAL.test(location.hostname) ? SITE : new URL('../', location.href).href; }
export function reviewFor(grade) { return REVIEW_GRADES.includes(String(grade)) ? reviewBase() + 'g' + grade + '/index.html' : reviewBase() + 'index.html'; }
export const GRADE_NAME = { 6: 'السادس', 7: 'السابع', 8: 'الثامن', 9: 'التاسع' };
