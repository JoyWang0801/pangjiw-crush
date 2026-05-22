import { COLORS } from "./colors.js";

export class GameUI {
  constructor(scene, timer, options = {}) {
    this.scene = scene;
    this.timer = timer;
    this.onTogglePause = options.onTogglePause || null;

    this.createBackground();
    this.createBanner();
    this.createScore();
    this.createFooter();
    this.createPauseButton();
    this.createPauseOverlay();

    this.layout(this.scene.scale.width, this.scene.scale.height);
  }

  // Background art that sits behind the whole scene.
  createBackground() {
    this.background = this.scene.add
      .image(0, 0, "background")
      .setOrigin(0.5)
      .setAlpha(1);
  }

  // Top banner and the title text that sits under it.
  createBanner() {
    this.banner = this.scene.add
      .image(512, 56, "banner")
      .setOrigin(0.5)
      .setDepth(20);
  }

  // Shared score/time HUD panel.
  createScore() {
    this.hudPanel = this.scene.add.graphics();
    this.hudPanel.setDepth(30);

    this.scoreIcon = this.scene.add.image(0, 0, "score").setDepth(31);
    this.scoreLabelText = this.scene.add
      .text(0, 0, "Score", {
        fontFamily: "Arial Black",
        fontSize: "20px",
        color: COLORS.ui.labelPink,
      })
      .setOrigin(0, 0.5)
      .setDepth(31);

    this.scoreText = this.scene.add
      .text(0, 0, "0", {
        fontFamily: "Arial Black",
        fontSize: "38px",
        color: COLORS.ui.ink,
      })

      .setOrigin(0, 0.5)
      .setDepth(31);

    this.hudDivider = this.scene.add
      .rectangle(0, 0, 2, 40, COLORS.ui.cardDivider, 1)
      .setOrigin(0.5)
      .setDepth(31);

    this.timerIcon = this.scene.add.image(0, 0, "timer").setDepth(31);
    this.timerLabelText = this.scene.add
      .text(0, 0, "Time", {
        fontFamily: "Arial Black",
        fontSize: "20px",
        color: COLORS.ui.labelPink,
      })
      .setOrigin(0, 0.5)
      .setDepth(31);
  }

  // Footer hint text shown at the bottom of the screen.
  createFooter() {
    this.footerText = this.scene.add
      .text(
        512,
        714,
        "Click one item to select a starting cell and drag to move to the next cell",
        {
          fontFamily: "Arial",
          fontSize: "18px",
          color: COLORS.ui.footer,
          align: "center",
        },
      )
      .setOrigin(0.5);
  }

  // Pause button in the top-left corner.
  createPauseButton() {
    this.pauseButton = this.scene.add.container(0, 0);
    this.pauseButton.setDepth(1200);

    this.pauseButtonImage = this.scene.add
      .image(0, 0, "pause_button")
      .setOrigin(0.5)
      .setScale(1.35)
      .setInteractive({ useHandCursor: true });

    this.pauseButton.add([this.pauseButtonImage]);

    this.pauseButtonImage.on(
      "pointerdown",
      (pointer, localX, localY, event) => {
        event.stopPropagation();

        if (typeof this.onTogglePause === "function") {
          this.onTogglePause();
        }
      },
    );
  }

