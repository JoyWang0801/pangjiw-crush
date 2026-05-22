import { COLORS } from "./colors.js";

/**
 * BoardRenderer - Visual rendering and sprite management
 * Handles sprite creation, visual effects, animations, and display objects
 */
export class BoardRenderer {
  constructor(scene, boardState) {
    this.scene = scene;
    this.boardState = boardState;

    this.boardBackgroundColor = COLORS.board.background;
    this.cellColor = COLORS.board.cell;
    this.boardUnderlay = null;
    this.boardBackground = null;
    this.boardGraphics = null;
    this.pathGraphics = null;

    // Sprite tile storage: tiles[row][col] = { sprite, row, col, tileType, baseScale }
    this.tiles = [];

    this.handleResize = this.layout.bind(this);
    this.scene.scale.on("resize", this.handleResize);
  }

  // Convert a row/col pair into a stable lookup key.
  getCellKey(row, col) {
    return `${row}:${col}`;
  }

  // Create one rendered tile sprite with its base scale.
  createTileEntry(row, col, tileType, x, y) {
    const jiwKey = this.boardState.getJiwKey(tileType);
    const sprite = this.scene.add.image(x, y, jiwKey);

    const maxSpriteSize = Math.max(
      20,
      Math.floor(this.boardState.cellSize * this.boardState.spriteFillRatio),
    );
    const scale = Math.min(
      maxSpriteSize / sprite.width,
      maxSpriteSize / sprite.height,
    );

    sprite.setScale(scale);
    sprite.setDepth(10);

    return {
      sprite,
      row,
      col,
      tileType,
      baseScale: scale,
    };
  }

  // Unbind resize listeners and clear the board visuals.
  destroy() {
    this.scene.scale.off("resize", this.handleResize);
    this.clearDisplayObjects();
  }

