import { Scene } from "phaser";
import { Board } from "../match_three/Board";
import { ConnectSystem } from "../match_three/ConnectSystem";
/*
Plan:
我建议你按这个规则做：

先定义相邻规则
8 个方向都算相邻，也就是：

上、下、左、右
左上、右上、左下、右下
拖拽时记录路径
玩家按下第一个格子后，开始记录路径数组：

path = [startCell]
鼠标/手指移动到新格子时，再判断能不能加入
加入路径的条件
新格子必须同时满足：

跟上一个格子相邻
item 类型相同
还没有在当前路径里出现过
允许“回退”
这个体验很重要。
如果玩家拖回上一个格子，可以把最后一个格子从路径里移除，像很多连线游戏那样可撤销一步。

松手时结算
玩家放开后：

路径长度达到最小值才消除，比如 3 个或更多
不够就取消
满足就执行消除
分数按长度增长
最简单的方式是：

score = pathLength * 10
或者用更鼓励长线的方式：score = pathLength * pathLength * 5
这样 4 连比 3 连明显更值钱，玩家会更想画长线。

消除和补位
消除后你再决定：

是只清掉路径上的这些格子
还是清掉整条路上的 item，留下空位后从上面掉下来补
视觉反馈
这个玩法非常吃手感，建议加上：

路径高亮
当前连线显示成发光线条
已选 item 放大一点
松手时做消除动画
*/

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
    // Keep references so the layout can react when the viewport changes.
    this.background = this.add
      .image(0, 0, "background")
      .setOrigin(0.5)
      .setAlpha(0.35);

    // Title text helps confirm that the scene is working while you prototype.
    this.titleText = this.add
      .text(512, 48, "Pangjiw Crush board prototype", {
        fontFamily: "Arial Black",
        fontSize: "28px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 6,
        align: "center",
      })
      .setOrigin(0.5);

    this.connectSystem = new ConnectSystem();
    const board = new Board(this, this.connectSystem);
    this.board = board;

    // This message tells the player the board now expects a first tap before any line logic.
    this.footerText = this.add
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

    // Reposition the background, title, footer, and board whenever the canvas size changes.
    this.handleResize = (gameSize) => {
      const width = gameSize.width ?? this.scale.width;
      const height = gameSize.height ?? this.scale.height;

      this.background.setPosition(width / 2, height / 2);
      this.background.setDisplaySize(width, height);

      this.titleText.setPosition(width / 2, Math.max(32, height * 0.06));
      this.footerText.setPosition(
        width / 2,
        height - Math.max(24, height * 0.04),
      );

      this.board.layout(width, height);
    };

    // Listen for the first press so we can select the starting cell.
    this.scale.on("resize", this.handleResize);
    // Pointer handlers for drag-to-connect interaction.
    this.input.on("pointerdown", (pointer) => {
      const cell = this.board.getCellAtPoint(pointer.x, pointer.y);

      if (!cell) {
        this.board.clearSelection();
        this.footerText.setText("Click one item to select a starting cell");
        return;
      }

      // Start a new path at the touched cell (Board delegates rules to ConnectSystem)
      this.board.startPath(cell.row, cell.col);
      this.footerText.setText(
        `Drag to connect same-type items (selected: row ${cell.row + 1}, col ${cell.col + 1})`,
      );
    });

    // Pointer move extends the path while the player drags.
    this.input.on("pointermove", (pointer) => {
      const cell = this.board.getCellAtPoint(pointer.x, pointer.y);
      if (!cell) return;
      this.board.extendPath(cell.row, cell.col);
    });

    // Pointer up ends the path and resolves matches.
    this.input.on("pointerup", () => {
      this.board.finishPath();
      this.footerText.setText("Click one item to select a starting cell");
    });

    // Clean up the resize listener when the scene closes.
    this.events.once("shutdown", () => {
      this.scale.off("resize", this.handleResize);
    });

    // Run one layout pass immediately so the board is positioned correctly on startup.
    this.handleResize({ width: this.scale.width, height: this.scale.height });
  }
}
