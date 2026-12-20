import {
  SUITS, SUIT_SYMBOLS, SUIT_NAMES_BN, CARD_POINTS, PLAYER_NAMES,
  cardId, cardLabelBn, createDeck, shuffleDeck, sortHand,
  getLegalCards, canRevealTrump, getTrickWinner, trickPoints,
  hasMarriage, chooseAiBid, chooseAiTrump, chooseAiCard, getCoachAdvice
} from './engine.js';
import { SCRIPTED_LESSONS } from './lessons.js';
import { voice } from './audio.js';

const $ = id => document.getElementById(id);

const state = {
  mode: null, // 'lesson1' | 'lesson2' | 'lesson3' | 'assisted' | 'pro'
  lesson: null,
  phase: 'HOME', // 'BID' | 'CHOOSE_TRUMP' | 'DOUBLE_CHECK' | 'PLAY' | 'ROUND_END'
  hands: [[], [], [], []],
  next4: [[], [], [], []],
  bidder: 0,
  highBid: 15,
  bidsDone: [false, false, false, false],
  passed: [false, false, false, false],
  turn: 0,
  trumpSuit: null,
  trumpRevealed: false,
  stakeMult: 1, // 1 = normal, 2 = double, 4 = redouble
  marriageTeam: null, // 0 or 1
  trick: [],
  trickIdx: 0,
  teamPts: [0, 0],
  matchScore: [0, 0],
  aiTimeout: null,
  coachTip: '',
};

function clearTimers() {
  if (state.aiTimeout) {
    clearTimeout(state.aiTimeout);
    state.aiTimeout = null;
  }
}

function setCoach(title, text, voiceId = null) {
  $('coachTitle').textContent = title;
  $('coachText').textContent = text;
  if (voiceId) voice.play(voiceId);
}

voice.onStateChange = playing => {
  const skipBtn = $('skipVoiceBtn');
  if (skipBtn) skipBtn.classList.toggle('hide', !playing || state.phase === 'HOME');
  if (state.phase !== 'HOME') renderAll();
};

function showHome() {
  clearTimers();
  voice.stop();
  state.phase = 'HOME';
  $('homeView').classList.remove('hide');
  $('gameView').classList.add('hide');
  $('homeBtn').classList.add('hide');
  $('replayVoiceBtn').classList.add('hide');
}

function startMode(mode) {
  clearTimers();
  state.mode = mode;
  state.lesson = SCRIPTED_LESSONS.find(l => l.id === mode) || null;
  state.matchScore = [0, 0];
  $('homeView').classList.add('hide');
  $('gameView').classList.remove('hide');
  $('homeBtn').classList.remove('hide');
  $('replayVoiceBtn').classList.remove('hide');
  startRound();
}

function startRound() {
  clearTimers();
  state.phase = 'BID';
  state.bidder = 0;
  state.highBid = 15;
  state.bidsDone = [false, false, false, false];
  state.passed = [false, false, false, false];
  state.turn = 0;
  state.trumpSuit = null;
  state.trumpRevealed = false;
  state.stakeMult = 1;
  state.marriageTeam = null;
  state.trick = [];
  state.trickIdx = 0;
  state.teamPts = [0, 0];
  $('lastTrickBar').textContent = 'নিয়ম: J=3, 9=2, A=1, 10=1 পয়েন্ট · শেষ ৮ম চাল = +1 পয়েন্ট';

  if (state.lesson) {
    state.hands = state.lesson.handsFirst4.map(h => sortHand(h));
    state.next4 = state.lesson.handsNext4.map(h => h.map(c => ({ ...c })));
    setCoach(state.lesson.title, state.lesson.bidScript.introText, state.lesson.bidScript.introVoice);
  } else {
    const deck = shuffleDeck(createDeck());
    state.hands = [0, 1, 2, 3].map(i => sortHand(deck.slice(i * 4, i * 4 + 4)));
    state.next4 = [0, 1, 2, 3].map(i => deck.slice(16 + i * 4, 16 + i * 4 + 4));
    if (state.mode === 'assisted') {
      const adv = getCoachAdvice(state);
      setCoach('কোচ (Assisted Mode)', `নতুন রাউন্ড! ${adv.reason}`, 'assisted_intro');
    } else {
      setCoach('আসল ২৯ (Pro Mode)', 'প্রথম ৪টি কার্ড দেওয়া হয়েছে। তোমার কল (Bid) বা Pass বেছে নাও।', 'unassisted_intro');
    }
  }

  renderAll();
  if (state.turn !== 0) scheduleAiStep();
}

