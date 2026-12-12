// ============================================================================
// Module: src/core/scoring.js
// Normalized Per-Game Scoring (0-1000 scale), Round Lock, Deterministic Ties
// ============================================================================

const ScoringService = {
  excludeBotsInParty: true,
  roundSnapshots: new Map(), // playerId -> raw score at round start
  finalizedRounds: new Set(), // roundId -> locked
  history: [], // array of { roundId, gameKey, entries: [...] }

  resetPartyScoring() {
    this.roundSnapshots.clear();
    this.finalizedRounds.clear();
    this.history = [];
    RoomService.resetScores();
  },

  beginGameSnapshot(roundId) {
    this.roundSnapshots.clear();
    HOST.players.forEach(p => {
      this.roundSnapshots.set(p.id, p.score || 0);
    });
  },

  getEligiblePlayers(forPartyPodium = false) {
    const all = Array.from(HOST.players.values());
    if (!forPartyPodium || !this.excludeBotsInParty) return all;
    const real = all.filter(p => !p.isBot);
    return real.length > 0 ? real : all; // fallback to all if demo-bot-only run
  },

  // Deterministic comparator: Party Score -> Wins -> Best Game -> Raw Score -> Name -> ID
  comparePlayers(a, b, usePartyScore = false) {
    if (usePartyScore) {
      if ((b.partyScore || 0) !== (a.partyScore || 0)) return (b.partyScore || 0) - (a.partyScore || 0);
      if ((b.wins || 0) !== (a.wins || 0)) return (b.wins || 0) - (a.wins || 0);
      if ((b.bestGameScore || 0) !== (a.bestGameScore || 0)) return (b.bestGameScore || 0) - (a.bestGameScore || 0);
    }
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    const nameCmp = String(a.name || '').localeCompare(String(b.name || ''), 'th');
    if (nameCmp !== 0) return nameCmp;
    return String(a.id || '').localeCompare(String(b.id || ''));
  },

  // Idempotent finalization: normalizes raw delta to 0..1000 so Dance, Aeiou, and Dash weigh equally
  finalizeGameRound(roundId, gameKey) {
    if (typeof HOST !== 'undefined' && HOST.practiceRound) return null;
    if (!roundId || this.finalizedRounds.has(roundId)) {
      return this.history.find(h => h.roundId === roundId) || null;
    }
    this.finalizedRounds.add(roundId);

    const participants = this.getEligiblePlayers(true);
    const deltas = participants.map(p => {
      const startRaw = this.roundSnapshots.has(p.id) ? this.roundSnapshots.get(p.id) : 0;
      const delta = Math.max(0, (p.score || 0) - startRaw);
      return { player: p, delta };
    });

    // Sort by round delta descending (deterministic)
    deltas.sort((x, y) => {
      if (y.delta !== x.delta) return y.delta - x.delta;
      return this.comparePlayers(x.player, y.player, true);
    });

    const maxDelta = deltas.length > 0 ? deltas[0].delta : 0;
    const count = deltas.length;
    const entries = [];

    deltas.forEach((item, idx) => {
      const p = item.player;
      let norm = 0;
      if (item.delta > 0 && maxDelta > 0) {
        // 60% relative performance + 40% rank bonus (ensures clear differentiation + fairness)
        const perfPart = (item.delta / maxDelta) * 600;
        const rankFrac = count <= 1 ? 1 : (1 - idx / Math.max(1, count - 1));
        const rankPart = rankFrac * 400;
        norm = Math.round(perfPart + rankPart);
      } else if (count > 0) {
        // Participation floor when everyone scored 0
        norm = 100;
      }

      // Tie-safe win credit (tied for top delta > 0 gets a win)
      const isWinner = (maxDelta > 0 && item.delta === maxDelta);
      if (isWinner) p.wins = (p.wins || 0) + 1;

      p.gameRawScores[roundId] = item.delta;
      p.gameNormScores[roundId] = norm;
      p.partyScore = (p.partyScore || 0) + norm;
      p.bestGameScore = Math.max(p.bestGameScore || 0, norm);

      entries.push({
        playerId: p.id,
        name: p.name,
        avatarId: p.avatarId,
        isHost: p.isHost,
        isBot: p.isBot,
        rawDelta: item.delta,
        normPoints: norm,
        totalPartyScore: p.partyScore,
        isWinner
      });
    });

    const record = { roundId, gameKey, entries };
    this.history.push(record);
    return record;
  },

  getSortedLeaderboard(usePartyScore = false) {
    const list = this.getEligiblePlayers(usePartyScore);
    return list.slice().sort((a, b) => this.comparePlayers(a, b, usePartyScore));
  }
};
