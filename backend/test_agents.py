import unittest
from types import SimpleNamespace

from agents import validate_story, _parse_json, _response_text, REQUESTED_AGENTS, ROLE_BRIEF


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

    def test_response_text_uses_only_coordinator_final_answer(self):
        def message(agent_name, content):
            return SimpleNamespace(
                type="message",
                phase="final_answer",
                agent=SimpleNamespace(agent_name=agent_name),
                content=[SimpleNamespace(type="output_text", text=content)],
            )

        response = SimpleNamespace(output=[
            message("/root/character_designer", "Esto no es el JSON final del equipo."),
            message("/root/rigging_engineer", "Tampoco debe concatenarse."),
            message("/root", '{"title":"Respuesta coordinada"}'),
        ])
        self.assertEqual(_response_text(response), '{"title":"Respuesta coordinada"}')

    def test_response_text_fails_when_root_final_answer_is_missing(self):
        response = SimpleNamespace(output=[
            SimpleNamespace(
                type="message",
                phase="final_answer",
                agent=SimpleNamespace(agent_name="/root/art_director"),
                content=[SimpleNamespace(type="output_text", text="Solo respuesta del especialista.")],
            )
        ])
        with self.assertRaisesRegex(ValueError, "/root"):
            _response_text(response)

    def test_response_text_supports_untagged_legacy_responses(self):
        response = SimpleNamespace(output=[
            SimpleNamespace(
                type="message",
                phase="final_answer",
                agent=None,
                content=[SimpleNamespace(type="output_text", text='{"title":"Formato anterior"}')],
            )
        ])
        self.assertEqual(_response_text(response), '{"title":"Formato anterior"}')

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
        parsed = _parse_json('\\`\\`\\`json\\n{"title":"A","parts":[]}\\n\\`\\`\\`')
        self.assertEqual(parsed["title"], "A")


if __name__ == "__main__":
    unittest.main()
