export class ScoreSystem {
  constructor() {
    this.score = 0;
  }

  getScore() {
    return this.score;
  }

  addPathScore(pathLength) {
    const gainedScore = this.calculatePathScore(pathLength);
    // TODO - might gonna to exponentially increase score for longer paths, or add bonuses for certain tile types or patterns

    this.score += gainedScore;

    return gainedScore;
  }

  calculatePathScore(pathLength) {
    return pathLength * pathLength * 5;
  }

  reset() {
    this.score = 0;
  }
}
