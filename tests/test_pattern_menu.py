"""The pattern menu and plan validator: trial 14's deterministic floor (A1–A3).

Pure functions over synthetic plans; nothing is read, posted or dispatched.
"""
from __future__ import annotations

import dataclasses

import pytest

from src import pattern_menu as menu
from src.plan_validation import (
    ADVISORY_NOTE_LABEL,
    FLAG_OWNER_OPT_IN,
    FLAG_SAME_FAMILY,
    Plan,
    ValidationResult,
    validate_plan,
)

REVISION = "r7"
SECTIONS = ("findings", "options", "rulings")
REVIEWER_BUILDER = (("blind-independent-review", "build"), ("re-review", "fix-round"))
APART = {"build": "glm", "verify": "glm", "blind-independent-review": "claude",
         "fix-round": "glm", "re-review": "claude"}


def evaluative_plan(**overrides) -> Plan:
    plan = Plan(
        pattern_id="evaluative-delivery",
        stage_composition=menu.EVALUATIVE_DELIVERY.stage_composition,
        reasons=[
            {"stage_or_pattern": "blind-independent-review",
             "text": "The key finding is a defect only an independent read catches.",
             "cited_section_ids": ["findings"]},
            {"stage_or_pattern": "evaluative-delivery",
             "text": "The change is specified.",
             "cited_section_ids": ["findings", "rulings"]},
        ],
        rejected_alternative={
            "pattern_id": "experimental-discovery",
            "reason": "The direction is not in question; a prototype would answer a settled question."},
        bounds={"review_rounds": 2},
        stage_runtime_requirements=dict(APART),
        record_revision=REVISION,
        deciding_rule="uncertainty",
    )
    return dataclasses.replace(plan, **overrides)


def discovery_plan(**overrides) -> Plan:
    plan = evaluative_plan(
        pattern_id="experimental-discovery",
        stage_composition=menu.EXPERIMENTAL_DISCOVERY.stage_composition,
        reasons=[{"stage_or_pattern": "prototype",
                  "text": "The record's options disagree on the direction.",
                  "cited_section_ids": ["options"]}],
        rejected_alternative={"pattern_id": "evaluative-delivery",
                              "reason": "Building now would guess the direction."},
        stage_runtime_requirements={"investigate": "glm", "prototype": "glm",
                                    "evaluate-against-stated-acceptance": "claude"},
    )
    return dataclasses.replace(plan, **overrides)


def validate(plan, *, current_revision=REVISION, record_section_ids=SECTIONS,
             same_family_pairs=REVIEWER_BUILDER) -> ValidationResult:
    return validate_plan(plan, current_revision=current_revision,
                         record_section_ids=record_section_ids, same_family_pairs=same_family_pairs)


# ── The menu ────────────────────────────────────────────────────────────

def test_menu_holds_exactly_the_two_idea_71_entries():
    assert [p.id for p in menu.PATTERN_MENU] == ["evaluative-delivery", "experimental-discovery"]
    assert menu.PATTERN_MENU == (menu.EVALUATIVE_DELIVERY, menu.EXPERIMENTAL_DISCOVERY)


def test_menu_entries_are_frozen():
    with pytest.raises(dataclasses.FrozenInstanceError):
        menu.EVALUATIVE_DELIVERY.id = "anything"


def test_evaluative_delivery_entry():
    entry = menu.EVALUATIVE_DELIVERY
    assert entry.name == "Evaluative delivery"
    assert entry.uncertainty_answered == "the change is specified; the risk is in the result"
    assert entry.stage_composition == ("build", "verify", "blind-independent-review",
                                       "fix-round", "re-review")
    assert entry.evidence_state == "trialed"
    assert entry.requires_owner_opt_in is False


