import { Game as MainGame } from "./scenes/Game";
import { Start } from "./scenes/Start";
import { Gameover } from "./scenes/Gameover";
import { AUTO, Game, Scale } from "phaser";

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config = {
  type: AUTO,
  width: 1024,
  height: 768,
  parent: "game-container",
  backgroundColor: "#028af8",
  scale: {
    mode: Scale.RESIZE,
    autoCenter: Scale.CENTER_BOTH,
  },
  // scene: [Start, MainGame, Gameover],
  scene: [MainGame],
};

const StartGame = (parent) => {
  return new Game({ ...config, parent });
};

export default StartGame;
