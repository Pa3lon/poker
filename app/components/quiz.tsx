import { useState } from "react";
import { TextField, Button, Chip } from "@mui/material";
import Board from "./board";
import { ranges } from "../utils/ranges";
import {
  parseRange,
  calculateRangePercentage,
  getTotalCombinations,
  handsToRangeString,
} from "../utils/rangeParser";

export function Quiz() {
  const [selectedRangeIndex, setSelectedRangeIndex] = useState<number | null>(
    null
  );
  const [selectedHands, setSelectedHands] = useState<Set<string>>(new Set());
  const [userInput, setUserInput] = useState<string>("");
  const [copySuccess, setCopySuccess] = useState(false);

  const handleRangeSelect = (rangeString: string, index: number) => {
    const parsedHands = parseRange(rangeString);
    setSelectedHands(parsedHands);
    setSelectedRangeIndex(index);
  };

  const handleClearRange = () => {
    setSelectedHands(new Set());
    setSelectedRangeIndex(null);
  };

  const handleCopyRange = async () => {
    if (selectedHands.size === 0) return;

    try {
      let rangeText = "";

      if (selectedRange) {
        // If a preset range is selected, copy the original range string
        rangeText = selectedRange.range;
      } else {
        // If hands are manually selected, convert to compact range notation
        rangeText = handsToRangeString(selectedHands);
      }

      await navigator.clipboard.writeText(rangeText);
      setCopySuccess(true);

      // Reset copy success indicator after 2 seconds
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const handleInputSubmit = () => {
    if (!userInput.trim()) return;

    try {
      const parsedHands = parseRange(userInput.trim());
      setSelectedHands(parsedHands);
      setSelectedRangeIndex(null); // Clear preset range when using custom input
    } catch (err) {
      console.error("Failed to parse range:", err);
      // Could add error state/notification here if needed
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter") {
      handleInputSubmit();
    }
  };

  const handleHandToggle = (hand: string) => {
    const newSelected = new Set(selectedHands);
    if (newSelected.has(hand)) {
      newSelected.delete(hand);
    } else {
      newSelected.add(hand);
    }
    setSelectedHands(newSelected);
    setSelectedRangeIndex(null); // Clear preset range when manually selecting
  };

  const handleHandsToggle = (hands: string[], shouldSelect: boolean) => {
    const newSelected = new Set(selectedHands);

    hands.forEach((hand) => {
      if (shouldSelect) {
        newSelected.add(hand);
      } else {
        newSelected.delete(hand);
      }
    });

    setSelectedHands(newSelected);
    setSelectedRangeIndex(null); // Clear preset range when manually selecting
  };

  const currentPercentage = calculateRangePercentage(selectedHands);
  const totalCombinations = getTotalCombinations(selectedHands);
  const selectedRange =
    selectedRangeIndex !== null ? ranges[selectedRangeIndex] : null;

  return (
    <div className="flex flex-col items-center min-h-screen p-4">
      <div className="w-full max-w-6xl">
        <h1 className="text-2xl font-bold text-center mb-6">
          Poker Range Quiz
        </h1>

        {/* Range Selection Menu */}
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <h2 className="text-lg font-semibold mb-4">Select a Preflop Range</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
            {ranges.map((range, index) => (
              <Button
                key={index}
                variant={
                  selectedRangeIndex === index ? "contained" : "outlined"
                }
                size="small"
                onClick={() => handleRangeSelect(range.range, index)}
                className="text-xs"
              >
                <div className="flex flex-col items-center">
                  <span className="font-semibold">{range.pos}</span>
                  <span className="text-xs opacity-75">
                    {range.percentage}%
                  </span>
                </div>
              </Button>
            ))}
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            <Button
              variant="outlined"
              size="small"
              onClick={handleClearRange}
              color="error"
            >
              Clear Selection
            </Button>

            {selectedHands.size > 0 && (
              <Button
                variant="outlined"
                size="small"
                onClick={handleCopyRange}
                color={copySuccess ? "success" : "primary"}
              >
                {copySuccess ? "Copied!" : "Copy Range"}
              </Button>
            )}

            {selectedHands.size > 0 && (
              <Chip
                label={`${selectedHands.size} hands • ${totalCombinations} combos (${currentPercentage}%)`}
                color="primary"
                variant="filled"
              />
            )}
          </div>
        </div>

        {/* User Input */}
        <div className="mb-4">
          <TextField
            size="small"
            label="Your range"
            variant="outlined"
            fullWidth
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Enter your range (e.g., 22+, AKs, QJo) and press Enter"
          />
        </div>

        {/* Board */}
        <Board
          selectedHands={selectedHands}
          onHandToggle={handleHandToggle}
          onHandsToggle={handleHandsToggle}
        />

        {/* Selected Range Display */}
        {selectedRange && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-800 mb-2">
              Selected Range: {selectedRange.pos}
            </h3>
            <p className="text-sm text-blue-700 wrap-break-word">
              {selectedRange.range}
            </p>
          </div>
        )}

        {/* Custom Range Display */}
        {!selectedRange && selectedHands.size > 0 && (
          <div className="mt-4 p-3 bg-green-50 rounded-lg">
            <h3 className="font-semibold text-green-800 mb-2">
              {userInput.trim() ? "Custom Range:" : "Selected Range:"}
            </h3>
            <p className="text-sm text-green-700 wrap-break-word">
              {userInput.trim() || handsToRangeString(selectedHands)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
