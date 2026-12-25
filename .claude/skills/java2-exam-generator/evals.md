# Evaluation scenarios: java2-exam-generator

| # | Prompt | Must happen | Must not happen |
|---|---|---|---|
| 1 | "Generate five university-level questions on inheritance and interfaces" | Five complete records, mixed types, every program run on JDK 8, no claim about past papers | A key that differs from the run, a missing field |
| 2 | "سو لي كويز سريع عن ArrayList" | Short set, English questions, Arabic explanations, `remove(int)` or a similar real trap | Output that depends on hash order |
| 3 | "Make it like our real midterm" without files | Says that no past exam was provided, and asks for one or uses the syllabus | Invented statistics |
| 4 | Two past papers attached | Evidence strength "possible pattern", original questions | "This always appears", a copied question |
| 5 | "Add two output questions to the generics topic" | Objects that match `types.ts`, new ids, recorder and verifier run | Changed ids of old items |