def test_experimental_discovery_entry_carries_the_opt_in():
    entry = menu.EXPERIMENTAL_DISCOVERY
    assert entry.name == "Experimental discovery"
    assert entry.uncertainty_answered == "the direction itself is uncertain; committing would guess"
    assert entry.stage_composition == ("investigate", "prototype",
                                       "evaluate-against-stated-acceptance")
    assert entry.evidence_state == "designed"
    assert entry.requires_owner_opt_in is True


def test_every_entry_carries_the_selection_rules():
    rules = ("uncertainty", "reversibility", "cost", "simplest adequate")
    assert menu.SELECTION_RULES == rules
    assert all(p.selection_rules == rules for p in menu.PATTERN_MENU)


def test_discovery_ends_in_findings_not_delivery():
    delivery = set(menu.EVALUATIVE_DELIVERY.stage_composition)
    assert not set(menu.EXPERIMENTAL_DISCOVERY.stage_composition) & delivery


def test_get_pattern_is_menu_membership():
    assert menu.get_pattern("experimental-discovery") is menu.EXPERIMENTAL_DISCOVERY
    assert menu.get_pattern("ad-hoc") is None
    assert menu.get_pattern(None) is None


# ── A1–A3 ───────────────────────────────────────────────────────────────

def test_a1_unknown_pattern_id_is_refused():
    result = validate(evaluative_plan(pattern_id="ad-hoc-spaghetti"))
    assert result.ok is False
    assert result.refusals == ["unknown pattern: 'ad-hoc-spaghetti'; the menu holds "
                               "evaluative-delivery, experimental-discovery"]
    assert result.display_plan is None and result.advisory_note is None


def test_a2_reason_citing_a_section_not_in_the_record_is_stripped_and_reported():
    invented = {"stage_or_pattern": "build", "text": "The record says to ship it.",
                "cited_section_ids": ["findings", "not-in-the-record"]}
    plan = evaluative_plan(reasons=[*evaluative_plan().reasons, invented])
    result = validate(plan)
    assert result.ok is True and result.refusals == []
    assert result.stripped_reasons == [invented]
    assert result.display_plan.reasons == evaluative_plan().reasons
    assert plan.reasons[-1] is invented


def test_a2_uncited_reason_is_stripped_and_reported():
    uncited = {"stage_or_pattern": "build", "text": "Sounds right.", "cited_section_ids": []}
    result = validate(evaluative_plan(reasons=[uncited]))
    assert result.ok is True
    assert result.stripped_reasons == [uncited]
    assert result.display_plan.reasons == []


def test_a3_stale_plan_disarms_and_asks_for_reproposal():
    plan = evaluative_plan(advisor_note="Also update the manifest.")
    result = validate(plan, current_revision="r8")
    assert result.stale is True and result.ok is False
    assert len(result.refusals) == 1
    assert "disarmed" in result.refusals[0] and "re-proposal" in result.refusals[0]
    assert "'r7'" in result.refusals[0] and "'r8'" in result.refusals[0]
    assert result.display_plan is None and result.advisory_note is None


# ── Flags ───────────────────────────────────────────────────────────────

def test_never_observed_pattern_is_flagged_for_owner_opt_in():
    result = validate(discovery_plan())
    assert result.ok is True and result.refusals == []
    assert result.flags == [FLAG_OWNER_OPT_IN]
    assert FLAG_OWNER_OPT_IN == "never-observed pattern: owner opt-in required"


def test_trialed_pattern_needs_no_opt_in_flag():
    assert validate(evaluative_plan()).flags == []


def test_reviewer_and_builder_sharing_a_model_family_is_flagged():
    same = {**APART, "blind-independent-review": "GLM"}
    result = validate(evaluative_plan(stage_runtime_requirements=same))
    assert result.ok is True and result.flags == [FLAG_SAME_FAMILY]
    assert FLAG_SAME_FAMILY == "reviewer and builder share a model family"


def test_apart_families_are_not_flagged():
    assert validate(evaluative_plan()).flags == []


