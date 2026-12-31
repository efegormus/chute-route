// Compares two groups on one yes/no result. Small groups are the normal case here, so it uses Fisher's exact test and Newcombe's interval instead of a t-test.
const Z = 1.96, lf = [0]; const lfact = n => { for (let i = lf.length; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i); return lf[n]; };
const choose = (n, k) => lfact(n) - lfact(k) - lfact(n - k);
/* Two-sided p: how often chance alone gives a split at least this unlikely. a of n in A, b of m in B */
export function fisher(a, n, b, m) {
  const k = a + b, prob = i => Math.exp(choose(n, i) + choose(m, k - i) - choose(n + m, k)), seen = prob(a); let p = 0;
  for (let i = Math.max(0, k - m); i <= Math.min(n, k); i++) if (prob(i) <= seen * (1 + 1e-7)) p += prob(i);
  return Math.min(1, p);
}
export function wilson(x, n) { const p = x / n, d = 1 + Z * Z / n, c = p + Z * Z / (2 * n), h = Z * Math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)); return [Math.max(0, (c - h) / d), Math.min(1, (c + h) / d)]; }
/* 95% interval for B minus A */
export function difference(a, n, b, m) { const p = a / n, q = b / m, [l1, u1] = wilson(a, n), [l2, u2] = wilson(b, m), d = q - p; return [d, d - Math.hypot(q - l2, u1 - p), d + Math.hypot(u2 - q, p - l1)]; }
/* Players needed in each group to see p become q, with 80% power at the 5% level */
export const needed = (p, q) => Math.ceil((1.96 + .8416) ** 2 * (p * (1 - p) + q * (1 - q)) / (p - q) ** 2);
