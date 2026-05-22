/**
 * BoardState - Pure game logic and data management
 * Handles grid, tile state, layout calculations, and coordinate conversions
 */
export class BoardState {
  constructor() {
    this.gridSize = 7;
    this.tileTypes = 5;
    this.minCellSize = 28;
    this.maxCellSize = 104;
    this.cellPaddingRatio = 0.08;
    this.boardGapRatio = 0.012;
    this.spriteFillRatio = 0.95;

    this.grid = this.createRandomGrid();
    this.selectedCell = null;

    // Layout parameters (updated by calculateLayout)
    this.boardX = 0;
    this.boardY = 0;
    this.cellSize = 0;
    this.gap = 0;
    this.boardSize = 0;
  }

  /**
   * Calculate layout parameters based on viewport dimensions
   * Returns layout info for use by renderer
   */
  calculateLayout(width, height, layoutOptions = {}) {
    // Keeps the board away from the left and right edges on all screens.
    const sidePadding = Math.max(16, Math.floor(width * 0.04));
    // Reserves space above the board for the title and top UI.
    const topSpace = Math.max(
      Math.floor(height * 0.025),
      layoutOptions.topSpace ?? Math.floor(height * 0.16),
    );
    // Reserves space below the board so it does not feel cramped.
    const bottomSpace = Math.max(
      Math.floor(height * 0.04),
      layoutOptions.bottomSpace ?? Math.floor(height * 0.12),
    );
    // Width left for the grid after side padding is removed.
    const availableWidth = Math.max(0, width - sidePadding * 2);
    // Height left for the grid after top and bottom spacing is removed.
    const availableHeight = Math.max(0, height - topSpace - bottomSpace);

    // Controls the gap between cells as the screen gets larger or smaller.
    this.gap = Math.max(
      4,
      Math.min(14, Math.floor(Math.min(width, height) * this.boardGapRatio)),
    );

    // Largest cell size allowed by the current screen width.
    const maxCellByWidth = Math.floor(
      (availableWidth - (this.gridSize - 1) * this.gap) / this.gridSize,
    );
    // Largest cell size allowed by the current screen height.
    const maxCellByHeight = Math.floor(
      (availableHeight - (this.gridSize - 1) * this.gap) / this.gridSize,
    );

    // Final cell size after enforcing a minimum and maximum for readability.
    this.cellSize = Math.max(
      this.minCellSize,
      Math.min(this.maxCellSize, maxCellByWidth, maxCellByHeight),
    );

    // If reserved spaces are tight, allow smaller cells to keep board below the HUD.
    const sizeLimit = Math.min(maxCellByWidth, maxCellByHeight);
    if (sizeLimit < this.cellSize) {
      this.cellSize = Math.max(14, Math.min(this.maxCellSize, sizeLimit));
    }
    // Total pixel size of the full 8x8 board including gaps.
    this.boardSize =
      this.gridSize * this.cellSize + (this.gridSize - 1) * this.gap;
    // X position that keeps the board horizontally centered.
    this.boardX = Math.max(
      sidePadding,
      Math.floor((width - this.boardSize) / 2),
    );
    // Y position that keeps the board vertically balanced in the available space.
    this.boardY = Math.max(
      topSpace,
      Math.floor(topSpace + (availableHeight - this.boardSize) / 2),
    );

    return {
      boardX: this.boardX,
      boardY: this.boardY,
      cellSize: this.cellSize,
      gap: this.gap,
      boardSize: this.boardSize,
    };
  }

  // Pick one tile type at random for the starter grid.
  getRandomTileType() {
    // Chooses one tile type at random for the starter board.
    return Math.floor(Math.random() * this.tileTypes);
  }

  // Read the tile value stored in one cell.
  getTile(row, col) {
    // Reads the tile type stored in the board data for one grid position.
    return this.grid[row][col];
  }

