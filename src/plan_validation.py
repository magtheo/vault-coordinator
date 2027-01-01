"""Deterministic validation of a plan object before anyone reads it.

Trial 14's floor (dev-blueprint): A1 menu membership, A2 citation existence,
A3 revision binding, with advisor prose quarantined as a labelled note. Pure:
no I/O, and never raises on a bad plan — a refusal is a value.

A reason is ``{"stage_or_pattern", "text", "cited_section_ids"}``, the
rejected alternative ``{"pattern_id", "reason"}``; ``bounds`` maps a name to a
number and ``stage_runtime_requirements`` a stage to its runtime family.
``same_family_pairs`` are (reviewer stage, builder stage) pairs.
"""
from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, replace

from src.pattern_menu import PATTERN_MENU, SELECTION_RULES, get_pattern

FLAG_OWNER_OPT_IN = "never-observed pattern: owner opt-in required"
FLAG_SAME_FAMILY = "reviewer and builder share a model family"
ADVISORY_NOTE_LABEL = "Advisory note (AI-generated, not the owner's words)"


@dataclass(frozen=True)
class Plan:
    pattern_id: str
    stage_composition: tuple[str, ...]
    reasons: list[dict]
    rejected_alternative: dict
    bounds: dict[str, int]
    stage_runtime_requirements: dict[str, str]
    record_revision: str
    deciding_rule: str
    advisor_note: str | None = None


@dataclass(frozen=True)
class ValidationResult:
    ok: bool
    refusals: list[str]
    stripped_reasons: list[dict]
    flags: list[str]
    stale: bool
    display_plan: Plan | None
    advisory_note: dict | None


def _strings(value: object) -> tuple[str, ...]:
    return tuple(v for v in value if isinstance(v, str)) if isinstance(value, (list, tuple)) else ()


def _family(families: dict, stage: str) -> str:
    value = families.get(stage)
    return value.strip().casefold() if isinstance(value, str) else ""


def validate_plan(plan: Plan, *, current_revision: str, record_section_ids: Iterable[str],
                  same_family_pairs: Iterable[tuple[str, str]]) -> ValidationResult:
    """Check one plan against the menu, the record's sections and its revision; never raises."""
    if not isinstance(plan, Plan):
        return ValidationResult(ok=False, refusals=["not a plan object"], stripped_reasons=[],
                                flags=[], stale=False, display_plan=None, advisory_note=None)

    refusals: list[str] = []
    flags: list[str] = []
    pattern = get_pattern(plan.pattern_id)
    rules = pattern.selection_rules if pattern else SELECTION_RULES
    if pattern is None:
        refusals.append(f"unknown pattern: {plan.pattern_id!r}; the menu holds "
                        f"{', '.join(p.id for p in PATTERN_MENU)}")
    stages = _strings(plan.stage_composition)
    if pattern and stages != pattern.stage_composition:
        refusals.append(f"stage composition is not the menu's for {pattern.id}: "
                        f"{' → '.join(pattern.stage_composition)}")
    if plan.deciding_rule not in rules:
        refusals.append(f"deciding rule {plan.deciding_rule!r} is not one of: {', '.join(rules)}")
    if pattern and pattern.requires_owner_opt_in:
        flags.append(FLAG_OWNER_OPT_IN)

    stale = plan.record_revision != current_revision
    if stale:
        refusals.append(f"disarmed: the plan answers record revision {plan.record_revision!r} "
                        f"but the record is at {current_revision!r}; a re-proposal is needed")

    reasons = plan.reasons if isinstance(plan.reasons, (list, tuple)) else None
    if reasons is None or not all(isinstance(r, dict) for r in reasons):
        refusals.append("reasons must be a list of objects with stage_or_pattern, text and "
                        "cited_section_ids")
        reasons = []
    known = set(record_section_ids or ())
    kept: list[dict] = []
    stripped: list[dict] = []
    for reason in reasons:
        cited = list(_strings(reason.get("cited_section_ids")))
        shown = {**reason, "cited_section_ids": cited}
        (kept if cited and all(c in known for c in cited) else stripped).append(shown)

    families = (plan.stage_runtime_requirements
                if isinstance(plan.stage_runtime_requirements, dict) else {})
    if any(r in stages and b in stages and _family(families, r)
           and _family(families, r) == _family(families, b) for r, b in same_family_pairs or ()):
        flags.append(FLAG_SAME_FAMILY)

    ok = not refusals and not stale
    note = plan.advisor_note.strip() if isinstance(plan.advisor_note, str) else ""
    return ValidationResult(
        ok=ok, refusals=refusals, stripped_reasons=stripped, flags=flags, stale=stale,
        display_plan=replace(plan, reasons=kept, advisor_note=None) if ok else None,
        advisory_note={"label": ADVISORY_NOTE_LABEL, "text": note} if ok and note else None,
    )