function renderCardEl(c, opts = {}) {
  const el = document.createElement('div');
  const isRed = c.suit === 'H' || c.suit === 'D';
  el.className = `card ${isRed ? 'red' : ''} ${opts.small ? 'small played' : ''} ${opts.playable ? 'playable' : ''} ${opts.disabled ? 'disabled' : ''} ${opts.glow ? 'guide-glow' : ''}`;
  const pt = CARD_POINTS[c.rank];
  el.innerHTML = `
    <div class="corner">${c.rank}<br>${SUIT_SYMBOLS[c.suit]}</div>
    <div class="suit-big">${SUIT_SYMBOLS[c.suit]}</div>
    <div class="corner-br">${c.rank}<br>${SUIT_SYMBOLS[c.suit]}</div>
    ${state.mode !== 'pro' && pt > 0 ? `<span class="pt-tag">${pt}p</span>` : ''}
  `;
  if (opts.onClick) el.onclick = opts.onClick;
  return el;
}

function renderAll() {
  const modeLabel = state.lesson
    ? state.lesson.title
    : state.mode === 'assisted'
    ? 'গেম ৪: কোচ সহ'
    : 'গেম ৫: আসল ২৯ (হেল্প ছাড়া)';
  $('hudMode').textContent = modeLabel;
  $('hudBid').textContent = state.highBid >= 16
    ? `${state.highBid}${state.stakeMult === 2 ? ' (×২ ডাবল)' : state.stakeMult === 4 ? ' (×৪ রি-ডাবল)' : ''}${state.marriageTeam !== null ? (state.marriageTeam === 0 ? ' [জোড়া -৪]' : ' [জোড়া +৪]') : ''}`
    : 'কল চলছে...';
  $('hudTrump').textContent = state.trumpSuit
    ? (state.trumpRevealed ? `${SUIT_NAMES_BN[state.trumpSuit]} 🔓` : (state.bidder === 0 ? `${SUIT_NAMES_BN[state.trumpSuit]} (লুকানো 🔒)` : 'লুকানো 🔒'))
    : 'সেট হয়নি';
  $('hudMyPts').textContent = state.teamPts[0];
  $('hudOppPts').textContent = state.teamPts[1];
  const fmtPip = v => (v >= 0 ? `🔴 +${v}/6` : `⚫ ${v}/-6`);
  $('hudMatch').textContent = `${fmtPip(state.matchScore[0])} | ${fmtPip(state.matchScore[1])}`;

  [0, 1, 2, 3].forEach(p => {
    const el = $(`seat${p}`);
    el.classList.toggle('active', state.turn === p && state.phase === 'PLAY');
    if (p > 0) {
      const base = p === 2 ? '🤝 পার্টনার' : p === 1 ? '🧔 East' : '🧔 West';
      const cnt = state.hands[p].length;
      el.textContent = `${base} · ${cnt}`;
      let fan = el.parentElement.querySelector('.opp-fan');
      if (!fan) {
        fan = document.createElement('div');
        fan.className = 'opp-fan';
        el.parentElement.appendChild(fan);
      }
      fan.innerHTML = Array.from({ length: cnt }, () => '<div class="mini-back"></div>').join('');
    }
  });

  $('trickInfo').textContent = state.phase === 'PLAY' ? `চাল ${state.trickIdx + 1} / 8` : state.phase;

  // Trick slots
  [0, 1, 2, 3].forEach(p => {
    const slot = $(`trickSlot${p}`);
    slot.innerHTML = '';
    const play = state.trick.find(x => x.player === p);
    if (play) slot.appendChild(renderCardEl(play.card, { small: true }));
  });

  // Player 0 Hand
  const handEl = $('myHand');
  handEl.innerHTML = '';
  const legalIds = state.phase === 'PLAY' && state.turn === 0
    ? new Set(getLegalCards(state.hands[0], state.trick).map(cardId))
    : new Set();

  let forcedCardId = null;
  let requireReveal = false;
  if (state.lesson && state.phase === 'PLAY' && state.turn === 0) {
    const cue = state.lesson.playCues[state.trickIdx];
    if (cue) {
      forcedCardId = cue.forcedCard;
      requireReveal = !!cue.requireReveal && !state.trumpRevealed;
    }
  } else if (state.mode === 'assisted' && state.phase === 'PLAY' && state.turn === 0) {
    const adv = getCoachAdvice(state);
    if (adv && adv.cardId) forcedCardId = adv.cardId;
  }

  const voiceLocked = voice.isPlaying;
  for (const c of state.hands[0]) {
    const id = cardId(c);
    const isLegal = legalIds.has(id);
    const isLockedByScript = state.lesson && forcedCardId && (id !== forcedCardId || requireReveal);
    const playable = !voiceLocked && state.phase === 'PLAY' && state.turn === 0 && isLegal && !isLockedByScript;
    const glow = state.phase === 'PLAY' && state.turn === 0 && id === forcedCardId && !requireReveal;
    handEl.appendChild(renderCardEl(c, {
      playable,
      disabled: state.phase === 'PLAY' && state.turn === 0 && !playable,
      glow,
      onClick: playable ? () => handleHumanPlay(c) : null,
    }));
  }

  renderActionPanel();
  renderPlayActions();
}

