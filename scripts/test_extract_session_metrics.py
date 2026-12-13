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

    def test_tool_failure_breakdown_distinguishes_exit_codes(self):
        session = sample_session()
        # Add shell parts: nonzero exit, timeout exit (124), test command.
        session["messages"][1]["content"] = [
            {"type": "tool", "name": "shell",
             "state": {"status": "completed", "input": {"command": "grep x f"},
                       "metadata": {"exit": 1}}},
            {"type": "tool", "name": "shell",
             "state": {"status": "completed", "input": {"command": "timeout 5 npx vitest run"},
                       "metadata": {"exit": 124}}},
        ]
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "s.json"
            path.write_text(json.dumps(session))
            result = mod.extract(path)
        # Legacy definition unchanged: no state.status == "error" parts now.
        self.assertEqual(result["tool_failure_count"], 0)
        breakdown = result["tool_failure_breakdown"]
        self.assertEqual(breakdown["shell_nonzero_exit_count"], 2)
        self.assertEqual(breakdown["shell_timeout_exit_count"], 1)
        self.assertEqual(breakdown["test_or_compile_nonzero_exit_heuristic_count"], 1)
        self.assertEqual(breakdown["interrupted_step_count"], 1)

    def test_adjusted_duration_subtracts_excluded_intervals_once(self):
        # Two overlapping excluded intervals must be merged, and a
        # non-excluded interval must not be subtracted.
        entries = [
            {"start": "1970-01-01T00:10:00+00:00", "end": "1970-01-01T00:20:00+00:00",
             "reason": "a", "evidence_reference": "test",
             "excluded_from_adjusted_execution_time": True},
            {"start": "1970-01-01T00:15:00+00:00", "end": "1970-01-01T00:25:00+00:00",
             "reason": "b", "evidence_reference": "test",
             "excluded_from_adjusted_execution_time": True},
            {"start": "1970-01-01T00:30:00+00:00", "end": "1970-01-01T00:40:00+00:00",
             "reason": "kept", "evidence_reference": "test",
             "excluded_from_adjusted_execution_time": False},
        ]
        adjusted, applied = mod.adjusted_duration_ms(3600000, 0, 3600000, entries, "ses_test")
        # Union of excluded intervals = 15 minutes, not 20.
        self.assertEqual(adjusted, 3600000 - 900000)
        self.assertEqual(len(applied), 3)
        self.assertFalse(applied[2]["excluded_from_adjusted_execution_time"])

    def test_adjustments_reject_invalid_timestamps(self):
        base = {"reason": "x", "evidence_reference": "test",
                "excluded_from_adjusted_execution_time": True}
        for bad in (
            {"start": "not-a-time", "end": "1970-01-01T00:20:00+00:00", **base},
            {"start": "1970-01-01T00:10:00", "end": "1970-01-01T00:20:00+00:00", **base},  # no tz
            {"start": "1970-01-01T00:20:00+00:00", "end": "1970-01-01T00:10:00+00:00", **base},  # reversed
            {"start": None, "end": "1970-01-01T00:20:00+00:00", **base},
        ):
            with self.assertRaises(ValueError):
                mod.adjusted_duration_ms(3600000, 0, 3600000, [bad], "ses_test")

    def test_extract_applies_adjustments_by_session_id(self):
        session = sample_session()
        adjustments = {"ses_test": [
            {"start": "1970-01-01T00:00:00+00:00", "end": "1970-01-01T00:30:00+00:00",
             "reason": "external", "evidence_reference": "test",
             "excluded_from_adjusted_execution_time": True}
        ]}
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "s.json"
            path.write_text(json.dumps(session))
            result = mod.extract(path, adjustments=adjustments)
        self.assertEqual(result["adjusted_execution_ms"], 3600000 - 1800000)
        self.assertEqual(result["adjusted_execution_duration"], "0h30m00s")
        self.assertEqual(mod.totals([result])["adjusted_execution_sum_of_sessions"], "0h30m00s")

    def test_markdown_table_includes_totals_row(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "s.json"
            path.write_text(json.dumps(sample_session()))
            table = mod.markdown_table([mod.extract(path)])
        self.assertIn("**Total (1 sessions)**", table)
        self.assertIn("1150", table)


if __name__ == "__main__":
    unittest.main()
