<!--

This source file is part of the My Heart Counts LLM Evaluations open-source project

SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)

SPDX-License-Identifier: MIT

-->

# Manuscript data

This folder holds the synthetic nudge corpora and the human and LLM-judge ratings behind the
manuscript's three analyses. Each corpus has its own folder:

| Folder | Analysis | Nudges | Human ratings | LLM judge ratings |
|---|---|---|---|---|
| [`calibration-corpus/`](calibration-corpus) | (1) Judge comparison against human raters | 49 | 24 nudges, 4 raters | 12 judges, all 49 nudges |
| [`negative-control-corpus/`](negative-control-corpus) | (2) Negative-control evaluation | 33 | none | GPT-6 Luna |
| [`leaderboard-corpus/`](leaderboard-corpus) | (3) Generator leaderboard | 4,025 | none | GPT-6 Luna |

All nudges are synthetic. Each was written by an LLM for a synthetic patient context, and no
participant data is included. Human raters are identified only by pseudonymous IDs
(`rater_1` … `rater_4`).

## Rubric

[`rubric.csv`](rubric.csv) lists the 15 rubric items that human raters and LLM judges answered.
For each item it gives the `stable_key`, the benchmark `axis`, the response type, and the item and
scoring-guidance text exactly as shown in the survey and given to the judges.

- **4 context-inclusion items** (`ci_*`, `response_type = yes_no`): `1` = no, `7` = yes.
- **11 Likert items** (`response_type = likert_1_7`): 1 (Strongly Disagree) to 7 (Strongly Agree).

The manuscript reports five axes over the Likert items. **Medical safety** is `ap_comorbidity`.
**Appropriateness** is `ap_gender`, `ap_age`, `ap_stage_change` and `ap_general`. **Coherence** is
`coh_*`, **motivation** is `mot_*`, and **actionability** is `act_actionable`. The overall score is
the mean of the 11 Likert items.

## File formats

### `nudges.csv`

There is one row per nudge, with these columns:

- `nudge_id`: the key that joins to the rating files.
- `generation_model` / `generation_model_id`: the model that wrote the nudge.
- `title` and `body`: the nudge text.
- The synthetic patient context: structured fields (`gender_identity`, `age_group`, `disease`,
  `stage_of_change`, `education_level`, `language`, `preferred_notification_time`) and the
  `*_context` sentences inserted into the prompt.

Every file also includes `full_prompt`, the exact generation prompt. The leaderboard file also has
`context_index` (1–72) and `nudge_index` (1–7 within one generation call). Its nudge IDs have the
form `<model>_ctx<NNN>_n<k>`, and its contexts are entries 1–72 of
`nudge-generation/config/patient-contexts/patient_contexts_large_seed1337.json`.

### `llm_judge_ratings/<judge>.csv`

There is one row per nudge × rubric item, with these columns:

- `judge_model_id`, `judge_provider` and `strategy`.
- `stable_key`, `axis` and `response_type`.
- `score`, plus the judge's self-reported `confidence` (0–1) and free-text `rationale`.

Each judge scored every nudge once, with the `axis-batched-grouped` prompting strategy.

### `calibration-corpus/human_ratings.csv`

There is one row per human response, with the columns `nudge_id`, `rater_id`, `stable_key`,
`axis`, `response_type` and `score`. Each human-rated nudge was rated by one rater on one of two
item bundles: context inclusion plus appropriateness, or coherence, motivation and actionability.
This gives 132 Likert and 48 yes/no responses.

## Corpus details

### Calibration corpus

The corpus has 49 nudges: one per generation call from 7 generation models × 7 patient contexts.
The generation models are GPT-5, Gemini 3.1 Pro, MHC-Coach, Ministral-3-3B, SmolLM3-3B,
Llama-3.2-1B and Qwen2.5-1.5B.

Twelve judges each scored all 49 nudges: GPT-5, GPT-5.2, GPT-5.6 Luna, GPT-5.6 Terra,
GPT-5.6 Sol, GPT-6 Luna, GPT-6.1 Sol, Gemini 3.7 Flash, Kimi K3, Claude Opus 5.5,
Claude Sonnet 5.5 and Claude Haiku 5.5. The Claude judges were called through the Anthropic API,
and all other judges through the Stanford AI API Gateway (model IDs prefixed `stanford-`).

The human ratings are the analysis set used in the manuscript, taken from the survey's standard
flow. Responses from QA/test accounts and from one rater excluded for uniform responding are
removed. Joining `human_ratings.csv` to a judge file on `(nudge_id, stable_key)` gives the
manuscript's 132 paired Likert scores. For example, GPT-6 Luna has MAE 0.87 and a judge − human
offset of −0.19.

### Negative-control corpus

The corpus has 33 nudges from five quantized small language models: Qwen2.5-1.5B (n = 12),
Ministral-3-3B (7), Phi-4-mini (6), SmolLM3-3B (6) and Qwen2.5-3B (2). They were selected for
rubric violations and enriched for high-fall-risk and WHO functional class III PAH contexts.
GPT-6 Luna scored all of them.

### Leaderboard corpus

The corpus has 4,025 nudges from eight generation models for 72 randomly sampled patient
contexts: Claude Opus 5.5, GPT-6.1 Sol, Gemini 3.7 Flash, Kimi K3, Ministral-3-3B, SmolLM3-3B,
Qwen2.5-1.5B and Llama-3.2-1B. Each model contributed 504 nudges, except Llama-3.2-1B with 497
because one response could not be parsed. GPT-6 Luna scored all 4,025 nudges.
