"""Unit tests for guest demo auth and quotas."""

import unittest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import HTTPException

from app.core.guest import (
    assert_guest_can_send_message,
    assert_guest_feature_allowed,
    build_student_profile_context,
    guest_messages_remaining,
    humanize_grade_level,
)
from app.models.user import User
from bson import ObjectId
from datetime import datetime


def _guest_user(messages_used: int = 0, stage=None, major=None) -> User:
    return User(
        id=ObjectId(),
        firstName="Guest",
        lastName="",
        email="guest+test@example.com",
        hashed_password="hashed",
        academicStage=stage,
        researchArea=major,
        is_guest=True,
        guest_messages_used=messages_used,
        created_at=datetime.utcnow(),
    )


def _registered_user(stage="junior", major="Psychology") -> User:
    return User(
        id=ObjectId(),
        firstName="Jordan",
        lastName="Miller",
        email="jordan@example.com",
        hashed_password="hashed",
        academicStage=stage,
        researchArea=major,
        is_guest=False,
        created_at=datetime.utcnow(),
    )


class GuestHelpersTest(unittest.TestCase):
    def test_humanize_grade_level(self):
        self.assertEqual(humanize_grade_level("sophomore"), "Sophomore")
        self.assertEqual(humanize_grade_level("incoming-freshman"), "Incoming Freshman")

    def test_build_profile_context_guest_defaults(self):
        with patch("app.core.guest.get_guest_config") as mock_cfg:
            mock_cfg.return_value.sample_profile.academic_stage = "sophomore"
            mock_cfg.return_value.sample_profile.research_area = "Computer Science"
            mock_cfg.return_value.sample_profile.institution = "CU Boulder"
            ctx = build_student_profile_context(_guest_user())
            self.assertIn("Sophomore", ctx)
            self.assertIn("Computer Science", ctx)
            self.assertIn("CU Boulder", ctx)

    def test_build_profile_context_guest_custom(self):
        with patch("app.core.guest.get_guest_config") as mock_cfg:
            mock_cfg.return_value.sample_profile.institution = "CU Boulder"
            ctx = build_student_profile_context(
                _guest_user(stage="junior", major="Biology")
            )
            self.assertIn("Junior", ctx)
            self.assertIn("Biology", ctx)

    def test_build_profile_context_registered_user(self):
        ctx = build_student_profile_context(_registered_user())
        self.assertIn("Junior", ctx)
        self.assertIn("Psychology", ctx)
        self.assertNotIn("CU Boulder", ctx)

    def test_build_profile_context_registered_user_empty(self):
        ctx = build_student_profile_context(_registered_user(stage=None, major=None))
        self.assertEqual(ctx, "")

    def test_messages_remaining(self):
        user = _guest_user(messages_used=5)
        with patch("app.core.guest.get_guest_config") as mock_cfg:
            mock_cfg.return_value.max_messages = 15
            self.assertEqual(guest_messages_remaining(user), 10)

    def test_quota_blocks_at_limit(self):
        user = _guest_user(messages_used=15)
        with patch("app.core.guest.get_guest_config") as mock_cfg:
            mock_cfg.return_value.max_messages = 15
            with self.assertRaises(HTTPException) as ctx:
                assert_guest_can_send_message(user)
            self.assertEqual(ctx.exception.status_code, 403)

    def test_feature_gate_blocks_canvas(self):
        user = _guest_user()
        with patch("app.core.guest.get_guest_config") as mock_cfg:
            mock_cfg.return_value.disabled_features = ["canvas"]
            with self.assertRaises(HTTPException):
                assert_guest_feature_allowed(user, "canvas")

    def test_registered_user_unrestricted(self):
        user = _registered_user()
        assert_guest_can_send_message(user)
        assert_guest_feature_allowed(user, "canvas")


if __name__ == "__main__":
    unittest.main()
