import { Scene } from "phaser";
import { Board } from "../match_three/Board";
import { ConnectSystem } from "../match_three/ConnectSystem";
import { GameUI } from "../match_three/GameUI";
import { ScoreSystem } from "../match_three/ScoreSystem";
import { Timer } from "../match_three/Timer";

export class Game extends Scene {
  constructor() {
    // Scene name used by Phaser to identify and manage this screen.
    super("Game");
  }

  preload() {
    // Load assets before create() runs so the scene can safely use them.
    this.load.setPath("assets");

    this.load.image("background", "bg.png");
    this.load.image("jiw-0", "jiw-0.png");
    this.load.image("jiw-1", "jiw-1.png");
    this.load.image("jiw-2", "jiw-2.png");
    this.load.image("jiw-3", "jiw-3.png");
    this.load.image("jiw-4", "jiw-4.png");
  }

  create() {
    // this.input.mouse.disableContextMenu();
    this.isGameOver = false;
    this.isPaused = false;

    this.timer = new Timer(this, 30, () => this.endRound());

    this.connectSystem = new ConnectSystem();
    this.score = new ScoreSystem();
    this.board = new Board(this, this.connectSystem, this.score, this.timer);
    this.ui = new GameUI(this, this.timer, {
      onTogglePause: () => this.togglePauseGame(),
    });
    this.ui.setScore(this.score.getScore());

    // Reposition the UI and board whenever the canvas size changes.
    this.handleResize = (gameSize) => {
      const width = gameSize.width ?? this.scale.width;
      const height = gameSize.height ?? this.scale.height;

      this.ui.layout(width, height);
      this.board.layout(width, height);
    };

    // Listen for the first press so we can select the starting cell.
    this.scale.on("resize", this.handleResize);

    // Pointer handlers for drag-to-connect interaction.
    this.input.on("pointerdown", (pointer) => {
      if (this.isGameOver || this.isPaused) return;

      const cell = this.board.getCellAtPoint(pointer.x, pointer.y);

      if (!cell) {
        this.board.clearSelection();
        this.ui.setFooterText("Click one item to select a starting cell");
        return;
      }

      // Start a new path at the touched cell (Board delegates rules to ConnectSystem)
      this.board.startPath(cell.row, cell.col);
      this.ui.setFooterText(
        `Drag to connect same-type items (selected: row ${cell.row + 1}, col ${cell.col + 1})`,
      );
    });

    // Pointer move extends the path while the player drags.
    this.input.on("pointermove", (pointer) => {
      if (this.isGameOver || this.isPaused) return;

      const cell = this.board.getCellAtPoint(pointer.x, pointer.y);
      if (!cell) return;
      this.board.extendPath(cell.row, cell.col);
    });

    // Pointer up ends the path and resolves matches.
    this.input.on("pointerup", () => {
      if (this.isGameOver || this.isPaused) return;

      this.board.finishPath();
      this.ui.setFooterText("Click one item to select a starting cell");
    });

    // Clean up the resize listener when the scene closes.
    this.events.once("shutdown", () => {
      this.scale.off("resize", this.handleResize);
      if (this.timer) {
        this.timer.destroy();
      }
      if (this.ui) {
        this.ui.destroy();
      }
    });

    // Run one layout pass immediately so the board is positioned correctly on startup.
    this.handleResize({ width: this.scale.width, height: this.scale.height });
  }

  togglePauseGame() {
    if (this.isGameOver) return;

    if (this.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }

  endRound() {
    this.isGameOver = true;
    this.isPaused = false;

    this.board.clearSelection();
    this.board.renderer.clearPathVisuals();
    this.ui.showGameOver();
  }

  pauseGame() {
    if (this.isGameOver || this.isPaused) return;

    this.isPaused = true;
    this.timer.pause();
    this.board.clearSelection();
    this.board.renderer.clearPathVisuals();
    this.ui.setPaused(true);
    this.ui.setFooterText("Game paused");
  }

  resumeGame() {
    if (this.isGameOver || !this.isPaused) return;

    this.isPaused = false;
    this.timer.resume();
    this.ui.setPaused(false);
    this.ui.setFooterText("Click one item to select a starting cell");
  }
}