function renderActionPanel() {
  const panel = $('actionPanel');
  const voiceLocked = voice.isPlaying;
  if (state.phase === 'BID' && state.turn === 0) {
    panel.classList.remove('hide');
    const minNext = Math.max(16, state.highBid + 1);
    const forced = state.lesson ? state.lesson.bidScript.forcedBid : null;
    const adv = state.mode === 'assisted' ? getCoachAdvice(state) : null;
    let html = `<div><b>${voiceLocked ? '🔊 ভয়েস শুনো, তারপর কল দাও...' : 'তোমার কল (Bid) দাও'}</b> ${adv ? `<span style="color:#5eead4;font-size:12.5px;">(কোচ: ${adv.action})</span>` : ''}</div><div class="bid-grid">`;
    for (let b = minNext; b <= Math.min(24, minNext + 4); b++) {
      const disabled = voiceLocked || (forced && b !== forced) ? 'disabled' : '';
      const glow = forced === b ? 'primary glow' : 'primary';
      html += `<button class="btn ${glow}" ${disabled} data-bid="${b}">কল ${b}</button>`;
    }
    if (!forced) {
      html += `<button class="btn" id="passBidBtn" ${voiceLocked ? 'disabled' : ''}>Pass (ছেড়ে দাও)</button>`;
    }
    html += `</div>`;
    panel.innerHTML = html;
    panel.querySelectorAll('[data-bid]').forEach(btn => {
      btn.onclick = () => handleHumanBid(Number(btn.dataset.bid));
    });
    const passBtn = $('passBidBtn');
    if (passBtn) passBtn.onclick = () => handleHumanBid(null);
    return;
  }

  if (state.phase === 'CHOOSE_TRUMP' && state.bidder === 0) {
    panel.classList.remove('hide');
    const forced = state.lesson ? state.lesson.bidScript.forcedTrump : null;
    let html = `<div><b>${voiceLocked ? '🔊 ভয়েস শুনো...' : 'লুকানো ট্রাম্প (রং) বেছে নাও:'}</b></div><div class="bid-grid">`;
    for (const s of SUITS) {
      const disabled = voiceLocked || (forced && s !== forced) ? 'disabled' : '';
      const glow = forced === s ? 'primary glow' : '';
      html += `<button class="btn ${glow}" ${disabled} data-suit="${s}">${SUIT_NAMES_BN[s]}</button>`;
    }
    html += `</div>`;
    panel.innerHTML = html;
    panel.querySelectorAll('[data-suit]').forEach(btn => {
      btn.onclick = () => handleHumanTrump(btn.dataset.suit);
    });
    return;
  }

  if (state.phase === 'DOUBLE_ASK') {
    panel.classList.remove('hide');
    panel.innerHTML = `
      <div><b>${voiceLocked ? '🔊 ভয়েস শুনো...' : `প্রতিপক্ষ ${state.highBid} কল করেছে — ডাবল (×২) দিবে?`}</b></div>
      <div class="bid-grid">
        <button class="btn primary" id="doDoubleBtn" ${voiceLocked ? 'disabled' : ''}>🔥 ডাবল (×২)</button>
        <button class="btn" id="skipDoubleBtn" ${voiceLocked ? 'disabled' : ''}>চালিয়ে যাও (×১)</button>
      </div>
    `;
    $('doDoubleBtn').onclick = () => {
      state.stakeMult = 2;
      // AI bidder may redouble if strong
      const aiPts = state.hands[state.bidder].reduce((s, c) => s + CARD_POINTS[c.rank], 0);
      if (aiPts >= 6) {
        state.stakeMult = 4;
        setCoach('রি-ডাবল (×৪)!', `${PLAYER_NAMES[state.bidder]} রি-ডাবল দিয়েছে! এখন ৪ পয়েন্টের খেলা।`);
      }
      dealSecondHalf();
    };
    $('skipDoubleBtn').onclick = () => dealSecondHalf();
    return;
  }

  if (state.phase === 'REDOUBLE_ASK') {
    panel.classList.remove('hide');
    panel.innerHTML = `
      <div><b>${voiceLocked ? '🔊 ভয়েস শুনো...' : 'প্রতিপক্ষ ডাবল (×২) দিয়েছে! রি-ডাবল (×৪) দিবে?'}</b></div>
      <div class="bid-grid">
        <button class="btn primary" id="doRedoubleBtn" ${voiceLocked ? 'disabled' : ''}>⚡ রি-ডাবল (×৪)</button>
        <button class="btn" id="skipRedoubleBtn" ${voiceLocked ? 'disabled' : ''}>থাক (×২)</button>
      </div>
    `;
    $('doRedoubleBtn').onclick = () => {
      state.stakeMult = 4;
      dealSecondHalf();
    };
    $('skipRedoubleBtn').onclick = () => dealSecondHalf();
    return;
  }

  if (state.phase === 'ROUND_END') {
    panel.classList.remove('hide');
    const target = getFinalTarget();
    const bidderTeam = state.bidder % 2;
    const won = state.teamPts[bidderTeam] >= target;
    const humanWon = (bidderTeam === 0 && won) || (bidderTeam === 1 && !won);
    const setOver = !state.lesson && (state.matchScore[0] >= 6 || state.matchScore[1] >= 6 || state.matchScore[0] <= -6 || state.matchScore[1] <= -6);
    const humanSetWin = state.matchScore[0] >= 6 || state.matchScore[1] <= -6;
    panel.innerHTML = `
      <h3 style="margin:0 0 6px;color:${humanWon ? '#4ade80' : '#f87171'};">
        ${setOver ? (humanSetWin ? '🏆 পুরো ৬-পয়েন্টের সেট জিতেছ!' : '💀 প্রতিপক্ষ ৬-পয়েন্টের সেট জিতেছে!') : (humanWon ? '🎉 অভিনন্দন! তোমাদের দল রাউন্ড জিতেছে!' : '😔 প্রতিপক্ষ এই রাউন্ড জিতেছে')}
      </h3>
      <p style="margin:0 0 8px;font-size:13.5px;">
        কল ছিল <b>${state.highBid}</b> · ফাইনাল টার্গেট: <b>${target}</b> · কলকারী দলের পয়েন্ট: <b>${state.teamPts[bidderTeam]}</b>
      </p>
      <p style="margin:0 0 10px;font-size:12.5px;color:#fcd34d;">
        ৬-কার্ড সেট স্কোর — তোমরা: <b>${state.matchScore[0] >= 0 ? '+' : ''}${state.matchScore[0]}</b> · প্রতিপক্ষ: <b>${state.matchScore[1] >= 0 ? '+' : ''}${state.matchScore[1]}</b>
      </p>
      <div class="bid-grid">
        ${state.lesson ? `<button class="btn primary" id="nextLessonBtn">পরবর্তী ধাপে যাও →</button>` : ''}
        ${!state.lesson && !setOver ? `<button class="btn primary" id="replayRoundBtn">পরবর্তী রাউন্ড খেলো →</button>` : `<button class="btn" id="replayRoundBtn">${setOver ? 'নতুন সেট শুরু করো 🔄' : 'আবার খেলো 🔄'}</button>`}
      </div>
    `;
    const nextBtn = $('nextLessonBtn');
    if (nextBtn) {
      const order = ['lesson1', 'lesson2', 'lesson3', 'assisted', 'pro'];
      const nxt = order[order.indexOf(state.mode) + 1] || 'assisted';
      nextBtn.onclick = () => startMode(nxt);
    }
    $('replayRoundBtn').onclick = () => {
      if (setOver) state.matchScore = [0, 0];
      startRound();
    };
    return;
  }

  panel.classList.add('hide');
}

