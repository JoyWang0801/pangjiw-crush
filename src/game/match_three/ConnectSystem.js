export class ConnectSystem {
  constructor() {
    this.path = [];
    this.selectedType = null;
    this.isDragging = false;
    this.minPathLength = 3;
  }

  start(cell) {
    this.path = [cell];
    this.selectedType = cell.tileType;
    this.isDragging = true;
  }

  isAdjacent(cellA, cellB) {
    const rowDiff = Math.abs(cellA.row - cellB.row);
    const colDiff = Math.abs(cellA.col - cellB.col);

    return rowDiff <= 1 && colDiff <= 1 && !(rowDiff === 0 && colDiff === 0);
  }

  // Pure-rule check: can the given cell be added to the current path?
  canAdd(cell) {
    if (!this.isDragging || !cell) return false;

    const lastCell = this.path[this.path.length - 1];
    // must be adjacent
    if (!this.isAdjacent(lastCell, cell)) return false;
    // must be same tile type
    if (cell.tileType !== this.selectedType) return false;
    // must not already be in path (compare coordinates)
    for (const p of this.path) {
      if (p.row === cell.row && p.col === cell.col) return false;
    }
    return true;
  }

  // Try to add the cell to the path (returns true if added)
  tryAdd(cell) {
    if (this.canAdd(cell)) {
      this.path.push(cell);
      return true;
    }
    return false;
  }

  //   add(cell) {
  //     this.path.push(cell);
  //   }

  canBacktrack(cell) {
    if (this.path.length < 2) return false;

    const previousCell = this.path[this.path.length - 2];

    return previousCell.row === cell.row && previousCell.col === cell.col;
  }

  backtrack() {
    return this.path.pop();
  }

  isValidPath() {
    return this.path.length >= this.minPathLength;
  }

  reset() {
    this.path = [];
    this.selectedType = null;
    this.isDragging = false;
  }
}
