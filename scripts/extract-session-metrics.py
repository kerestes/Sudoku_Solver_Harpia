#!/usr/bin/env python3
"""Extract reproducible metrics from OpenCode session export JSON files.

Input format: the JSON produced by ``opencode session export <session-id>``
(a top-level object with ``info`` and ``messages``). Metrics are taken from
the session-level ``info.tokens`` counters when present, and are
cross-checked against the sum of per-message counters; discrepancies are
reported, never silently adjusted.

Definitions
-----------
* ``tokens.input`` is *uncached* input tokens as recorded by OpenCode.
* ``tokens.cache.read`` is cumulative cache-read tokens across requests.
  They are not unique tokens and not the active context size.
* ``accounted_token_volume`` = input + output + reasoning + cache.read
  + cache.write. It is an accounted volume, not "newly generated" tokens.
* A reasoning counter of 0 does not prove the model did no reasoning; it
  only means the provider reported no separate reasoning tokens.
* Wall-clock duration = ``info.time.updated - info.time.created``.
* Observed generation duration = sum over assistant messages of
  ``time.completed - time.created`` (or streamed/created fallbacks).
  It is an approximation derived from timestamps, not a GPU measurement.
* Tool failures are tool parts whose ``state.status`` is ``"error"``.

Usage:
    extract-session-metrics.py SESSION.json [...]
    extract-session-metrics.py --directory docs/task_based_prompt/sessions
    extract-session-metrics.py --directory DIR --markdown table.md
    extract-session-metrics.py --directory DIR --output metrics.json
"""

from __future__ import annotations

import argparse
import collections
import datetime
import json
import pathlib
import sys


def iso(ms):
    if ms is None:
        return None
    return datetime.datetime.fromtimestamp(
        ms / 1000, datetime.timezone.utc
    ).isoformat()


def format_duration(ms):
    if ms is None:
        return None
    total_seconds = int(round(ms / 1000))
    sign = "-" if total_seconds < 0 else ""
    total_seconds = abs(total_seconds)
    hours, rem = divmod(total_seconds, 3600)
    minutes, seconds = divmod(rem, 60)
    return f"{sign}{hours}h{minutes:02d}m{seconds:02d}s"


def message_token_sums(messages):
    sums = {"input": 0, "output": 0, "reasoning": 0, "cache_read": 0, "cache_write": 0, "cost": 0}
    for msg in messages:
        tokens = msg.get("tokens") or {}
        sums["input"] += tokens.get("input", 0) or 0
        sums["output"] += tokens.get("output", 0) or 0
        sums["reasoning"] += tokens.get("reasoning", 0) or 0
        cache = tokens.get("cache") or {}
        sums["cache_read"] += cache.get("read", 0) or 0
        sums["cache_write"] += cache.get("write", 0) or 0
        sums["cost"] += msg.get("cost", 0) or 0
    return sums


def tool_stats(messages):
    counts = collections.Counter()
    failures = 0
    for msg in messages:
        content = msg.get("content")
        if not isinstance(content, list):
            continue
        for part in content:
            if part.get("type") != "tool":
                continue
            name = part.get("name") or "unknown"
            counts[name] += 1
            state = part.get("state") or {}
            if isinstance(state, dict) and state.get("status") == "error":
                failures += 1
    return dict(sorted(counts.items())), failures


def generation_duration_ms(messages):
    total = 0
    measurable = 0
    for msg in messages:
        if msg.get("type") != "assistant":
            continue
        times = msg.get("time") or {}
        start = times.get("created")
        end = times.get("completed") or times.get("streamed")
        if start and end and end >= start:
            total += end - start
            measurable += 1
    return total, measurable


def interruption_events(messages):
    events = []
    for msg in messages:
        error = msg.get("error")
        if error:
            events.append(
                {
                    "type": error.get("type"),
                    "message": error.get("message"),
                    "timestamp": iso((msg.get("time") or {}).get("created")),
                }
            )
    return events


