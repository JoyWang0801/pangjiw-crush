import { Scene } from "phaser";

export class Gameover extends Scene {
  constructor() {
    super("Gameover");
  }

  create(data) {
    const finalScore = data?.score ?? 0;

    this.background = this.add
      .image(0, 0, "background")
      .setOrigin(0.5)
      .setAlpha(0.35);

    this.titleText = this.add
      .text(0, 0, "GAME OVER", {
        fontFamily: "Arial Black",
        fontSize: "56px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 8,
        align: "center",
      })
      .setOrigin(0.5);

    this.scoreText = this.add
      .text(0, 0, `Final Score: ${finalScore}`, {
        fontFamily: "Arial Black",
        fontSize: "30px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 6,
        align: "center",
      })
      .setOrigin(0.5);

    this.restartButton = this.add
      .text(0, 0, "PLAY AGAIN", {
        fontFamily: "Arial Black",
        fontSize: "28px",
        color: "#ffffff",
        backgroundColor: "#ef9eb6",
        padding: {
          left: 28,
          right: 28,
          top: 14,
          bottom: 14,
        },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.restartButton.on("pointerdown", () => {
      this.scene.start("Game");
    });

    this.homeButton = this.add
      .text(0, 0, "BACK TO START", {
        fontFamily: "Arial Black",
        fontSize: "22px",
        color: "#ffffff",
        backgroundColor: "#1b1b1b",
        padding: {
          left: 22,
          right: 22,
          top: 12,
          bottom: 12,
        },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.homeButton.on("pointerdown", () => {
      this.scene.start("Start");
    });

    this.handleResize = (gameSize) => {
      const width = gameSize.width ?? this.scale.width;
      const height = gameSize.height ?? this.scale.height;

      this.background.setPosition(width / 2, height / 2);
      this.background.setDisplaySize(width, height);

      this.titleText.setPosition(width / 2, height * 0.28);
      this.scoreText.setPosition(width / 2, height * 0.42);
      this.restartButton.setPosition(width / 2, height * 0.58);
      this.homeButton.setPosition(width / 2, height * 0.72);
    };

    this.scale.on("resize", this.handleResize);

    this.events.once("shutdown", () => {
      this.scale.off("resize", this.handleResize);
    });

    this.handleResize({
      width: this.scale.width,
      height: this.scale.height,
    });
  }
}
