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

        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (this.type === 'twins') {
            // Standard approach AI
            if (dist < 5 && dist > 1) {
                const nextX = this.x + Math.sign(dx);
                const nextY = this.y + Math.sign(dy);
                if (dungeon.isWalkable(nextX, nextY) && !(nextX === player.x && nextY === player.y)) {
                    this.x = nextX;
                    this.y = nextY;
                }
            } else if (dist <= 1) {
                player.sanity -= 5;
                return "attack";
            }
        } else if (this.type === 'ghost') {
            // Aggressive stalking AI (follows further)
            if (dist < 8 && dist > 1) {
                const stepX = Math.sign(dx);
                const stepY = Math.sign(dy);
                if (dungeon.isWalkable(this.x + stepX, this.y)) this.x += stepX;
                else if (dungeon.isWalkable(this.x, this.y + stepY)) this.y += stepY;
            } else if (dist <= 1) {
                player.sanity -= 10;
                return "scare";
            }
        }
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.alive = false;
        }
    }
}
