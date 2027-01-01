"""The fixed development-pattern menu (dev-blueprint idea 71, "Patterns, not stages").

Two entries, each a frozen value: the uncertainty it answers, the stages it
composes, its evidence state and whether it needs the owner's explicit
opt-in. Build, verify, review and fix are stages every approach composes; a
pattern is the named approach that composes them. Evaluative delivery ends in
the delivered change; experimental discovery ends in findings — delivery needs
its own approved contract and start. Pure data: no I/O, no route, no UI.
"""
from __future__ import annotations

from dataclasses import dataclass

SELECTION_RULES = ("uncertainty", "reversibility", "cost", "simplest adequate")


@dataclass(frozen=True)
class Pattern:
    id: str
    name: str
    uncertainty_answered: str
    stage_composition: tuple[str, ...]
    evidence_state: str
    requires_owner_opt_in: bool
    selection_rules: tuple[str, ...]


EVALUATIVE_DELIVERY = Pattern(
    id="evaluative-delivery",
    name="Evaluative delivery",
    uncertainty_answered="the change is specified; the risk is in the result",
    stage_composition=("build", "verify", "blind-independent-review", "fix-round", "re-review"),
    evidence_state="trialed",
    requires_owner_opt_in=False,
    selection_rules=SELECTION_RULES,
)

EXPERIMENTAL_DISCOVERY = Pattern(
    id="experimental-discovery",
    name="Experimental discovery",
    uncertainty_answered="the direction itself is uncertain; committing would guess",
    stage_composition=("investigate", "prototype", "evaluate-against-stated-acceptance"),
    evidence_state="designed",
    requires_owner_opt_in=True,
    selection_rules=SELECTION_RULES,
)

PATTERN_MENU: tuple[Pattern, ...] = (EVALUATIVE_DELIVERY, EXPERIMENTAL_DISCOVERY)


def get_pattern(pattern_id: object) -> Pattern | None:
    """The menu entry with this id, or None: menu membership."""
    return next((p for p in PATTERN_MENU if p.id == pattern_id), None)
