import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createDeck, CARD_POINTS, cardId, getLegalCards, getTrickWinner,
  chooseAiCard, getCoachAdvice
} from '../js/engine.js';
import { SCRIPTED_LESSONS } from '../js/lessons.js';

test('32-card deck has 28 total card points', () => {
  const deck = createDeck();
  assert.equal(deck.length, 32);
  const unique = new Set(deck.map(cardId));
  assert.equal(unique.size, 32);
  const total = deck.reduce((s, c) => s + CARD_POINTS[c.rank], 0);
  assert.equal(total, 28);
});

test('hidden vs revealed trump trick winner logic', () => {
  const trick = [
    { player: 0, card: { suit: 'D', rank: 'J' } },
    { player: 1, card: { suit: 'S', rank: '7' } },
    { player: 2, card: { suit: 'D', rank: '9' } },
    { player: 3, card: { suit: 'D', rank: '7' } },
  ];
  // Hidden trump: S_7 cannot cut D_J
  assert.equal(getTrickWinner(trick, 'S', false), 0);
  // Revealed trump: S_7 cuts D_J
  assert.equal(getTrickWinner(trick, 'S', true), 1);
});

test('all scripted lessons contain exact 32 unique cards and valid cues', () => {
  for (const lesson of SCRIPTED_LESSONS) {
    const allCards = [
      ...lesson.handsFirst4.flat(),
      ...lesson.handsNext4.flat(),
    ];
    assert.equal(allCards.length, 32, `${lesson.id} must have 32 cards`);
    const unique = new Set(allCards.map(cardId));
    assert.equal(unique.size, 32, `${lesson.id} has duplicate cards`);

    const p0All = new Set([...lesson.handsFirst4[0], ...lesson.handsNext4[0]].map(cardId));
    for (const [tIdx, cue] of Object.entries(lesson.playCues)) {
      assert.ok(p0All.has(cue.forcedCard), `${lesson.id} trick ${tIdx} forcedCard ${cue.forcedCard} not in P0 hand`);
    }
  }
});

test('voice_scripts.json has all scripted voice IDs', () => {
  const scripts = JSON.parse(fs.readFileSync(new URL('../data/voice_scripts.json', import.meta.url), 'utf8'));
  for (const lesson of SCRIPTED_LESSONS) {
    assert.ok(scripts[lesson.bidScript.introVoice], `Missing ${lesson.bidScript.introVoice}`);
    assert.ok(scripts[lesson.bidScript.trumpVoice], `Missing ${lesson.bidScript.trumpVoice}`);
    assert.ok(scripts[lesson.deal2Voice], `Missing ${lesson.deal2Voice}`);
    for (const cue of Object.values(lesson.playCues)) {
      assert.ok(scripts[cue.voice], `Missing ${cue.voice}`);
    }
  }
});

test('AI move and coach advice always return legal moves', () => {
  const hand = [
    { suit: 'H', rank: 'J' },
    { suit: 'H', rank: '9' },
    { suit: 'S', rank: '7' },
  ];
  const trick = [{ player: 3, card: { suit: 'H', rank: '10' } }];
  const move = chooseAiCard(hand, trick, 'S', false, 0);
  const legal = getLegalCards(hand, trick).map(cardId);
  assert.ok(legal.includes(cardId(move.card)));

  const adv = getCoachAdvice({ phase: 'PLAY', hands: [hand], trick, trumpSuit: 'S', trumpRevealed: false });
  assert.ok(adv && adv.reason.length > 0 && adv.voiceId);
  const scripts = JSON.parse(fs.readFileSync(new URL('../data/voice_scripts.json', import.meta.url), 'utf8'));
  assert.ok(scripts[adv.voiceId], `Missing coach voiceId ${adv.voiceId}`);
});
