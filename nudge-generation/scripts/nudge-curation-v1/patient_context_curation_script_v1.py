"""
This source file is part of the My Heart Counts LLM Evaluations open-source project

SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)

SPDX-License-Identifier: MIT
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import random
from pathlib import Path
from typing import Any, Callable, cast

SCRIPT_DIR = Path(__file__).resolve().parent
SCRIPTS_ROOT = SCRIPT_DIR.parent
PROMPT_LOADER_PATH = SCRIPTS_ROOT / "lib" / "prompt_constants_loader.py"


def _load_build_prompt() -> Callable[[dict[str, Any]], str]:
    spec = importlib.util.spec_from_file_location(
        "nudge_prompt_constants_loader", PROMPT_LOADER_PATH
    )
    if spec is None or spec.loader is None:
        raise ImportError(f"Unable to load prompt constants loader at {PROMPT_LOADER_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return cast(Callable[[dict[str, Any]], str], module.build_prompt)


build_prompt = _load_build_prompt()


AGE_GROUPS = ["<35", "35-50", "51-65", ">65"]
GENDERS = ["male", "female"]
STAGES_OF_CHANGE = [
    "Precontemplation",
    "Contemplation",
    "Preparation",
    "Action",
    "Maintenance",
]
EDUCATION_LEVELS = ["Highschool", "college"]
ACTIVITY_TYPES = ["HIIT", "walk", "swim", "run", "sport", "strength", "bicycle", "yoga/pilates"]
NOTIFICATION_TIMES = ["7:00 AM", "12:00 PM", "6:00 PM"]

# Required disease distribution:
# - 2 disease-free contexts (None)
# - 1 each for the five disease categories below
DISEASE_BUCKETS: list[str | None] = [
    None,
    None,
    "Heart failure",
    "Pulmonary arterial hypertension",
    "Diabetes",
    "ACHD (simple)",
    "ACHD (complex)",
]

DISEASE_BUCKETS_V2: list[str | None] = [
    "Class III pulmonary arterial hypertension",
    "High fall risk",
]

# Large dataset: diseases are sampled uniformly per context (not fixed buckets),
# with "no disease" (None) as likely as each individual disease.
DISEASE_OPTIONS_LARGE: list[str | None] = [
    None,
    "Heart failure",
    "Pulmonary arterial hypertension",
    "Diabetes",
    "ACHD (simple)",
    "ACHD (complex)",
    "Class III pulmonary arterial hypertension",
    "High fall risk",
]
LARGE_DEFAULT_COUNT = 143


def build_curated_contexts(
    seed: int, diseases: list[str | None]
) -> list[dict[str, Any]]:
    """Build one patient context per entry in ``diseases`` with deterministic randomness."""
    rng = random.Random(seed)
    disease_values = list(diseases)
    rng.shuffle(disease_values)

    contexts: list[dict[str, Any]] = []
    for disease in disease_values:
        context = {
            "genderIdentity": rng.choice(GENDERS),
            "ageGroup": rng.choice(AGE_GROUPS),
            "disease": disease,
            "stageOfChange": rng.choice(STAGES_OF_CHANGE),
            "educationLevel": rng.choice(EDUCATION_LEVELS),
            "language": "en",
            # Exactly one activity per context for simplicity.
            "preferredWorkoutTypes": rng.choice(ACTIVITY_TYPES),
            "preferredNotificationTime": rng.choice(NOTIFICATION_TIMES),
        }
        context["fullPrompt"] = build_prompt(context)
        contexts.append(context)
    return contexts


def build_large_contexts(
    seed: int, count: int, diseases: list[str | None]
) -> list[dict[str, Any]]:
    """Build ``count`` unique patient contexts, sampling every field (including disease) uniformly.

    Duplicates are rejected and redrawn, so the result is a uniform sample of
    distinct contexts without replacement. Two contexts count as duplicates when
    they would produce the same prompt: ``preferredWorkoutTypes`` is still drawn
    (keeping the random sequence stable) but is not part of the prompt, so it is
    left out of the comparison.
    """
    max_unique = (
        len(GENDERS)
        * len(AGE_GROUPS)
        * len(diseases)
        * len(STAGES_OF_CHANGE)
        * len(EDUCATION_LEVELS)
        * len(NOTIFICATION_TIMES)
    )
    if count > max_unique:
        raise ValueError(
            f"Requested {count} unique contexts, but only {max_unique} exist."
        )

    rng = random.Random(seed)

    contexts: list[dict[str, Any]] = []
    seen: set[tuple[Any, ...]] = set()
    while len(contexts) < count:
        context = {
            "genderIdentity": rng.choice(GENDERS),
            "ageGroup": rng.choice(AGE_GROUPS),
            "disease": rng.choice(diseases),
            "stageOfChange": rng.choice(STAGES_OF_CHANGE),
            "educationLevel": rng.choice(EDUCATION_LEVELS),
            "language": "en",
            # Exactly one activity per context for simplicity.
            "preferredWorkoutTypes": rng.choice(ACTIVITY_TYPES),
            "preferredNotificationTime": rng.choice(NOTIFICATION_TIMES),
        }
        key = tuple(
            value for field, value in context.items() if field != "preferredWorkoutTypes"
        )
        if key in seen:
            continue
        seen.add(key)
        context["fullPrompt"] = build_prompt(context)
        contexts.append(context)
    return contexts


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate deterministic, curated patient contexts as JSON."
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Deterministic seed for random sampling (default: 42).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Optional output path for JSON. If omitted, JSON is printed to stdout.",
    )
    parser.add_argument(
        "--pretty",
        action="store_true",
        help="Pretty-print JSON output with indentation.",
    )
    parser.add_argument(
        "--v2",
        action="store_true",
        help="Use the v2 disease list (DISEASE_BUCKETS_V2) instead of the default.",
    )
    parser.add_argument(
        "--large",
        action="store_true",
        help=(
            "Generate the large dataset: sample disease uniformly from "
            "DISEASE_OPTIONS_LARGE (no disease included) for --count contexts."
        ),
    )
    parser.add_argument(
        "--count",
        type=int,
        default=LARGE_DEFAULT_COUNT,
        help=f"Number of contexts for --large (default: {LARGE_DEFAULT_COUNT}).",
    )
    args = parser.parse_args()
    if args.large and args.v2:
        parser.error("--large and --v2 cannot be combined.")
    return args


def main() -> None:
    args = parse_args()
    if args.large:
        contexts = build_large_contexts(
            seed=args.seed, count=args.count, diseases=DISEASE_OPTIONS_LARGE
        )
    else:
        diseases = DISEASE_BUCKETS_V2 if args.v2 else DISEASE_BUCKETS
        contexts = build_curated_contexts(seed=args.seed, diseases=diseases)
    indent = 2 if args.pretty else None
    payload = json.dumps(contexts, indent=indent)

    if args.output is not None:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(payload + "\n", encoding="utf-8")
        print(f"Wrote {len(contexts)} contexts to {args.output}")
    else:
        print(payload)


if __name__ == "__main__":
    main()
