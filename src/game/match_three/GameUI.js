import { COLORS } from "./colors.js";

export class GameUI {
  constructor(scene, timer, options = {}) {
    this.scene = scene;
    this.timer = timer;
    this.onTogglePause = options.onTogglePause || null;
    this.hudHeightToBoardRatio = options.hudHeightToBoardRatio ?? 0.35;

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
      .text(512, 714, "@Jizhua0801", {
        fontFamily: "Arial",
        fontSize: "18px",
        color: COLORS.ui.footer,
        align: "center",
      })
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
      .text(0, 0, "Press the pause button to continue", {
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
    const metrics = this.computeLayoutMetrics(width, height, boardState);

    // If a boardState is provided and already has layout info, make the HUD
    // match the board width and stick it directly above the board.
    let hudMetrics = metrics;
    if (boardState && boardState.boardSize && boardState.boardSize > 0) {
      const panelWidth = Math.max(120, boardState.boardSize + 24);
      const panelHeight = Math.max(
        64,
        Math.min(metrics.hudPanelHeight, Math.floor(panelWidth * 0.14)),
      );
      const panelX = boardState.boardX + boardState.boardSize / 2;
      const gap = boardState.gap ?? 8;
      // Position HUD relative to the board background (BoardRenderer adds
      // a horizontal padding of width * 0.015 around the grid). Use the
      // board background top and keep a vertical gap equal to the grid gap.
      const boardBgPad = Math.floor(width * 0.015);
      const boardBackgroundTop = Math.max(0, boardState.boardY - boardBgPad);
      const panelY = Math.max(0, boardBackgroundTop - panelHeight / 2 - gap);

      hudMetrics = Object.assign({}, metrics, {
        hudPanelWidth: panelWidth,
        hudPanelHeight: panelHeight,
        hudPanelX: panelX,
        hudPanelY: panelY,
      });
    }

    // (Debug overlay removed)

    if (this.background) {
      this.background.setPosition(width / 2, height / 2);
      this.background.setDisplaySize(width, height);
    }

    // Position banner using hudMetrics so it can sit directly above the HUD.
    this.layoutBanner(width, height, hudMetrics);

    if (this.titleText) {
      const titleY = this.banner
        ? this.banner.y + this.banner.displayHeight * 0.52
        : Math.max(32, height * 0.06);
      this.titleText.setPosition(width / 2, titleY);
    }

    this.layoutStatusHud(width, height, boardState, hudMetrics);

    if (this.footerText) {
      this.footerText.setPosition(
        width / 2,
        height - Math.max(24, height * 0.04),
      );
    }

    this.layoutPauseButton(width, height, boardState, metrics);
    this.layoutPauseOverlay(width, height);
  }

  // Calculate a 3-layer layout so banner/pause, HUD, and board do not overlap.
  computeLayoutMetrics(width, height, boardState = null) {
    const sidePadding = Math.floor(width * 0.04);
    const topPadding = Math.floor(height * 0.02);
    const viewportRatio = height / Math.max(1, width);
    const headerGapScale = Math.max(1.7, viewportRatio * viewportRatio);
    const headerGap = Math.floor(height * 0.01 * headerGapScale);
    const hudBoardGapRatio = Math.min(
      0.015,
      Math.max(0.008, (width / Math.max(1, height)) * 0.005),
    );
    const shortSide = Math.min(width, height);
    const smallPhoneScale =
      shortSide <= 390 ? 0.78 : shortSide <= 430 ? 0.86 : 1;

    // Keep HUD width equal to board frame width whenever board layout is available.
    const boardPanelWidth = boardState ? boardState.boardSize + 24 : null;
    const hudPanelWidth = boardPanelWidth
      ? boardPanelWidth
      : Math.min(width - sidePadding * 2, Math.floor(width * 0.88));
    const bannerAspectRatio =
      this.banner?.width && this.banner?.height
        ? this.banner.width / this.banner.height
        : 3.2;
    // Make pause button take ~20% of viewport width (capped by phone scale)
    const pauseSize = Math.max(40, Math.floor(width * 0.15 * smallPhoneScale));
    const pauseX = sidePadding + pauseSize / 2;
    const pauseY = topPadding + pauseSize / 2;

    const bannerHeightCap = Math.floor(height * 0.45);
    const bannerWidthByHeight = Math.floor(bannerHeightCap * bannerAspectRatio);

    // Compute two candidate max widths: one that reserves space for the pause
    // button, and one that does not. We'll decide based on whether the pause
    // button vertically overlaps the banner area.
    const maxBannerWidthWithPause =
      width - sidePadding * 2 - pauseSize - Math.floor(width * 0.04);
    const maxBannerWidthNoPause =
      width - sidePadding * 2 - Math.floor(width * 0.04);

    // Preferred width fraction of viewport
    const preferredBannerWidth = Math.floor(width * 0.8);

    // Candidate if we ignore pause button
    let bannerWidthNoPause = Math.min(
      maxBannerWidthNoPause,
      preferredBannerWidth,
    );
    let bannerHeightNoPause = Math.floor(
      bannerWidthNoPause / bannerAspectRatio,
    );
    if (bannerHeightNoPause > bannerHeightCap) {
      bannerHeightNoPause = bannerHeightCap;
      bannerWidthNoPause = Math.floor(bannerHeightNoPause * bannerAspectRatio);
    }

    // Candidate if we reserve space for the pause button
    let bannerWidthWithPause = Math.min(
      maxBannerWidthWithPause,
      preferredBannerWidth,
    );
    let bannerHeightWithPause = Math.floor(
      bannerWidthWithPause / bannerAspectRatio,
    );
    if (bannerHeightWithPause > bannerHeightCap) {
      bannerHeightWithPause = bannerHeightCap;
      bannerWidthWithPause = Math.floor(
        bannerHeightWithPause * bannerAspectRatio,
      );
    }

    // Decide which candidate to use: if pause button does NOT vertically
    // overlap the banner's vertical area when using the NoPause candidate,
    // then allow the larger NoPause size; otherwise fall back to WithPause.
    const pauseTop = pauseY - pauseSize / 2;
    const pauseBottom = pauseY + pauseSize / 2;

    // Banner centered Y if placed at top area (before any HUD adjustments)
    const bannerYCandidate = topPadding + Math.floor(bannerHeightNoPause / 2);
    const bannerTop = bannerYCandidate - bannerHeightNoPause / 2;
    const bannerBottom = bannerYCandidate + bannerHeightNoPause / 2;

    let bannerWidth = bannerWidthWithPause;
    let bannerHeight = bannerHeightWithPause;

    const verticallyOverlap = !(
      pauseBottom < bannerTop || pauseTop > bannerBottom
    );
    if (!verticallyOverlap) {
      bannerWidth = bannerWidthNoPause;
      bannerHeight = bannerHeightNoPause;
    }

    const layer1Height = Math.max(bannerHeight, pauseSize) + headerGap;

    const hudHeightLimitByBanner = bannerHeight;
    const preferredHudPanelHeight = Math.floor(
      hudPanelWidth * 0.15 * smallPhoneScale,
    );
    const minHudHeight = shortSide <= 430 ? 72 : 88;
    const maxHudHeight = shortSide <= 430 ? 124 : 148;
    const baseHudPanelHeight = Math.max(
      minHudHeight,
      Math.min(maxHudHeight, preferredHudPanelHeight),
    );
    const hudHeightLimitByBoard = boardState
      ? Math.max(
          72,
          Math.floor(boardState.boardSize * this.hudHeightToBoardRatio),
        )
      : baseHudPanelHeight;
    const hudPanelHeight = Math.min(
      baseHudPanelHeight,
      hudHeightLimitByBoard,
      hudHeightLimitByBanner,
    );
    const hudSectionWidth = Math.floor(hudPanelWidth / 2);
    const hudIconSize = Math.max(
      36,
      Math.min(
        84,
        Math.floor(hudPanelHeight * 0.58),
        Math.floor(hudSectionWidth * 0.34),
      ),
    );
    const bannerX = width / 2;
    const bannerY = topPadding + bannerHeight / 2;

    const layer1Bottom = topPadding + layer1Height;
    const boardSeparation = Math.max(
      Math.floor(height * (viewportRatio <= 1.4 ? 0.01 : hudBoardGapRatio)),
      Math.floor(hudPanelHeight * 0.04),
    );
    const boardTopMin =
      layer1Bottom + headerGap + hudPanelHeight + boardSeparation;
    const hudPanelY = boardTopMin - boardSeparation - hudPanelHeight / 2;
    const hudBottom = hudPanelY + hudPanelHeight / 2;
    const bottomSpace = Math.floor(height * 0.14);

    this.layerLayout = {
      sidePadding,
      layerGap: headerGap,
      hudPanelWidth,
      hudPanelHeight,
      hudIconSize,
      pauseSize,
      bannerX,
      bannerY,
      bannerWidth,
      bannerHeight,
      pauseX,
      pauseY,
      hudPanelX: width / 2,
      hudPanelY,
      boardTopMin,
      bottomSpace,
    };

    return this.layerLayout;
  }

  // Expose spacing hints so board layout can stay below layer 1+2.
  getBoardLayoutHints(width, height) {
    const metrics =
      this.layerLayout || this.computeLayoutMetrics(width, height);
    // Reduce the reserved top space so HUD can stick to the board more tightly.
    const top = Math.max(
      0,
      Math.floor(metrics.boardTopMin - metrics.hudPanelHeight * 0.5),
    );
    return {
      // Keep bottomSpace as before
      topSpace: top,
      bottomSpace: Math.floor(
        metrics.bottomSpace + metrics.hudPanelHeight * 0.02,
      ),
    };
  }

  // Draw the score/time card above the board.
  layoutStatusHud(width, height, boardState = null, metrics = null) {
    if (!this.hudPanel) return;
    const layer = metrics || this.computeLayoutMetrics(width, height);
    const panelWidth = layer.hudPanelWidth;
    const panelHeight = layer.hudPanelHeight;
    const panelX = layer.hudPanelX;
    const panelY = layer.hudPanelY;
    const leftEdge = panelX - panelWidth / 2;
    const sectionWidth = panelWidth / 2;
    const sectionPadding = Math.max(12, Math.floor(sectionWidth * 0.08));
    const textGap = Math.max(8, Math.floor(panelWidth * 0.02));
    const iconSize = Math.max(
      36,
      Math.min(
        layer.hudIconSize,
        Math.floor(panelHeight * 0.58),
        Math.floor(sectionWidth * 0.34),
      ),
    );
    const maxTextWidth = Math.max(
      38,
      Math.floor(sectionWidth - sectionPadding * 2 - iconSize - textGap),
    );

    const labelFontSize = Math.max(
      13,
      Math.min(22, Math.floor(panelHeight * 0.2)),
    );
    const valueFontSize = Math.max(
      16,
      Math.min(32, Math.floor(panelHeight * 0.28)),
    );
    const labelOffsetY = -Math.floor(panelHeight * 0.16);
    const valueOffsetY = Math.floor(panelHeight * 0.18);

    const fitFontToWidth = (textObject, preferredSize, minSize, widthLimit) => {
      let size = preferredSize;
      textObject.setFontSize(size);
      while (size > minSize && textObject.width > widthLimit) {
        size -= 1;
        textObject.setFontSize(size);
      }
    };

    fitFontToWidth(this.scoreLabelText, labelFontSize, 12, maxTextWidth);
    fitFontToWidth(this.timerLabelText, labelFontSize, 12, maxTextWidth);
    fitFontToWidth(this.scoreText, valueFontSize, 18, maxTextWidth);
    if (this.timer?.text) {
      fitFontToWidth(this.timer.text, valueFontSize, 18, maxTextWidth);
    }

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

    const leftSectionX = leftEdge + sectionPadding;
    const rightSectionX = panelX + sectionPadding;

    this.scoreIcon.setDisplaySize(iconSize, iconSize);
    this.scoreIcon.setPosition(leftSectionX + iconSize / 2, panelY);

    this.scoreLabelText.setPosition(
      leftSectionX + iconSize + textGap,
      panelY + labelOffsetY,
    );
    this.scoreText.setPosition(
      leftSectionX + iconSize + textGap,
      panelY + valueOffsetY,
    );

    this.hudDivider.setPosition(panelX, panelY);
    this.hudDivider.setSize(2, panelHeight * 0.42);

    this.timerIcon.setDisplaySize(iconSize, iconSize);
    this.timerIcon.setPosition(rightSectionX + iconSize / 2, panelY);

    this.timerLabelText.setPosition(
      rightSectionX + iconSize + textGap,
      panelY + labelOffsetY,
    );

    if (this.timer?.text) {
      this.timer.layout(
        width,
        height,
        rightSectionX + iconSize + textGap,
        panelY + valueOffsetY,
      );
    }
  }

  // Size and place the banner artwork.
  layoutBanner(width, height, metrics = null) {
    if (!this.banner) return;
    const layer = metrics || this.computeLayoutMetrics(width, height);
    // If HUD metrics are present, place banner directly above the HUD with a small gap.
    const gap = Math.max(8, Math.floor((layer.layerGap ?? 12) * 0.5));
    let bannerY = layer.bannerY;
    if (layer.hudPanelY && layer.hudPanelHeight) {
      bannerY = Math.max(
        Math.floor(
          layer.hudPanelY -
            layer.hudPanelHeight / 2 -
            layer.bannerHeight / 2 -
            gap,
        ),
        layer.bannerY,
      );
    }

    this.banner.setPosition(layer.bannerX, bannerY);
    this.banner.setDisplaySize(layer.bannerWidth, layer.bannerHeight);
  }

  // Size and place the pause button.
  layoutPauseButton(width, height, boardState = null, metrics = null) {
    if (!this.pauseButton) return;
    const layer = metrics || this.computeLayoutMetrics(width, height);
    const buttonSize = layer.pauseSize;

    this.pauseButton.setPosition(layer.pauseX, layer.pauseY);

    if (this.pauseButtonImage) {
      this.pauseButtonImage.setDisplaySize(buttonSize, buttonSize);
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
