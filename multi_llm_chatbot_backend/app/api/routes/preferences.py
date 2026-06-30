import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.config import get_settings
from app.core.auth import get_current_active_user
from app.core.bootstrap import chat_orchestrator
from app.core.database import get_database
from app.core.persona_filter import get_available_persona_ids, resolve_user_disabled
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter()


class AdvisorPreferencesRequest(BaseModel):
    disabled_advisors: Optional[List[str]] = None


class AdvisorPreferencesResponse(BaseModel):
    disabled_advisors: Optional[List[str]] = None
    available_advisors: List[str] = []


def _build_response(user: User) -> AdvisorPreferencesResponse:
    persona_cfg = get_settings().personas
    registered_ids = chat_orchestrator.list_personas()
    effective_disabled = resolve_user_disabled(
        user.disabled_advisors,
        registered_ids,
        persona_cfg.default_enabled_advisors,
    )
    available = get_available_persona_ids(
        registered_ids=registered_ids,
        system_allowed=persona_cfg.allowed_advisors,
        user_disabled=effective_disabled,
    )
    return AdvisorPreferencesResponse(
        disabled_advisors=effective_disabled,
        available_advisors=available,
    )


@router.get("/me/advisor-preferences", response_model=AdvisorPreferencesResponse)
async def get_advisor_preferences(
    current_user: User = Depends(get_current_active_user),
):
    """
    Retrieve advisor preferences for the authenticated user.
    @param current_user: Authenticated user from dependency injection
    @return: AdvisorPreferencesResponse containing disabled and available advisor IDs
    """
    return _build_response(current_user)


@router.put("/me/advisor-preferences", response_model=AdvisorPreferencesResponse)
async def update_advisor_preferences(
    body: AdvisorPreferencesRequest,
    current_user: User = Depends(get_current_active_user),
):
    """
    Update advisor preferences for the authenticated user.
    @param body: AdvisorPreferencesRequest containing the list of advisor IDs to disable
    @param current_user: Authenticated user from dependency injection
    @return: AdvisorPreferencesResponse with updated disabled and available advisor IDs
    @raises HTTPException 400: If any provided advisor ID is not recognized
    """
    if body.disabled_advisors is not None:
        known_ids = set(chat_orchestrator.list_personas())
        unknown = [aid for aid in body.disabled_advisors if aid not in known_ids]
        if unknown:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown advisor IDs: {unknown}",
            )

    db = get_database()
    await db.users.update_one(
        {"_id": current_user.id},
        {"$set": {"disabled_advisors": body.disabled_advisors}},
    )
    current_user.disabled_advisors = body.disabled_advisors
    return _build_response(current_user)
