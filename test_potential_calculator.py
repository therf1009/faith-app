import unittest

from potential_calculator import EXAMPLE, calculate


class PotentialCalculatorTests(unittest.TestCase):
    def test_example_returns_fifa_style_ratings(self):
        result = calculate(EXAMPLE)
        self.assertEqual(result["potential"], 75)
        self.assertEqual(result["stats"], {
            "ENG": 60,
            "RET": 40,
            "QLT": 50,
            "EVD": 99,
            "STA": 99,
        })

    def test_insufficient_history_withholds_potential(self):
        example = {
            **EXAMPLE,
            "previous": {**EXAMPLE["previous"], "posts": 4},
        }
        self.assertIsNone(calculate(example)["potential"])

    def test_all_available_ratings_are_limited_to_1_through_99(self):
        example = {
            **EXAMPLE,
            "current": {"posts": 10, "filtered": 5000, "observed": 5000},
            "loyalty": {"returning": 80, "previous": 80},
            "stability": {"checks": 20, "direction_changes": 20},
        }
        result = calculate(example)
        self.assertEqual(result["potential"], 99)
        self.assertTrue(all(1 <= rating <= 99 for rating in result["stats"].values()))

    def test_rejects_impossible_account_and_sensitivity_counts(self):
        example = {
            **EXAMPLE,
            "loyalty": {"returning": 81, "previous": 80},
        }
        with self.assertRaisesRegex(ValueError, "cannot exceed"):
            calculate(example)

    def test_rejects_reviewed_count_above_observed_count(self):
        example = {
            **EXAMPLE,
            "current": {"posts": 10, "filtered": 121, "observed": 120},
        }
        with self.assertRaisesRegex(ValueError, "cannot exceed"):
            calculate(example)


if __name__ == "__main__":
    unittest.main()