  // Build the initial random grid matrix.
  createRandomGrid() {
    // Builds the 8x8 matrix that stores which item appears in each cell.
    const grid = [];

    for (let row = 0; row < this.gridSize; row++) {
      // One row of tile values before it gets added to the full grid.
      const currentRow = [];

      for (let col = 0; col < this.gridSize; col++) {
        currentRow.push(this.getRandomTileType());
      }

      grid.push(currentRow);
    }

    return grid;
  }

  // Print the current grid for debugging.
  printRandomGrid() {
    // Debug helper for checking the random board data in the console.
    for (let row = 0; row < this.gridSize; row++) {
      // Collects one row of values so the output is easy to read.
      const currentRow = [];

      for (let col = 0; col < this.gridSize; col++) {
        currentRow.push(this.grid[row][col]);
      }

      console.log(currentRow.join(" "));
    }
  }

  // Map a tile type number to the corresponding asset key.
  getJiwKey(tileType) {
    // Maps a tile type number to the matching loaded image key.
    const jiwKeys = ["jiw-0", "jiw-1", "jiw-2", "jiw-3", "jiw-4"];
    return jiwKeys[tileType];
  }

  // Convert screen coordinates into a board cell.
  getCellAtPoint(x, y) {
    // Converts a screen coordinate into a board cell so clicks can be mapped to grid positions.
    const localX = x - this.boardX;
    const localY = y - this.boardY;

    if (localX < 0 || localY < 0) {
      return null;
    }

    if (localX >= this.boardSize || localY >= this.boardSize) {
      return null;
    }

    const step = this.cellSize + this.gap;
    const col = Math.floor(localX / step);
    const row = Math.floor(localY / step);

    if (row < 0 || row >= this.gridSize || col < 0 || col >= this.gridSize) {
      return null;
    }

    const cellX = localX - col * step;
    const cellY = localY - row * step;

    if (cellX > this.cellSize || cellY > this.cellSize) {
      return null;
    }

    return {
      row,
      col,
      tileType: this.getTile(row, col),
    };
  }

  // Convert a cell index into its top-left world position.
  getCellTopLeft(row, col) {
    // Converts a row and column into the top-left pixel corner of that cell.
    return {
      x: this.boardX + col * (this.cellSize + this.gap),
      y: this.boardY + row * (this.cellSize + this.gap),
    };
  }

  // Convert a cell index into its center point.
  getCellCenter(row, col) {
    // Converts a row and column into the exact center point of that cell.
    const topLeft = this.getCellTopLeft(row, col);

    return {
      x: topLeft.x + this.cellSize / 2,
      y: topLeft.y + this.cellSize / 2,
    };
  }

  // Store the currently selected starting cell.
  setSelectedCell(row, col, tileType) {
    this.selectedCell = { row, col, tileType };
  }

  // Clear the current selection state.
  clearSelectedCell() {
    this.selectedCell = null;
  }

  // Read the current selection state.
  getSelectedCell() {
    return this.selectedCell;
  }

  // Mark a matched path as removed in the grid.
  removeTiles(path) {
    // Mark tiles as removed in the grid
    for (const p of path) {
      this.grid[p.row][p.col] = -1;
    }
  }

  // Collapse columns and refill empty cells after a match.
  applyGravity() {
    const changedCells = [];

    for (let col = 0; col < this.gridSize; col++) {
      let writeRow = this.gridSize - 1;

      // 从底部往上读取，把非 -1 的 tile 压到最下面
      for (let readRow = this.gridSize - 1; readRow >= 0; readRow--) {
        const tileType = this.grid[readRow][col];

        if (tileType === -1) {
          continue;
        }

        if (writeRow !== readRow) {
          this.grid[writeRow][col] = tileType;
          changedCells.push({
            fromRow: readRow,
            toRow: writeRow,
            col,
            tileType,
          });
        }

        writeRow--;
      }

      // 顶部剩余空位补新 item
      for (let row = writeRow; row >= 0; row--) {
        const tileType = this.getRandomTileType();
        this.grid[row][col] = tileType;
        changedCells.push({ row, col, tileType, isNew: true });
      }
    }

    return changedCells;
  }
}
