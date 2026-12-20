export const SUITS = ['S', 'H', 'D', 'C'];
export const SUIT_SYMBOLS = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAMES_BN = { S: 'ইসকাবন (♠)', H: 'হরতন (♥)', D: 'রুইতন (♦)', C: 'চিড়িয়া (♣)' };
export const RANKS = ['7', '8', 'Q', 'K', '10', 'A', '9', 'J'];
export const RANK_ORDER = { '7': 0, '8': 1, Q: 2, K: 3, '10': 4, A: 5, '9': 6, J: 7 };
export const CARD_POINTS = { J: 3, '9': 2, A: 1, '10': 1, K: 0, Q: 0, '8': 0, '7': 0 };
export const PLAYER_NAMES = ['তুমি (You)', 'প্রতিপক্ষ-১ (East)', 'পার্টনার (Partner)', 'প্রতিপক্ষ-২ (West)'];

export function cardId(c) {
  return `${c.suit}_${c.rank}`;
}

export function parseCard(id) {
  const [suit, rank] = id.split('_');
  return { suit, rank };
}

export function cardLabelBn(c) {
  const rankBn = { J: 'গোলাম (J)', '9': 'নয় (9)', A: 'টেক্কা (A)', '10': 'দশ (10)', K: 'সাহেব (K)', Q: 'বিবি (Q)', '8': 'আট (8)', '7': 'সাত (7)' }[c.rank] || c.rank;
  return `${SUIT_SYMBOLS[c.suit]} ${rankBn}`;
}

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

export function shuffleDeck(deck, rng = Math.random) {
  const copy = deck.map(c => ({ ...c }));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sortHand(hand) {
  const suitIdx = { S: 0, H: 1, C: 2, D: 3 };
  return [...hand].sort((a, b) => {
    if (suitIdx[a.suit] !== suitIdx[b.suit]) return suitIdx[a.suit] - suitIdx[b.suit];
    return RANK_ORDER[b.rank] - RANK_ORDER[a.rank];
  });
}

export function getLegalCards(hand, trick) {
  if (!trick || trick.length === 0) return [...hand];
  const ledSuit = trick[0].card.suit;
  const matching = hand.filter(c => c.suit === ledSuit);
  return matching.length > 0 ? matching : [...hand];
}

export function canRevealTrump(hand, trick, trumpRevealed) {
  if (trumpRevealed || !trick || trick.length === 0) return false;
  const ledSuit = trick[0].card.suit;
  return !hand.some(c => c.suit === ledSuit);
}

export function getTrickWinner(trick, trumpSuit, trumpRevealed) {
  if (!trick || trick.length === 0) return null;
  const ledSuit = trick[0].card.suit;
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) {
    const cur = trick[i];
    const bestIsTrump = trumpRevealed && best.card.suit === trumpSuit;
    const curIsTrump = trumpRevealed && cur.card.suit === trumpSuit;
    if (curIsTrump && !bestIsTrump) {
      best = cur;
    } else if (curIsTrump && bestIsTrump) {
      if (RANK_ORDER[cur.card.rank] > RANK_ORDER[best.card.rank]) best = cur;
    } else if (!bestIsTrump && cur.card.suit === ledSuit) {
      if (RANK_ORDER[cur.card.rank] > RANK_ORDER[best.card.rank]) best = cur;
    }
  }
  return best.player;
}

export function trickPoints(trick) {
  return trick.reduce((sum, play) => sum + (CARD_POINTS[play.card.rank] || 0), 0);
}

export function hasMarriage(hand, trumpSuit, trumpRevealed) {
  if (!trumpRevealed || !trumpSuit) return false;
  const hasK = hand.some(c => c.suit === trumpSuit && c.rank === 'K');
  const hasQ = hand.some(c => c.suit === trumpSuit && c.rank === 'Q');
  return hasK && hasQ;
}