  // Blocking overlay shown while the game is paused.
  createPauseOverlay() {
    this.pauseOverlay = this.scene.add.container(0, 0);
    this.pauseOverlay.setDepth(1000);
    this.pauseOverlay.setVisible(false);

    this.pauseMask = this.scene.add
      .rectangle(0, 0, 10, 10, COLORS.ui.overlay, 0.6)
      .setOrigin(0.5);
    this.pauseMask.setInteractive();

    this.pausePanel = this.scene.add
      .rectangle(0, 0, 10, 10, COLORS.ui.panel, 0.95)
      .setStrokeStyle(4, COLORS.ui.panelStroke, 0.2);

    this.pauseTitle = this.scene.add
      .text(0, 0, "Paused", {
        fontFamily: "Arial Black",
        fontSize: "40px",
        color: COLORS.ui.body,
        stroke: COLORS.ui.bodyStroke,
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.pauseHint = this.scene.add
      .text(0, 0, "Press the top-left button to continue", {
        fontFamily: "Arial",
        fontSize: "20px",
        color: COLORS.ui.footer,
      })
      .setOrigin(0.5);

    this.pauseOverlay.add([
      this.pauseMask,
      this.pausePanel,
      this.pauseTitle,
      this.pauseHint,
    ]);

    this.pauseMask.on("pointerdown", (pointer, localX, localY, event) => {
      event.stopPropagation();
    });
  }

  // Reposition the full UI whenever the viewport changes.
  layout(width, height, boardState = null) {
    if (this.background) {
      this.background.setPosition(width / 2, height / 2);
      this.background.setDisplaySize(width, height);
    }

    this.layoutBanner(width, height);

    if (this.titleText) {
      const titleY = this.banner
        ? this.banner.y + this.banner.displayHeight * 0.52
        : Math.max(32, height * 0.06);
      this.titleText.setPosition(width / 2, titleY);
    }

    this.layoutStatusHud(width, height, boardState);

    if (this.footerText) {
      this.footerText.setPosition(
        width / 2,
        height - Math.max(24, height * 0.04),
      );
    }

    this.layoutPauseButton(width, height, boardState);
    this.layoutPauseOverlay(width, height);
  }

  // Draw the score/time card above the board.
  layoutStatusHud(width, height, boardState = null) {
    if (!this.hudPanel) return;

    const boardWidth = boardState ? boardState.boardSize + 24 : width * 0.92;
    const panelWidth = Math.min(boardWidth, width - Math.max(32, width * 0.04));
    const panelHeight = Math.max(104, Math.min(136, Math.floor(height * 0.16)));
    const panelX = width / 2;
    const panelY = boardState
      ? Math.max(112, boardState.boardY - Math.floor(panelHeight * 0.8))
      : Math.max(112, Math.floor(height * 0.14));
    const leftEdge = panelX - panelWidth / 2;
    const rightEdge = panelX + panelWidth / 2;
    const iconSize = Math.max(56, Math.min(86, Math.floor(panelHeight * 0.62)));
    const innerPadding = Math.max(22, Math.floor(panelWidth * 0.06));
    const leftSectionX = leftEdge + innerPadding;
    const rightSectionX = panelX + innerPadding;
    const labelOffsetY = -18;
    const valueOffsetY = 20;
    const dividerX = panelX;
    const dividerHeight = panelHeight * 0.42;

    this.hudPanel.clear();
    this.hudPanel.fillStyle(COLORS.ui.cardBackground, 0.96);
    this.hudPanel.fillRoundedRect(
      leftEdge,
      panelY - panelHeight / 2,
      panelWidth,
      panelHeight,
      28,
    );
    this.hudPanel.lineStyle(2, COLORS.ui.cardStroke, 1);
    this.hudPanel.strokeRoundedRect(
      leftEdge,
      panelY - panelHeight / 2,
      panelWidth,
      panelHeight,
      28,
    );

    this.scoreIcon.setDisplaySize(iconSize, iconSize);
    this.scoreIcon.setPosition(leftSectionX + iconSize / 2, panelY);

    this.scoreLabelText.setPosition(
      leftSectionX + iconSize + 16,
      panelY + labelOffsetY,
    );
    this.scoreText.setPosition(
      leftSectionX + iconSize + 16,
      panelY + valueOffsetY,
    );

    this.hudDivider.setPosition(dividerX, panelY);
    this.hudDivider.setSize(2, dividerHeight);

    this.timerIcon.setDisplaySize(iconSize, iconSize);
    this.timerIcon.setPosition(rightSectionX + iconSize / 2, panelY);

    this.timerLabelText.setPosition(
      rightSectionX + iconSize + 16,
      panelY + labelOffsetY,
    );

    if (this.timer?.text) {
      this.timer.layout(
        width,
        height,
        rightSectionX + iconSize + 16,
        panelY + valueOffsetY,
      );
    }
  }

  // Size and place the banner artwork.
  layoutBanner(width, height) {
    if (!this.banner) return;

    const maxBannerWidth = width * 0.8;
    const targetBannerWidth = Math.min(
      Math.max(240, width * 0.46),
      maxBannerWidth,
    );
    const bannerAspectRatio = this.banner.width / this.banner.height;
    const targetBannerHeight = targetBannerWidth / bannerAspectRatio;

    this.banner.setPosition(width / 2, Math.max(40, height * 0.055));
    this.banner.setDisplaySize(targetBannerWidth, targetBannerHeight);
  }

  // Size and place the pause button.
  layoutPauseButton(width, height, boardState = null) {
    if (!this.pauseButton) return;

    const buttonHeight = Math.min(
      Math.max(48, Math.min(width, height) * 0.085),
      96,
    );
    const buttonAspectRatio =
      this.pauseButtonImage.width / this.pauseButtonImage.height;
    const buttonWidth = buttonHeight * buttonAspectRatio;
    const boardLeft = boardState
      ? boardState.boardX - 12
      : Math.max(18, width * 0.025);

    this.pauseButton.setPosition(
      boardLeft + buttonWidth / 2,
      Math.max(18, height * 0.03),
    );

    if (this.pauseButtonImage) {
      this.pauseButtonImage.setDisplaySize(buttonWidth, buttonHeight);
    }
  }

  // Resize the pause overlay to cover the viewport.
  // Size the pause overlay to cover the scene.
  layoutPauseOverlay(width, height) {
    if (!this.pauseOverlay) return;

    const panelWidth = Math.min(520, width * 0.72);
    const panelHeight = 220;
    const centerX = width / 2;
    const centerY = height / 2;

    this.pauseMask.setPosition(centerX, centerY);
    this.pauseMask.setSize(width, height);

    this.pausePanel.setPosition(centerX, centerY);
    this.pausePanel.setSize(panelWidth, panelHeight);

    this.pauseTitle.setPosition(centerX, centerY - 38);
    this.pauseHint.setPosition(centerX, centerY + 22);
  }

  // Update the numeric score value.
  setScore(score) {
    if (this.scoreText) {
      this.scoreText.setText(String(score));
    }
  }

  // Update the helper text at the bottom of the screen.
  setFooterText(text) {
    if (this.footerText) {
      this.footerText.setText(text);
    }
  }

  // Show or hide the pause overlay.
  setPaused(isPaused) {
    if (this.pauseOverlay) {
      this.pauseOverlay.setVisible(isPaused);
    }
  }

  // Replace the UI with the game-over message.
  showGameOver() {
    if (this.pauseOverlay) {
      this.pauseOverlay.setVisible(false);
    }

    this.setFooterText("Time's up! Refresh to play again.");
  }

  // Destroy all UI objects when the scene shuts down.
  destroy() {
    if (this.hudPanel) this.hudPanel.destroy();
    if (this.scoreIcon) this.scoreIcon.destroy();
    if (this.scoreLabelText) this.scoreLabelText.destroy();
    if (this.scoreText) this.scoreText.destroy();
    if (this.hudDivider) this.hudDivider.destroy();
    if (this.timerIcon) this.timerIcon.destroy();
    if (this.timerLabelText) this.timerLabelText.destroy();

    if (this.pauseMask) this.pauseMask.destroy();
    if (this.pausePanel) this.pausePanel.destroy();
    if (this.pauseTitle) this.pauseTitle.destroy();
    if (this.pauseHint) this.pauseHint.destroy();
    if (this.pauseOverlay) this.pauseOverlay.destroy();

    if (this.pauseButton) this.pauseButton.destroy();

    if (this.banner) this.banner.destroy();
    if (this.background) this.background.destroy();
    if (this.titleText) this.titleText.destroy();
    if (this.footerText) this.footerText.destroy();
    if (this.pauseButtonImage) this.pauseButtonImage.destroy();
  }
}
