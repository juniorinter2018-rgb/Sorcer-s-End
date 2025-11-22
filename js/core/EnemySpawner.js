// js/core/EnemySpawner.js

import { Bat } from '../entities/bat.js';
import { Ghost } from '../entities/ghost.js';
import { Vexian } from '../entities/vexian.js';
import { Errante } from '../entities/errante.js';
import { WIDTH, HEIGHT } from '../constants.js';


const WAVES_CONFIG = [
    { enemies: [{ type: 'bat', variant: 'STANDARD', count: 3 }, { type: 'bat', variant: 'SWARM', count: 2 }], duration: 20 },
    { enemies: [{ type: 'errante', count: 1 }, {type: 'bat', variant: 'SWARM', count: 4}], duration: 25 },
    { enemies: [{ type: 'ghost', variant: 'STANDARD', count: 2 }, { type: 'bat', variant: 'ERRATIC', count: 3 }], duration: 30 },
    { enemies: [{ type: 'ghost', variant: 'GELIDO', count: 2 }, { type: 'bat', variant: 'ARTILLERY', count: 2 }, {type: 'bat', variant: 'TANK', count: 1}], duration: 35 },
    { enemies: [{ type: 'errante', count: 2 }, { type: 'bat', variant: 'POISONOUS', count: 3 }], duration: 40 },
    { enemies: [{ type: 'ghost', variant: 'FASICO', count: 3 }, { type: 'bat', variant: 'SHADOW', count: 3 }], duration: 50 },
    { enemies: [{ type: 'bat', variant: 'DEFLECTOR', count: 2 }, { type: 'ghost', variant: 'EMBOSCADOR', count: 2 }, {type: 'bat', variant: 'HEALER', count: 1}], duration: 45 },
    { enemies: [{ type: 'bat', variant: 'FRAGMENTER', count: 3}, {type: 'bat', variant: 'GRAVITATIONAL', count: 2}, {type: 'errante', count: 1}], duration: 55 },
    { enemies: [{ type: 'ghost', variant: 'INSTAVEL', count: 2}, { type: 'ghost', variant: 'ASSOMBRACAO', count: 3}], duration: 50 },
    { enemies: [{ type: 'ghost', variant: 'POLTERGEIST', count: 2}, { type: 'bat', variant: 'ARTILLERY', count: 3}, {type: 'bat', variant: 'HEALER', count: 1}], duration: 55 },
    { enemies: [{ type: 'vexian', count: 1 }], duration: 999, isBossWave: true },
];

const ARCADE_ENEMY_POOL = [
    { type: 'bat', variant: 'STANDARD', cost: 1, minTime: 0 },
    { type: 'bat', variant: 'SWARM', cost: 1, minTime: 10 },
    { type: 'ghost', variant: 'STANDARD', cost: 3, minTime: 20 },
    { type: 'bat', variant: 'ERRATIC', cost: 2, minTime: 30 },
    { type: 'errante', cost: 5, minTime: 45 },
    { type: 'bat', variant: 'ARTILLERY', cost: 2, minTime: 60 },
    { type: 'bat', variant: 'TANK', cost: 2, minTime: 75 },
    { type: 'ghost', variant: 'GELIDO', cost: 4, minTime: 80 },
    { type: 'bat', variant: 'POISONOUS', cost: 3, minTime: 90 },
    { type: 'ghost', variant: 'EMBOSCADOR', cost: 5, minTime: 100 },
    { type: 'bat', variant: 'DEFLECTOR', cost: 3, minTime: 110 },
    { type: 'ghost', variant: 'FASICO', cost: 5, minTime: 120 },
    { type: 'bat', variant: 'HEALER', cost: 4, minTime: 130 },
    { type: 'ghost', variant: 'ASSOMBRACAO', cost: 4, minTime: 140 },
    { type: 'bat', variant: 'FRAGMENTER', cost: 3, minTime: 150 },
    { type: 'ghost', variant: 'POLTERGEIST', cost: 6, minTime: 160 },
    { type: 'bat', variant: 'GRAVITATIONAL', cost: 3, minTime: 170 },
    { type: 'ghost', variant: 'INSTAVEL', cost: 7, minTime: 180 },
    { type: 'bat', variant: 'SHADOW', cost: 4, minTime: 190 },
];

