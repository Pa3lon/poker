import React, { useState } from "react";
import { getTotalCombinations } from "../utils/rangeParser";

// Generate all possible poker hand combinations
const generateAllCombos = () => {
  const ranks = [
    "A",
    "K",
    "Q",
    "J",
    "T",
    "9",
    "8",
    "7",
    "6",
    "5",
    "4",
    "3",
    "2",
  ];
  const combos: string[] = [];

  // Pocket pairs
  ranks.forEach((rank) => {
    combos.push(rank + rank);
  });

  // Suited and offsuit combinations
  for (let i = 0; i < ranks.length; i++) {
    for (let j = i + 1; j < ranks.length; j++) {
      combos.push(ranks[i] + ranks[j] + "s"); // suited
      combos.push(ranks[i] + ranks[j] + "o"); // offsuit
    }
  }

  return combos;
};

const ALL_COMBOS = generateAllCombos();

// Create a 13x13 grid representation of poker hands
const createHandGrid = () => {
  const ranks = [
    "A",
    "K",
    "Q",
    "J",
    "T",
    "9",
    "8",
    "7",
    "6",
    "5",
    "4",
    "3",
    "2",
  ];
  const grid: string[][] = [];

  for (let i = 0; i < 13; i++) {
    const row: string[] = [];
    for (let j = 0; j < 13; j++) {
      if (i === j) {
        // Pocket pairs on the diagonal
        row.push(ranks[i] + ranks[j]);
      } else if (i < j) {
        // Suited hands above diagonal
        row.push(ranks[i] + ranks[j] + "s");
      } else {
        // Offsuit hands below diagonal
        row.push(ranks[j] + ranks[i] + "o");
      }
    }
    grid.push(row);
  }

  return grid;
};

interface BoardProps {
  selectedHands?: Set<string>;
  onHandToggle?: (hand: string) => void;
  onHandsToggle?: (hands: string[], shouldSelect: boolean) => void;
  highlightedHands?: Set<string>;
}