function renderPlayActions() {
  const bar = $('playActions');
  bar.innerHTML = '';
  if (state.phase !== 'PLAY') return;

  // Reveal Trump button when human is void in led suit
  if (state.turn === 0 && canRevealTrump(state.hands[0], state.trick, state.trumpRevealed)) {
    const cue = state.lesson ? state.lesson.playCues[state.trickIdx] : null;
    const adv = state.mode === 'assisted' ? getCoachAdvice(state) : null;
    const shouldGlow = (cue && cue.requireReveal) || (adv && adv.revealTrump);
    const btn = document.createElement('button');
    btn.className = `btn primary ${shouldGlow ? 'glow' : ''}`;
    btn.textContent = '🔓 রং দেখো (Reveal Trump)';
    btn.disabled = voice.isPlaying;
    btn.onclick = () => {
      state.trumpRevealed = true;
      setCoach('রং প্রকাশ!', `লুকানো রং হলো ${SUIT_NAMES_BN[state.trumpSuit]}! এখন এই রঙ দিয়ে অন্য রঙ কাটা যাবে।`, 'reveal_trump');
      renderAll();
    };
    bar.appendChild(btn);
  }

  // Marriage button if trump revealed & human holds K+Q of trump
  if (state.marriageTeam === null && hasMarriage(state.hands[0], state.trumpSuit, state.trumpRevealed)) {
    const btn = document.createElement('button');
    btn.className = 'btn primary glow';
    btn.textContent = '👑 জোড়া দেখাও (Marriage -৪)';
    btn.disabled = voice.isPlaying;
    btn.onclick = () => {
      state.marriageTeam = 0;
      setCoach('জোড়া (Marriage)!', 'তোমার হাতে ট্রাম্পের সাহেব (K) এবং বিবি (Q) থাকায় টার্গেট ৪ পয়েন্ট কমে গেল!', 'marriage_declared');
      renderAll();
    };
    bar.appendChild(btn);
  }
}