export class EnemySpawner {
    constructor(scene, player, arena, gameMode = 'campaign') {
        this.scene = scene;
        this.player = player;
        this.arena = arena;
        this.gameMode = gameMode;

        this.enemyClasses = {
            bat: Bat,
            ghost: Ghost,
            vexian: Vexian,
            errante: Errante,
        };

        this.waveInProgress = false;
        this.currentWaveIndex = 0;
        this.waveTimer = 0;

        this.spawnTimer = 0;
        this.spawnInterval = 2000;
        this.enemiesToSpawn = [];
        this.spawnedEnemies = [];

        this.arcadeTime = 0;

        // --- SISTEMA DO ERRANTE AMBIENTAL ---
        this.erranteTimer = 0;
        this.erranteIntervals = [30, 50, 120, 180, 240, 300, 360]; // Segundos
        this.nextErranteTime = 0;
        this.lastErranteTimeIndex = -1;
        this.erranteSide = 'left'; 
        this.isErranteSystemActive = false;
    }

    startNextWave() {
        if (this.gameMode === 'arcade') {
            this.waveInProgress = true;
            this.spawnTimer = 3000;
            return true;
        }

        if (this.waveInProgress) return true;

        if (this.currentWaveIndex >= WAVES_CONFIG.length) {
            return false;
        }

        this.waveInProgress = true;
        const waveConfig = WAVES_CONFIG[this.currentWaveIndex];
        const audioManager = this.scene.game.audioManager;

        if (waveConfig.isBossWave) {
            audioManager.playMusic('audio/musica_chefe.wav', 0.1);
            // Pausa o sistema de Errante no boss
            this.isErranteSystemActive = false;
        } else {
            if (audioManager.currentTrack !== 'audio/batalha_loop.wav') {
                audioManager.playMusic('audio/batalha_loop.wav', 0.1, 'audio/batalha_intro.wav');
            }
        }

        this.waveTimer = waveConfig.duration * 1000;
        this.enemiesToSpawn = [];
        if (waveConfig.enemies) {
            waveConfig.enemies.forEach(group => {
                for (let i = 0; i < group.count; i++) {
                    this.enemiesToSpawn.push({ type: group.type, variant: group.variant, elite: group.elite || false });
                }
            });
            this.enemiesToSpawn.sort(() => Math.random() - 0.5);
        }
        this.currentWaveIndex++;
        return true;
    }

    update(deltaTime) {
        this.spawnedEnemies = this.spawnedEnemies.filter(e => !e.markedForDeletion);

        if (this.gameMode === 'arcade') {
            this.updateArcadeSpawning(deltaTime);
        } else {
            this.updateCampaignSpawning(deltaTime);
        }

        // --- ATUALIZAÇÃO DO ERRANTE AMBIENTAL ---
        // Só roda se estiver na onda 2 ou superior (currentWaveIndex >= 2 pois começa em 1), e NÃO tiver boss
        if (this.currentWaveIndex >= 2 && !this.scene.vexian && this.gameMode === 'campaign') {
            
            if (!this.isErranteSystemActive) {
                this.isErranteSystemActive = true;
                this.scheduleNextErrante();
            }

            this.erranteTimer -= deltaTime;

            if (this.erranteTimer <= 0) {
                this.spawnAmbientErrante();
                this.scheduleNextErrante();
            }
        } else {
            this.isErranteSystemActive = false;
        }
    }

    scheduleNextErrante() {
        let newIndex;
        // Sorteia um índice diferente do último para não repetir o tempo
        do {
            newIndex = Math.floor(Math.random() * this.erranteIntervals.length);
        } while (newIndex === this.lastErranteTimeIndex && this.erranteIntervals.length > 1);

        this.lastErranteTimeIndex = newIndex;
        this.nextErranteTime = this.erranteIntervals[newIndex];
        
        // Converte para segundos no timer
        this.erranteTimer = this.nextErranteTime; 
        console.log(`Próximo Errante em ${this.nextErranteTime}s (Lado: ${this.erranteSide})`);
    }

    spawnAmbientErrante() {
        let x, direction;

        if (this.erranteSide === 'left') {
            x = -100; 
            direction = 1; 
            this.erranteSide = 'right'; 
        } else {
            x = this.arena.w + 100; 
            direction = -1; 
            this.erranteSide = 'left'; 
        }

        const groundPlatform = this.scene.terrain.find(t => t.type === 'ground');
        const groundY = groundPlatform ? groundPlatform.y - 70 : 550; 

        const errante = new Errante(x, groundY, direction);
        errante.isAmbient = true; 
        errante.scene = this.scene;
        
        this.scene.addEntity(errante);
        // Não adicionamos ao this.spawnedEnemies para não contar na onda
    }

    updateArcadeSpawning(deltaTime) {
        if (!this.waveInProgress) return;
        this.arcadeTime += deltaTime;
        this.spawnTimer -= deltaTime * 1000;

        const maxEnemies = 5 + Math.floor(this.arcadeTime / 15);
        const spawnInterval = Math.max(800, 3500 - Math.floor(this.arcadeTime / 10) * 120);

        if (this.spawnTimer <= 0 && this.spawnedEnemies.length < maxEnemies) {
            this.spawnArcadeGroup();
            this.spawnTimer = spawnInterval + Math.random() * 500 - 250;
        }
    }

