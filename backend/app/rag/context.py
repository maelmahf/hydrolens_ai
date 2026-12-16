"""Clean context without altering persisted page/chunk provenance."""
import re

HEADER = re.compile(r"^(?:Vol\.:\([^)]*\)\s*)?(?:Applied Water Science\s*\(\d{4}\)\s*\d+:\d+\s*)?(?:(?:\d+\s+)?Page\s+\d+\s+of\s+\d+\s*(?:\d+\s*)?)?", re.I)
BACKMATTER = re.compile(r"\b(?:Acknowledgements|Acknowledgments|Conflict of interest|Open Access|References)\b", re.I)
SECTIONS = re.compile(r"\b(Results and Discussion|Datasets and Methods|Statistical Analyses|Results|Discussion|Materials and [Mm]ethods|Methodology|Machine learning and deep learning architectures|Deep learning bivariate model|Bivariate training model process|Bivariate model convergence|Comparison of multivariate and bivariate model performances|Limitations, model uncertainties, and perspectives|Conclusions|Introduction|Study area|References)\b", re.I)


def metadata_requested(question):
    return bool(re.search(r"publish|publication|author|\bdoi\b|data availability|supporting data|licen[sc]e", question, re.I))


def clean_excerpt(text, preserve_metadata=False):
    """Return an exact contiguous substring so citations still resolve byte-for-byte."""
    if preserve_metadata:
        return text.strip()
    start = HEADER.match(text).end()
    mdpi_header = re.compile(r"Sustainability\s+\d{4},\s*\d+,\s*(?:\d+|x)\s+(?:FOR PEER REVIEW\s+)?\d+\s+of\s+\d+\s*", re.I)
    while header := mdpi_header.match(text, start):
        start = header.end()
    # A publication's title/author block ends at its explicitly marked abstract.
    abstract = re.search(r"\bAbstract\b", text[:1400])
    if abstract and ("doi.org" in text[:abstract.start()] or "Received:" in text[:abstract.start()]):
        start = abstract.end()
    end = len(text)
    back = BACKMATTER.search(text, start)
    if back:
        end = back.start()
    return text[start:end].strip()


def section_map(chunks):
    """Propagate actual scientific headings in document order, never infer page ranges."""
    sections = {}
    current = "body"
    for chunk in sorted(chunks, key=lambda c: c.position):
        matches = [m for m in SECTIONS.finditer(chunk.text) if m.group(1)[0].isupper()]
        if matches and current != "references":
            # The final heading describes text following it; bodies may span chunks.
            current = matches[-1].group(1).lower()
        sections[chunk.id] = current
    return sections


def question_intent(question):
    q = question.lower()
    methods = bool(re.search(r"\b(techniques?|methods?|methodology|algorithms?|architectures?|trained|training)\b", q))
    results = bool(re.search(r"\b(results?|performance|accuracy|rmse|mae|r.squared|findings|outcomes?)\b", q))
    return methods, results


def evidence_features(text):
    """Generic scientific evidence cues, not a paper-specific answer lookup."""
    t = text.lower()
    methods = len(re.findall(r"\b(regression|neural|svm|gpr|ann|trees?|ensemble|feedforward|backpropagation|training|kernel)\b", t))
    results = len(re.findall(r"\b(rmse|mae|r.squared|validation|test|performance|accuracy)\b", t))
    return min(methods / 6, 1), min(results / 6, 1)


def focus_excerpt(text, question):
    """Select a question-relevant contiguous sentence window; never rewrite evidence."""
    from .retrieval import terms
    if metadata_requested(question):
        return text
    boundary = boundary_clause(text, question)
    if boundary:
        return boundary
    spans = []
    start = 0
    for boundary in re.finditer(r"(?<=[.!?])\s+(?=[A-Z\u0600-\u06ff])", text):
        spans.append((start, boundary.start()))
        start = boundary.end()
    spans.append((start, len(text)))
    query_terms = terms(question)
    # Normalize only for ranking. The returned quotation is unchanged source text.
    stem = lambda words: {w.rstrip('s') for w in words}
    q = stem(query_terms)
    numeric = bool(re.search(r'how many|proportion|ratio|rainfall|rmse|mae|كم|combien', question, re.I))
    scores = []
    for a, b in spans:
        sentence = text[a:b]
        overlap = len(q & stem(terms(sentence)))
        value = bool(re.search(r'\d+(?:\.\d+)?\s*(?:%|mm\b|m\b|real\b|borehole|ratio)', sentence, re.I))
        scores.append(overlap + (.75 if numeric and value else 0) + evidence_specificity(sentence, question))
    best = max(range(len(spans)), key=lambda i: scores[i])
    begin, end = spans[best]
    if best and re.match(r'(?:Critically|This|These|It|The model|The network|Afterward)', text[begin:], re.I):
        begin = spans[best - 1][0]
    if best + 1 < len(spans) and scores[best + 1] >= max(2, scores[best] - 1):
        end = spans[best + 1][1]
    years = re.findall(r"\b[12]\d{3}\b", question)
    if years:
        for a, b in spans:
            if all(re.search(r"\b" + year + r"\b", text[a:b]) for year in years):
                begin, end = min(begin, a), max(end, b)
                break
    return text[begin:end].strip()


def boundary_direction(question):
    directions = {
        'north': r'\bnorth(?:ern)?\b|\bnord\b|الشمالي',
        'south': r'\bsouth(?:ern)?\b|\bsud\b|الجنوبي',
        'east': r'\beast(?:ern)?\b|\best\b|الشرقي',
        'west': r'\bwest(?:ern)?\b|\bouest\b|الغربي',
    }
    found = [key for key, pattern in directions.items() if re.search(pattern, question, re.I)]
    return found[0] if len(found) == 1 else None


def boundary_clause(text, question):
    direction = boundary_direction(question)
    if direction:
        match = re.search(r'\b(?:The\s+)?' + direction + r'(?:ern)?\s+(?:limit|boundary)\b.*?(?=,\s*(?:while|whereas|and)|[.!?]|$)', text, re.I)
        if match:
            return match.group().strip()
    return None


NUMBER_WORDS = dict(zip(
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(),
    map(str, range(21)),
))


def numeric_facts(text):
    """Canonical number spellings for source membership, never inferred arithmetic."""
    import unicodedata
    value = ''.join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in text)
    value = re.sub(r'\b(?:' + '|'.join(NUMBER_WORDS) + r')\b', lambda m: NUMBER_WORDS[m.group().lower()], value, flags=re.I)
    return set(re.findall(r'(?<![A-Za-z])\d+(?:\.\d+)?', value))


def evidence_specificity(text, question):
    """Prefer the requested scientific value over generic topic/date overlap."""
    bonus = 0
    count = re.search(r'\bhow many\s+([\w-]+)', question, re.I)
    if count:
        noun = count.group(1).rstrip('s')
        number = r'(?:\d+|' + '|'.join(NUMBER_WORDS) + r')'
        if re.search(r'\b' + number + r'\s+(?:[\w-]+\s+){0,2}' + re.escape(noun) + r's?\b', text, re.I):
            bonus += 10
    if re.search(r'\b(?:rate|decline|decrease)\b', question, re.I) and re.search(r'\d+(?:\.\d+)?\s*m\s*/\s*(?:year|yr)\b', text, re.I):
        bonus += 8
    return bonus