def extract(path):
    data = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    info = data.get("info") or {}
    messages = data.get("messages") or []
    time_info = info.get("time") or {}
    created = time_info.get("created")
    updated = time_info.get("updated")
    tokens = info.get("tokens") or {}
    cache = tokens.get("cache") or {}
    sums = message_token_sums(messages)
    tools, tool_failures = tool_stats(messages)
    gen_ms, gen_count = generation_duration_ms(messages)

    session_tokens = {
        "input": tokens.get("input", 0) or 0,
        "output": tokens.get("output", 0) or 0,
        "reasoning": tokens.get("reasoning", 0) or 0,
        "cache_read": cache.get("read", 0) or 0,
        "cache_write": cache.get("write", 0) or 0,
    }
    discrepancy = {
        key: session_tokens[key] - sums[key]
        for key in ("input", "output", "reasoning", "cache_read", "cache_write")
    }
    model = info.get("model") or {}
    wall_ms = (updated - created) if created is not None and updated is not None else None
    accounted = sum(session_tokens.values())

    return {
        "file": pathlib.Path(path).name,
        "session_id": info.get("id"),
        "title": info.get("title"),
        "outcome": info.get("outcome"),
        "model": {"id": model.get("id"), "providerID": model.get("providerID"), "variant": model.get("variant")},
        "agent": info.get("agent"),
        "location_directory": (info.get("location") or {}).get("directory"),
        "project_id": info.get("projectID"),
        "start_utc": iso(created),
        "end_utc": iso(updated),
        "wall_clock_ms": wall_ms,
        "wall_clock": format_duration(wall_ms) if wall_ms is not None else None,
        "assistant_message_count": sum(1 for m in messages if m.get("type") == "assistant"),
        "user_message_count": sum(1 for m in messages if m.get("type") == "user"),
        "synthetic_or_idle_message_count": sum(
            1 for m in messages if m.get("type") not in ("assistant", "user")
        ),
        "total_message_count": len(messages),
        "tool_call_count": sum(tools.values()),
        "tool_calls_by_type": tools,
        "tool_failure_count": tool_failures,
        "tokens": session_tokens,
        "tokens_excluding_cache_read": session_tokens["input"] + session_tokens["output"] + session_tokens["reasoning"],
        "accounted_token_volume": accounted,
        "recorded_api_cost_usd": info.get("cost", 0),
        "message_level_token_sum": sums,
        "session_minus_message_sum_discrepancy": discrepancy,
        "observed_generation_ms": gen_ms,
        "observed_generation": format_duration(gen_ms),
        "generation_measurable_assistant_messages": gen_count,
        "interruption_events": interruption_events(messages),
    }


def collect(paths, directory):
    files = []
    if directory:
        files.extend(sorted(pathlib.Path(directory).rglob("*.json")))
    for raw in paths or []:
        files.append(pathlib.Path(raw))
    # metrics.json outputs written into a sessions directory must not be
    # ingested as session exports on a subsequent run.
    files = [f for f in files if f.name != "metrics.json"]
    return [extract(f) for f in files]


def totals(results):
    keys = ("input", "output", "reasoning", "cache_read", "cache_write")
    tok = {k: sum(r["tokens"][k] for r in results) for k in keys}
    tok["accounted_token_volume"] = sum(tok.values())
    tok["tokens_excluding_cache_read"] = tok["input"] + tok["output"] + tok["reasoning"]
    wall = sum(r["wall_clock_ms"] or 0 for r in results)
    return {
        "session_count": len(results),
        "tokens": tok,
        "recorded_api_cost_usd": sum(r["recorded_api_cost_usd"] or 0 for r in results),
        "tool_call_count": sum(r["tool_call_count"] for r in results),
        "tool_failure_count": sum(r["tool_failure_count"] for r in results),
        "wall_clock_ms_sum_of_sessions": wall,
        "wall_clock_sum_of_sessions": format_duration(wall),
    }


def markdown_table(results):
    lines = [
        "| Session | Start (UTC) | Wall clock | Outcome | Input | Output | Reasoning | Cache read | Cache write | Accounted volume | Tools |",
        "|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for r in results:
        t = r["tokens"]
        lines.append(
            "| {title} | {start} | {wall} | {outcome} | {inp} | {out} | {rea} | {cr} | {cw} | {acct} | {tools} |".format(
                title=(r["title"] or r["file"]).replace("|", "/"),
                start=r["start_utc"] or "",
                wall=r["wall_clock"] or "",
                outcome=r["outcome"] or "",
                inp=t["input"],
                out=t["output"],
                rea=t["reasoning"],
                cr=t["cache_read"],
                cw=t["cache_write"],
                acct=r["accounted_token_volume"],
                tools=r["tool_call_count"],
            )
        )
    tot = totals(results)
    t = tot["tokens"]
    lines.append(
        f"| **Total ({tot['session_count']} sessions)** |  | **{tot['wall_clock_sum_of_sessions']}** |  | **{t['input']}** | **{t['output']}** | **{t['reasoning']}** | **{t['cache_read']}** | **{t['cache_write']}** | **{t['accounted_token_volume']}** | **{tot['tool_call_count']}** |"
    )
    return "\n".join(lines) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("sessions", nargs="*", help="Session export JSON files")
    parser.add_argument("--directory", help="Directory scanned recursively for session JSON files")
    parser.add_argument("--output", help="Write machine-readable JSON metrics to this file")
    parser.add_argument("--markdown", help="Write a human-readable Markdown table to this file")
    args = parser.parse_args(argv)

    results = collect(args.sessions, args.directory)
    if not results:
        parser.error("no session files found")
    payload = {"sessions": results, "totals": totals(results)}
    if args.output:
        pathlib.Path(args.output).write_text(
            json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
    if args.markdown:
        pathlib.Path(args.markdown).write_text(markdown_table(results), encoding="utf-8")
    if not args.output and not args.markdown:
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