    updateCampaignSpawning(deltaTime) {
        if (!this.waveInProgress) return;
        this.waveTimer -= deltaTime * 1000;
        this.spawnTimer -= deltaTime * 1000;

        if (this.spawnTimer <= 0 && this.enemiesToSpawn.length > 0) {
            this.spawnNextEnemy();
            this.spawnTimer = this.spawnInterval * (0.8 + Math.random() * 0.4);
        }

        // Filtra inimigos que contam para a onda (exclui Errante ambiental)
        const waveEnemiesAlive = this.spawnedEnemies.filter(e => !(e instanceof Errante && e.isAmbient)).length;

        if ((this.waveTimer <= 0 || this.enemiesToSpawn.length === 0) && waveEnemiesAlive === 0 && !WAVES_CONFIG[this.currentWaveIndex -1]?.isBossWave) {
            this.endWave();
        }
    }

    spawnNextEnemy() {
        const enemyData = this.enemiesToSpawn.shift();
        if (!enemyData) return;
        this.spawnEnemyByType(enemyData.type, 1, enemyData.elite, enemyData.variant);
    }

    spawnArcadeGroup() {
        const pointBudget = 3 + Math.floor(this.arcadeTime / 10);
        const availableEnemies = ARCADE_ENEMY_POOL.filter(e => this.arcadeTime >= e.minTime);

        if (availableEnemies.length === 0) return;

        let remainingPoints = pointBudget;
        let spawnedCount = 0;
        const maxSpawnPerTick = 3;

        while (remainingPoints > 0 && spawnedCount < maxSpawnPerTick) {
            const affordableEnemies = availableEnemies.filter(e => e.cost <= remainingPoints);
            if (affordableEnemies.length === 0) break;

            const enemyToSpawnData = affordableEnemies[Math.floor(Math.random() * affordableEnemies.length)];
            this.spawnEnemyByType(enemyToSpawnData.type, 1, false, enemyToSpawnData.variant);
            remainingPoints -= enemyToSpawnData.cost;
            spawnedCount++;
        }
    }

    spawnEnemyByType(type, count, isElite = false, variant = null) {
        const EnemyClass = this.enemyClasses[type];
        if (!EnemyClass) return;

        for (let i = 0; i < count; i++) {
            const groundPlatform = this.scene.terrain.find(t => t.type === 'ground');
            if (!groundPlatform) return;

            let enemy;
            const margin = 100;
            const side = Math.random() < 0.5 ? 'left' : 'right';
            const spawnX = side === 'left' ? -margin : WIDTH + margin;

            switch (type) {
                case 'bat':
                    const spawnYBat = Math.random() * (HEIGHT * 0.6);
                    enemy = new EnemyClass(spawnX, spawnYBat, variant || 'STANDARD');
                    break;
                case 'errante':
                    const enemyHeightErrante = 70;
                    const spawnYErrante = groundPlatform.y - enemyHeightErrante;
                    enemy = new EnemyClass(spawnX, spawnYErrante);
                    // Se for spawnado aqui (pela onda), não é ambiente e tem entry point normal
                    enemy.entryPoint = { x: side === 'left' ? 150 : WIDTH - 150, y: spawnYErrante };
                    break;
                case 'ghost':
                     const enemyHeightDefault = 50;
                     const spawnYDefault = groundPlatform.y - enemyHeightDefault;
                     const spawnXDefault = groundPlatform.x + Math.random() * (groundPlatform.w - 60);
                     enemy = new EnemyClass(spawnXDefault, spawnYDefault, variant || 'STANDARD');
                     break;
                case 'vexian':
                     const vexHeight = 110;
                     const vexY = groundPlatform.y - vexHeight;
                     const vexX = groundPlatform.x + Math.random() * (groundPlatform.w - 60);
                     enemy = new EnemyClass(vexX, vexY);
                     break;
            }

            if (enemy) {
                enemy.scene = this.scene;
                if (isElite && typeof enemy.applyFrenzy === 'function') {
                    enemy.applyFrenzy();
                }
                this.scene.addEntity(enemy);
                this.spawnedEnemies.push(enemy); // Adiciona à lista de inimigos da onda
            }
        }
    }

    endWave() {
        if (this.gameMode === 'arcade') return;
        this.waveInProgress = false;
        this.scene.onWaveEnd();
    }

    reset() {
        this.waveInProgress = false;
        this.currentWaveIndex = 0;
        this.enemiesToSpawn = [];
        this.spawnedEnemies = [];
        this.arcadeTime = 0;
        this.isErranteSystemActive = false;
    }
}