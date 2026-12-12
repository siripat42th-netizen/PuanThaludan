# 09 — Release Acceptance Criteria

## Release gate 0: source control
- baseline source retained and hash recorded
- all changes traceable in commits/changelog
- build reproducible from documented steps

## Release gate 1: product function
- host can start a party and also play as a local participant
- mobile participants can join using QR and room-code fallback
- five real mascots integrated; no placeholder avatars remain in production flow
- three minigame types and four Dash stages all complete
- default playlist completes automatically end-to-end
- pause/resume/skip/restart/end party operate correctly
- scoreboard and tie-break rules verified by deterministic test data

## Release gate 2: reliability
- no S0/S1 open defects
- 10 consecutive full-party runs with no unrecovered crash/state deadlock
- 30-minute soak test no unbounded memory/timer growth
- test 1,2,5,10 real devices; extend to 20 only if infrastructure supports; publish tested count not marketing claim
- peer disconnect/reconnect/CDN outage states recover or fail gracefully

## Release gate 3: compatibility/performance
- current Chrome and Edge host checks; Android Chrome mobile; iOS Safari only if tested and explicitly listed
- desktop frame rate and mobile responsiveness within documented target
- no significant text clipping, visual overlap, missing sprites or touch input lock
- no console errors during canonical playthrough; warnings explained

## Release gate 4: handoff completeness
- final ZIP includes source, built app, asset manifest, licensing/dependency list, README, deploy steps, QA evidence, known issues, rollback
- every test status filled; no unknowns described as PASS
- owner receives editable source and all non-proprietary project assets

## Release decision
Go only when all P0 gates pass and owner reviews final build. Conditional Go is not a substitute for unresolved S0/S1 issues.
