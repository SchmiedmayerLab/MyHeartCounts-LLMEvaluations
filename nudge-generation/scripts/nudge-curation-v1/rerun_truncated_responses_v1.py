"""
This source file is part of the My Heart Counts LLM Evaluations open-source project

SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)

SPDX-License-Identifier: MIT
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path
from typing import Any

from llm_response_json_utils import parse_llm_response_as_json_array

csv.field_size_limit(sys.maxsize)

# Context fields written to the results CSV (preferredWorkoutTypes is not a CSV column),
# used to sanity-check that a CSV row lines up with its source context.
CSV_CONTEXT_FIELDS = [
    "genderIdentity",
    "ageGroup",
    "disease",
    "stageOfChange",
    "educationLevel",
    "language",
    "preferredNotificationTime",
]
MANIFEST_NAME = "manifest.json"


def _model_slug(model_id: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "-", model_id)


def _is_parseable(raw_response: str) -> bool:
    try:
        parse_llm_response_as_json_array(raw_response)
    except ValueError:
        return False
    return True


def _read_csv(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        return list(reader.fieldnames or []), list(reader)


def _rows_by_model(rows: list[dict[str, str]]) -> dict[str, list[int]]:
    """Map model id -> row indices, in file order (the generator's context order)."""
    by_model: dict[str, list[int]] = {}
    for index, row in enumerate(rows):
        by_model.setdefault(row["modelId"], []).append(index)
    return by_model


def _check_alignment(row: dict[str, str], context: dict[str, Any], where: str) -> None:
    for field in CSV_CONTEXT_FIELDS:
        expected = "" if context.get(field) is None else str(context[field])
        if row.get(field, "") != expected:
            raise ValueError(
                f"{where}: CSV {field}={row.get(field)!r} does not match context {expected!r}"
            )


def extract(input_csv: Path, contexts_json: Path, out_dir: Path) -> None:
    """Write one contexts JSON per model holding only the contexts whose response failed to parse."""
    _, rows = _read_csv(input_csv)
    contexts = json.loads(contexts_json.read_text(encoding="utf-8"))
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, Any] = {
        "inputCsv": str(input_csv),
        "contextsJson": str(contexts_json),
        "models": {},
    }
    for model_id, row_indices in _rows_by_model(rows).items():
        if len(row_indices) != len(contexts):
            raise ValueError(
                f"{model_id}: {len(row_indices)} rows but {len(contexts)} contexts"
            )
        failed_context_indices = []
        for context_index, row_index in enumerate(row_indices):
            row = rows[row_index]
            _check_alignment(row, contexts[context_index], f"{model_id} row {row_index}")
            if not _is_parseable(row["llmResponse"]):
                failed_context_indices.append(context_index)

        contexts_path = out_dir / f"{_model_slug(model_id)}_truncated_contexts.json"
        contexts_path.write_text(
            json.dumps([contexts[i] for i in failed_context_indices], indent=2) + "\n",
            encoding="utf-8",
        )
        manifest["models"][model_id] = {
            "contextsJson": contexts_path.name,
            "contextIndices": failed_context_indices,
        }
        print(f"{model_id}: {len(failed_context_indices)} unparseable -> {contexts_path}")

    (out_dir / MANIFEST_NAME).write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def merge(input_csv: Path, rerun_dir: Path, output_csv: Path) -> None:
    """Replace each failed row with its rerun row and write the result to a new CSV."""
    fieldnames, rows = _read_csv(input_csv)
    manifest = json.loads((rerun_dir / MANIFEST_NAME).read_text(encoding="utf-8"))
    by_model = _rows_by_model(rows)

    rerun_rows: dict[str, list[dict[str, str]]] = {}
    for rerun_csv in sorted(rerun_dir.glob("*.csv")):
        _, csv_rows = _read_csv(rerun_csv)
        for row in csv_rows:
            rerun_rows.setdefault(row["modelId"], []).append(row)

    for model_id, entry in manifest["models"].items():
        context_indices: list[int] = entry["contextIndices"]
        replacements = rerun_rows.get(model_id, [])
        if len(replacements) != len(context_indices):
            raise ValueError(
                f"{model_id}: expected {len(context_indices)} rerun rows, found {len(replacements)}"
            )
        contexts = json.loads((rerun_dir / entry["contextsJson"]).read_text(encoding="utf-8"))
        still_failing = 0
        for position, (context_index, replacement) in enumerate(zip(context_indices, replacements)):
            _check_alignment(replacement, contexts[position], f"{model_id} rerun row {position}")
            rows[by_model[model_id][context_index]] = replacement
            still_failing += not _is_parseable(replacement["llmResponse"])
        print(
            f"{model_id}: replaced {len(context_indices)} rows, {still_failing} still unparseable"
        )

    with output_csv.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames, quoting=csv.QUOTE_ALL)
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} rows to {output_csv}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Rerun only the rows whose llmResponse could not be parsed (e.g. truncated)."
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    extract_parser = subparsers.add_parser(
        "extract", help="Write per-model contexts JSON files for the unparseable rows."
    )
    extract_parser.add_argument("--input", type=Path, required=True, help="Original results CSV.")
    extract_parser.add_argument(
        "--contexts-json", type=Path, required=True, help="Contexts JSON the CSV was generated from."
    )
    extract_parser.add_argument(
        "--out-dir", type=Path, required=True, help="Directory for contexts JSON files and the manifest."
    )

    merge_parser = subparsers.add_parser(
        "merge", help="Merge rerun CSVs from --rerun-dir back into a copy of the original CSV."
    )
    merge_parser.add_argument("--input", type=Path, required=True, help="Original results CSV.")
    merge_parser.add_argument(
        "--rerun-dir", type=Path, required=True, help="Directory written by extract, plus rerun CSVs."
    )
    merge_parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Output CSV (default: <input>_rerun-truncated.csv next to the input).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    if args.command == "extract":
        extract(args.input, args.contexts_json, args.out_dir)
    else:
        output = args.output or args.input.with_name(f"{args.input.stem}_rerun-truncated.csv")
        merge(args.input, args.rerun_dir, output)


if __name__ == "__main__":
    main()