function handleHumanBid(bid) {
  if (bid !== null) {
    state.highBid = bid;
    state.bidder = 0;
  } else {
    state.passed[0] = true;
  }
  state.bidsDone[0] = true;
  advanceBidding();
}

function advanceBidding() {
  if (state.lesson) {
    // Scripted lessons: all 3 AIs pass immediately so human wins the bid
    state.bidsDone = [true, true, true, true];
    state.phase = 'CHOOSE_TRUMP';
    state.bidder = 0;
    setCoach(state.lesson.title, state.lesson.bidScript.trumpText, state.lesson.bidScript.trumpVoice);
    renderAll();
    return;
  }

  const nextP = [1, 2, 3, 0].find(p => !state.bidsDone[p] && !state.passed[p]);
  const activeCount = [0, 1, 2, 3].filter(p => !state.passed[p]).length;
  if (state.highBid >= 16 && (activeCount <= 1 || state.bidsDone.every(Boolean))) {
    finishBidding();
    return;
  }
  if (!nextP && nextP !== 0) {
    if (state.highBid < 16) {
      state.highBid = 16;
      state.bidder = 0;
    }
    finishBidding();
    return;
  }
  state.turn = nextP;
  renderAll();
  if (state.turn !== 0) scheduleAiStep();
}

function finishBidding() {
  state.phase = 'CHOOSE_TRUMP';
  if (state.bidder === 0) {
    if (state.mode === 'assisted') {
      const adv = getCoachAdvice(state);
      setCoach('কোচ পরামর্শ', adv.reason, adv.voiceId);
    } else {
      setCoach('রং সেট করো', 'তুমি কল জিতেছ! এবার লুকানো ট্রাম্প (রং) বেছে নাও।');
    }
    renderAll();
  } else {
    state.trumpSuit = chooseAiTrump(state.hands[state.bidder]);
    afterTrumpChosen();
  }
}