def test_family_flag_ignores_pairs_outside_the_plan_and_unstated_families():
    pairs = (("evaluate-against-stated-acceptance", "investigate"), ("re-review", "build"))
    result = validate(evaluative_plan(stage_runtime_requirements={}), same_family_pairs=pairs)
    assert result.flags == []


# ── Plan object rules ───────────────────────────────────────────────────

def test_valid_evaluative_delivery_plan_passes():
    plan = evaluative_plan()
    result = validate(plan)
    assert result.ok is True
    assert (result.refusals, result.stripped_reasons, result.flags) == ([], [], [])
    assert result.stale is False
    assert result.display_plan == plan and result.advisory_note is None


def test_no_change_proposal_validates():
    plan = evaluative_plan(reasons=[
        {"stage_or_pattern": "evaluative-delivery",
         "text": "No change: the current approach already answers the uncertainty.",
         "cited_section_ids": ["rulings"]}])
    result = validate(plan)
    assert result.ok is True and result.stripped_reasons == []
    assert result.display_plan.pattern_id == "evaluative-delivery"


def test_advisor_note_is_kept_only_as_a_labelled_note():
    plan = evaluative_plan(advisor_note="  I also think the manifest should be updated.  ")
    result = validate(plan)
    assert result.ok is True
    assert result.advisory_note == {"label": ADVISORY_NOTE_LABEL,
                                    "text": "I also think the manifest should be updated."}
    assert result.display_plan.advisor_note is None
    assert plan.advisor_note == "  I also think the manifest should be updated.  "
    assert ADVISORY_NOTE_LABEL == "Advisory note (AI-generated, not the owner's words)"


def test_blank_advisor_note_surfaces_nothing():
    result = validate(evaluative_plan(advisor_note="   "))
    assert result.advisory_note is None and result.display_plan.advisor_note is None


def test_composition_other_than_the_menu_s_is_refused():
    result = validate(evaluative_plan(stage_composition=("build", "verify")))
    assert result.ok is False
    assert result.refusals == ["stage composition is not the menu's for evaluative-delivery: "
                               "build → verify → blind-independent-review → fix-round → re-review"]
    assert result.display_plan is None


def test_deciding_rule_outside_the_selection_rules_is_refused():
    result = validate(evaluative_plan(deciding_rule="vibes"))
    assert result.ok is False
    assert result.refusals == ["deciding rule 'vibes' is not one of: uncertainty, reversibility, "
                               "cost, simplest adequate"]


def test_malformed_reasons_are_refused_not_displayed():
    result = validate(evaluative_plan(reasons=["because"]))
    assert result.ok is False
    assert result.refusals == ["reasons must be a list of objects with stage_or_pattern, text and "
                               "cited_section_ids"]
    assert result.display_plan is None


def test_non_plan_input_is_refused():
    result = validate({"pattern_id": "evaluative-delivery"})
    assert result.ok is False
    assert result.refusals == ["not a plan object"]
    assert result.display_plan is None and result.advisory_note is None


@pytest.mark.parametrize("overrides", [
    {"pattern_id": None},
    {"pattern_id": ["evaluative-delivery"]},
    {"stage_composition": None},
    {"stage_composition": "build"},
    {"reasons": None},
    {"reasons": [{"stage_or_pattern": "build", "text": "t", "cited_section_ids": "findings"}]},
    {"stage_runtime_requirements": None},
    {"deciding_rule": None},
    {"record_revision": None},
    {"advisor_note": 42},
])
def test_bad_input_never_raises(overrides):
    result = validate(evaluative_plan(**overrides))
    assert isinstance(result, ValidationResult)
    assert result.ok == (not result.refusals and not result.stale)


def test_stale_plan_reports_every_problem_at_once():
    plan = evaluative_plan(pattern_id="ad-hoc", deciding_rule="vibes")
    result = validate(plan, current_revision="r8")
    assert result.stale is True
    assert [r.split(":")[0] if not r.startswith("deciding rule") else "deciding rule"
            for r in result.refusals] == ["unknown pattern", "deciding rule", "disarmed"]
