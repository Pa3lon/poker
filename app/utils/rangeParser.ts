// Utility to parse poker range strings into individual hand combinations

const ranks = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const rankValues: { [key: string]: number } = {
  A: 14,
  K: 13,
  Q: 12,
  J: 11,
  T: 10,
  "9": 9,
  "8": 8,
  "7": 7,
  "6": 6,
  "5": 5,
  "4": 4,
  "3": 3,
  "2": 2,
};

export function parseRange(rangeString: string): Set<string> {
  const hands = new Set<string>();
  const parts = rangeString.split(",").map((part) => part.trim());

  for (const part of parts) {
    if (part.includes("+")) {
      // Handle range notation like "22+", "A2s+", "KTo+"
      const basePart = part.replace("+", "");
      const expandedHands = expandRangePlus(basePart);
      expandedHands.forEach((hand) => hands.add(hand));
    } else if (part.includes("-")) {
      // Handle range notation like "97s-95s"
      const expandedHands = expandRangeDash(part);
      expandedHands.forEach((hand) => hands.add(hand));
    } else {
      // Single hand like "AKs", "22", "AKo"
      hands.add(part);
    }
  }

  return hands;
}

function expandRangePlus(baseHand: string): string[] {
  const hands: string[] = [];

  if (baseHand.length === 2 && baseHand[0] === baseHand[1]) {
    // Pocket pairs like "22+"
    const rank = baseHand[0];
    const rankValue = rankValues[rank];

    for (const r of ranks) {
      if (rankValues[r] >= rankValue) {
        hands.push(r + r);
      }
    }
  } else if (baseHand.length === 3) {
    // Suited/offsuit hands like "A2s+" or "KTo+"
    const highRank = baseHand[0];
    const lowRank = baseHand[1];
    const suitedness = baseHand[2]; // 's' or 'o'

    const highRankValue = rankValues[highRank];
    const lowRankValue = rankValues[lowRank];

    for (const r of ranks) {
      const rValue = rankValues[r];
      if (rValue < highRankValue && rValue >= lowRankValue) {
        hands.push(highRank + r + suitedness);
      }
    }
  }

  return hands;
}

function expandRangeDash(rangePart: string): string[] {
  const hands: string[] = [];
  const [start, end] = rangePart.split("-");

  if (start.length === 3 && end.length === 3) {
    // Handle ranges like "T7s-T5s"
    const highRank = start[0];
    const startLowRank = start[1];
    const endLowRank = end[1];
    const suitedness = start[2];

    const startValue = rankValues[startLowRank];
    const endValue = rankValues[endLowRank];

    for (const r of ranks) {
      const rValue = rankValues[r];
      if (rValue <= startValue && rValue >= endValue) {
        hands.push(highRank + r + suitedness);
      }
    }
  }

  return hands;
}

// Helper function to get all hands from a parsed range
export function getRangeHands(rangeString: string): string[] {
  return Array.from(parseRange(rangeString));
}

// Helper function to get the number of actual combinations for a hand
function getHandCombinations(hand: string): number {
  if (hand.length === 2 && hand[0] === hand[1]) {
    // Pocket pairs: 6 combinations
    return 6;
  } else if (hand.length === 3) {
    if (hand.endsWith("s")) {
      // Suited hands: 4 combinations
      return 4;
    } else if (hand.endsWith("o")) {
      // Offsuit hands: 12 combinations
      return 12;
    }
  }
  return 0; // Invalid hand
}

// Helper function to calculate range percentage based on actual combinations
export function calculateRangePercentage(hands: Set<string>): number {
  let totalCombinations = 0;

  for (const hand of hands) {
    totalCombinations += getHandCombinations(hand);
  }

  // Total possible combinations in poker: 1326 (C(52,2))
  // This can also be calculated as:
  // - 13 pocket pairs × 6 combinations = 78
  // - 78 suited combinations × 4 = 312
  // - 78 offsuit combinations × 12 = 936
  // Total: 78 + 312 + 936 = 1326
  const totalPossibleCombinations = 1326;

  return (
    Math.round((totalCombinations / totalPossibleCombinations) * 100 * 10) / 10
  );
}

