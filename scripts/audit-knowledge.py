#!/usr/bin/env python3
"""StudyMate-aligned automated quality gate for knowledge cards across all subjects.

Checks both hard failures (exit code 1) and advisory warnings (exit code 0 unless --strict):
  Hard errors:
    - Invalid JSON or missing required top-level fields
    - Missing core sections (definition, theorem, corollary, counterexample, rule, example)
    - Missing/invalid section `level` (must be L1 | L2 | L3)
    - Total section text length < 2200 chars (prevents thin stub cards)
    - Missing `examItems` or invalid `answer` option indices / missing steps / conclusion
    - Control chars (\x07/\x08/\x0b/\x0c) from unescaped LaTeX backslashes
    - Odd unescaped `$` count in text fields
  Warnings (advisory, or hard under --strict):
    - Option length leak (correct single-choice option > 1.8x avg distractor len and +12 chars over max distractor)
    - StudyMate `lesson-design` anti-pattern: rhetorical `不是...而是...` contrast
"""

import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KNOWLEDGE_DIR = os.path.join(ROOT, "content", "knowledge")

VALID_LEVELS = {"L1", "L2", "L3"}
REQUIRED_KINDS = {"definition", "theorem", "corollary", "counterexample", "rule", "example"}
REQUIRED_TOP = ("id", "subject", "module", "lessonId", "title", "chapter", "formulas", "intuition", "boundaries", "commonMistakes", "errorTags", "example", "sections", "levels")


def count_unescaped_dollars(text: str) -> int:
    # Strip \$ escaped dollars and $$ display math delimiters first
    cleaned = text.replace(r"\$", "")
    cleaned = cleaned.replace("$$", "")
    return cleaned.count("$")


def iter_strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for x in obj:
            yield from iter_strings(x)
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from iter_strings(v)


