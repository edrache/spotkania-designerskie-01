export class Item {
    constructor(x, y, type, name) {
        this.x = x;
        this.y = y;
        this.type = type; // 'weapon', 'consumable', 'key'
        this.name = name;
        this.collected = false;
    }
}
