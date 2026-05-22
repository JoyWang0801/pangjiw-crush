export class Timer {
  constructor(scene, duration = 60, onTimeUp = null) {
    this.scene = scene;
    this.duration = duration;
    this.remaining = duration;
    this.onTimeUp = onTimeUp;
    this.isFinished = false;
    this.isPaused = false;

    this.text = this.scene.add
      .text(0, 0, this.formatTime(this.remaining), {
        fontFamily: "Arial Black",
        fontSize: "32px",
        color: "#7a3652",
      })
      .setOrigin(0, 0.5)
      .setDepth(31);

    this.countdownEvent = this.scene.time.addEvent({
      delay: 1000,
      loop: true,
      callback: this.tick,
      callbackScope: this,
    });
  }

  formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  layout(width, height, x = null, y = null) {
    if (!this.text) return;

    if (x !== null && y !== null) {
      this.text.setPosition(x, y);
      return;
    }

    this.text.setPosition(
      width - Math.max(24, width * 0.04),
      Math.max(36, height * 0.06),
    );
  }

  tick() {
    if (this.isFinished || this.isPaused) return;

    this.remaining = Math.max(0, this.remaining - 1);
    this.text.setText(this.formatTime(this.remaining));

    if (this.remaining <= 0) {
      this.finish();
    }
  }

  addTime(seconds = 3) {
    if (this.isFinished) return;

    this.remaining = Math.max(0, this.remaining + seconds);

    if (this.text) {
      this.text.setText(this.formatTime(this.remaining));
    }
  }

  finish() {
    if (this.isFinished) return;

    this.isFinished = true;
    this.isPaused = false;

    if (this.countdownEvent) {
      this.countdownEvent.remove(false);
      this.countdownEvent = null;
    }

    if (typeof this.onTimeUp === "function") {
      this.onTimeUp();
    }
  }

  reset(duration = this.duration) {
    this.duration = duration;
    this.remaining = duration;
    this.isFinished = false;
    this.isPaused = false;

    if (!this.countdownEvent) {
      this.countdownEvent = this.scene.time.addEvent({
        delay: 1000,
        loop: true,
        callback: this.tick,
        callbackScope: this,
      });
    }

    if (this.text) {
      this.text.setText(this.formatTime(this.remaining));
    }
  }

  pause() {
    if (this.isFinished || this.isPaused) return;

    this.isPaused = true;

    if (this.countdownEvent) {
      this.countdownEvent.paused = true;
    }
  }

  resume() {
    if (this.isFinished || !this.isPaused) return;

    this.isPaused = false;

    if (this.countdownEvent) {
      this.countdownEvent.paused = false;
    }
  }

  destroy() {
    if (this.countdownEvent) {
      this.countdownEvent.remove(false);
      this.countdownEvent = null;
    }

    if (this.text) {
      this.text.destroy();
      this.text = null;
    }
  }
}