  // Remove every board display object before rebuilding the layout.
  clearDisplayObjects() {
    // Remove old board visuals before rebuilding the layout on resize.
    if (this.boardBackground) {
      this.boardBackground.destroy();
      this.boardBackground = null;
    }

    if (this.boardUnderlay) {
      this.boardUnderlay.destroy();
      this.boardUnderlay = null;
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

  // Recalculate layout and redraw the board from scratch.
  layout(width = this.scene.scale.width, height = this.scene.scale.height) {
    this.clearDisplayObjects();

    // Update boardState layout parameters
    this.boardState.calculateLayout(width, height);

    this.createGridBackground(width);
    this.drawGridCells();
    this.drawJiwImages();
  }

  // Draw the rounded board frame behind the grid.
  createGridBackground(width) {
    // Pink layered panel behind the grid so the board matches the game theme.
    const x = this.boardState.boardX - 12;
    const y = this.boardState.boardY - 12;
    const size = this.boardState.boardSize + 24;
    const radius = 14;

    this.boardUnderlay = this.scene.add.graphics();
    this.boardUnderlay.fillStyle(this.boardBackgroundColor, 0.42);
    this.boardUnderlay.fillRoundedRect(x, y + 10, size, size, radius);
    this.boardUnderlay.lineStyle(3, this.boardBackgroundColor, 0.2);
    this.boardUnderlay.strokeRoundedRect(x, y + 10, size, size, radius);

    this.boardBackground = this.scene.add.graphics();
    this.boardBackground.fillStyle(this.boardBackgroundColor, 0.9);
    this.boardBackground.fillRoundedRect(x, y, size, size, radius);
    this.boardBackground.lineStyle(4, COLORS.board.gridLine, 0.18);
    this.boardBackground.strokeRoundedRect(x, y, size, size, radius);
  }

  // Draw the 7x7 grid cells.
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
        const fillColor = this.cellColor;

        this.boardGraphics.fillStyle(fillColor, 1);
        this.boardGraphics.fillRoundedRect(
          x,
          y,
          this.boardState.cellSize,
          this.boardState.cellSize,
          14,
        );
        this.boardGraphics.lineStyle(2, COLORS.board.gridLine, 0.15);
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

  // Create the actual item sprites for every grid cell.
  drawJiwImages() {
    for (let row = 0; row < this.boardState.gridSize; row++) {
      // Keep the tile objects for one row together so selection and cleanup are easier.
      const rowTiles = [];

      for (let col = 0; col < this.boardState.gridSize; col++) {
        // Find the tile data and the center point for this cell.
        const tileType = this.boardState.getTile(row, col);
        const { x, y } = this.boardState.getCellCenter(row, col);

        // Store the sprite and its original scale so selection can highlight and restore it later.
        rowTiles.push(this.createTileEntry(row, col, tileType, x, y));
      }

      this.tiles.push(rowTiles);
    }

    // Apply any active selection visuals
    const selectedCell = this.boardState.getSelectedCell();
    if (selectedCell) {
      this.applySelection(selectedCell.row, selectedCell.col);
    }
  }

  // Look up a rendered tile sprite for a specific cell.
  getTileEntry(row, col) {
    // Returns the render object for a specific cell, or null if it is out of range.
    return this.tiles[row]?.[col] ?? null;
  }

  // Clear the selection highlight from the current start cell.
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

  // Highlight a cell as the start of the current path.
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

  // Reset highlight state for every cell in a path.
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

    this.pathGraphics.lineStyle(8, COLORS.board.path, 0.9);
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
        entry.sprite.setTint(COLORS.board.nodeHighlight);
        entry.sprite.setScale(entry.baseScale * 1.08);
        entry.sprite.setDepth(30);
      }
    }
  }

  // Clear the line/path overlay.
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
        this.tiles[p.row][p.col] = null;
      }
    }
  }

  // Fade and remove the matching tiles.
  animateRemoval(path) {
    if (!path || path.length === 0) {
      return Promise.resolve();
    }

    const duration = 180;
    const entries = [];

    for (const cell of path) {
      const entry = this.getTileEntry(cell.row, cell.col);
      if (entry && entry.sprite && !entry.sprite.destroyed) {
        entries.push(entry);
      }
    }

    if (entries.length === 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      for (const entry of entries) {
        this.scene.tweens.add({
          targets: entry.sprite,
          scale: 0,
          alpha: 0,
          duration,
          ease: "Back.In",
        });
      }

      this.scene.time.delayedCall(duration, () => {
        for (const entry of entries) {
          if (entry.sprite && !entry.sprite.destroyed) {
            entry.sprite.destroy();
          }
          this.tiles[entry.row][entry.col] = null;
        }

        resolve();
      });
    });
  }

  // Animate collapsed columns and newly spawned tiles.
  animateGravity(changedCells) {
    if (!changedCells || changedCells.length === 0) {
      return Promise.resolve();
    }

    const moveDuration = 220;
    const spawnDuration = 180;
    const moveChanges = changedCells.filter(
      (cell) => cell.fromRow !== undefined,
    );
    const newChanges = changedCells.filter((cell) => cell.isNew);
    const moveMap = new Map();

    for (const change of moveChanges) {
      moveMap.set(this.getCellKey(change.fromRow, change.col), change);
    }

    const nextTiles = Array.from({ length: this.boardState.gridSize }, () =>
      Array(this.boardState.gridSize).fill(null),
    );

    for (const row of this.tiles) {
      for (const entry of row) {
        if (!entry || !entry.sprite || entry.sprite.destroyed) {
          continue;
        }

        const sourceKey = this.getCellKey(entry.row, entry.col);
        const moveChange = moveMap.get(sourceKey);

        if (moveChange) {
          const target = this.boardState.getCellCenter(
            moveChange.toRow,
            moveChange.col,
          );

          this.scene.tweens.add({
            targets: entry.sprite,
            x: target.x,
            y: target.y,
            duration: moveDuration,
            ease: "Cubic.Out",
          });

          entry.row = moveChange.toRow;
          entry.col = moveChange.col;
          entry.tileType = moveChange.tileType;
          nextTiles[moveChange.toRow][moveChange.col] = entry;
        } else {
          nextTiles[entry.row][entry.col] = entry;
        }
      }
    }

    return new Promise((resolve) => {
      this.scene.time.delayedCall(moveDuration, () => {
        for (const change of newChanges) {
          const target = this.boardState.getCellCenter(change.row, change.col);
          const startY = target.y - this.boardState.cellSize * 1.35;
          const entry = this.createTileEntry(
            change.row,
            change.col,
            change.tileType,
            target.x,
            startY,
          );

          entry.sprite.setAlpha(0);
          entry.sprite.setScale(entry.baseScale * 0.7);

          this.scene.tweens.add({
            targets: entry.sprite,
            y: target.y,
            alpha: 1,
            scale: entry.baseScale,
            duration: spawnDuration,
            ease: "Back.Out",
          });

          nextTiles[change.row][change.col] = entry;
        }

        this.scene.time.delayedCall(spawnDuration, () => {
          this.tiles = nextTiles;
          resolve();
        });
      });
    });
  }
}