export function evaluate4CardBid(hand) {
  const suitCounts = { S: 0, H: 0, D: 0, C: 0 };
  const suitScore = { S: 0, H: 0, D: 0, C: 0 };
  for (const c of hand) {
    suitCounts[c.suit]++;
    suitScore[c.suit] += CARD_POINTS[c.rank] * 2 + (RANK_ORDER[c.rank] >= 5 ? 2 : 0);
  }
  let bestSuit = 'S';
  let bestScore = -1;
  for (const s of SUITS) {
    const total = suitScore[s] + suitCounts[s] * 1.5;
    if (total > bestScore) {
      bestScore = total;
      bestSuit = s;
    }
  }
  const totalPts = hand.reduce((s, c) => s + CARD_POINTS[c.rank], 0);
  let maxBid = 15;
  if (totalPts >= 4 || bestScore >= 9) maxBid = 16;
  if (totalPts >= 6 && suitCounts[bestSuit] >= 2) maxBid = 17;
  if (totalPts >= 8 && suitCounts[bestSuit] >= 2) maxBid = 18;
  if (totalPts >= 10 && suitCounts[bestSuit] >= 3) maxBid = 20;
  return { maxBid, bestSuit, totalPts };
}

export function chooseAiBid(hand, currentHighBid, minBid = 16) {
  const { maxBid } = evaluate4CardBid(hand);
  const target = Math.max(minBid, currentHighBid + 1);
  if (target <= maxBid && target <= 24) return target;
  return null; // Pass
}

export function chooseAiTrump(hand) {
  return evaluate4CardBid(hand).bestSuit;
}

export function chooseAiCard(hand, trick, trumpSuit, trumpRevealed, player) {
  const legal = getLegalCards(hand, trick);
  if (legal.length === 1) return { card: legal[0], revealTrump: false };

  const partner = (player + 2) % 4;
  // Leading a trick
  if (trick.length === 0) {
    // Lead highest J or 9 if safe, else lowest 0-point card
    const jacks = legal.filter(c => c.rank === 'J');
    if (jacks.length > 0) return { card: jacks[0], revealTrump: false };
    const low = [...legal].sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank]);
    return { card: low[0], revealTrump: false };
  }

  const ledSuit = trick[0].card.suit;
  const hasLed = hand.some(c => c.suit === ledSuit);
  const currentWinner = getTrickWinner(trick, trumpSuit, trumpRevealed);
  const partnerWinning = currentWinner === partner;
  const ptsOnTable = trickPoints(trick);

  if (hasLed) {
    if (partnerWinning && trick.length === 3) {
      // Partner already won, feed 10 or A if we have it, else lowest
      const feed = legal.find(c => c.rank === '10' || c.rank === 'A');
      if (feed) return { card: feed, revealTrump: false };
      return { card: [...legal].sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank])[0], revealTrump: false };
    }
    if (!partnerWinning) {
      // Try smallest winning card
      const winningCards = legal.filter(c => {
        const sim = [...trick, { player, card: c }];
        return getTrickWinner(sim, trumpSuit, trumpRevealed) === player;
      });
      if (winningCards.length > 0 && (ptsOnTable >= 1 || trick.length < 3)) {
        winningCards.sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank]);
        return { card: winningCards[0], revealTrump: false };
      }
    }
    const low = [...legal].sort((a, b) => CARD_POINTS[a.rank] - CARD_POINTS[b.rank] || RANK_ORDER[a.rank] - RANK_ORDER[b.rank]);
    return { card: low[0], revealTrump: false };
  }

  // Void in ledSuit
  const myTrumps = hand.filter(c => c.suit === trumpSuit);
  if (!partnerWinning && myTrumps.length > 0 && ptsOnTable >= 2) {
    const shouldReveal = !trumpRevealed;
    const trumpsSorted = [...myTrumps].sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank]);
    // Check if cutting actually wins
    const cutCard = trumpsSorted[0];
    const sim = [...trick, { player, card: cutCard }];
    if (getTrickWinner(sim, trumpSuit, true) === player) {
      return { card: cutCard, revealTrump: shouldReveal };
    }
  }

  // Discard lowest point card
  if (partnerWinning) {
    const feed = legal.find(c => (c.rank === '10' || c.rank === 'A') && c.suit !== trumpSuit);
    if (feed && trick.length === 3) return { card: feed, revealTrump: false };
  }
  const discard = [...legal].sort((a, b) => {
    const aTrump = a.suit === trumpSuit ? 10 : 0;
    const bTrump = b.suit === trumpSuit ? 10 : 0;
    return (aTrump + CARD_POINTS[a.rank] * 3 + RANK_ORDER[a.rank] * 0.1) - (bTrump + CARD_POINTS[b.rank] * 3 + RANK_ORDER[b.rank] * 0.1);
  });
  return { card: discard[0], revealTrump: false };
}

