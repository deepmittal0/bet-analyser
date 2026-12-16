// Generated from game-registry.json by node qa/catalog.cjs
window.GameCatalog = [
  [
    "Dice",
    "dice",
    "threshold",
    "A roll is checked against a range. Moving the boundary changes how often the event happens. Past rolls do not move that boundary."
  ],
  [
    "Limbo",
    "limbo",
    "threshold",
    "A random multiplier is compared with a target. A larger target is reached less often. A rare high value tells you little about the next draw."
  ],
  [
    "Crash",
    "crash",
    "threshold",
    "A rising multiplier stops at a random endpoint. A fixed threshold can be tested on completed rounds. Recent early stops do not make a long round due."
  ],
  [
    "Primedice",
    "primedice",
    "threshold",
    "A roll can fall inside or outside selected intervals. Count the included values once, even where intervals overlap."
  ],
  [
    "Slide",
    "slide",
    "threshold",
    "A result is compared with a multiplier target. The animation shows the result. Measuring the length of earlier slides cannot identify the next one."
  ],
  [
    "Pump",
    "pump",
    "threshold",
    "Each pump risks a pop. Surviving a step can change the mix of remaining steps within one round. A fresh round resets that information."
  ],
  [
    "Drill",
    "drill",
    "threshold",
    "Depth is tied to a random endpoint. Very deep outcomes are rare and can distort the average in a short sample."
  ],
  [
    "Mines",
    "mines",
    "grid-or-path",
    "Hazards occupy different tiles. Each safe reveal leaves the same number of hazards in fewer unrevealed spaces. A previous board gives no map of a new board."
  ],
  [
    "Plinko",
    "plinko",
    "grid-or-path",
    "Different left and right paths can end in the same bin. Many paths lead to the middle, while only one leads to each extreme in a symmetric board."
  ],
  [
    "Dragon Tower",
    "dragon",
    "grid-or-path",
    "A path must survive successive rows. Multiply the conditional chances for each row to get the chance of completing the path."
  ],
  [
    "Moles",
    "moles",
    "grid-or-path",
    "Hidden positions are reshuffled for each round. The number of occupied holes affects the chance of a hit. A hit at a particular hole does not mark it for later rounds."
  ],
  [
    "Chicken",
    "chicken",
    "grid-or-path",
    "A path has hidden obstacles. A sequence of safe steps within a path changes what remains. Starting a new path discards that information."
  ],
  [
    "Snakes",
    "snakes",
    "grid-or-path",
    "Two dice determine movement. Totals are uneven because there are six ways to make seven and only one to make two."
  ],
  [
    "Keno",
    "keno",
    "draw-or-selection",
    "Selected numbers are compared with a draw of distinct numbers. A number already drawn cannot reappear in the same draw. This restriction resets next round."
  ],
  [
    "Wheel",
    "wheel",
    "draw-or-selection",
    "A spin selects a sector. Count sectors by outcome and check their weights before assuming different labels are equally likely."
  ],
  [
    "Darts",
    "darts",
    "draw-or-selection",
    "An impact has a radius and angle. The fraction of the board covered by a ring only equals its hit chance if points are uniform by area."
  ],
  [
    "Diamonds",
    "diamonds",
    "draw-or-selection",
    "Gems form groups by color. Any matching pair is much more common than matching a specific color in two fixed positions."
  ],
  [
    "Rock Paper Scissors",
    "rps",
    "draw-or-selection",
    "There are three possible replies to a fixed gesture. Whether ties are counted or removed changes the reported success rate."
  ],
  [
    "Flip",
    "flip",
    "draw-or-selection",
    "A sequence of fair flips can contain long streaks. Each new independent flip still has the same chance of heads."
  ],
  [
    "Tarot",
    "tarot",
    "draw-or-selection",
    "Three cards contribute factors to a product. A single low factor can offset high ones. Equal-looking cards may have different draw weights."
  ],
  [
    "Zoo",
    "zoo",
    "draw-or-selection",
    "Fictional extra from the original index. Drawing with replacement allows a species to repeat, while drawing without replacement changes the pool."
  ],
  [
    "Blackjack",
    "blackjack",
    "cards-and-tables",
    "Opening cards, later decisions and dealer rules affect the hand. The demo counts only a natural opening. Missing one does not mean losing the hand."
  ],
  [
    "Hilo",
    "hilo",
    "cards-and-tables",
    "The visible rank affects how many higher and lower ranks exist. Tie rules matter. Comparing different starting ranks can hide this effect."
  ],
  [
    "Baccarat",
    "baccarat",
    "cards-and-tables",
    "Card values are added modulo ten. A starting eight or nine is a natural. The result of a full hand also depends on the other side and drawing rules."
  ],
  [
    "Roulette",
    "roulette",
    "cards-and-tables",
    "A zero pocket means red and black together do not cover every outcome. A series of reds does not change the pockets on a fresh spin."
  ],
  [
    "Video Poker",
    "poker",
    "cards-and-tables",
    "Held cards change which draws help the hand. Within a deck the next card depends on cards already removed. A fresh shuffle resets the deck."
  ],
  [
    "Tome of Life",
    "tome",
    "slots-and-payout-tables",
    "Reel symbols can trigger features. Seeing one special symbol and qualifying for a bonus are different events with different probabilities."
  ],
  [
    "Blue Samurai",
    "samurai",
    "slots-and-payout-tables",
    "A payline depends on the position of matching symbols. Counting any match on the screen overstates the chance of a particular line."
  ],
  [
    "Scarab Spin",
    "scarab",
    "slots-and-payout-tables",
    "Reel combinations and features use a payout table. Counting the number of distinct symbols alone does not tell you their weights."
  ],
  [
    "Cases",
    "cases",
    "slots-and-payout-tables",
    "An item comes from a weighted table. A long list of rare items need not carry much total probability. Add their weights to measure the full category."
  ],
  [
    "Packs",
    "packs",
    "slots-and-payout-tables",
    "A pack contains several draws. Repeats can occur. The chance of at least one rare card differs from the chance on just one draw."
  ],
  [
    "Bars",
    "bars",
    "slots-and-payout-tables",
    "A group of bars can contain several rare results. Counting groups with at least one rare result differs from counting individual rare bars."
  ]
];
