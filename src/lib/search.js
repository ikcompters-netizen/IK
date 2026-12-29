// Typo-tolerant catalogue search.
//
// Every query token has to match some word in the product, so "thinkpd t14"
// still finds the ThinkPad T14 while "thinkpd mouse" finds nothing. Short
// tokens must match exactly or as a prefix; only longer tokens get the
// edit-distance allowance, which keeps "--" or "i5" from matching everything.

const KEEP = /[a-z0-9.]+/g;

export function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .trim();
}

export function tokenize(text) {
  return normalize(text).match(KEEP) || [];
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }
    previous = current;
  }
  return previous[b.length];
}

export function allowedDistance(token) {
  // Longer words tolerate two edits ("macbuk" -> "macbook"); short ones none,
  // so "i5" or "usb" never matches unrelated text.
  if (token.length >= 6) return 2;
  if (token.length >= 4) return 1;
  return 0;
}

/** 3 = prefix, 2 = substring, 1 = one or two typos, 0 = no match. */
export function wordScore(word, token) {
  if (!word || !token) return 0;
  if (word === token) return 4;
  if (word.startsWith(token)) return 3;
  if (token.length >= 3 && word.includes(token)) return 2;
  const allowance = allowedDistance(token);
  if (allowance && levenshtein(word, token) <= allowance) return 1;
  return 0;
}

export function haystack(p) {
  return [
    p.name,
    p.spec,
    p.category,
    p.condition,
    p.processor,
    p.graphics,
    ...Object.values(p.details || {}),
  ]
    .filter(Boolean)
    .join(" ");
}

/** null when the product does not match every token. */
export function scoreProduct(product, query) {
  const tokens = tokenize(query);
  if (!tokens.length) return 0;
  const words = tokenize(haystack(product));
  if (!words.length) return null;

  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const word of words) {
      const score = wordScore(word, token);
      if (score > best) best = score;
      if (best === 4) break;
    }
    if (!best) return null;
    total += best;
  }

  const name = normalize(product.name);
  if (name.startsWith(normalize(query))) total += 6;
  else if (tokens.every((token) => tokenize(product.name).includes(token)))
    total += 3;
  return total;
}

export function searchProducts(products, query) {
  if (!normalize(query)) return products;
  return products
    .map((product) => ({ product, score: scoreProduct(product, query) }))
    .filter((row) => row.score !== null)
    .sort((a, b) => b.score - a.score)
    .map((row) => row.product);
}

export function suggestProducts(products, query, limit = 6) {
  return searchProducts(products, query).slice(0, limit);
}
