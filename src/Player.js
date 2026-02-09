import { CONFIG } from './config.js';

export class Player {
    constructor() {
        this.x = 1;
        this.y = 1;
        this.direction = 0; // 0: N, 1: E, 2: S, 3: W

        // Target values for smooth transition
        this.targetX = 1;
        this.targetY = 1;
        this.targetRotation = 0;
        this.currentRotation = 0;

        // Stats
        this.sanity = 100;
        this.maxSanity = 100;
        this.focus = 50;
        this.maxFocus = 50;

        this.inventory = [];
        this.equippedWeapon = null;
        this.baseDamage = 5;

        this.isMoving = false;
        this.isRotating = false;
    }

    setPos(x, y) {
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
    }

    getForwardVector() {
        switch (this.direction) {
            case 0: return { dx: 0, dy: -1 }; // North
            case 1: return { dx: 1, dy: 0 };  // East
            case 2: return { dx: 0, dy: 1 };  // South
            case 3: return { dx: -1, dy: 0 }; // West
        }
    }

    turn(delta) {
        if (this.isTransitioning()) return false;
        this.direction = (this.direction + delta + 4) % 4;
        this.targetRotation = -this.direction * (Math.PI / 2);

        // Normalize rotation to prevent infinite spinning
        if (Math.abs(this.targetRotation - this.currentRotation) > Math.PI) {
            if (this.targetRotation > this.currentRotation) this.currentRotation += Math.PI * 2;
            else this.currentRotation -= Math.PI * 2;
        }

        return true;
    }

    move(forward, dungeon) {
        if (this.isTransitioning()) return false;

        const vec = this.getForwardVector();
        const mult = forward ? 1 : -1;
        const nx = this.x + vec.dx * mult;
        const ny = this.y + vec.dy * mult;

        if (dungeon.isWalkable(nx, ny)) {
            this.x = nx;
            this.y = ny;
            this.targetX = nx;
            this.targetY = ny;
            return true;
        }
        return false;
    }

    isTransitioning() {
        const dPos = Math.abs(this.x - this.targetX) + Math.abs(this.y - this.targetY);
        const dRot = Math.abs(this.currentRotation - this.targetRotation);
        return dPos > 0.001 || dRot > 0.001;
    }
}
