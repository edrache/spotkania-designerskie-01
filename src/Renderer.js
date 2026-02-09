import * as THREE from 'three';
import { CONFIG } from './config.js';
import { TILE_TYPES } from './Dungeon.js';

export class Renderer {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050505);
        this.scene.fog = new THREE.FogExp2(0x050505, 0.4);

        this.camera = new THREE.PerspectiveCamera(CONFIG.FOV, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.container.appendChild(this.renderer.domElement);

        this.setupLights();
        this.textures = this.createProceduralTextures();

        this.worldGroup = new THREE.Group();
        this.scene.add(this.worldGroup);

        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupLights() {
        const ambient = new THREE.AmbientLight(0x222222, 0.5);
        this.scene.add(ambient);

        // Player point light (flashlight/torch effect)
        this.playerLight = new THREE.PointLight(0xffaa66, 2, 8);
        this.scene.add(this.playerLight);
    }

    createProceduralTextures() {
        // Floor: Hex pattern (The Shining Carpet)
        const floorCanvas = document.createElement('canvas');
        floorCanvas.width = 256;
        floorCanvas.height = 256;
        const ctx = floorCanvas.getContext('2d');

        ctx.fillStyle = '#800000';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#c04000';
        ctx.lineWidth = 12;
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                ctx.beginPath();
                ctx.arc(i * 64 + 32, j * 64 + 32, 24, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        const floorTex = new THREE.CanvasTexture(floorCanvas);
        floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;

        // Wall: Ornate Wallpaper
        const wallCanvas = document.createElement('canvas');
        wallCanvas.width = 256;
        wallCanvas.height = 256;
        const wctx = wallCanvas.getContext('2d');
        wctx.fillStyle = '#442211';
        wctx.fillRect(0, 0, 256, 256);
        wctx.strokeStyle = '#664422';
        wctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
            wctx.beginPath();
            wctx.moveTo(0, i * 32);
            wctx.lineTo(256, i * 32);
            wctx.stroke();
        }

        const wallTex = new THREE.CanvasTexture(wallCanvas);
        wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;

        // Enemy texture (Ghostly Twins) - with white background removal
        const twinsTex = new THREE.Texture();
        const loader = new THREE.ImageLoader();
        loader.load('./assets/twins.png', (image) => {
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const tctx = canvas.getContext('2d');
            tctx.drawImage(image, 0, 0);

            // Remove white background
            const imgData = tctx.getImageData(0, 0, canvas.width, canvas.height);
            for (let i = 0; i < imgData.data.length; i += 4) {
                const r = imgData.data[i];
                const g = imgData.data[i + 1];
                const b = imgData.data[i + 2];
                if (r > 200 && g > 200 && b > 200) {
                    imgData.data[i + 3] = 0; // Alpha
                }
            }
            tctx.putImageData(imgData, 0, 0);
            twinsTex.image = canvas;
            twinsTex.needsUpdate = true;
        });

        return { floor: floorTex, wall: wallTex, twins: twinsTex };
    }

    buildWorld(dungeon, enemies = []) {
        this.worldGroup.clear();
        this.hallwayLights = [];

        const wallGeom = new THREE.BoxGeometry(CONFIG.TILE_SIZE, CONFIG.WALL_HEIGHT, CONFIG.TILE_SIZE);
        const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.wall });

        const floorGeom = new THREE.PlaneGeometry(CONFIG.TILE_SIZE, CONFIG.TILE_SIZE);
        const floorMat = new THREE.MeshStandardMaterial({ map: this.textures.floor });

        const ceilGeom = new THREE.PlaneGeometry(CONFIG.TILE_SIZE, CONFIG.TILE_SIZE);
        const ceilMat = new THREE.MeshStandardMaterial({ color: 0x333333 });

        for (let y = 0; y < dungeon.height; y++) {
            for (let x = 0; x < dungeon.width; x++) {
                const type = dungeon.grid[y][x];
                const px = x * CONFIG.TILE_SIZE;
                const pz = y * CONFIG.TILE_SIZE;

                if (type === TILE_TYPES.WALL) {
                    const wall = new THREE.Mesh(wallGeom, wallMat);
                    wall.position.set(px, CONFIG.WALL_HEIGHT / 2, pz);
                    this.worldGroup.add(wall);
                } else {
                    const floor = new THREE.Mesh(floorGeom, floorMat);
                    floor.rotation.x = -Math.PI / 2;
                    floor.position.set(px, 0, pz);
                    this.worldGroup.add(floor);

                    const ceil = new THREE.Mesh(ceilGeom, ceilMat);
                    ceil.rotation.x = Math.PI / 2;
                    ceil.position.set(px, CONFIG.WALL_HEIGHT, pz);
                    this.worldGroup.add(ceil);

                    // Add flickering lights
                    if (Math.random() > 0.85) {
                        const light = new THREE.PointLight(0xffffdd, 0.8, 4);
                        light.position.set(px, CONFIG.WALL_HEIGHT - 0.2, pz);
                        this.worldGroup.add(light);
                        this.hallwayLights.push({ light, life: Math.random() * 10 });
                    }
                }
            }
        }

        this.enemyGroup = new THREE.Group();
        this.scene.add(this.enemyGroup);
        this.updateEnemies(enemies);
    }

    updateEnemies(enemies) {
        this.enemyGroup.clear();
        const spriteMat = new THREE.SpriteMaterial({ map: this.textures.twins, transparent: true, opacity: 0.8 });

        enemies.filter(e => e.alive).forEach(enemy => {
            const sprite = new THREE.Sprite(spriteMat);
            sprite.scale.set(0.8, 0.8, 1);
            sprite.position.set(enemy.x * CONFIG.TILE_SIZE, CONFIG.WALL_HEIGHT * 0.4, enemy.y * CONFIG.TILE_SIZE);
            this.enemyGroup.add(sprite);
        });
    }

    render(player, dt) {
        // Smooth transition
        const lerpFactor = 0.15;

        const targetPosX = player.x * CONFIG.TILE_SIZE;
        const targetPosZ = player.y * CONFIG.TILE_SIZE;

        this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetPosX, lerpFactor);
        this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetPosZ, lerpFactor);
        this.camera.position.y = CONFIG.WALL_HEIGHT * 0.6;

        player.currentRotation = THREE.MathUtils.lerp(player.currentRotation, player.targetRotation, lerpFactor);
        this.camera.rotation.y = player.currentRotation;

        // Flickering lights logic
        if (this.hallwayLights) {
            this.hallwayLights.forEach(item => {
                item.life += dt;
                // Flickering effect
                if (Math.sin(item.life * 10) > 0.8) {
                    item.light.intensity = 0.1;
                } else {
                    item.light.intensity = 0.8 + Math.random() * 0.2;
                }
            });
        }

        this.playerLight.position.copy(this.camera.position);
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}
