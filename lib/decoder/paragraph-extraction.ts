// Key-phrase extraction for "Evidence my paragraph". Rule-based, no AI.
//
// Why this no longer reuses extractComponents (the question decoder):
// a question is a command verb followed by noun-phrase lists, so splitting
// on commas and "and" works. A student's paragraph is ordinary prose, full
// of clause verbs ("allows", "raise", "play", "creating", "report"). The
// old approach kept those verbs inside six-word labels and then sent four
// of those labels, about 20 words, to OpenAlex as one query. Found in the
// 10 December 2026 site test: a paragraph on psychological safety, line
// managers, absence and engagement returned a hospital leadership thesis,
// a study of children aged 6-10 and a Hurricane Katrina turnover thesis.
//
// The approach here: treat stopwords and common clause verbs as phrase
// BOUNDARIES rather than just deleting them, so what is left between them
// is a run of content words, which in English academic prose is almost
// always a noun phrase ("psychological safety", "line managers",
// "supportive leadership"). Multi-word phrases rank first because they
// carry the most specific topic signal; single words fill in after.

const BOUNDARY_WORDS = new Set([
  // Articles, pronouns, determiners, conjunctions, prepositions.
  "the", "a", "an", "of", "and", "or", "to", "for", "in", "on", "with", "your", "you",
  "is", "are", "be", "how", "what", "why", "does", "do", "their", "its", "as", "at",
  "by", "from", "that", "this", "these", "those", "into", "it", "they", "them", "we",
  "our", "us", "he", "she", "his", "her", "i", "my", "me", "there", "here", "which",
  "who", "whom", "whose", "when", "where", "while", "whilst", "if", "because", "since",
  "although", "though", "but", "so", "than", "then", "thus", "therefore", "however",
  "moreover", "furthermore", "also", "such", "both", "either", "neither", "each",
  "every", "all", "any", "some", "many", "much", "more", "most", "less", "least",
  "other", "others", "another", "about", "over", "under", "after", "before", "between",
  "among", "through", "within", "without", "despite", "upon", "towards", "toward",
  "against", "during", "across", "around", "via", "per", "not", "no", "only", "just",
  "very", "often", "usually", "always", "never", "can", "could", "may", "might", "will",
  "would", "should", "must", "shall", "has", "have", "had", "having", "was", "were",
  "am", "been", "being", "did", "doing", "done", "get", "gets", "got",
  // Common clause verbs in student prose. Deliberately only verb forms
  // that are rarely part of an HR concept name, so "support" (social
  // support) and "learning" (organisational learning) stay usable.
  "allow", "allows", "allowed", "allowing", "enable", "enables", "enabled", "enabling",
  "raise", "raises", "raised", "raising", "play", "plays", "played", "playing",
  "create", "creates", "created", "creating", "report", "reports", "reported",
  "reporting", "show", "shows", "showed", "shown", "suggest", "suggests", "suggested",
  "argue", "argues", "argued", "found", "find", "finds", "indicate", "indicates",
  "indicated", "lead", "leads", "led", "leading", "help", "helps", "helped", "make",
  "makes", "made", "making", "take", "takes", "taken", "give", "gives", "given",
  "become", "becomes", "became", "seem", "seems", "appear", "appears", "tend", "tends",
  "need", "needs", "use", "uses", "used", "using", "include", "includes", "including",
  "improve", "improves", "improved", "increase", "increases", "increased", "reduce",
  "reduces", "reduced", "affect", "affects", "affected", "influence", "influences",
  "influenced", "shape", "shapes", "shaped", "drive", "drives", "driven", "promote",
  "promotes", "promoted", "contribute", "contributes", "contributed", "ensure",
  "ensures", "supports", "supported", "creates", "remain", "remains", "means",
  // Evaluative filler that adds no topic signal.
  "key", "important", "significant", "significantly", "crucial", "critical",
  "critically", "essential", "major", "main", "greater", "higher", "lower", "better",
  "worse", "positive", "negative", "positively", "negatively", "strong", "strongly",
  "clear", "clearly", "likely", "role", "roles", "way", "ways", "example", "instance",
  "evidence", "research", "studies", "study", "authors", "literature", "fear",
  "particularly", "especially", "overall", "level", "levels", "range", "number",
  "people", "things", "thing", "lot", "new", "own", "same", "different", "various",
  "one", "two", "three", "four", "five", "extent", "impact", "effect", "effects",
  "affecting", "factors", "factor", "aspects", "aspect",
]);

const MAX_PHRASE_WORDS = 3;

export interface ParagraphPhrase {
  phrase: string;
  words: number;
  position: number;
}

// Ordered, de-duplicated key phrases: multi-word phrases first (in the order
// they appear), then single words. Returns [] when nothing usable is found.
export function extractParagraphSearchTerms(paragraph: string): string[] {
  return extractParagraphPhrases(paragraph).map((p) => p.phrase);
}

export function extractParagraphPhrases(paragraph: string): ParagraphPhrase[] {
  // Citations like "(Edmondson, 1999)" are metadata, not topic.
  const cleaned = paragraph
    .replace(/\([^)]*\d{4}[^)]*\)/g, " ")
    .replace(/[\u2019']s\b/g, "")
    // Clause punctuation ends a phrase: "...in teams. Line managers..."
    // must not become "teams line managers".
    .replace(/[.,;:!?()[\]"\u201c\u201d]/g, " | ")
    .toLowerCase();

  const tokens = cleaned
    .split(/\s+/)
    .map((t) => (t === "|" ? "|" : t.replace(/[^a-z\u00e0-\u024f-]/g, "")))
    .filter(Boolean);

  const phrases: ParagraphPhrase[] = [];
  let run: string[] = [];
  let runStart = 0;

  const flush = (index: number) => {
    // Long runs are split into chunks of at most MAX_PHRASE_WORDS, keeping
    // the trailing words, since English noun phrases put the head noun last.
    while (run.length > 0) {
      let chunk = run.length > MAX_PHRASE_WORDS ? run.slice(-MAX_PHRASE_WORDS) : run;
      // "support" opening a phrase is almost always the verb ("can support
      // talent retention"); inside a phrase it is usually the noun ("social
      // support", "organisational support"), so only the leading one goes.
      if (chunk.length > 1 && /^supports?$/.test(chunk[0])) chunk = chunk.slice(1);
      const phrase = chunk.join(" ");
      if (phrase.replace(/\s/g, "").length >= 4) {
        phrases.push({ phrase, words: chunk.length, position: runStart });
      }
      run = run.length > MAX_PHRASE_WORDS ? run.slice(0, -MAX_PHRASE_WORDS) : [];
    }
    runStart = index + 1;
  };

  tokens.forEach((raw, index) => {
    const word = raw.replace(/^-+|-+$/g, "");
    const isBoundary = raw === "|" || !word || word.length < 3 || BOUNDARY_WORDS.has(word) || /^\d/.test(word);
    if (isBoundary) {
      flush(index);
    } else {
      if (run.length === 0) runStart = index;
      run.push(word);
    }
  });
  flush(tokens.length);

  const seen = new Set<string>();
  const unique = phrases.filter((p) => {
    if (seen.has(p.phrase)) return false;
    seen.add(p.phrase);
    return true;
  });

  const multi = unique.filter((p) => p.words > 1);
  // A single word already inside a chosen multi-word phrase adds nothing.
  const inMulti = new Set(multi.flatMap((p) => p.phrase.split(" ")));
  const single = unique.filter((p) => p.words === 1 && !inMulti.has(p.phrase));

  return [...multi, ...single].slice(0, 8);
}
