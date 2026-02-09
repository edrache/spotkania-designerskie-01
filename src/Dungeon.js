export const TILE_TYPES = {
    EMPTY: 0,
    WALL: 1,
    DOOR: 2,
    STAIRS_UP: 3,
    STAIRS_DOWN: 4
};

export class Dungeon {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.grid = Array(height).fill().map(() => Array(width).fill(TILE_TYPES.WALL));
    }

    generate() {
        // Simple recursive backtracker for a maze
        const stack = [];
        const startX = 1;
        const startY = 1;

        this.grid[startY][startX] = TILE_TYPES.EMPTY;
        stack.push([startX, startY]);

        const dirs = [
            [0, -2], [0, 2], [-2, 0], [2, 0]
        ];

        while (stack.length > 0) {
            const [x, y] = stack[stack.length - 1];
            const neighbors = [];

            for (const [dx, dy] of dirs) {
                const nx = x + dx;
                const ny = y + dy;

                if (nx > 0 && nx < this.width - 1 && ny > 0 && ny < this.height - 1) {
                    if (this.grid[ny][nx] === TILE_TYPES.WALL) {
                        neighbors.push([nx, ny, x + dx / 2, y + dy / 2]);
                    }
                }
            }

            if (neighbors.length > 0) {
                const [nx, ny, mx, my] = neighbors[Math.floor(Math.random() * neighbors.length)];
                this.grid[ny][nx] = TILE_TYPES.EMPTY;
                this.grid[my][mx] = TILE_TYPES.EMPTY;
                stack.push([nx, ny]);
            } else {
                stack.pop();
            }
        }

        // Add some random rooms or connections to make it less like a pure maze
        for (let i = 0; i < 10; i++) {
            const rx = Math.floor(Math.random() * (this.width - 2)) + 1;
            const ry = Math.floor(Math.random() * (this.height - 2)) + 1;
            this.grid[ry][rx] = TILE_TYPES.EMPTY;
        }

        return this.grid;
    }

    isWalkable(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
        return this.grid[y][x] === TILE_TYPES.EMPTY;
    }

    getSpawnPoint() {
        for (let y = 1; y < this.height; y++) {
            for (let x = 1; x < this.width; x++) {
                if (this.grid[y][x] === TILE_TYPES.EMPTY) {
                    return { x, y };
                }
            }
        }
        return { x: 1, y: 1 };
    }
}
