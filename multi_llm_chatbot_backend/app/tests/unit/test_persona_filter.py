import unittest
from app.core.persona_filter import get_available_persona_ids, resolve_user_disabled

ALL_IDS = ["pragmatist", "theorist", "methodologist", "mentor", "critic"]


class TestResolveUserDisabled(unittest.TestCase):

    def test_explicit_user_prefs_preserved(self):
        result = resolve_user_disabled(["theorist"], ALL_IDS, ["pragmatist"])
        self.assertEqual(result, ["theorist"])

    def test_null_user_prefs_uses_config_defaults(self):
        result = resolve_user_disabled(
            None, ALL_IDS, ["pragmatist", "methodologist"]
        )
        self.assertEqual(
            result, ["theorist", "mentor", "critic"]
        )

    def test_null_user_prefs_without_config_defaults(self):
        result = resolve_user_disabled(None, ALL_IDS, None)
        self.assertIsNone(result)

    def test_empty_config_defaults_treated_as_unset(self):
        result = resolve_user_disabled(None, ALL_IDS, [])
        self.assertIsNone(result)


class TestGetAvailablePersonaIds(unittest.TestCase):

    def test_no_filters_returns_all(self):
        """None for both filters means no restrictions."""
        result = get_available_persona_ids(ALL_IDS)
        self.assertEqual(result, ALL_IDS)

    def test_system_whitelist_filters(self):
        result = get_available_persona_ids(
            ALL_IDS, system_allowed=["theorist", "critic"]
        )
        self.assertEqual(result, ["theorist", "critic"])

    def test_user_disabled_filters(self):
        result = get_available_persona_ids(
            ALL_IDS, user_disabled=["mentor", "critic"]
        )
        self.assertEqual(result, ["pragmatist", "theorist", "methodologist"])

    def test_both_layers_cascade(self):
        """System narrows first, then user narrows further."""
        result = get_available_persona_ids(
            ALL_IDS,
            system_allowed=["pragmatist", "theorist", "methodologist"],
            user_disabled=["theorist"],
        )
        self.assertEqual(result, ["pragmatist", "methodologist"])

    def test_unknown_ids_in_user_disabled_ignored(self):
        result = get_available_persona_ids(
            ALL_IDS, user_disabled=["nonexistent", "also_fake"]
        )
        self.assertEqual(result, ALL_IDS)

    def test_all_filtered_returns_empty(self):
        result = get_available_persona_ids(
            ALL_IDS, system_allowed=["theorist"], user_disabled=["theorist"]
        )
        self.assertEqual(result, [])

    def test_order_preserved(self):
        """Result order matches registered_ids, not system_allowed."""
        result = get_available_persona_ids(
            ALL_IDS, system_allowed=["critic", "pragmatist"]
        )
        self.assertEqual(result, ["pragmatist", "critic"])

    def test_system_allowed_empty_list_allows_none(self):
        """An explicit empty whitelist means no advisors are allowed."""
        result = get_available_persona_ids(ALL_IDS, system_allowed=[])
        self.assertEqual(result, [])
