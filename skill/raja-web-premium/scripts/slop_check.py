#!/usr/bin/env python3
"""Heuristic AI-slop scan of one HTML file. Warnings are hints, not verdicts."""
import re, sys, colorsys
s = open(sys.argv[1], encoding="utf-8").read()
w = []
for h in re.findall(r"<h[1-3][^>]*>(.*?)</h[1-3]>", s, re.S | re.I):
    if re.search(r"<(em|i)\b", h): w.append("4: italic word in a heading")
    if re.search(r"\b(elevate|unlock|empower|seamless|revolutioni[sz]e|supercharge)\b", h, re.I):
        w.append("15: vague headline: " + re.sub("<[^>]+>", "", h).strip())
hues = set()
for x in re.findall(r"#([0-9a-fA-F]{6})\b", s):
    hu, l, sat = colorsys.rgb_to_hls(*(int(x[i:i+2], 16) / 255 for i in (0, 2, 4)))
    if sat > .5 and .2 < l < .8: hues.add(int(hu * 12) % 12)
if len(hues) > 1: w.append(f"10: {len(hues)} accent hue families")
if len(re.findall(r"monospace|\bfont-mono\b", s)) > 2: w.append("1: heavy monospace use")
if re.search(r"[\U0001F300-\U0001FAFF]", s): w.append("11: emoji used as icons?")
if "<button" in s and not re.search(r"disabled|aria-busy|loading|spinner", s): w.append("13: no loading state found")
if re.search(r"outline\s*:\s*(none|0)\b", s) and "focus-visible" not in s: w.append("focus outline removed")
print("\n".join(sorted(set(w))) or "No mechanical warnings.")