// Helper function to get total number of combinations in a range
export function getTotalCombinations(hands: Set<string>): number {
  let totalCombinations = 0;

  for (const hand of hands) {
    totalCombinations += getHandCombinations(hand);
  }

  return totalCombinations;
}

// Convert a set of individual hands back to compact range notation
export function handsToRangeString(hands: Set<string>): string {
  if (hands.size === 0) return "";

  const handsArray = Array.from(hands);
  const ranges: string[] = [];

  // Separate hands by type
  const pocketPairs: string[] = [];
  const suitedHands: { [highRank: string]: string[] } = {};
  const offsuitHands: { [highRank: string]: string[] } = {};

  for (const hand of handsArray) {
    if (hand.length === 2 && hand[0] === hand[1]) {
      // Pocket pair
      pocketPairs.push(hand);
    } else if (hand.endsWith("s")) {
      // Suited hand
      const highRank = hand[0];
      const lowRank = hand[1];
      if (!suitedHands[highRank]) suitedHands[highRank] = [];
      suitedHands[highRank].push(lowRank);
    } else if (hand.endsWith("o")) {
      // Offsuit hand
      const highRank = hand[0];
      const lowRank = hand[1];
      if (!offsuitHands[highRank]) offsuitHands[highRank] = [];
      offsuitHands[highRank].push(lowRank);
    }
  }

  // Convert pocket pairs to ranges
  if (pocketPairs.length > 0) {
    const pocketRanges = convertPocketPairsToRanges(pocketPairs);
    ranges.push(...pocketRanges);
  }

  // Convert suited hands to ranges
  for (const highRank of Object.keys(suitedHands)) {
    const suitedRanges = convertSuitedHandsToRanges(
      highRank,
      suitedHands[highRank],
      "s"
    );
    ranges.push(...suitedRanges);
  }

  // Convert offsuit hands to ranges
  for (const highRank of Object.keys(offsuitHands)) {
    const offsuitRanges = convertSuitedHandsToRanges(
      highRank,
      offsuitHands[highRank],
      "o"
    );
    ranges.push(...offsuitRanges);
  }

  return ranges.join(", ");
}

function convertPocketPairsToRanges(pairs: string[]): string[] {
  // Sort pairs by rank value (highest first)
  const sortedPairs = pairs.sort((a, b) => rankValues[b[0]] - rankValues[a[0]]);
  const ranges: string[] = [];
  let i = 0;

  while (i < sortedPairs.length) {
    const currentRank = sortedPairs[i][0];
    const currentValue = rankValues[currentRank];
    let j = i;

    // Find consecutive pairs
    while (
      j < sortedPairs.length &&
      rankValues[sortedPairs[j][0]] === currentValue - (j - i)
    ) {
      j++;
    }

    if (j - i > 1) {
      // Multiple consecutive pairs - use range notation
      ranges.push(`${sortedPairs[j - 1][0]}${sortedPairs[j - 1][0]}+`);
    } else {
      // Single pair
      ranges.push(sortedPairs[i]);
    }

    i = j;
  }

  return ranges;
}

function convertSuitedHandsToRanges(
  highRank: string,
  lowRanks: string[],
  suitedness: string
): string[] {
  // Sort low ranks by value (highest first)
  const sortedLowRanks = lowRanks.sort((a, b) => rankValues[b] - rankValues[a]);
  const ranges: string[] = [];
  let i = 0;

  while (i < sortedLowRanks.length) {
    const currentRank = sortedLowRanks[i];
    const currentValue = rankValues[currentRank];
    let j = i;

    // Find consecutive ranks
    while (
      j < sortedLowRanks.length &&
      rankValues[sortedLowRanks[j]] === currentValue - (j - i)
    ) {
      j++;
    }

    if (j - i > 1) {
      // Multiple consecutive ranks - use range notation
      ranges.push(`${highRank}${sortedLowRanks[j - 1]}${suitedness}+`);
    } else {
      // Single hand
      ranges.push(`${highRank}${sortedLowRanks[i]}${suitedness}`);
    }

    i = j;
  }

  return ranges;
}