function handleHumanTrump(suit) {
  state.trumpSuit = suit;
  if (state.lesson && state.lesson.bidScript.forceDouble) {
    state.stakeMult = 2;
    setCoach('ডাবল (Double)!', state.lesson.bidScript.doubleText, state.lesson.bidScript.doubleVoice);
    voice.whenIdle(() => {
      state.aiTimeout = setTimeout(() => dealSecondHalf(), 400);
    });
    renderAll();
    return;
  }
  afterTrumpChosen();
}

function afterTrumpChosen() {
  if (state.lesson) {
    dealSecondHalf();
    return;
  }
  const bidderTeam = state.bidder % 2;
  if (bidderTeam === 1) {
    // Opponent won bid -> ask human if they want to Double (×2)
    state.phase = 'DOUBLE_ASK';
    setCoach('ডাবল করার সুযোগ!', 'প্রতিপক্ষের কল তোলা কঠিন মনে হলে ডাবল (×২) দিতে পারো।', state.mode === 'assisted' ? 'double_prompt' : null);
    renderAll();
    return;
  }
  // Human team won bid -> check if AI opponent wants to Double
  const opp1Pts = state.hands[1].reduce((s, c) => s + CARD_POINTS[c.rank], 0);
  const opp3Pts = state.hands[3].reduce((s, c) => s + CARD_POINTS[c.rank], 0);
  if (Math.max(opp1Pts, opp3Pts) >= 5) {
    state.stakeMult = 2;
    state.phase = 'REDOUBLE_ASK';
    setCoach('প্রতিপক্ষ ডাবল দিয়েছে!', 'প্রতিপক্ষ ডাবল (×২) দিয়েছে! নিজের কার্ডে ভরসা থাকলে রি-ডাবল (×৪) দিতে পারো।', state.mode === 'assisted' ? 'redouble_prompt' : null);
    renderAll();
    return;
  }
  dealSecondHalf();
}

function dealSecondHalf() {
  for (let p = 0; p < 4; p++) {
    state.hands[p] = sortHand([...state.hands[p], ...state.next4[p]]);
  }
  state.phase = 'PLAY';
  state.turn = state.lesson && typeof state.lesson.leadPlayer === 'number' ? state.lesson.leadPlayer : state.bidder;
  if (state.lesson) {
    setCoach(state.lesson.title, state.lesson.deal2Text, state.lesson.deal2Voice);
  } else if (state.mode === 'assisted' && state.turn === 0) {
    const adv = getCoachAdvice(state);
    setCoach('কোচ পরামর্শ', adv.reason, adv.voiceId);
  } else {
    setCoach('খেলা শুরু!', `${PLAYER_NAMES[state.turn]} প্রথম চাল দিচ্ছে।`);
  }
  renderAll();
  if (state.turn !== 0) scheduleAiStep();
}

function handleHumanPlay(card) {
  playCard(0, card);
}

function playCard(player, card) {
  state.hands[player] = state.hands[player].filter(c => cardId(c) !== cardId(card));
  state.trick.push({ player, card });

  // Check if AI marriage happens after trump reveal
  if (state.trumpRevealed && state.marriageTeam === null) {
    for (let p = 1; p < 4; p++) {
      if (hasMarriage(state.hands[p], state.trumpSuit, true)) {
        state.marriageTeam = p % 2;
        setCoach('জোড়া (Marriage)!', `${PLAYER_NAMES[p]} ট্রাম্পের K+Q জোড়া দেখিয়েছে!`, 'marriage_declared');
      }
    }
  }

  if (state.trick.length < 4) {
    state.turn = (player + 1) % 4;
    if (state.turn === 0) updateHumanTurnCoach();
    renderAll();
    if (state.turn !== 0) scheduleAiStep();
    return;
  }

  // Trick complete
  renderAll();
  state.aiTimeout = setTimeout(() => resolveTrick(), 950);
}

function resolveTrick() {
  const winner = getTrickWinner(state.trick, state.trumpSuit, state.trumpRevealed);
  let pts = trickPoints(state.trick);
  const isLast = state.trickIdx === 7;
  if (isLast) pts += 1; // 29th point for last trick!

  state.teamPts[winner % 2] += pts;
  $('lastTrickBar').textContent = `আগের চাল (${state.trickIdx + 1}/8): ${PLAYER_NAMES[winner]} জিতেছে (+${pts} পয়েন্ট${isLast ? ' · শেষ চাল বোনাসসহ' : ''})`;
  state.trick = [];
  state.trickIdx++;

  if (isLast) {
    finishRound();
    return;
  }

  state.turn = winner;
  if (state.trickIdx === 7) {
    setCoach('শেষ ৮ম চাল!', 'এটা শেষ চাল—যে জিতবে সে +১ বোনাস পয়েন্ট পাবে (এটাই ২৯তম পয়েন্ট)!', 'last_trick');
  } else if (state.turn === 0) {
    updateHumanTurnCoach();
  }
  renderAll();
  if (state.turn !== 0) scheduleAiStep();
}

