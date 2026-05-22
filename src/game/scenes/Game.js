import { Scene } from "phaser";
import { Board } from "../match_three/Board";
import { ConnectSystem } from "../match_three/ConnectSystem";
import { GameUI } from "../match_three/GameUI";
import { ScoreSystem } from "../match_three/ScoreSystem";
import { Timer } from "../match_three/Timer";

/*
TODO List:
1. 改暂停的图片
2. 加个结尾的popup图片 酌情考虑要不要加入rank系统
3. 结尾的popup加个再来一局按钮可以重新开始游戏
4. 丰富游戏ui，比如下方时间进度条，分数增加动画 
5. 加入音效和背景音乐
6. 美化界面，增加一些粒子特效
7. responsive design，适配不同屏幕尺寸
8. 加入彩蛋，比如班戟小时候视频
 */
export class Game extends Scene {
  constructor() {
    // Scene name used by Phaser to identify and manage this screen.
    super("Game");
  }

  // Load all image assets used by the scene.
  preload() {
    // Load assets before create() runs so the scene can safely use them.
    this.load.setPath("assets");

    this.load.image("background", "phone_background.png");
    this.load.image("banner", "banner.png");
    this.load.image("pause_button", "pause_button.png");
    this.load.image("timer", "timer.png");
    this.load.image("score", "score.png");
    this.load.image("jiw-0", "jiw-0.png");
    this.load.image("jiw-1", "jiw-1.png");
    this.load.image("jiw-2", "jiw-2.png");
    this.load.image("jiw-3", "jiw-3.png");
    this.load.image("jiw-4", "jiw-4.png");
  }

  // Wire the timer, board, UI, and input handlers together.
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
      // hudHeightToBoardRatio: 0.15,
    });
    this.ui.setScore(this.score.getScore());

    // Improve mobile touch behavior: prevent browser scrolling on canvas
    // and allow one extra pointer for more reliable touch handling.
    if (this.game && this.game.canvas && this.game.canvas.style) {
      this.game.canvas.style.touchAction = "none";
    }
    this.input.addPointer(1);

    // Reposition the UI and board whenever the canvas size changes.
    this.handleResize = (gameSize) => {
      const width = gameSize.width ?? this.scale.width;
      const height = gameSize.height ?? this.scale.height;

      // First pass computes UI layer heights; board then uses reserved top space.
      this.ui.layout(width, height);
      const layoutHints = this.ui.getBoardLayoutHints(width, height);

      this.board.layout(width, height, layoutHints);
      this.ui.layout(width, height, this.board.state);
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

  // Pause or resume the game.
  togglePauseGame() {
    if (this.isGameOver) return;

    if (this.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }

  // End the round when the timer reaches zero.
  endRound() {
    this.isGameOver = true;
    this.isPaused = false;

    this.board.clearSelection();
    this.board.renderer.clearPathVisuals();
    this.ui.showGameOver();
  }

  // Freeze gameplay and show the pause overlay.
  pauseGame() {
    if (this.isGameOver || this.isPaused) return;

    this.isPaused = true;
    this.timer.pause();
    this.board.clearSelection();
    this.board.renderer.clearPathVisuals();
    this.ui.setPaused(true);
    this.ui.setFooterText("Game paused");
  }

  // Resume gameplay after a pause.
  resumeGame() {
    if (this.isGameOver || !this.isPaused) return;

    this.isPaused = false;
    this.timer.resume();
    this.ui.setPaused(false);
    this.ui.setFooterText("Click one item to select a starting cell");
  }
}
