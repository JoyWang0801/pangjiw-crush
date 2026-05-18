import { Scene } from "phaser";

export class Start extends Scene {
  constructor() {
    super("Start");
  }

  preload() {
    this.load.setPath("assets");

    this.load.image("background", "bg.png");
  }

  create() {
    this.background = this.add
      .image(0, 0, "background")
      .setOrigin(0.5)
      .setAlpha(0.35);

    this.titleText = this.add
      .text(0, 0, "Pangjiw Crush", {
        fontFamily: "Arial Black",
        fontSize: "48px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 8,
        align: "center",
      })
      .setOrigin(0.5);

    this.startButton = this.add
      .text(0, 0, "START", {
        fontFamily: "Arial Black",
        fontSize: "32px",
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

    this.startButton.on("pointerdown", () => {
      this.scene.start("Game");
    });

    this.handleResize = (gameSize) => {
      const width = gameSize.width ?? this.scale.width;
      const height = gameSize.height ?? this.scale.height;

      this.background.setPosition(width / 2, height / 2);
      this.background.setDisplaySize(width, height);

      this.titleText.setPosition(width / 2, height * 0.35);
      this.startButton.setPosition(width / 2, height * 0.55);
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
