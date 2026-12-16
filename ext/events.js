// Additional teaching experiments. Each call starts a fresh, unrelated round.
(function(root) {
  'use strict';
  const roll = (r, n) => Math.floor(r() * n);
  const model = (title, assumption, p, event) => ({title, assumption: 'Toy model: ' + assumption, p, event});
  function any(r, draws, probability) {
    for (let i = 0; i < draws; i++) if (r() < probability) return true;
    return false;
  }
  function distinct(r, draws, types) {
    const seen = new Set();
    for (let i = 0; i < draws; i++) seen.add(roll(r, types));
    return seen.size === draws;
  }
  function clearPath(r, safe, total, steps) {
    for (let i = 0; i < steps; i++) if (roll(r, total - i) >= safe - i) return false;
    return true;
  }
  const cardValue = r => Math.min(10, roll(r, 13) + 1) % 10;
  const models = {
    primedice: model('Primedice', 'W means a uniform integer from 1 to 100 lands in 21–60 inclusive.', 40/100,
      r => { const face = roll(r, 100) + 1; return face >= 21 && face <= 60; }),
    slide: model('Slide', 'W means a uniform pointer on a 12-stop strip lands on one of three stars.', 3/12,
      r => roll(r, 12) < 3),
    pump: model('Pump', 'Two of ten positions pop the balloon. W means three pumps without a pop, sampling without replacement.', 8/10*7/9*6/8,
      r => clearPath(r, 8, 10, 3)),
    drill: model('Drill', 'W means reaching depth 4 when the fictional depth is 1 divided by a uniform number in (0, 1].', 1/4,
      r => 1/(1-r()) >= 4),
    dragon: model('Dragon Tower', 'Each row has three safe doors out of four. W means passing three independent rows.', (3/4)**3,
      r => !any(r, 3, 1/4)),
    moles: model('Moles', 'Two of seven holes contain a mole. W means one fixed hole contains one on a fresh board.', 2/7,
      r => roll(r, 7) < 2),
    chicken: model('Chicken', 'Three of twelve spaces are blocked. W means four clear steps without replacement.', 9/12*8/11*7/10*6/9,
      r => clearPath(r, 9, 12, 4)),
    snakes: model('Snakes', 'W means two fair six-sided dice sum to 7.', 6/36,
      r => roll(r, 6) + roll(r, 6) + 2 === 7),
    wheel: model('Wheel', 'W means landing in any of five marked sectors on a wheel of 16 equal sectors.', 5/16,
      r => roll(r, 16) < 5),
    darts: model('Darts', 'W means a uniform point in a circular board lands within half the board radius. Area scales with radius squared.', 1/4,
      r => Math.sqrt(r()) < 0.5),
    diamonds: model('Diamonds', 'W means at least one repeated color among five independent gems of seven equally likely colors.', 1-6*5*4*3/7**4,
      r => !distinct(r, 5, 7)),
    rps: model('Rock Paper Scissors', 'Rock faces one of three uniform choices. W means scissors appears. A tie counts as L.', 1/3,
      r => roll(r, 3) === 2),
    flip: model('Flip', 'W means heads on one fair coin toss.', 1/2, r => r() < 0.5),
    tarot: model('Tarot', 'W means at least one sun in three independent draws from six equally likely symbols.', 1-(5/6)**3,
      r => any(r, 3, 1/6)),
    zoo: model('Zoo', 'Fictional example only. W means three different animals in three draws with replacement from five uniform species.', 4/5*3/5,
      r => distinct(r, 3, 5)),
    baccarat: model('Baccarat', 'W means an initial two-card total of 8 or 9 modulo 10. Ranks are independent, ace is 1 and tens and faces are 0. No banker comparison.', 32/169,
      r => (cardValue(r) + cardValue(r)) % 10 >= 8),
    roulette: model('Roulette', 'W means red among 18 red, 18 black and one green pocket, all equally likely.', 18/37,
      r => roll(r, 37) < 18),
    poker: model('Video Poker', 'W means the first two cards share a rank in a shuffled 52-card deck. No redraws are modeled.', 3/51,
      r => roll(r, 51) < 3),
    tome: model('Tome of Life', 'W means a book on at least one of three independent reels, each with one book per eight equal stops.', 1-(7/8)**3,
      r => any(r, 3, 1/8)),
    samurai: model('Blue Samurai', 'W means the first two of three independent uniform five-symbol reels match. The third is irrelevant.', 1/5,
      r => roll(r, 5) === roll(r, 5)),
    scarab: model('Scarab Spin', 'W means three matching symbols on three independent reels with four equal symbols each.', 1/16,
      r => { const first = roll(r, 4); return roll(r, 4) === first && roll(r, 4) === first; }),
    cases: model('Cases', 'W means a rare item from a fictional table of 80 common, 15 uncommon and 5 rare equal tickets.', 5/100,
      r => roll(r, 100) >= 95),
    packs: model('Packs', 'W means at least one foil card in five independent draws, each with a one-in-ten chance of foil.', 1-0.9**5,
      r => any(r, 5, 0.1)),
    bars: model('Bars', 'W means at least one gold bar in ten independent draws, each with a one-in-twenty chance of gold.', 1-0.95**10,
      r => any(r, 10, 0.05))
  };
  if (typeof module === 'object' && module.exports) module.exports = models;
  else root.ExtraEvents = models;
})(globalThis);
