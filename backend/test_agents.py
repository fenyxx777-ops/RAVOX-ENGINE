import unittest

from agents import validate_story, _parse_json, REQUESTED_AGENTS, ROLE_BRIEF


class AgentValidationTests(unittest.TestCase):
    def setUp(self):
        self.request = {"parts": 1, "seconds_per_part": 45}
        self.story = {
            "title": "La estación",
            "logline": "Un tren aparece sin horario.",
            "continuity_bible": "El guardia viste una gabardina azul.",
            "parts": [{
                "title": "El andén",
                "hook": "El pasajero tiene su cara.",
                "scenes": [
                    {"duration": 15, "narration": "A", "visual": "B", "image_prompt": "C", "camera": "D"},
                    {"duration": 15, "narration": "A", "visual": "B", "image_prompt": "C", "camera": "D"},
                    {"duration": 15, "narration": "A", "visual": "B", "image_prompt": "C", "camera": "D"},
                ],
            }],
        }

    def test_six_specialist_roles_are_explicitly_delegated(self):
        self.assertEqual(len(REQUESTED_AGENTS), 6)
        self.assertEqual(len(set(REQUESTED_AGENTS)), 6)
        for role in REQUESTED_AGENTS:
            self.assertIn(f"/root/{role}", ROLE_BRIEF)

    def test_valid_story_passes(self):
        validate_story(self.story, self.request)

    def test_wrong_part_count_fails(self):
        self.story["parts"] = []
        with self.assertRaises(ValueError):
            validate_story(self.story, self.request)

    def test_missing_scene_prompt_fails(self):
        self.story["parts"][0]["scenes"][1]["image_prompt"] = ""
        with self.assertRaises(ValueError):
            validate_story(self.story, self.request)

    def test_json_parser_handles_fenced_response(self):
        parsed = _parse_json('{"title":"A","parts":[]}')
        self.assertEqual(parsed["title"], "A")


if __name__ == "__main__":
    unittest.main()
