export class Enemy {
    constructor(x, y, type = 'twins') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.hp = 20;
        this.alive = true;
    }

    update(player, dungeon) {
        if (!this.alive) return;

        // Simple AI: Move towards player if within range
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 5 && dist > 1) {
            // Move one step towards player
            const nextX = this.x + Math.sign(dx);
            const nextY = this.y + Math.sign(dy);

            if (dungeon.isWalkable(nextX, nextY)) {
                // Check if player is NOT at that spot
                if (!(nextX === player.x && nextY === player.y)) {
                    this.x = nextX;
                    this.y = nextY;
                }
            }
        } else if (dist <= 1) {
            // Attack player
            player.sanity -= 5;
            return "attack";
        }
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.alive = false;
        }
    }
}
