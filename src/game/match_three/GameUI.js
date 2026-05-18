export class GameUI {
  constructor(scene, timer, options = {}) {
    this.scene = scene;
    this.timer = timer;
    this.onTogglePause = options.onTogglePause || null;

    this.createBackground();
    this.createTitle();
    this.createScore();
    this.createFooter();
    this.createPauseButton();
    this.createPauseOverlay();

    this.layout(this.scene.scale.width, this.scene.scale.height);
  }

  createBackground() {
    this.background = this.scene.add
      .image(0, 0, "background")
      .setOrigin(0.5)
      .setAlpha(0.35);
  }

  createTitle() {
    this.titleText = this.scene.add
      .text(512, 48, "Pangjiw Crush board prototype", {
        fontFamily: "Arial Black",
        fontSize: "28px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 6,
        align: "center",
      })
      .setOrigin(0.5);
  }

  createScore() {
    this.scoreText = this.scene.add
      .text(24, 76, "Score: 0", {
        fontFamily: "Arial Black",
        fontSize: "22px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0, 0.5);
  }

  createFooter() {
    this.footerText = this.scene.add
      .text(
        512,
        714,
        "Click one item to select a starting cell and drag to move to the next cell",
        {
          fontFamily: "Arial",
          fontSize: "18px",
          color: "#ffffff",
          align: "center",
        },
      )
      .setOrigin(0.5);
  }

  createPauseButton() {
    this.pauseButton = this.scene.add.container(0, 0);
    this.pauseButton.setDepth(1200);

    this.pauseButtonBackground = this.scene.add
      .rectangle(0, 0, 120, 42, 0x1b1b1b, 0.92)
      .setStrokeStyle(3, 0xffffff, 0.2)
      .setInteractive({ useHandCursor: true });

    this.pauseButtonLabel = this.scene.add
      .text(0, 0, "Pause", {
        fontFamily: "Arial Black",
        fontSize: "18px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.pauseButton.add([this.pauseButtonBackground, this.pauseButtonLabel]);

    this.pauseButtonBackground.on(
      "pointerdown",
      (pointer, localX, localY, event) => {
        event.stopPropagation();

        if (typeof this.onTogglePause === "function") {
          this.onTogglePause();
        }
      },
    );
  }

  createPauseOverlay() {
    this.pauseOverlay = this.scene.add.container(0, 0);
    this.pauseOverlay.setDepth(1000);
    this.pauseOverlay.setVisible(false);

    this.pauseMask = this.scene.add
      .rectangle(0, 0, 10, 10, 0x000000, 0.6)
      .setOrigin(0.5);
    this.pauseMask.setInteractive();

    this.pausePanel = this.scene.add
      .rectangle(0, 0, 10, 10, 0x1b1b1b, 0.95)
      .setStrokeStyle(4, 0xffffff, 0.2);

    this.pauseTitle = this.scene.add
      .text(0, 0, "Paused", {
        fontFamily: "Arial Black",
        fontSize: "40px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.pauseHint = this.scene.add
      .text(0, 0, "Press the top-left button to continue", {
        fontFamily: "Arial",
        fontSize: "20px",
        color: "#ffffff",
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

  layout(width, height) {
    if (this.background) {
      this.background.setPosition(width / 2, height / 2);
      this.background.setDisplaySize(width, height);
    }

    if (this.titleText) {
      this.titleText.setPosition(width / 2, Math.max(32, height * 0.06));
    }

    if (this.scoreText) {
      this.scoreText.setPosition(24, Math.max(72, height * 0.1));
    }

    if (this.timer) {
      this.timer.layout(width, height);
    }

    if (this.footerText) {
      this.footerText.setPosition(
        width / 2,
        height - Math.max(24, height * 0.04),
      );
    }

    this.layoutPauseButton(width, height);
    this.layoutPauseOverlay(width, height);
  }

  layoutPauseButton(width, height) {
    if (!this.pauseButton) return;

    this.pauseButton.setPosition(24 + 60, 24 + 21);
    this.pauseButtonLabel.setText(
      this.pauseOverlay?.visible ? "Resume" : "Pause",
    );
  }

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

  setScore(score) {
    if (this.scoreText) {
      this.scoreText.setText(`Score: ${score}`);
    }
  }

  setFooterText(text) {
    if (this.footerText) {
      this.footerText.setText(text);
    }
  }

  setPaused(isPaused) {
    if (this.pauseOverlay) {
      this.pauseOverlay.setVisible(isPaused);
    }

    if (this.pauseButtonLabel) {
      this.pauseButtonLabel.setText(isPaused ? "Resume" : "Pause");
    }
  }

  showGameOver() {
    if (this.pauseOverlay) {
      this.pauseOverlay.setVisible(false);
    }

    this.setFooterText("Time's up! Refresh to play again.");
  }

  destroy() {
    if (this.pauseMask) this.pauseMask.destroy();
    if (this.pausePanel) this.pausePanel.destroy();
    if (this.pauseTitle) this.pauseTitle.destroy();
    if (this.pauseHint) this.pauseHint.destroy();
    if (this.pauseOverlay) this.pauseOverlay.destroy();

    if (this.pauseButtonBackground) this.pauseButtonBackground.destroy();
    if (this.pauseButtonLabel) this.pauseButtonLabel.destroy();
    if (this.pauseButton) this.pauseButton.destroy();

    if (this.background) this.background.destroy();
    if (this.titleText) this.titleText.destroy();
    if (this.scoreText) this.scoreText.destroy();
    if (this.footerText) this.footerText.destroy();
  }
}
