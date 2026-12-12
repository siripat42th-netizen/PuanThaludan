# PartyDirector Finite State Machine — Month 03

```
[LOBBY] --(Start Party)--> [READY_CHECK] --(timer/Start Now)--> [COUNTDOWN 3-2-1]
                                                                        |
                                                                        v
[FINAL_RESULTS] <--(playlist done)-- [INTERMISSION] <--(timer)-- [ROUND_RESULTS] <--(game end)-- [PLAYING] <--(timer)-- [GAME_INTRO]
      |                                    |                                                         |
      +--(Rematch)---> [READY_CHECK]       +--(next game)---> [COUNTDOWN 3-2-1]                      +--(error)---> [RECOVERING]
      +--(Lobby)-----> [LOBBY]
```

## Overlay & Control Guards
- **PAUSED:** Freezes both `PartyDirector` transition timers and active `GameAdapter.update(dt)`, releases all held host keys, and resumes seamlessly with zero duplicated timers/RAF loops.
- **Skip / Restart / End / Tab Switch:** Requires explicit confirmation dialog during active party to prevent accidental round loss.
- **Idempotency:** Every transition increments `transitionToken`; duplicate Start Party clicks are ignored.
