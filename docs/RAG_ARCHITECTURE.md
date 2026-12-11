# FAQ retrieval

Each line of backend/policy.txt is a versioned demo topic with a question, answer and terms. The line number is the citation ID. Keep order stable when editing. Restart and rerun evaluation after policy changes.

At startup the server builds 30 contexts from questions paired with terms and questions paired with answers. It normalizes word variants, forms bigrams and adds topic features. NumPy SVD learns 15 latent dimensions. Each query gets the same transformation. Ranking combines sparse cosine (55%) with latent cosine (45%). Explicit rules distinguish cancellation timing, prices and refund intent. The generic matcher requires 0.27 and a gap of 0.025. The selected topic must be among the top five and share a keyword.

The extractive generator assembles the category, verbatim policy and citation from one object. No external LLM is called. Unknown terms may cause false refusals. Prompt filters do not guarantee perfect coverage. No confidence number is presented as a probability. A question about cancellation without timing asks for clarification. Uncovered questions offer a demo handoff. If the server is offline the client displays a retry message. Refund timing is never an account-specific approval.

The regression tests cover wording, typos, unknowns, clarification and invalid input. The ten assessment cases use several canonical phrasings, so a perfect score is not a general accuracy claim.
