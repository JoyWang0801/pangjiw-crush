/**
 * BoardRenderer - Visual rendering and sprite management
 * Handles sprite creation, visual effects, animations, and display objects
 */
export class BoardRenderer {
  constructor(scene, boardState) {
    this.scene = scene;
    this.boardState = boardState;

    this.lighterPink = 0xf3b5c8;
    this.darkerPink = 0xef9eb6;

    // Graphics objects for rendering
    this.boardBackground = null;
    this.boardGraphics = null;
    this.pathGraphics = null;

    // Sprite tile storage: tiles[row][col] = { sprite, row, col, tileType, baseScale }
    this.tiles = [];

    this.handleResize = this.layout.bind(this);
    this.scene.scale.on("resize", this.handleResize);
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

    if (this.boardGraphics) {
      this.boardGraphics.destroy();
      this.boardGraphics = null;
    }

    if (this.pathGraphics) {
      this.pathGraphics.destroy();
      this.pathGraphics = null;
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

    // Update boardState layout parameters
    this.boardState.calculateLayout(width, height);

    this.createGridBackground(width);
    this.drawGridCells();
    this.drawJiwImages();
  }

  createGridBackground(width) {
    // Dark panel behind the grid so the board stands out from the background image.
    this.boardBackground = this.scene.add.rectangle(
      width / 2,
      this.boardState.boardY + this.boardState.boardSize / 2,
      this.boardState.boardSize + 24,
      this.boardState.boardSize + 24,
      0x1b1b1b,
      0.9,
    );

    this.boardBackground.setStrokeStyle(4, 0xffffff, 0.18);
  }

  drawGridCells() {
    this.boardGraphics = this.scene.add.graphics();

    for (let row = 0; row < this.boardState.gridSize; row++) {
      for (let col = 0; col < this.boardState.gridSize; col++) {
        const x =
          this.boardState.boardX +
          col * (this.boardState.cellSize + this.boardState.gap);
        const y =
          this.boardState.boardY +
          row * (this.boardState.cellSize + this.boardState.gap);
        const fillColor =
          (row + col) % 2 === 0 ? this.darkerPink : this.lighterPink;

        this.boardGraphics.fillStyle(fillColor, 1);
        this.boardGraphics.fillRoundedRect(
          x,
          y,
          this.boardState.cellSize,
          this.boardState.cellSize,
          14,
        );
        this.boardGraphics.lineStyle(2, 0xffffff, 0.15);
        this.boardGraphics.strokeRoundedRect(
          x,
          y,
          this.boardState.cellSize,
          this.boardState.cellSize,
          14,
        );
      }
    }
  }

  drawJiwImages() {
    for (let row = 0; row < this.boardState.gridSize; row++) {
      // Keep the tile objects for one row together so selection and cleanup are easier.
      const rowTiles = [];

      for (let col = 0; col < this.boardState.gridSize; col++) {
        // Find the tile data and the center point for this cell.
        const tileType = this.boardState.getTile(row, col);
        const jiwKey = this.boardState.getJiwKey(tileType);
        const { x, y } = this.boardState.getCellCenter(row, col);

        // Create the visible candy/item sprite for this grid position.
        const pangjie = this.scene.add.image(x, y, jiwKey);

        // Let the item grow with the cell size, while still leaving a small margin.
        // Defines the maximum visible size of each item inside its cell.
        const maxSpriteSize = Math.max(
          20,
          Math.floor(
            this.boardState.cellSize * this.boardState.spriteFillRatio,
          ),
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

    // Apply any active selection visuals
    const selectedCell = this.boardState.getSelectedCell();
    if (selectedCell) {
      this.applySelection(selectedCell.row, selectedCell.col);
    }
  }

  getTileEntry(row, col) {
    // Returns the render object for a specific cell, or null if it is out of range.
    return this.tiles[row]?.[col] ?? null;
  }

  clearSelection() {
    // Removes the highlight from the previously selected cell.
    const selectedCell = this.boardState.getSelectedCell();
    if (!selectedCell) {
      return;
    }

    const previous = this.getTileEntry(selectedCell.row, selectedCell.col);

    if (previous) {
      previous.sprite.clearTint();
      previous.sprite.setScale(previous.baseScale);
      previous.sprite.setDepth(10);
    }

    this.boardState.clearSelectedCell();
  }

  applySelection(row, col) {
    // Highlights the new cell and stores it as the current starting point.
    const entry = this.getTileEntry(row, col);

    if (!entry) {
      return null;
    }

    this.clearSelection();

    entry.sprite.setScale(entry.baseScale * 1.12);
    entry.sprite.setDepth(20);

    this.boardState.setSelectedCell(row, col, entry.tileType);

    return this.boardState.getSelectedCell();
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

  // Draw the path visuals from ConnectSystem.path
  updatePathVisuals(path) {
    if (!this.pathGraphics) {
      this.pathGraphics = this.scene.add.graphics();
      this.pathGraphics.setDepth(5);
    }
    this.pathGraphics.clear();
    if (!path || path.length === 0) return;

    this.pathGraphics.lineStyle(8, 0xffd166, 0.9);
    const centers = path.map((p) =>
      this.boardState.getCellCenter(p.row, p.col),
    );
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

  clearPathVisuals() {
    if (this.pathGraphics) {
      this.pathGraphics.clear();
    }
  }

  removeTileSprites(path) {
    // Destroy sprites for removed tiles
    for (const p of path) {
      const entry = this.getTileEntry(p.row, p.col);
      if (entry) {
        entry.sprite.destroy();
      }
    }
  }
}