function updateHumanTurnCoach() {
  if (state.lesson) {
    const cue = state.lesson.playCues[state.trickIdx];
    if (cue) {
      setCoach(state.lesson.title, cue.text, cue.voice);
      return;
    }
  }
  if (state.mode === 'assisted' || state.lesson) {
    const adv = getCoachAdvice(state);
    if (adv) setCoach('কোচ পরামর্শ', adv.reason, adv.voiceId);
  }
}

function getFinalTarget() {
  const bidderTeam = state.bidder % 2;
  let t = state.highBid;
  if (state.marriageTeam !== null) {
    t += state.marriageTeam === bidderTeam ? -4 : 4;
  }
  return Math.max(12, Math.min(28, t));
}

function finishRound() {
  state.phase = 'ROUND_END';
  const target = getFinalTarget();
  const bidderTeam = state.bidder % 2;
  const won = state.teamPts[bidderTeam] >= target;
  const stake = state.stakeMult || 1;
  const humanWon = (bidderTeam === 0 && won) || (bidderTeam === 1 && !won);
  // Real 29 6-pip card scoring: bidder wins -> +stake to bidderTeam; bidder loses -> -stake to bidderTeam (or +stake to defending team)
  if (won) state.matchScore[bidderTeam] += stake;
  else state.matchScore[bidderTeam] -= stake;

  const isL3 = state.mode === 'lesson3';
  setCoach(
    humanWon ? 'রাউন্ড জয়!' : 'রাউন্ড শেষ',
    isL3
      ? `রাউন্ড শেষ! ২৯ খেলায় ৬ পয়েন্টের লাল/কালো কার্ড দিয়ে হিসাব হয় (±১, ডাবলে ±২, রি-ডাবলে ±৪)। আগে +৬ হলে সেট জয়!`
      : humanWon
      ? `দারুণ খেলেছ! টার্গেট ${target} এর বিপরীতে ${state.teamPts[bidderTeam]} পয়েন্ট হয়েছে।`
      : `টার্গেট ${target} ছিল, কলকারী দল পেয়েছে ${state.teamPts[bidderTeam]} পয়েন্ট।`,
    isL3 ? 'match_scoring' : (humanWon ? 'round_win' : 'round_lose')
  );
  renderAll();
}

function scheduleAiStep() {
  clearTimers();
  voice.whenIdle(() => {
    state.aiTimeout = setTimeout(() => {
      const p = state.turn;
      if (state.phase === 'BID') {
        const b = chooseAiBid(state.hands[p], state.highBid);
        if (b !== null) {
          state.highBid = b;
          state.bidder = p;
        } else {
          state.passed[p] = true;
        }
        state.bidsDone[p] = true;
        advanceBidding();
        return;
      }
      if (state.phase === 'PLAY') {
        const move = chooseAiCard(state.hands[p], state.trick, state.trumpSuit, state.trumpRevealed, p);
        if (move.revealTrump && !state.trumpRevealed) {
          state.trumpRevealed = true;
          setCoach('রং প্রকাশ!', `${PLAYER_NAMES[p]} রং প্রকাশ করেছে: ${SUIT_NAMES_BN[state.trumpSuit]}!`, 'reveal_trump');
        }
        playCard(p, move.card);
      }
    }, 650);
  });
}

// Wire UI
document.querySelectorAll('.mode-card').forEach(card => {
  card.onclick = () => startMode(card.dataset.mode);
});
$('homeBtn').onclick = showHome;
$('replayVoiceBtn').onclick = () => voice.replay();
$('skipVoiceBtn').onclick = () => voice.skip();
$('muteBtn').onclick = () => {
  const next = !voice.muted;
  voice.setMuted(next);
  $('muteBtn').textContent = next ? '🔇 ভয়েস বন্ধ' : '🔊 ভয়েস চালু';
};

voice.loadScripts();
