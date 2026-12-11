# Technical review guide

## One minute

Skyppy is an intercity courier demo. I wanted a customer to find a clear price, book a box and know when to expect the next scan. The assistant searches 15 fictional policies and shows the source under each answer. If you ask about insurance, it offers a support request because there is no insurance policy. The booking flow checks size and weight twice. Try 12 kg, then correct it to 1.2 kg. Express costs ₹199. The payment and tracking are simulations. I used AI assistance and checked the answers, prices and mobile flow with automated tests.

## Two minutes

Start with the introduction above, then demonstrate a refund question and expand its citation. Explain that approval starts the refund timer. A cancelled booking alone cannot prove approval. Show how the browser sends a question to FastAPI. The backend ranks documents using word overlap and a compact mathematical representation learned from the FAQs. It selects text directly from a matching policy so numbers stay unchanged. This favors predictable answers but unfamiliar wording can fail. Finish by showing the tracking page. The next scan time helps customers decide when to seek help. In real use I would measure calls per 100 shipments and watch whether delayed customers can still reach support.

## 20-minute plan

0–2 introduce the problem and disclose AI use. 2–6 demonstrate citations, refusal and clarification. 6–10 book a parcel and correct an error. 10–13 show tracking and the Figma alternatives. 13–16 trace retrieval and data storage. 16–18 inspect results and limitations. 18–20 discuss deployment evidence and questions.

## 30 questions

1. **Why 15 FAQs?** Small enough to review every policy and cover the brief.
2. **What is retrieval?** Finding relevant records before composing an answer.
3. **What is an embedding?** A list of numbers representing features of a question.
4. **What is SVD?** A matrix factorization that identifies shared patterns across documents.
5. **Why 15 dimensions?** A compact starting point for 15 topics, not an optimized choice.
6. **What is cosine similarity?** Alignment between normalized vectors.
7. **Why mix scores?** Sparse terms preserve exact words while latent features capture shared context.
8. **How are typos handled?** Close longer words are mapped to known terms.
9. **How is the answer generated?** A template inserts the retrieved category and exact policy text.
10. **Why no external LLM?** A small policy set can use extractive responses without key or provider dependencies.
11. **What prevents invented numbers?** Response text comes from the cited record.
12. **Can retrieval be wrong?** Yes. Related wording can still select a wrong topic.
13. **How do you handle unknowns?** Decline and offer a demo ticket.
14. **What about prompt injection?** Instructions are treated as text. No model can execute them.
15. **How is context used?** The last source ID helps resolve short follow-ups.
16. **What is the refund window?** Five to seven business days after approval.
17. **What if approval is unknown?** Explain the policy without promising a date.
18. **Why React?** State keeps the form intact between steps.
19. **Why FastAPI?** It validates structured inputs and documents endpoints.
20. **Why validate twice?** Browser checks help users and server checks enforce limits.
21. **How is price computed?** Base plus ₹30 per started kilogram beyond one.
22. **How is ETA calculated?** Count weekdays after pickup, ignoring holidays.
23. **How are payments handled?** Only a method is selected. No money moves.
24. **What is stored?** Random ID, time, amount, tier, ETA and cancellation flag. Tickets keep topic and time with an ID.
25. **How is tracking updated?** The browser polls every four seconds and the server derives progress from elapsed time.
26. **Why SQLite?** Simple temporary demo storage with no extra service.
27. **How is cancellation enforced?** A conditional database update checks elapsed time and prior cancellation.
28. **What did testing prove?** The recorded examples passed. They do not establish accuracy on unseen questions.
29. **How would deployment work?** Docker builds React and serves it alongside FastAPI. Verify the Render health check and commit SHA.
30. **What would you improve?** Add policy review, independent queries, identity checks, durable records and real scan events.