export function getCoachAdvice(state) {
  const hand = state.hands[0];
  if (state.phase === 'BID') {
    const { maxBid, bestSuit, totalPts } = evaluate4CardBid(hand);
    const nextBid = Math.max(16, state.highBid + 1);
    if (nextBid <= maxBid) {
      return {
        action: `Bid ${nextBid}`,
        voiceId: 'coach_bid_strong',
        reason: `তোমার হাতে ${totalPts} পয়েন্ট আছে এবং ${SUIT_NAMES_BN[bestSuit]} শক্তিশালী। তাই ${nextBid} কল করা নিরাপদ!`
      };
    }
    return {
      action: 'Pass',
      voiceId: 'coach_bid_pass',
      reason: `হাতে মাত্র ${totalPts} পয়েন্ট—${nextBid} কল করলে ঝুঁকি বেশি হবে, তাই Pass করাই বুদ্ধিমানের কাজ।`
    };
  }

  if (state.phase === 'CHOOSE_TRUMP') {
    const s = chooseAiTrump(hand);
    return {
      action: SUIT_NAMES_BN[s],
      voiceId: 'coach_trump_pick',
      reason: `তোমার হাতে ${SUIT_NAMES_BN[s]} রঙের কার্ড সবচেয়ে ভালো, তাই এটাই ট্রাম্প (রং) সেট করো।`
    };
  }

  if (state.phase === 'PLAY') {
    const rec = chooseAiCard(hand, state.trick, state.trumpSuit, state.trumpRevealed, 0);
    const label = cardLabelBn(rec.card);
    if (rec.revealTrump) {
      return {
        action: `রং দেখো + ${label}`,
        cardId: cardId(rec.card),
        revealTrump: true,
        voiceId: 'coach_reveal_cut',
        reason: `টেবিলে ${trickPoints(state.trick)} পয়েন্ট আছে এবং তোমার কাছে চালিত রঙ নেই—এখন রং দেখে ${label} দিয়ে কাটলে চাল জিতে যাবে!`
      };
    }
    if (state.trick.length === 0) {
      return {
        action: label,
        cardId: cardId(rec.card),
        voiceId: rec.card.rank === 'J' ? 'coach_lead_jack' : 'coach_lead_safe',
        reason: `তুমি প্রথম চাল দিচ্ছ—${rec.card.rank === 'J' ? 'গোলাম (J) সবচেয়ে বড় কার্ড, চাল জেতার জন্য সেরা!' : 'নিরাপদ কার্ড দিয়ে চাল শুরু করো।'}`
      };
    }
    const partnerWinning = getTrickWinner(state.trick, state.trumpSuit, state.trumpRevealed) === 2;
    return {
      action: label,
      cardId: cardId(rec.card),
      voiceId: partnerWinning ? 'coach_partner_winning' : 'coach_follow_play',
      reason: partnerWinning
        ? `তোমার পার্টনার এখন জিতছে—তাই ${label} ফেলে চাল বাঁচাও বা পয়েন্ট দাও!`
        : `${label} খেললে এই চালে সবচেয়ে ভালো পজিশনে থাকবে।`
    };
  }
  return null;
}