const Board: React.FC<BoardProps> = ({
  selectedHands = new Set(),
  onHandToggle,
  onHandsToggle,
  highlightedHands = new Set(),
}) => {
  const [localSelectedHands, setLocalSelectedHands] = useState<Set<string>>(
    new Set()
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [dragStartHand, setDragStartHand] = useState<string | null>(null);
  const [draggedHands, setDraggedHands] = useState<Set<string>>(new Set());
  const [shouldSelectOnDrag, setShouldSelectOnDrag] = useState(true);
  const handGrid = createHandGrid();

  const handleHandClick = (hand: string) => {
    // This will be called by handleMouseUp for single clicks
    if (onHandToggle) {
      onHandToggle(hand);
    } else {
      // Local state management if no external handler
      const newSelected = new Set(localSelectedHands);
      if (newSelected.has(hand)) {
        newSelected.delete(hand);
      } else {
        newSelected.add(hand);
      }
      setLocalSelectedHands(newSelected);
    }
  };

  const handleMouseDown = (hand: string, event: React.MouseEvent) => {
    event.preventDefault();
    setIsMouseDown(true);
    setDragStartHand(hand);
    setDraggedHands(new Set([hand]));

    // Determine if we should select or deselect based on the starting hand
    const isCurrentlySelected =
      selectedHands.has(hand) || localSelectedHands.has(hand);
    setShouldSelectOnDrag(!isCurrentlySelected);
  };

  const handleMouseEnter = (hand: string) => {
    if (isMouseDown) {
      // Start dragging when mouse enters a different hand while mouse is down
      if (!isDragging && hand !== dragStartHand) {
        setIsDragging(true);
      }

      if (isDragging || hand !== dragStartHand) {
        setDraggedHands((prev) => new Set([...prev, hand]));
      }
    }
  };

  const handleMouseUp = () => {
    if (isMouseDown) {
      if (isDragging && draggedHands.size > 0) {
        // Handle drag selection
        const handsArray = Array.from(draggedHands);

        if (onHandsToggle) {
          // Use the bulk handler if available
          onHandsToggle(handsArray, shouldSelectOnDrag);
        } else if (onHandToggle) {
          // Fall back to individual toggles
          handsArray.forEach((hand) => {
            const isCurrentlySelected =
              selectedHands.has(hand) || localSelectedHands.has(hand);
            if (shouldSelectOnDrag && !isCurrentlySelected) {
              onHandToggle(hand);
            } else if (!shouldSelectOnDrag && isCurrentlySelected) {
              onHandToggle(hand);
            }
          });
        } else {
          // Local state management
          const newSelected = new Set(localSelectedHands);
          handsArray.forEach((hand) => {
            if (shouldSelectOnDrag) {
              newSelected.add(hand);
            } else {
              newSelected.delete(hand);
            }
          });
          setLocalSelectedHands(newSelected);
        }
      } else if (dragStartHand && !isDragging) {
        // Handle single click (no drag occurred)
        handleHandClick(dragStartHand);
      }
    }

    // Reset all drag state
    setIsMouseDown(false);
    setIsDragging(false);
    setDragStartHand(null);
    setDraggedHands(new Set());
  };

  // Handle mouse up on document to catch releases outside the board
  React.useEffect(() => {
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [
    isMouseDown,
    isDragging,
    draggedHands,
    dragStartHand,
    shouldSelectOnDrag,
    onHandsToggle,
    onHandToggle,
    selectedHands,
    localSelectedHands,
  ]);

  const getHandStyle = (hand: string) => {
    const isSelected = selectedHands.has(hand) || localSelectedHands.has(hand);
    const isHighlighted = highlightedHands.has(hand);
    const isDraggedOver = isDragging && draggedHands.has(hand);
    const isPocketPair = hand.length === 2;
    const isSuited = hand.endsWith("s");

    let baseStyle =
      "w-8 h-8 border border-gray-300 flex items-center justify-center text-xs font-semibold cursor-pointer hover:bg-gray-100 transition-colors select-none";

    if (isDraggedOver) {
      // Show drag preview
      if (shouldSelectOnDrag) {
        baseStyle += " bg-blue-400 text-white border-blue-600";
      } else {
        baseStyle += " bg-red-400 text-white border-red-600";
      }
    } else if (isSelected) {
      baseStyle += " bg-blue-500 text-white";
    } else if (isHighlighted) {
      baseStyle += " bg-yellow-200";
    } else if (isPocketPair) {
      baseStyle += " bg-red-50";
    } else if (isSuited) {
      baseStyle += " bg-green-50";
    } else {
      baseStyle += " bg-gray-50";
    }

    return baseStyle;
  };

  return (
    <div className="mt-4 p-4 border rounded-lg bg-white">
      <h3 className="text-lg font-semibold mb-4 text-center">
        Poker Hand Range Grid
      </h3>
      <div className="flex justify-center">
        <div className="grid grid-cols-13 gap-1 max-w-fit">
          {handGrid.map((row, rowIndex) =>
            row.map((hand, colIndex) => (
              <div
                key={`${rowIndex}-${colIndex}`}
                className={getHandStyle(hand)}
                onMouseDown={(e) => handleMouseDown(hand, e)}
                onMouseEnter={() => handleMouseEnter(hand)}
                title={hand}
              >
                {hand}
              </div>
            ))
          )}
        </div>
      </div>
      <div className="mt-4 text-sm text-gray-600">
        <div className="flex flex-wrap gap-4 justify-center">
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-red-50 border border-gray-300"></div>
            <span>Pocket Pairs</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-green-50 border border-gray-300"></div>
            <span>Suited</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-gray-50 border border-gray-300"></div>
            <span>Offsuit</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-blue-500 border border-gray-300"></div>
            <span>Selected</span>
          </div>
        </div>
      </div>
      <div className="mt-2 text-xs text-gray-500 text-center">
        Total: 169 hands (1326 combos) | Selected:{" "}
        {selectedHands.size || localSelectedHands.size} hands (
        {getTotalCombinations(
          selectedHands.size > 0 ? selectedHands : localSelectedHands
        )}{" "}
        combos)
      </div>
    </div>
  );
};

export default Board;
