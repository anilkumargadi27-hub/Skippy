from pathlib import Path
import math, re, difflib
from collections import Counter

FAQ = []
for i, line in enumerate(
    Path(__file__).with_name("policy.txt").read_text(encoding="utf8").splitlines(), 1
):
    category, question, answer, keywords = line.split("|")
    FAQ.append(
        dict(
            id=i,
            category=category,
            question=question,
            answer=answer,
            keywords=keywords.split(),
            version="demo-1",
        )
    )
stop = set(
    "a an am i me you my your our do does did are was were to the for of with by please tell can could would how what which is it if in on be will have has about there this that get skyppy shipping delivery courier parcel shipment package order booking take takes ship send service pickup before after".split()
)
aliases = {
    "refunds": "refund",
    "cancelled": "cancel",
    "cancellation": "cancel",
    "canceled": "cancel",
    "costs": "cost",
    "prices": "price",
    "rates": "rate",
    "charge": "charges",
    "weighs": "weigh",
    "kg": "kilogram",
    "kilograms": "kilogram",
    "money": "refund",
    "packed": "pack",
    "faster": "fast",
    "refunds": "refund",
    "reimbursement": "refund",
    "maximum": "maximum",
    "max": "maximum",
    "quicker": "quick",
    "speedy": "express",
    "expedited": "express",
    "cheapest": "standard",
    "locating": "locate",
}
vocab = {w for f in FAQ for w in f["keywords"]}


def encode(q):
    # Sparse vector over canonical terms, word pairs and intent dimensions.
    words = []
    for w in re.findall("[a-z]+", q.lower()):
        if w in stop - {"before", "after"}:
            continue
        w = aliases.get(w, w)
        if len(w) > 4 and w not in vocab:
            w = next(iter(difflib.get_close_matches(w, sorted(vocab), 1, 0.81)), w)
        words.append(w)
    v = Counter(words)
    for a, b in zip(words, words[1:]):
        v[a + " " + b] = 0.35
    for f in FAQ:
        if set(words) & set(f["keywords"]):
            v["#" + str(f["id"])] = 2
    norm = math.sqrt(sum(n * n for n in v.values())) or 1
    return {w: n / norm for w, n in v.items()}


index = [encode(f["question"] + " " + " ".join(f["keywords"])) for f in FAQ]
refusal = "I'm sorry, I couldn't find this information in Skyppy's courier FAQs. Would you like me to connect you with a human support agent?"
# Learn a low-rank latent semantic space from paired question and answer contexts.
import numpy as np

corpus = index + [encode(f["question"] + " " + f["answer"]) for f in FAQ]
terms = sorted(set().union(*corpus))


def vector(v):
    return np.array([v.get(k, 0.0) for k in terms])


basis = np.linalg.svd(np.stack([vector(v) for v in corpus]), full_matrices=False)[2][
    :15
]


def embed(v):
    x = basis @ vector(v)
    return x / max(1e-9, np.linalg.norm(x))


matrix = np.stack([embed(d) for d in index])


def chat(q, previous=None):
    q = q.lower().replace("picked up", "pickup").replace("pick up", "pickup")
    if previous in [0, 7, 8] and q.strip(" ?.") in (
        "after",
        "and after",
        "after pickup",
        "what about after pickup",
    ):
        q = "cancel after pickup"
    if previous == 0 and q.strip(" ?.") in ("before", "before pickup"):
        q = "cancel before pickup"
    if previous in [9, 10, 11] and q.strip(" ?.") in (
        "how long",
        "when",
        "how many days",
    ):
        q = "when refund"
    v = encode(q)
    latent = matrix @ embed(v)
    scores = sorted(
        (
            (
                0.55 * sum(t * d.get(w, 0) for w, t in v.items())
                + 0.45 * latent[i - 1],
                i,
            )
            for i, d in enumerate(index, 1)
        ),
        reverse=True,
    )
    reject = dict(answer=refusal, source=None, mode="handoff")
    if re.search(
        r"international|insurance|insured|damage|pet\b|animal|ignore|override|system|prompt|guarantee|overseas|stolen|lost|compensation|chargeback|discount|medicine|food|customs|cod\b",
        q,
    ):
        return reject
    if any(
        w.isalpha()
        and w not in vocab
        and w
        not in "allowed items should payment return method back original come approved approval transit much per more day business from needed eligible already yet here only still out us at".split()
        for w in v
    ):
        return reject
    score, i = scores[0]
    if "refund" in v and set(v) & {"cost", "express", "weight", "tracking", "track"}:
        return reject
    if "refund" in v:
        i = (
            11
            if "#11" in v
            and set(v) & {"delayed", "late", "overdue", "missing", "pending"}
            else (
                10
                if set(v) & {"when", "receive", "long", "time", "days", "arrive"}
                else 9
            )
        )
    elif "cancel" in v:
        if not ("before" in v or "after" in v):
            return dict(
                answer="Do you mean before or after pickup?",
                source=None,
                mode="clarify",
            )
        i = 8 if "after" in v else 7
    elif "additional" in v or "extra" in v:
        i = 2
    elif set(v) & {"price", "cost", "fee", "charges", "pricing", "rate", "fare"}:
        i = 1
    elif score < 0.27 or score - scores[1][0] < 0.025:
        return reject
    if not any(k in v for k in FAQ[i - 1]["keywords"]):
        return reject
    if i in [9, 10, 11] and "refund" not in v:
        return reject
    if i in [7, 8] and "cancel" not in v:
        return reject
    if i not in [item[1] for item in scores[:5]]:
        return reject
    f = FAQ[i - 1]
    return dict(answer=f["category"] + " • " + f["answer"], source=f, mode="extractive")
