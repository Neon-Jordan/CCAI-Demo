"""Guest demo session helpers — quotas, feature gates, profile context."""

from __future__ import annotations

from typing import Optional

from fastapi import HTTPException, status
from pymongo import ReturnDocument

from app.config import get_settings
from app.core.database import get_database
from app.models.user import User

GUEST_LIMIT_DETAIL = (
    "You've reached the demo message limit. Create a free account to continue chatting."
)

GRADE_LEVEL_LABELS = {
    "incoming-freshman": "Incoming Freshman",
    "freshman": "Freshman",
    "sophomore": "Sophomore",
    "junior": "Junior",
    "senior": "Senior",
    "other": "Other",
}


def get_guest_config():
    return get_settings().guest


def guest_feature_disabled(feature: str) -> bool:
    return feature in (get_guest_config().disabled_features or [])


def humanize_grade_level(stage: Optional[str]) -> Optional[str]:
    if not stage:
        return None
    return GRADE_LEVEL_LABELS.get(stage, stage.replace("-", " ").title())


def build_student_profile_context(user: User) -> str:
    """Format a student profile block for LLM context injection."""
    institution = None

    if user.is_guest:
        cfg = get_guest_config()
        stage = user.academicStage or cfg.sample_profile.academic_stage
        major = user.researchArea or cfg.sample_profile.research_area
        institution = cfg.sample_profile.institution
    else:
        stage = user.academicStage
        major = user.researchArea
        if not stage and not major:
            return ""

    parts = []
    grade_label = humanize_grade_level(stage)
    if grade_label:
        parts.append(f"Year: {grade_label}")
    if major:
        parts.append(f"Major: {major}")
    if institution:
        parts.append(f"Institution: {institution}")

    return "\n".join(parts)


def apply_student_profile_to_session(session, user: User) -> None:
    """Attach profile context to an in-memory session."""
    profile = build_student_profile_context(user)
    if profile:
        session.student_profile_context = profile
    elif hasattr(session, "student_profile_context"):
        session.student_profile_context = None


def format_profile_prefix(session) -> str:
    """Return a system-prompt prefix for injected student profile context."""
    profile = getattr(session, "student_profile_context", None)
    if not profile:
        return ""
    return (
        "\nSTUDENT PROFILE (session context — personalize advice; "
        "do not invent academic records beyond this):\n"
        f"{profile}\n"
    )


def guest_messages_remaining(user: User) -> Optional[int]:
    if not user.is_guest:
        return None
    cfg = get_guest_config()
    return max(0, cfg.max_messages - (user.guest_messages_used or 0))


def assert_guest_can_send_message(user: User) -> None:
    """Raise 403 when a guest has exhausted their message quota."""
    if not user.is_guest:
        return
    remaining = guest_messages_remaining(user)
    if remaining is not None and remaining <= 0:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=GUEST_LIMIT_DETAIL,
        )


def assert_guest_feature_allowed(user: User, feature: str) -> None:
    """Raise 403 when a guest tries to use a disabled feature."""
    if not user.is_guest:
        return
    if guest_feature_disabled(feature):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"{feature.replace('_', ' ').title()} is not available in demo mode. "
                "Create a free account to unlock the full experience."
            ),
        )


async def increment_guest_message_usage(user: User) -> User:
    """Atomically increment guest message count; returns the updated user."""
    if not user.is_guest:
        return user

    cfg = get_guest_config()
    db = get_database()
    updated = await db.users.find_one_and_update(
        {
            "_id": user.id,
            "is_guest": True,
            "guest_messages_used": {"$lt": cfg.max_messages},
        },
        {"$inc": {"guest_messages_used": 1}},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=GUEST_LIMIT_DETAIL,
        )
    return User(**updated)
