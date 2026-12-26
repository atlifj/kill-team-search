// Compares operative names that are written in different ways on different cards.
export const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[‑–]/g, "-").replace(/[’‘'`]/g, "");
export const tokens = s => plain(s).split(/[\s-]+/).filter(Boolean);
export const hasAllWords = (text, words) => words.every(w => tokens(text).includes(w));

// "BLOODED CHIEFTAIN" -> "Traitor Chieftain": the longest ending of the name that fits one operative.
export function matchOperative(name, titles) {
  const wanted = tokens(name);
  for (let i = 0; i < wanted.length; i++) {
    const fits = titles.filter(t => hasAllWords(t, wanted.slice(i)));
    if (fits.length) return fits.sort((a, b) => tokens(a).length - tokens(b).length)[0];
  }
  return null;
}

// The name in capital letters at the start of a line.
export const capsName = text => text.match(/^[^a-z]*?(?=\s*(?:\(|operatives?\b|with\b|$))/)?.[0].trim() || "";

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
export const toNumber = word => NUMBERS[word?.toLowerCase()] ?? Number(word);
