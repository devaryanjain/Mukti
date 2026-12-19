import unittest
from unittest.mock import patch

import ai


@patch.multiple(ai, EMBED="", LLM="")
class AITests(unittest.TestCase):
    def test_extract(self):
        draft = ai.intake("महरौनी में खून चाहिए तुरंत +91 90000 00000")
        self.assertEqual(
            (draft["service"], draft["location"], draft["urgency"], draft["missing"]),
            ("blood", "Mahroni", "urgent", []),
        )
        self.assertNotIn("90000", draft["summary"])
        self.assertIn("phone", ai.intake("freezer chahiye")["missing"])

    def test_evidence(self):
        self.assertIn("Rath", ai.chat("hearse")["sources"][0])
        self.assertFalse(ai.chat("office hours")["sources"])

    def test_invalid_model(self):
        with (
            patch.object(ai, "LLM", "test"),
            patch.object(
                ai,
                "generate",
                return_value={
                    "service": "dispatch",
                    "answer": "made up",
                    "sources": ["invalid"],
                },
            ),
        ):
            self.assertEqual(ai.intake("rath")["service"], "rath")
            self.assertNotEqual(ai.chat("rath")["answer"], "made up")

    def test_valid_model(self):
        with (
            patch.object(ai, "LLM", "test"),
            patch.object(
                ai,
                "generate",
                return_value={"answer": next(ai.documents())[1], "sources": ["Rath"]},
            ),
        ):
            self.assertTrue(ai.chat("rath")["mode"].startswith("LLM"))

    def test_invented_statement_with_valid_title(self):
        with (
            patch.object(ai, "LLM", "test"),
            patch.object(
                ai,
                "generate",
                return_value={"answer": "Dispatch approved", "sources": ["Rath"]},
            ),
        ):
            self.assertNotIn("approved", ai.chat("rath")["answer"])
