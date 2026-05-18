export class Board {
  constructor(scene, connectSystem) {
    this.scene = scene;
    this.gridSize = 8;
    this.tileTypes = 5;
    this.lighterPink = 0xf3b5c8;
    this.darkerPink = 0xef9eb6;
    this.minCellSize = 28;
    this.maxCellSize = 104;
    this.cellPaddingRatio = 0.08;
    this.boardGapRatio = 0.012;
    this.spriteFillRatio = 0.95;

    this.grid = this.createRandomGrid();
    this.tiles = [];
    this.boardBackground = null;
    this.boardGraphics = null;
    // Tracks the one cell that is currently highlighted by the player.
    this.selectedCell = null;
    // External ConnectSystem handles path/rule logic; Board only renders.
    this.connectSystem = connectSystem || null;
    this.pathGraphics = null; // visuals for the current path
    this.minConnect = 3; // fallback minimum length to trigger a match
    this.boardX = 0;
    this.boardY = 0;
    this.cellSize = 0;
    this.gap = 0;
    this.boardSize = 0;

    this.handleResize = this.layout.bind(this);

    this.layout(this.scene.scale.width, this.scene.scale.height);

    this.scene.scale.on("resize", this.handleResize);
    this.scene.events.once("shutdown", this.destroy, this);
  }

  destroy() {
    this.scene.scale.off("resize", this.handleResize);
    this.clearDisplayObjects();
  }

  clearDisplayObjects() {
    // Remove old board visuals before rebuilding the layout on resize.
    if (this.boardBackground) {
      this.boardBackground.destroy();
      this.boardBackground = null;
    }

    for (const row of this.tiles) {
      for (const tile of row) {
        tile.sprite.destroy();
      }
    }

    this.tiles = [];
  }

  layout(width = this.scene.scale.width, height = this.scene.scale.height) {
    this.clearDisplayObjects();

    // Use the current viewport so the board adapts to phones, tablets, and desktops.
    // Keeps the board away from the left and right edges on all screens.
    const sidePadding = Math.max(16, Math.floor(width * 0.04));
    // Reserves space above the board for the title and top UI.
    const topSpace = Math.max(72, Math.floor(height * 0.16));
    // Reserves space below the board so it does not feel cramped.
    const bottomSpace = Math.max(72, Math.floor(height * 0.12));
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

    this.createGridBackground(width);
    this.drawGridCells();
    this.drawJiwImages();
  }

  createGridBackground(width) {
    // Dark panel behind the grid so the board stands out from the background image.
    this.boardBackground = this.scene.add.rectangle(
      width / 2,
      this.boardY + this.boardSize / 2,
      this.boardSize + 24,
      this.boardSize + 24,
      0x1b1b1b,
      0.9,
    );

    this.boardBackground.setStrokeStyle(4, 0xffffff, 0.18);
  }

  drawGridCells() {
    this.boardGraphics = this.scene.add.graphics();

    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const x = this.boardX + col * (this.cellSize + this.gap);
        const y = this.boardY + row * (this.cellSize + this.gap);
        const fillColor =
          (row + col) % 2 === 0 ? this.darkerPink : this.lighterPink;

        this.boardGraphics.fillStyle(fillColor, 1);
        this.boardGraphics.fillRoundedRect(
          x,
          y,
          this.cellSize,
          this.cellSize,
          14,
        );
        this.boardGraphics.lineStyle(2, 0xffffff, 0.15);
        this.boardGraphics.strokeRoundedRect(
          x,
          y,
          this.cellSize,
          this.cellSize,
          14,
        );
      }
    }
  }

  getRandomTileType() {
    // Chooses one tile type at random for the starter board.
    return Math.floor(Math.random() * this.tileTypes);
  }

  getTile(row, col) {
    // Reads the tile type stored in the board data for one grid position.
    return this.grid[row][col];
  }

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

  getJiwKey(tileType) {
    // Maps a tile type number to the matching loaded image key.
    const jiwKeys = ["jiw-0", "jiw-1", "jiw-2", "jiw-3", "jiw-4"];

    return jiwKeys[tileType];
  }

  drawJiwImages() {
    for (let row = 0; row < this.gridSize; row++) {
      // Keep the tile objects for one row together so selection and cleanup are easier.
      const rowTiles = [];

      for (let col = 0; col < this.gridSize; col++) {
        // Find the tile data and the center point for this cell.
        const tileType = this.getTile(row, col);
        const jiwKey = this.getJiwKey(tileType);
        const { x, y } = this.getCellCenter(row, col);

        // Create the visible candy/item sprite for this grid position.
        const pangjie = this.scene.add.image(x, y, jiwKey);

        // Let the item grow with the cell size, while still leaving a small margin.
        // Defines the maximum visible size of each item inside its cell.
        const maxSpriteSize = Math.max(
          20,
          Math.floor(this.cellSize * this.spriteFillRatio),
        );
        // Scales the image to fit its cell without stretching it.
        const scale = Math.min(
          maxSpriteSize / pangjie.width,
          maxSpriteSize / pangjie.height,
        );

        pangjie.setScale(scale);
        pangjie.setDepth(10);
        // Store the sprite and its original scale so selection can highlight and restore it later.
        rowTiles.push({
          sprite: pangjie,
          row,
          col,
          tileType,
          baseScale: scale,
        });
      }

      this.tiles.push(rowTiles);
    }

    if (this.selectedCell) {
      this.applySelection(this.selectedCell.row, this.selectedCell.col);
    }
    // ensure path visuals reflect external connectSystem state (if any)
    if (this.connectSystem && this.connectSystem.path.length > 0) {
      this.updatePathVisuals();
    }
  }

  getTileEntry(row, col) {
    // Returns the render object for a specific cell, or null if it is out of range.
    return this.tiles[row]?.[col] ?? null;
  }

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

  clearSelection() {
    // Removes the highlight from the previously selected cell.
    if (!this.selectedCell) {
      return;
    }

    const previous = this.getTileEntry(
      this.selectedCell.row,
      this.selectedCell.col,
    );

    if (previous) {
      previous.sprite.clearTint();
      previous.sprite.setScale(previous.baseScale);
      previous.sprite.setDepth(10);
    }

    this.selectedCell = null;
  }

  applySelection(row, col) {
    // Highlights the new cell and stores it as the current starting point.
    const entry = this.getTileEntry(row, col);

    if (!entry) {
      return null;
    }

    this.clearSelection();

    // entry.sprite.setTint(0xffffcc);
    entry.sprite.setScale(entry.baseScale * 1.12);
    entry.sprite.setDepth(20);

    this.selectedCell = {
      row,
      col,
      tileType: entry.tileType,
    };

    return this.selectedCell;
  }

  clearPathSelections(path) {
    for (const cell of path) {
      const entry = this.getTileEntry(cell.row, cell.col);
      if (entry) {
        entry.sprite.clearTint();
        entry.sprite.setScale(entry.baseScale);
        entry.sprite.setDepth(10);
      }
    }
  }

  getCellTopLeft(row, col) {
    // Converts a row and column into the top-left pixel corner of that cell.
    return {
      x: this.boardX + col * (this.cellSize + this.gap),
      y: this.boardY + row * (this.cellSize + this.gap),
    };
  }

  getCellCenter(row, col) {
    // Converts a row and column into the exact center point of that cell.
    const topLeft = this.getCellTopLeft(row, col);

    return {
      x: topLeft.x + this.cellSize / 2,
      y: topLeft.y + this.cellSize / 2,
    };
  }
  // Start the path by delegating rule checks to ConnectSystem (Board only updates visuals)
  startPath(row, col) {
    if (!this.connectSystem) return;
    const tileType = this.getTile(row, col);
    this.connectSystem.start({ row, col, tileType });
    this.updatePathVisuals();
  }

  // Try to extend the path: handle backtrack locally, delegate canAdd to ConnectSystem
  extendPath(row, col) {
    if (!this.connectSystem) return;

    const cell = { row, col, tileType: this.getTile(row, col) };

    // backtrack
    if (this.connectSystem.canBacktrack(cell)) {
      const removed = this.connectSystem.backtrack();
      // restore visuals for removed
      const entry = this.getTileEntry(removed.row, removed.col);
      if (entry) {
        entry.sprite.clearTint();
        entry.sprite.setScale(entry.baseScale);
        entry.sprite.setDepth(10);
      }
      this.updatePathVisuals();
      return;
    }

    // try to add via ConnectSystem rules
    if (this.connectSystem.tryAdd(cell)) {
      this.updatePathVisuals();
    }
  }

  // Finish path: if valid, remove tiles (Board handles visuals and grid mutations), else restore
  finishPath() {
    if (!this.connectSystem) return;

    if (this.connectSystem.isValidPath()) {
      const path = this.connectSystem.path.slice();
      for (const p of path) {
        const entry = this.getTileEntry(p.row, p.col);
        if (entry) entry.sprite.destroy();
        this.grid[p.row][p.col] = -1;
      }
      // TODO: notify ConnectSystem or Game to apply gravity/refill and scoring
    } else {
      // restore visuals
      this.clearPathSelections(this.connectSystem.path);
    }

    this.connectSystem.reset();
    if (this.pathGraphics) this.pathGraphics.clear();
  }

  // Draw the path visuals from ConnectSystem.path
  updatePathVisuals() {
    if (!this.connectSystem) return;
    const path = this.connectSystem.path;
    if (!this.pathGraphics) {
      this.pathGraphics = this.scene.add.graphics();
      this.pathGraphics.setDepth(5);
    }
    this.pathGraphics.clear();
    if (!path || path.length === 0) return;

    this.pathGraphics.lineStyle(8, 0xffd166, 0.9);
    const centers = path.map((p) => this.getCellCenter(p.row, p.col));
    this.pathGraphics.beginPath();
    for (let i = 0; i < centers.length; i++) {
      const c = centers[i];
      if (i === 0) this.pathGraphics.moveTo(c.x, c.y);
      else this.pathGraphics.lineTo(c.x, c.y);
    }
    this.pathGraphics.strokePath();

    // Highlight nodes
    for (const p of path) {
      const entry = this.getTileEntry(p.row, p.col);
      if (entry) {
        entry.sprite.setTint(0xfff1c8);
        entry.sprite.setScale(entry.baseScale * 1.08);
        entry.sprite.setDepth(30);
      }
    }
  }
}
