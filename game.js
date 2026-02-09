// Bird.io - Game Logic
// Using Emojis for birds

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const startMenu = document.getElementById('start-menu');
const deathScreen = document.getElementById('death-screen');
const gameInfo = document.getElementById('game-info');
const finalScoreEl = document.getElementById('final-score');
const playerNameInput = document.getElementById('player-name');

// Config
const CONFIG = {
    WORLD_WIDTH: 3000,
    WORLD_HEIGHT: 3000,
    INITIAL_FOOD_COUNT: 200,
    INITIAL_NPC_COUNT: 40,
    MIN_SIZE: 20,
    MAX_SIZE: 200,
    BIRD_EMOJIS: ['🐦', '🐧', '🕊️', '🦅', '🦆', '🦢', '🦉', '🐣', '🐤', '🐥', '🦜', '🦩', '🦚', '🦃'],
    FOOD_EMOJIS: ['🪱', '🐛', '🐜', '🦗', '🍓', '🍒', '🍇', '🫐', '🥨', '🥜', '🌽'],
    FRICTION: 0.95,
    SPEED_MULTIPLIER: 4,
    PARTICLE_COUNT: 10,
};

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 10;
        this.vy = (Math.random() - 0.5) * 10;
        this.life = 1.0;
        this.color = color;
        this.size = Math.random() * 5 + 2;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.95;
        this.vy *= 0.95;
        this.life -= 0.02;
    }

    draw(ctx, camera) {
        if (this.life <= 0) return;
        const screenX = (this.x - camera.x) * camera.zoom + canvas.width / 2;
        const screenY = (this.y - camera.y) * camera.zoom + canvas.height / 2;
        ctx.fillStyle = `rgba(255, 255, 255, ${this.life})`;
        ctx.beginPath();
        ctx.arc(screenX, screenY, this.size * camera.zoom, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Game State
let gameState = {
    mode: 'menu', // 'menu', 'playing', 'death'
    score: 0,
    player: null,
    entities: [],
    food: [],
    particles: [],
    camera: { x: 0, y: 0, zoom: 1 },
    time: 0,
    rank: 1
};

// Classes
class Entity {
    constructor(x, y, size, emoji, name = "") {
        this.x = x;
        this.y = y;
        this.size = size;
        this.emoji = emoji;
        this.name = name;
        this.velocityX = 0;
        this.velocityY = 0;
        this.targetX = x;
        this.targetY = y;
    }

    draw(ctx, camera) {
        const screenX = (this.x - camera.x) * camera.zoom + canvas.width / 2;
        const screenY = (this.y - camera.y) * camera.zoom + canvas.height / 2;
        const radius = this.size * camera.zoom;

        ctx.save();
        ctx.translate(screenX, screenY);

        // Tilt based on velocity
        const angle = Math.atan2(this.velocityY, this.velocityX);
        ctx.rotate(angle + (this.velocityX < 0 ? Math.PI : 0));

        // Bobbing animation
        const bob = Math.sin(Date.now() * 0.01) * (radius * 0.1);

        // Draw shadow/glow
        ctx.shadowBlur = 15 * camera.zoom;
        ctx.shadowColor = 'rgba(0,0,0,0.4)';

        ctx.font = `${radius * 2}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, 0, bob);

        ctx.restore();

        // Draw Name
        if (this.name) {
            ctx.font = `bold ${Math.max(12, radius * 0.4)}px Outfit`;
            ctx.fillStyle = 'white';
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.textAlign = 'center';
            ctx.strokeText(this.name, screenX, screenY - radius - 10);
            ctx.fillText(this.name, screenX, screenY - radius - 10);
        }
    }

    update() {
        // Basic physics or AI
    }
}

class Player extends Entity {
    constructor(x, y, size, name) {
        super(x, y, size, '🦅', name);
    }

    update(mouseX, mouseY) {
        // Move towards mouse
        const dx = (mouseX - canvas.width / 2) / gameState.camera.zoom;
        const dy = (mouseY - canvas.height / 2) / gameState.camera.zoom;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 5) {
            // Speed decreases as size increases
            const speed = CONFIG.SPEED_MULTIPLIER * (60 / (this.size + 20));
            this.velocityX = (dx / distance) * speed;
            this.velocityY = (dy / distance) * speed;
        } else {
            this.velocityX *= 0.8;
            this.velocityY *= 0.8;
        }

        this.x += this.velocityX;
        this.y += this.velocityY;

        // Boundaries
        this.x = Math.max(0, Math.min(CONFIG.WORLD_WIDTH, this.x));
        this.y = Math.max(0, Math.min(CONFIG.WORLD_HEIGHT, this.y));
    }
}

class NPC extends Entity {
    constructor(x, y, size, emoji, name) {
        super(x, y, size, emoji, name);
        this.angle = Math.random() * Math.PI * 2;
        this.speed = Math.random() * 2 + 1;
        this.targetChangeTime = 0;
    }

    update() {
        // Simple wandering behavior
        if (Date.now() > this.targetChangeTime) {
            const searchRadius = 200;
            // Try to find food or smaller birds, or just wander
            this.angle += (Math.random() - 0.5) * Math.PI;
            this.targetChangeTime = Date.now() + Math.random() * 2000 + 1000;
        }

        const currentSpeed = this.speed * (60 / (this.size + 20));
        this.x += Math.cos(this.angle) * currentSpeed;
        this.y += Math.sin(this.angle) * currentSpeed;

        // Bounce off walls
        if (this.x < 0 || this.x > CONFIG.WORLD_WIDTH) {
            this.angle = Math.PI - this.angle;
            this.x = Math.max(0, Math.min(CONFIG.WORLD_WIDTH, this.x));
        }
        if (this.y < 0 || this.y > CONFIG.WORLD_HEIGHT) {
            this.angle = -this.angle;
            this.y = Math.max(0, Math.min(CONFIG.WORLD_HEIGHT, this.y));
        }
    }
}

class Food {
    constructor(x, y, size, emoji) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.emoji = emoji;
    }

    draw(ctx, camera) {
        const screenX = (this.x - camera.x) * camera.zoom + canvas.width / 2;
        const screenY = (this.y - camera.y) * camera.zoom + canvas.height / 2;
        const radius = this.size * camera.zoom;

        ctx.font = `${radius * 2}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, screenX, screenY);
    }
}

// Utilities
function spawnFood() {
    const x = Math.random() * CONFIG.WORLD_WIDTH;
    const y = Math.random() * CONFIG.WORLD_HEIGHT;
    const size = Math.random() * 5 + 5;
    const emoji = CONFIG.FOOD_EMOJIS[Math.floor(Math.random() * CONFIG.FOOD_EMOJIS.length)];
    return new Food(x, y, size, emoji);
}

function spawnNPC() {
    const x = Math.random() * CONFIG.WORLD_WIDTH;
    const y = Math.random() * CONFIG.WORLD_HEIGHT;
    const size = Math.random() * 50 + CONFIG.MIN_SIZE;
    const emoji = CONFIG.BIRD_EMOJIS[Math.floor(Math.random() * CONFIG.BIRD_EMOJIS.length)];
    const names = ["Sparrow", "Robin", "Eagle", "Hawk", "Falcon", "Owl", "Crow", "Dove", "Swan"];
    const name = names[Math.floor(Math.random() * names.length)];
    return new NPC(x, y, size, emoji, name);
}

// Input
let mouseX = 0;
let mouseY = 0;
canvas.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// Fullscreen
window.addEventListener('keydown', (e) => {
    if (e.key === 'f') {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    }
});

// Resizing
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Init
function init() {
    gameState.score = 0;
    gameState.entities = [];
    gameState.food = [];

    // Initial food
    for (let i = 0; i < CONFIG.INITIAL_FOOD_COUNT; i++) {
        gameState.food.push(spawnFood());
    }

    // Initial NPCs
    for (let i = 0; i < CONFIG.INITIAL_NPC_COUNT; i++) {
        gameState.entities.push(spawnNPC());
    }
}

function startGame() {
    const name = playerNameInput.value || "Ptasiek";
    init();
    gameState.player = new Player(CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2, CONFIG.MIN_SIZE, name);
    gameState.mode = 'playing';
    startMenu.classList.add('hidden');
    deathScreen.classList.add('hidden');
    gameInfo.classList.remove('hidden');
    gameLoop();
}

function handleDeath() {
    gameState.mode = 'death';
    finalScoreEl.innerText = Math.floor(gameState.score);
    deathScreen.classList.remove('hidden');
    gameInfo.classList.add('hidden');
}

// Core Loop
function update(dt) {
    if (gameState.mode !== 'playing') return;

    gameState.player.update(mouseX, mouseY);

    // Update Camera
    gameState.camera.x += (gameState.player.x - gameState.camera.x) * 0.1;
    gameState.camera.y += (gameState.player.y - gameState.camera.y) * 0.1;

    // Zoom out as you grow
    const targetZoom = Math.max(0.2, 1 / (1 + (gameState.player.size - CONFIG.MIN_SIZE) / 500));
    gameState.camera.zoom += (targetZoom - gameState.camera.zoom) * 0.05;

    // Particles update
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
        gameState.particles[i].update();
        if (gameState.particles[i].life <= 0) {
            gameState.particles.splice(i, 1);
        }
    }

    // Food collision
    for (let i = gameState.food.length - 1; i >= 0; i--) {
        const f = gameState.food[i];
        const dx = gameState.player.x - f.x;
        const dy = gameState.player.y - f.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < gameState.player.size) {
            gameState.player.size += 0.5;
            gameState.score += 5;

            // Pop effect
            for (let p = 0; p < 5; p++) gameState.particles.push(new Particle(f.x, f.y, 'white'));

            gameState.food.splice(i, 1);
            gameState.food.push(spawnFood());
        }
    }

    // NPC collision and logic
    for (let i = gameState.entities.length - 1; i >= 0; i--) {
        const npc = gameState.entities[i];
        npc.update();

        // Player eating NPC or vice versa
        const dx = gameState.player.x - npc.x;
        const dy = gameState.player.y - npc.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < Math.abs(gameState.player.size - npc.size) * 0.8 + Math.min(gameState.player.size, npc.size)) {
            if (gameState.player.size > npc.size * 1.1) {
                // Player eats NPC
                gameState.player.size += npc.size * 0.3;
                gameState.score += Math.floor(npc.size);
                for (let p = 0; p < 15; p++) gameState.particles.push(new Particle(npc.x, npc.y, 'white'));
                gameState.entities.splice(i, 1);
                gameState.entities.push(spawnNPC());
            } else if (npc.size > gameState.player.size * 1.1) {
                // NPC eats Player
                handleDeath();
            }
        }

        // NPCs eating each other
        for (let j = gameState.entities.length - 1; j >= 0; j--) {
            if (i === j) continue;
            const other = gameState.entities[j];
            const dX = npc.x - other.x;
            const dY = npc.y - other.y;
            const distance = Math.sqrt(dX * dX + dY * dY);

            if (distance < Math.max(npc.size, other.size)) {
                if (npc.size > other.size * 1.1) {
                    npc.size += other.size * 0.2;
                    gameState.entities.splice(j, 1);
                    gameState.entities.push(spawnNPC());
                }
            }
        }

        // NPCs eating food
        for (let k = gameState.food.length - 1; k >= 0; k--) {
            const f = gameState.food[k];
            const dfX = npc.x - f.x;
            const dfY = npc.y - f.y;
            const distF = Math.sqrt(dfX * dfX + dfY * dfY);
            if (distF < npc.size) {
                npc.size += 0.5;
                gameState.food.splice(k, 1);
                gameState.food.push(spawnFood());
            }
        }
    }

    // Ranking Logic
    const all = [...gameState.entities, gameState.player].sort((a, b) => b.size - a.size);
    gameState.rank = all.indexOf(gameState.player) + 1;

    scoreEl.innerText = Math.floor(gameState.score);
    document.getElementById('rank').innerText = `#${gameState.rank}`;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Grid
    const gridSize = 100 * gameState.camera.zoom;
    const offsetX = (-gameState.camera.x * gameState.camera.zoom + canvas.width / 2) % gridSize;
    const offsetY = (-gameState.camera.y * gameState.camera.zoom + canvas.height / 2) % gridSize;

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;

    for (let x = offsetX; x < canvas.width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
    }
    for (let y = offsetY; y < canvas.height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();

    // Draw World Bounds
    const left = (0 - gameState.camera.x) * gameState.camera.zoom + canvas.width / 2;
    const top = (0 - gameState.camera.y) * gameState.camera.zoom + canvas.height / 2;
    const right = (CONFIG.WORLD_WIDTH - gameState.camera.x) * gameState.camera.zoom + canvas.width / 2;
    const bottom = (CONFIG.WORLD_HEIGHT - gameState.camera.y) * gameState.camera.zoom + canvas.height / 2;

    ctx.strokeStyle = 'rgba(255, 71, 87, 0.3)';
    ctx.lineWidth = 5 * gameState.camera.zoom;
    ctx.strokeRect(left, top, right - left, bottom - top);

    // Draw Food
    gameState.food.forEach(f => f.draw(ctx, gameState.camera));

    // Draw Entities (sorted by size)
    const allEntities = [...gameState.entities];
    if (gameState.player) allEntities.push(gameState.player);
    allEntities.sort((a, b) => a.size - b.size);

    allEntities.forEach(e => e.draw(ctx, gameState.camera));

    // Draw Particles
    gameState.particles.forEach(p => p.draw(ctx, gameState.camera));
}

let lastTime = 0;
function gameLoop(timestamp = 0) {
    if (gameState.mode !== 'playing') return;

    const dt = timestamp - lastTime;
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

// Integration Points for Skill
window.advanceTime = (ms) => {
    const steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (let i = 0; i < steps; i++) {
        update(1000 / 60);
    }
    draw();
};

window.render_game_to_text = () => {
    const payload = {
        mode: gameState.mode,
        score: gameState.score,
        player: gameState.player ? {
            x: Math.round(gameState.player.x),
            y: Math.round(gameState.player.y),
            size: Math.round(gameState.player.size)
        } : null,
        entitiesCount: gameState.entities.length,
        foodCount: gameState.food.length,
        worldBounds: { w: CONFIG.WORLD_WIDTH, h: CONFIG.WORLD_HEIGHT }
    };
    return JSON.stringify(payload);
};

// Event Listeners
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Inicjalizacja menu
draw(); // Draw empty grid