def audit_subject(subject: str, dump_lines: list[str] | None = None):
    sdir = os.path.join(KNOWLEDGE_DIR, subject)
    files = sorted(glob.glob(os.path.join(sdir, "*", "cards.json")))
    errors: list[str] = []
    warnings: list[str] = []
    total_cards = 0
    total_exams = 0

    for path in files:
        mod = os.path.basename(os.path.dirname(path))
        rel = os.path.relpath(path, ROOT)
        try:
            cards = json.load(open(path, encoding="utf-8"))
        except Exception as exc:
            errors.append(f"{rel}: JSON parse error: {exc}")
            continue

        for card in cards:
            total_cards += 1
            cid = card.get("lessonId") or card.get("id") or "<unknown>"
            tag = f"{subject}/{mod}/{cid}"

            for field in REQUIRED_TOP:
                if field not in card or card[field] in (None, "", []):
                    errors.append(f"{tag}: missing required field `{field}`")

            raw = json.dumps(card, ensure_ascii=False)
            if re.search(r"[\x07\x08\x0b\x0c]", raw):
                errors.append(f"{tag}: contains control char (likely unescaped LaTeX backslash)")

            # Sections checks
            sections = card.get("sections") or []
            kinds = set()
            sec_chars = 0
            missing_lv = 0
            for idx, sec in enumerate(sections):
                k = sec.get("kind")
                kinds.add(k)
                lv = sec.get("level")
                if lv not in VALID_LEVELS:
                    missing_lv += 1
                sec_chars += len(json.dumps(sec, ensure_ascii=False))
                for s in iter_strings(sec):
                    if count_unescaped_dollars(s) % 2 != 0:
                        errors.append(f"{tag}: section[{idx}] ({k}) has unmatched `$`")
                        break

            missing_kinds = sorted(REQUIRED_KINDS - kinds)
            if missing_kinds:
                errors.append(f"{tag}: missing section kinds {missing_kinds}")
            if missing_lv:
                errors.append(f"{tag}: {missing_lv} sections missing valid `level` (L1/L2/L3)")
            if sec_chars < 2200:
                errors.append(f"{tag}: sections too thin ({sec_chars} chars < 2200)")

            # Exam items checks
            exam_items = card.get("examItems") or []
            total_exams += len(exam_items)
            if not exam_items:
                errors.append(f"{tag}: missing `examItems`")

            for ei in exam_items:
                eid = ei.get("id", "?")
                opts = ei.get("options") or []
                ans = ei.get("answer") or []
                if len(opts) < 2:
                    errors.append(f"{tag}/{eid}: fewer than 2 options")
                elif not ans or any((not isinstance(a, int)) or a < 0 or a >= len(opts) for a in ans):
                    errors.append(f"{tag}/{eid}: invalid answer indices {ans} for {len(opts)} options")
                elif len(ans) == 1 and len(opts) >= 3:
                    lens = [len(o) for o in opts]
                    al = lens[ans[0]]
                    others = [lens[i] for i in range(len(opts)) if i != ans[0]]
                    avg_other = sum(others) / len(others)
                    if al > 1.8 * avg_other and (al - max(others)) > 12:
                        warnings.append(
                            f"{tag}/{eid}: option length leak (ans len={al}, max other={max(others)}, avg={avg_other:.1f})"
                        )
                if not ei.get("steps") or not ei.get("conclusion"):
                    errors.append(f"{tag}/{eid}: missing `steps` or `conclusion`")
                for s in iter_strings(ei):
                    if count_unescaped_dollars(s) % 2 != 0:
                        errors.append(f"{tag}/{eid}: unmatched `$` in examItem")
                        break

            # Style check (StudyMate lesson-design §4.1)
            for m in re.finditer(r"不是[^，。；！？]{1,22}而是", raw):
                warnings.append(f"{tag}: rhetorical contrast cliché `{m.group(0)}`")

            # Optional audit dump for independent answer verification
            if dump_lines is not None:
                dump_lines.append(f"## [{subject}/{mod}] {cid} — {card.get('title','')}")
                ex = card.get("example") or {}
                dump_lines.append(f"[EXAMPLE] Q: {ex.get('prompt','')}")
                dump_lines.append(f"  Steps: {' | '.join(ex.get('steps') or [])}")
                dump_lines.append(f"  Answer: {ex.get('answer','')}")
                for ei in exam_items:
                    dump_lines.append(f"[EXAM {ei.get('id','')}] ({ei.get('level','')}) Q: {ei.get('prompt','')}")
                    for oi, opt in enumerate(ei.get("options") or []):
                        mark = "*" if oi in (ei.get("answer") or []) else " "
                        dump_lines.append(f"  {mark} [{oi}] {opt}")
                    dump_lines.append(f"  Steps: {' | '.join(ei.get('steps') or [])}")
                    dump_lines.append(f"  Conclusion: {ei.get('conclusion','')}")
                dump_lines.append("")

    return total_cards, total_exams, errors, warnings


def main():
    parser = argparse.ArgumentParser(description="Audit knowledge cards against StudyMate quality gates.")
    parser.add_argument("--subject", default="all", choices=["math", "physics", "chemistry", "biology", "all"])
    parser.add_argument("--strict", action="store_true", help="Fail on warnings too")
    parser.add_argument("--dump-audit", help="Write compact Q&A audit sheet to this path")
    args = parser.parse_args()

    subjects = ["math", "physics", "chemistry", "biology"] if args.subject == "all" else [args.subject]
    all_errors: list[str] = []
    all_warnings: list[str] = []
    dump_lines: list[str] | None = [] if args.dump_audit else None

    for subj in subjects:
        cards, exams, errs, warns = audit_subject(subj, dump_lines)
        print(f"[{subj}] cards={cards}, examItems={exams}, errors={len(errs)}, warnings={len(warns)}")
        all_errors.extend(errs)
        all_warnings.extend(warns)

    if args.dump_audit and dump_lines is not None:
        os.makedirs(os.path.dirname(os.path.abspath(args.dump_audit)), exist_ok=True)
        with open(args.dump_audit, "w", encoding="utf-8") as f:
            f.write("\n".join(dump_lines))
        print(f"Audit sheet written to: {args.dump_audit}")

    if all_errors:
        print(f"\n=== ERRORS ({len(all_errors)}) ===")
        for e in all_errors:
            print("  ERROR:", e)
    if all_warnings:
        print(f"\n=== WARNINGS ({len(all_warnings)}) ===")
        for w in all_warnings:
            print("  WARN:", w)

    if all_errors or (args.strict and all_warnings):
        sys.exit(1)
    print("\nAUDIT PASS")


if __name__ == "__main__":
    main()
