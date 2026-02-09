import { Dungeon } from './Dungeon.js';
import { Player } from './Player.js';
import { Renderer } from './Renderer.js';
import { CONFIG } from './config.js';
import { Enemy } from './Enemy.js';
import { Item } from './Item.js';
import { NPC } from './NPC.js';

class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.renderer = new Renderer(this.container);
        this.dungeon = new Dungeon(CONFIG.MAP_WIDTH, CONFIG.MAP_HEIGHT);
        this.player = new Player();
        this.enemies = [];
        this.items = [];
        this.npcs = [];

        this.isStarted = false;
        this.setupEventListeners();
    }

    init() {
        this.dungeon.generate();
        const spawn = this.dungeon.getSpawnPoint();
        this.player.setPos(spawn.x, spawn.y);

        this.spawnEntities();

        this.renderer.buildWorld(this.dungeon, this.enemies, this.items, this.npcs);
        this.lastTime = performance.now();
        this.animate();
        this.updateHUD();
        this.drawMinimap();
    }

    spawnEntities() {
        this.enemies = [];
        this.items = [];
        this.npcs = [];

        // Enemies
        for (let i = 0; i < 6; i++) {
            const pos = this.dungeon.getSpawnPoint();
            const type = Math.random() > 0.5 ? 'twins' : 'ghost';
            this.enemies.push(new Enemy(pos.x, pos.y, type));
        }

        // Items
        const axePos = this.dungeon.getSpawnPoint();
        this.items.push(new Item(axePos.x, axePos.y, 'axe', 'Fire Axe'));

        const keyPos = this.dungeon.getSpawnPoint();
        this.items.push(new Item(keyPos.x, keyPos.y, 'key', 'Room 237 Key'));

        // NPCs
        const lloydPos = this.dungeon.getSpawnPoint();
        this.npcs.push(new NPC(lloydPos.x, lloydPos.y, 'lloyd', 'Lloyd', [
            "Good evening, Mr. Torrance.",
            "The management is very pleased with your progress.",
            "Words of wisdom, Lloyd. Words of wisdom."
        ]));
    }

    setupEventListeners() {
        document.getElementById('start-btn').addEventListener('click', () => {
            document.getElementById('menu').style.display = 'none';
            document.getElementById('hud').style.display = 'block';
            document.getElementById('minimap-container').style.display = 'block';
            this.isStarted = true;
            this.init();
        });

        window.addEventListener('keydown', (e) => this.handleInput(e));

        // Skills integration
        window.advanceTime = (ms) => this.advanceTime(ms);
        window.render_game_to_text = () => this.renderToText();
    }

    handleInput(e) {
        if (!this.isStarted) return;
        if (this.player.isTransitioning()) return;

        let actionTaken = false;
        switch (e.key.toLowerCase()) {
            case 'w': case 'arrowup':
                actionTaken = this.player.move(true, this.dungeon);
                break;
            case 's': case 'arrowdown':
                actionTaken = this.player.move(false, this.dungeon);
                break;
            case 'a': case 'arrowleft':
                actionTaken = this.player.turn(-1);
                break;
            case 'd': case 'arrowright':
                actionTaken = this.player.turn(1);
                break;
            case ' ':
                this.attack();
                actionTaken = true;
                break;
            case 'e':
                this.interact();
                actionTaken = true;
                break;
        }

        if (actionTaken) {
            this.processTurn();
        }
    }

    attack() {
        const vec = this.player.getForwardVector();
        const tx = this.player.x + vec.dx;
        const ty = this.player.y + vec.dy;

        const enemy = this.enemies.find(e => e.x === tx && e.y === ty && e.alive);
        if (enemy) {
            const damage = this.player.equippedWeapon === 'axe' ? 15 : this.player.baseDamage;
            enemy.takeDamage(damage);
            this.log(`You strike the spirit for ${damage} damage!`);
            if (!enemy.alive) this.log("The spirits dissipate...");
        } else {
            this.log("You swing into the cold air...");
        }
    }

    interact() {
        const vec = this.player.getForwardVector();
        const tx = this.player.x + vec.dx;
        const ty = this.player.y + vec.dy;

        // Check for Items
        const itemIdx = this.items.findIndex(i => i.x === tx && i.y === ty && !i.collected);
        if (itemIdx !== -1) {
            const item = this.items[itemIdx];
            item.collected = true;
            this.player.inventory.push(item);
            if (item.type === 'axe') this.player.equippedWeapon = 'axe';
            this.log(`Picked up: ${item.name}`);
            return;
        }

        // Check for NPCs
        const npc = this.npcs.find(n => n.x === tx && n.y === ty);
        if (npc) {
            this.log(`${npc.name}: "${npc.getNextDialogue()}"`);
            return;
        }

        this.log("Nothing to interact with here.");
    }

    processTurn() {
        this.enemies.forEach(enemy => {
            const result = enemy.update(this.player, this.dungeon);
            if (result === "attack") {
                this.log("The spirits drain your sanity... (-5)");
            } else if (result === "scare") {
                this.log("A sudden chill freezes your soul... (-10)");
            }
        });

        this.updateHUD();
        this.drawMinimap();
        this.renderer.updateObjects(this.enemies, this.items, this.npcs);

        if (this.player.sanity <= 0) {
            this.log("YOU HAVE LOST YOUR MIND.");
            setTimeout(() => window.location.reload(), 3000);
        }
    }

    updateHUD() {
        document.getElementById('hp-fill').style.width = (this.player.sanity / this.player.maxSanity * 100) + '%';
        document.getElementById('mp-fill').style.width = (this.player.focus / this.player.maxFocus * 100) + '%';
    }

    drawMinimap() {
        const canvas = document.getElementById('minimap');
        const ctx = canvas.getContext('2d');
        const cellSize = canvas.width / this.dungeon.width;

        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let y = 0; y < this.dungeon.height; y++) {
            for (let x = 0; x < this.dungeon.width; x++) {
                if (this.dungeon.grid[y][x] === 1) {
                    ctx.fillStyle = '#444';
                    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }

        // Enemies
        ctx.fillStyle = '#ff0';
        this.enemies.filter(e => e.alive).forEach(e => {
            ctx.fillRect(e.x * cellSize + 2, e.y * cellSize + 2, cellSize - 4, cellSize - 4);
        });

        // Items
        ctx.fillStyle = '#0f0';
        this.items.filter(i => !i.collected).forEach(i => {
            ctx.fillRect(i.x * cellSize + 4, i.y * cellSize + 4, cellSize - 8, cellSize - 8);
        });

        // NPCs
        ctx.fillStyle = '#0ff';
        this.npcs.forEach(n => {
            ctx.fillRect(n.x * cellSize + 2, n.y * cellSize + 2, cellSize - 4, cellSize - 4);
        });

        // Player
        ctx.fillStyle = '#f00';
        ctx.beginPath();
        const px = this.player.x * cellSize + cellSize / 2;
        const py = this.player.y * cellSize + cellSize / 2;
        ctx.arc(px, py, cellSize / 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const vec = this.player.getForwardVector();
        ctx.moveTo(px, py);
        ctx.lineTo(px + vec.dx * cellSize, py + vec.dy * cellSize);
        ctx.stroke();
    }

    log(msg) {
        const logs = document.getElementById('logs');
        const div = document.createElement('div');
        div.textContent = msg;
        logs.prepend(div);
        if (logs.children.length > 5) logs.removeChild(logs.lastChild);
    }

    animate(now) {
        requestAnimationFrame((t) => this.animate(t));
        if (this.isStarted) {
            const dt = (now - this.lastTime) / 1000;
            this.lastTime = now;
            this.renderer.render(this.player, dt);
        }
    }

    advanceTime(ms) {
        this.renderer.render(this.player);
    }

    renderToText() {
        return JSON.stringify({
            player: {
                x: this.player.x,
                y: this.player.y,
                sanity: this.player.sanity
            },
            enemies: this.enemies.filter(e => e.alive).map(e => ({ x: e.x, y: e.y })),
            isStarted: this.isStarted
        });
    }
}

const game = new Game();
window.game = game;
