import { BoardState } from "./BoardState.js";
import { BoardRenderer } from "./BoardRenderer.js";

/**
 * Board - Facade that combines state management and rendering
 * Provides a unified interface for the game scene
 */
export class Board {
  constructor(scene, connectSystem, scoreSystem, timer = null) {
    this.scene = scene;
    this.connectSystem = connectSystem || null;
    this.scoreSystem = scoreSystem || null;
    this.timer = timer || null;
    this.isResolving = false;

    // Separate state and rendering concerns
    this.state = new BoardState();
    this.renderer = new BoardRenderer(scene, this.state);

    // Initial layout
    this.renderer.layout(this.scene.scale.width, this.scene.scale.height);

    this.scene.events.once("shutdown", this.destroy, this);
  }

  // Tear down the renderer when the scene closes.
  destroy() {
    this.renderer.destroy();
  }

  // Rebuild the board for the current viewport.
  layout(width, height, layoutOptions = {}) {
    this.renderer.layout(width, height, layoutOptions);
  }

  // Expose commonly used methods for convenience
  getCellAtPoint(x, y) {
    return this.state.getCellAtPoint(x, y);
  }

  getTile(row, col) {
    return this.state.getTile(row, col);
  }

  clearSelection() {
    this.renderer.clearSelection();
  }

  applySelection(row, col) {
    return this.renderer.applySelection(row, col);
  }

  getTileEntry(row, col) {
    return this.renderer.getTileEntry(row, col);
  }

  // Path interaction methods
  // Start a new path from the selected cell.
  startPath(row, col) {
    if (!this.connectSystem || this.isResolving) return;
    const tileType = this.getTile(row, col);
    this.connectSystem.start({ row, col, tileType });
    this.updatePathVisuals();
  }

  // Extend the active path or backtrack from it.
  extendPath(row, col) {
    if (!this.connectSystem || this.isResolving) return;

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

  // Resolve the path, animate removals, and apply gravity.
  async finishPath() {
    if (!this.connectSystem || this.isResolving) return;
    this.renderer.clearPathVisuals();
    if (this.connectSystem.isValidPath()) {
      const path = this.connectSystem.path.slice();
      this.isResolving = true;

      try {
        await this.renderer.animateRemoval(path);

        // Mark grid as removed
        this.state.removeTiles(path);

        // Collapse columns and regenerate missing items
        const changedCells = this.state.applyGravity();
        // Add score and time bonuses based on the path length
        if (this.scoreSystem) {
          this.scoreSystem.addPathScore(path.length);
        }
        if (this.scene.ui && this.scoreSystem) {
          this.scene.ui.setScore(this.scoreSystem.getScore());
        }
        if (this.timer && path.length > 5) {
          this.timer.addTime(Math.min(5, Math.floor(path.length * 1.2)));
        }

        // Animate falling tiles and new tiles from the top
        await this.renderer.animateGravity(changedCells);
      } finally {
        this.isResolving = false;
      }
    } else {
      // restore visuals
      this.renderer.clearPathSelections(this.connectSystem.path);
    }

    this.connectSystem.reset();
  }

  // Refresh the visual path overlay from ConnectSystem state.
  updatePathVisuals() {
    if (!this.connectSystem) return;
    this.renderer.updatePathVisuals(this.connectSystem.path);
  }

  // Expose state properties for debugging
  get grid() {
    return this.state.grid;
  }
}
