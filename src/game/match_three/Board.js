import { BoardState } from "./BoardState.js";
import { BoardRenderer } from "./BoardRenderer.js";

/**
 * Board - Facade that combines state management and rendering
 * Provides a unified interface for the game scene
 */
export class Board {
  constructor(scene, connectSystem) {
    this.scene = scene;
    this.connectSystem = connectSystem || null;

    // Separate state and rendering concerns
    this.state = new BoardState();
    this.renderer = new BoardRenderer(scene, this.state);

    // Initial layout
    this.renderer.layout(this.scene.scale.width, this.scene.scale.height);

    this.scene.events.once("shutdown", this.destroy, this);
  }

  destroy() {
    this.renderer.destroy();
  }

  layout(width, height) {
    this.renderer.layout(width, height);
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
  startPath(row, col) {
    if (!this.connectSystem) return;
    const tileType = this.getTile(row, col);
    this.connectSystem.start({ row, col, tileType });
    this.updatePathVisuals();
  }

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

  finishPath() {
    if (!this.connectSystem) return;

    if (this.connectSystem.isValidPath()) {
      const path = this.connectSystem.path.slice();
      // Remove sprites
      this.renderer.removeTileSprites(path);
      // Mark grid as removed
      this.state.removeTiles(path);
      // Collapse columns and regenerate missing items
      this.state.applyGravity();
      // Rebuild the board visuals from the updated state
      this.renderer.layout(this.scene.scale.width, this.scene.scale.height);
      // TODO: notify Game to apply gravity/refill and scoring
    } else {
      // restore visuals
      this.renderer.clearPathSelections(this.connectSystem.path);
    }

    this.connectSystem.reset();
    this.renderer.clearPathVisuals();
  }

  updatePathVisuals() {
    if (!this.connectSystem) return;
    this.renderer.updatePathVisuals(this.connectSystem.path);
  }

  // Expose state properties for debugging
  get grid() {
    return this.state.grid;
  }
}
