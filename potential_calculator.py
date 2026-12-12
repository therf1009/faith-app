#!/usr/bin/env python3
"""Calculate a 1-99 creator potential rating and FIFA-style evidence ratings."""

import argparse
import json
import math
from pathlib import Path
import sys


EXAMPLE = {
    "previous": {"posts": 10, "filtered": 80, "observed": 100},
    "current": {"posts": 10, "filtered": 120, "observed": 240},
    "loyalty": {"returning": 32, "previous": 80},
    "stability": {"checks": 20, "direction_changes": 0},
}


def _number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} must be a number.")
    if not math.isfinite(value) or value < 0:
        raise ValueError(f"{name} must be a finite, non-negative number.")
    return value


def _count(value, name):
    value = _number(value, name)
    if isinstance(value, float) and not value.is_integer():
        raise ValueError(f"{name} must be a whole number.")
    return int(value)


def _rating(value):
    return max(1, min(99, math.floor(value + 0.5)))


def _percent_rating(value):
    if value is None:
        return None
    return _rating(1 + 98 * max(0, min(100, value)) / 100)


def _capped_rating(value, ceiling):
    if value is None:
        return None
    return _rating(1 + 98 * max(0, min(ceiling, value)) / ceiling)


def calculate(data):
    try:
        previous, current = data["previous"], data["current"]
        loyalty, stability = data["loyalty"], data["stability"]
        pp = _count(previous["posts"], "previous.posts")
        cp = _count(current["posts"], "current.posts")
        pf = _count(previous["filtered"], "previous.filtered")
        cf = _count(current["filtered"], "current.filtered")
        co = _count(current["observed"], "current.observed")
        returning = _count(loyalty["returning"], "loyalty.returning")
        audience = _count(loyalty["previous"], "loyalty.previous")
        checks = _count(stability["checks"], "stability.checks")
        changes = _count(stability["direction_changes"], "stability.direction_changes")
    except (KeyError, TypeError) as error:
        raise ValueError(f"Missing calculator input: {error}") from error

    if returning > audience or changes > checks:
        raise ValueError("Returning accounts and direction changes cannot exceed their totals.")
    if cf > co:
        raise ValueError("Current reviewed responses cannot exceed observed responses.")

    previous_rate = pf / pp if pp else 0
    current_rate = cf / cp if cp else 0
    index = 100 * current_rate / previous_rate if previous_rate else None
    potential = (
        _rating(50 + (index - 100) / 2)
        if pp >= 5 and cp >= 5 and pf >= 20 and index is not None
        else None
    )
    sample = min(pp / 5, cp / 5, pf / 20) if pp and cp else None
    return {
        "potential": potential,
        "stats": {
            "ENG": _capped_rating(current_rate if cp else None, 20),
            "RET": _percent_rating(100 * returning / audience if audience else None),
            "QLT": _percent_rating(100 * cf / co if co else None),
            "EVD": _rating(1 + 98 * max(0, min(1, sample))) if sample is not None else None,
            "STA": _rating(1 + 98 * (1 - changes / checks)) if checks else None,
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "input",
        nargs="?",
        help="JSON file with period, audience and stability summaries (default: built-in example)",
    )
    args = parser.parse_args()
    try:
        data = json.loads(Path(args.input).read_text(encoding="utf-8")) if args.input else EXAMPLE
        print(json.dumps(calculate(data), indent=2))
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
