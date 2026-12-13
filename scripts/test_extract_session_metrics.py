import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import importlib.util

spec = importlib.util.spec_from_file_location(
    "extract_session_metrics", pathlib.Path(__file__).with_name("extract-session-metrics.py")
)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


def sample_session():
    return {
        "info": {
            "id": "ses_test",
            "title": "Test",
            "outcome": "succeeded",
            "agent": "build",
            "model": {"id": "m", "providerID": "Ollama", "variant": "medium"},
            "cost": 0,
            "tokens": {"input": 100, "output": 50, "reasoning": 0, "cache": {"read": 1000, "write": 0}},
            "time": {"created": 0, "updated": 3600000},
        },
        "messages": [
            {"type": "user", "time": {"created": 0}, "text": "hi"},
            {
                "type": "assistant",
                "time": {"created": 1000, "completed": 61000},
                "tokens": {"input": 90, "output": 40, "reasoning": 0, "cache": {"read": 1000, "write": 0}},
                "content": [
                    {"type": "tool", "name": "read", "state": {"status": "completed"}},
                    {"type": "tool", "name": "shell", "state": {"status": "error"}},
                ],
            },
            {
                "type": "assistant",
                "time": {"created": 62000},
                "error": {"type": "aborted", "message": "Step interrupted"},
                "content": [],
            },
        ],
    }


class ExtractTest(unittest.TestCase):
    def test_extract_uses_session_tokens_and_reports_discrepancy(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "s.json"
            path.write_text(json.dumps(sample_session()))
            result = mod.extract(path)
        self.assertEqual(result["tokens"]["input"], 100)
        self.assertEqual(result["session_minus_message_sum_discrepancy"]["input"], 10)
        self.assertEqual(result["accounted_token_volume"], 1150)
        self.assertEqual(result["wall_clock"], "1h00m00s")
        self.assertEqual(result["tool_call_count"], 2)
        self.assertEqual(result["tool_failure_count"], 1)
        self.assertEqual(result["interruption_events"][0]["type"], "aborted")
        self.assertEqual(result["observed_generation"], "0h01m00s")

    def test_markdown_table_includes_totals_row(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "s.json"
            path.write_text(json.dumps(sample_session()))
            table = mod.markdown_table([mod.extract(path)])
        self.assertIn("**Total (1 sessions)**", table)
        self.assertIn("1150", table)


if __name__ == "__main__":
    unittest.main()
