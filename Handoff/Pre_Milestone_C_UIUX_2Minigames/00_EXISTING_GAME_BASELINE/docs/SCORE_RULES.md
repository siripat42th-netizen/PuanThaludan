# Score Normalization & Deterministic Tie-Break Rules — Month 03

## Per-Game Normalization (0–1000 Scale)
Because raw points differ across minigames (Dance rounds vs Aeiou finish bonus vs 4-stage Dash), each completed game in Party Mode is normalized upon entering `ROUND_RESULTS`:
- Compute raw delta gained during that game (`delta = currentRaw - snapshotAtGameStart`).
- If `delta > 0` and `maxDelta > 0`:
  - `Performance Portion (60%) = (delta / maxDelta) * 600`
  - `Rank Portion (40%) = (1 - rankIndex / max(1, count - 1)) * 400`
  - `Normalized Game Points = round(Performance Portion + Rank Portion)` (Top performer = 1,000 pts)
- Participation floor when `delta === 0`: `100` pts.
- Duplicate Protection: `ScoringService.finalizedRounds` locks each unique `roundId` so points can never be double-awarded.

## Deterministic Tie-Break Order
1. Highest Total Normalized Party Score (`partyScore`)
2. Most 1st-place minigame wins (`wins`)
3. Highest single-game normalized score (`bestGameScore`)
4. Highest cumulative raw score (`score`)
5. Thai alphabetical player name (`localeCompare('th')`)
6. Unique `playerId`

## Bot Exclusion Policy
When `excludeBotsInParty` is checked (default ON) and at least one real player (Host or Mobile) is present, simulation bots are excluded from the Party Podium.
