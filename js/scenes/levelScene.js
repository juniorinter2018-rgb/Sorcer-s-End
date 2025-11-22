import { BaseScene } from './baseScene.js';
import { GameState, GameMode, WIDTH, HEIGHT, EntityType, AnimationState, PlayerClassType } from '../constants.js';
import { Player } from '../entities/player.js';
import { Bat } from '../entities/bat.js';
import { Vexian } from '../entities/vexian.js';
import levelData from '../levels/floresta_camadas.js';
import { AnimatedMenuScene } from './AnimatedMenuScene.js';
import { EnemySpawner } from '../core/EnemySpawner.js';
import { FloatingNumber } from '../entities/floatingNumber.js';
import { Essence } from '../entities/Essence.js';
import { Quadtree, Rectangle } from '../core/quadtree.js';
import { Shockwave } from '../entities/Shockwave.js';
import { MagicBookDrop } from '../entities/MagicBookDrop.js';
import { MAGICS_DB } from '../config/magics.js';
import { Ghost } from '../entities/ghost.js';
import { DIALOGUES } from '../config/dialogues.js';
import { ConsumableDrop } from '../entities/items/ConsumableDrop.js';
import { Errante } from '../entities/errante.js';
import { VexianProjectile, VexianProjectileType } from '../entities/effects/VexianProjectile.js';
import { SpectralBatProjectile } from '../entities/SpectralBatProjectile.js';

import { EndScene } from './EndScene.js';
import { GreyFuryBlade } from '../entities/effects/GreyFuryBlade.js';


export class LevelScene extends BaseScene {
    constructor(game, selectedCharacter, gameMode = 'campaign') {
        super(game);
        this.game = game;
        this.state = GameState.PLAYING;
        this.selectedCharacter = selectedCharacter;
        this.gameMode = gameMode;

        this.sceneState = (this.gameMode === 'campaign') ? 'CINEMATIC' : 'PLAYING';
        this.cinematicStep = (this.gameMode === 'campaign') ? 'DIALOGUE_START' : 'START_GAME';
        this.cinematicTimer = 1000;
        this.vexian = null;

        this.dialogue = DIALOGUES[selectedCharacter.id] || [];
        this.currentDialogueLine = 0;
        this.dialogueUI = {
            overlay: document.getElementById('dialogue-overlay'),
            speaker: document.getElementById('dialogue-speaker'),
            text: document.getElementById('dialogue-text')
        };
        
        this.glacialEraOverlay = document.getElementById('glacial-era-overlay');

        this.typewriterInterval = null;
        this.isTyping = false;

        this.isFlashing = false;
        this.flashDuration = 150;
        this.flashTimer = 0;
        this.flashColor = '#ffffff';

        this.shakeTimer = 0;
        this.shakeIntensity = 0;

        this.zoomTimer = 0;
        this.zoomDuration = 0;
        this.zoomTargetScale = 1;
        this.currentScale = 1;
        this.startScale = 1;
        
        this.zoomFocusWorld = null;

        this.arcadeScore = 0;

        this.player = null;
        this.entities = [];
        this.terrain = [];
        this.levelWidth = 0;
        this.camera = { x: 0, y: 0 };
        this.backgrounds = [];
        this.decorations = [];
        this.assetImages = {};
        this.arena = { x: 0, y: 0, w: WIDTH, h: HEIGHT };
        this.enemySpawner = null;
        this.qtree = new Quadtree(new Rectangle(0, 0, 2000, 2000), 4);

        this.batSpawnIntervals = [4000, 8000, 12000, 18000];
        this.batSpawnTier = 0;
        this.playerOnPlatformTimer = this.batSpawnIntervals[0];
        
        this.erranteStallTimer = 8000;

        this.restartHandler = () => this.restartGame();
        this.menuHandler = () => this.goToMenu();
        this.resumeHandler = () => this.resumeGame();
        this.handleDialogueClick = this.handleDialogueClick.bind(this);
        
        this.handleVortex = this.handleVortex.bind(this);
        this.handleExplosion = this.handleExplosion.bind(this);
        this.handleGlacialEraStart = this.handleGlacialEraStart.bind(this);
        this.handleGlacialEraTick = this.handleGlacialEraTick.bind(this);
        this.handleGlacialEraEnd = this.handleGlacialEraEnd.bind(this);

        this.isPlatformInstabilityActive = false;
        this.instabilityEventTimer = 0;
        this.currentInstabilityEvent = null;
        this.rareEventCooldownTimer = 0;
        this.obliteratedQuadrants = new Set();
        this.temporalFractureQuadrants = new Set();

        this.INSTABILITY_INTERVAL_MIN = 4000;
        this.INSTABILITY_INTERVAL_MAX = 7000;
        this.RARE_EVENT_COOLDOWN = 15000;

        this.INSTABILITY_FADE_OUT_DURATION = 600;
        this.INSTABILITY_FADE_IN_DURATION = 400;

        this.disappearanceTimes = [
            { time: 4000, weight: 5 },
            { time: 7000, weight: 4 },
            { time: 14000, weight: 2 },
            { time: 23000, weight: 1 }
        ];
        this.longDisappearanceTimes = [30000, 47000];

        this.instabilityEvents = [
            { name: "DoubleDynamic", weight: 4, execute: this.triggerDoubleDynamic.bind(this) },
            { name: "DominoEffect", weight: 3, execute: this.triggerDominoEffect.bind(this) },
            { name: "CentralSurprise", weight: 2, execute: this.triggerCentralSurprise.bind(this) },
            { name: "Sweep", weight: 3, execute: this.triggerSweep.bind(this) },
            { name: "Isolation", weight: 2, execute: this.triggerIsolation.bind(this) },
            { name: "AlmostAll", weight: 1, execute: this.triggerAlmostAll.bind(this) }
        ];

        this.rareInstabilityEvents = [
            { name: "ObliterateQuadrant", chance: 0.01, execute: this.triggerObliterateQuadrant.bind(this), isRare: true },
            { name: "TemporalFracture", chance: 0.015, execute: this.triggerTemporalFracture.bind(this), isRare: true },
            { name: "ProlongedDarkness", chance: 0.04, execute: this.triggerProlongedDarkness.bind(this), isRare: true }
        ];


        this.isFadingOut = false;
        this.fadeOutTimer = 0;
        this.fadeOutDuration = 2000;
        this.fadeOutOverlay = null;

    }

     getSafeQuadrants() {
         if (!this.terrain) return [];
         return this.terrain.flatMap(p => p.quadrants)
             .filter(q => q && (q.instabilityState === 'VISIBLE' || q.instabilityState === 'FADING_IN'));
     }

    startPlatformInstability() {
        if (this.isPlatformInstabilityActive) return;
        this.isPlatformInstabilityActive = true;
        this.game.canvas.classList.add('screen-distort');
        this.instabilityEventTimer = 2000;
        this.rareEventCooldownTimer = 0;
        this.obliteratedQuadrants.clear();
        this.temporalFractureQuadrants.clear();

        this.terrain.forEach(p => p.quadrants?.forEach(q => {
             if (q.type !== 'ground') {
                q.instabilityState = 'VISIBLE';
                q.isSolid = true;
                q.opacity = 1;
                q.instabilityTimer = Infinity;
                q.targetOpacity = 1;
                q.fadeDuration = 0;
                q.disappearDuration = 0;
                q.isRareAffected = false;
            }
        }));
    }

    stopPlatformInstability() {
        if (!this.isPlatformInstabilityActive) return;
        this.isPlatformInstabilityActive = false;
        this.game.canvas.classList.remove('screen-distort');
        this.currentInstabilityEvent = null;

        this.terrain.forEach(p => p.quadrants?.forEach(q => {
             if (q.type !== 'ground') {
                if (!this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id)) {
                    q.instabilityState = 'FADING_IN';
                    q.instabilityTimer = this.INSTABILITY_FADE_IN_DURATION * q.opacity;
                    q.targetOpacity = 1;
                    q.fadeDuration = this.INSTABILITY_FADE_IN_DURATION;
                    q.disappearDuration = 0;
                    q.isRareAffected = false;
                    q.isSolid = true;
                } else if (this.temporalFractureQuadrants.has(q.id)) {
                     q.instabilityState = 'HOLE';
                     q.isSolid = false;
                     q.opacity = 0;
                     q.instabilityTimer = Infinity;
                }
             }
        }));

        if (this.vexian && this.vexian.currentState === AnimationState.DEATH && this.temporalFractureQuadrants.size > 0) {
             this.temporalFractureQuadrants.forEach(qid => {
                 this.terrain.forEach(p => p.quadrants?.forEach(q => {
                      if (q.id === qid) {
                         q.instabilityState = 'FADING_IN';
                         q.isSolid = true;
                         q.instabilityTimer = this.INSTABILITY_FADE_IN_DURATION;
                         q.fadeDuration = this.INSTABILITY_FADE_IN_DURATION;
                         q.targetOpacity = 1;
                         q.isRareAffected = false;
                      }
                 }));
             });
        }
         this.temporalFractureQuadrants.clear();
    }


    enter() {
        document.getElementById('game-canvas').style.display = 'block';
        this.game.uiManager.showGameHUD();
        this.state = GameState.PLAYING;
        this.loadLevel(levelData);

        this.player = new Player(levelData.playerStart.x, levelData.playerStart.y, this, this.selectedCharacter);
        this.entities.push(this.player);

        this.arena.x = this.camera.x;
        this.arena.w = WIDTH;


        if (this.gameMode !== 'boss_rush') {
            this.enemySpawner = new EnemySpawner(this, this.player, this.arena, this.gameMode);
        }

        if (this.gameMode === 'arcade') {
            this.startArcadeMode();
        } else if (this.gameMode === 'boss_rush') {
            this.startBossRushMode();
        } else {
            this.startCampaignMode();
        }

        document.getElementById('resume-game-btn').addEventListener('click', this.resumeHandler);
        document.getElementById('pause-restart-btn').addEventListener('click', this.restartHandler);
        document.getElementById('pause-main-menu-btn').addEventListener('click', this.menuHandler);
        document.getElementById('game-over-restart-btn').addEventListener('click', this.restartHandler);
        document.getElementById('game-over-main-menu-btn').addEventListener('click', this.menuHandler);
        
        this.game.events.on('specialAttack:vortex', this.handleVortex);
        this.game.events.on('specialAttack:explosion', this.handleExplosion);
        this.game.events.on('glacialEra:start', this.handleGlacialEraStart);
        this.game.events.on('glacialEra:tick', this.handleGlacialEraTick);
        this.game.events.on('glacialEra:end', this.handleGlacialEraEnd);


        this.fadeOutOverlay = document.createElement('div');
        this.fadeOutOverlay.id = 'level-fade-out-overlay';
        this.fadeOutOverlay.style.position = 'absolute';
        this.fadeOutOverlay.style.top = '0';
        this.fadeOutOverlay.style.left = '0';
        this.fadeOutOverlay.style.width = '100%';
        this.fadeOutOverlay.style.height = '100%';
        this.fadeOutOverlay.style.backgroundColor = 'black';
        this.fadeOutOverlay.style.opacity = '0';
        this.fadeOutOverlay.style.pointerEvents = 'none';
        this.fadeOutOverlay.style.zIndex = '500';
        this.fadeOutOverlay.style.transition = `opacity ${this.fadeOutDuration / 1000}s ease-in`;
        document.body.appendChild(this.fadeOutOverlay);
        this.isFadingOut = false;
    }

    startBossRushMode() {
        this.game.uiManager.hideArcadeScore();
        this.sceneState = 'PLAYING';
        this.vexian = new Vexian(1000, 560);
        this.vexian.scene = this;
        this.entities.push(this.vexian);

        this.stopPlatformInstability();
        this.game.audioManager.playMusic('audio/musica_chefe.wav', 0.1);
    }

    startCampaignMode() {
        this.game.uiManager.hideArcadeScore();
        this.game.audioManager.playMusic('audio/narrativa.wav', 0.1);
        this.sceneState = 'CINEMATIC';
        this.cinematicStep = 'DIALOGUE_START';
        this.vexian = new Vexian(1000, 560);
        this.vexian.scene = this;
        this.entities.push(this.vexian);
        this.stopPlatformInstability();
        this.dialogueUI.overlay.addEventListener('click', this.handleDialogueClick);
        this.currentDialogueLine = 0;
        this.isTyping = false;
        if (this.typewriterInterval) clearInterval(this.typewriterInterval);
    }


    startArcadeMode() {
        this.game.uiManager.showArcadeScore();
        this.game.uiManager.updateArcadeScore(0);
        this.sceneState = 'PLAYING';
        if (this.enemySpawner) this.enemySpawner.startNextWave();
        this.game.audioManager.playMusic('audio/batalha_loop.wav', 0.1, 'audio/batalha_intro.wav');
    }

    exit() {
        this.game.audioManager.stopMusic();
        this.game.events.listeners = {};
        const resumeBtn = document.getElementById('resume-game-btn');
        if (resumeBtn) resumeBtn.removeEventListener('click', this.resumeHandler);
        const pauseRestartBtn = document.getElementById('pause-restart-btn');
        if (pauseRestartBtn) pauseRestartBtn.removeEventListener('click', this.restartHandler);
        const pauseMainMenuBtn = document.getElementById('pause-main-menu-btn');
        if (pauseMainMenuBtn) pauseMainMenuBtn.removeEventListener('click', this.menuHandler);
        const gameOverRestartBtn = document.getElementById('game-over-restart-btn');
        if (gameOverRestartBtn) gameOverRestartBtn.removeEventListener('click', this.restartHandler);
        const gameOverMainMenuBtn = document.getElementById('game-over-main-menu-btn');
        if (gameOverMainMenuBtn) gameOverMainMenuBtn.removeEventListener('click', this.menuHandler);


        if (this.gameMode === 'campaign' && this.dialogueUI.overlay) {
             this.dialogueUI.overlay.removeEventListener('click', this.handleDialogueClick);
        }


        this.game.uiManager.hideGameHUD();
        this.game.uiManager.hideArcadeScore();
        this.game.uiManager.hideAllOverlays();
        this.game.enemyTimeScale = 1.0;
        this.stopPlatformInstability();


        if (this.fadeOutOverlay && this.fadeOutOverlay.parentNode) {
            document.body.removeChild(this.fadeOutOverlay);
            this.fadeOutOverlay = null;
        }

    }


    addEntity(entity) { this.entities.push(entity); }
    addEntities(entityArray) { if (entityArray?.length > 0) this.entities.push(...entityArray); }

    loadLevel(levelData) {
        this.levelWidth = levelData.width;
        this.terrain = levelData.terrain().map(p => {
             const quadrants = p.quadrants.map(q => ({
                ...q,
                type: p.type,
                platformId: p.id,
                image: p.image,
                isSolid: true,
                instabilityState: 'VISIBLE',
                instabilityTimer: Infinity,
                opacity: 1,
                targetOpacity: 1,
                fadeDuration: 0,
                disappearDuration: 0,
                isRareAffected: false
             }));
            return {...p, quadrants, isVisible: true, isFading: false};
        });

        this.backgrounds = levelData.backgroundLayers || [];
        this.decorations = levelData.decorationProps || [];

        const assetsToLoad = [...this.backgrounds, ...this.decorations, ...this.terrain];
        assetsToLoad.forEach(asset => {
            if (asset.image && !this.assetImages[asset.image]) {
                const img = new Image();
                img.src = `img/${asset.image}`;
                this.assetImages[asset.image] = img;
            }
        });
    }

    update(deltaTime, unscaledDeltaTime) {
        if (this.game.inputHandler.keys['b']) {
            this.game.uiManager.toggleInventory();
            this.game.inputHandler.keys['b'] = false;
        }

        if (this.sceneState === 'CINEMATIC' && this.cinematicStep === 'IN_DIALOGUE' && (this.game.inputHandler.keys[' '] || this.game.inputHandler.keys['enter'])) {
            this.handleDialogueClick();
            this.game.inputHandler.keys[' '] = false;
            this.game.inputHandler.keys['enter'] = false;
        }


        if (this.state !== GameState.PLAYING && this.state !== 'WON' && this.state !== 'TRANSITIONING') return;

        if (this.isFlashing) {
            this.flashTimer -= deltaTime * 1000;
            if (this.flashTimer <= 0) {
                this.isFlashing = false;
            }
        }


        if (this.isFadingOut) {
            this.fadeOutTimer += deltaTime * 1000;

            if (this.fadeOutTimer >= this.fadeOutDuration) {

                this.isFadingOut = false;

                 const characterColor = this.selectedCharacter ? this.selectedCharacter.color : '#8a2be2';
                 this.game.sceneManager.goToScene(new EndScene(this.game, characterColor));
                 return;
            }
        }

        if (this.sceneState === 'CINEMATIC') {
            this.updateCinematic(deltaTime);
        } else if (this.state === GameState.PLAYING || this.state === 'WON' || this.isFadingOut) {
            this.updateGameplay(deltaTime, unscaledDeltaTime);
        }
    }

    updateCinematic(deltaTime) {

        this.entities.forEach(entity => {
            if (entity.updateAnimation) {
                 if(entity.constructor.name === 'Vexian' && typeof entity.updateAnimation === 'function'){
                    entity.updateAnimation(deltaTime, this.player);
                 } else if (typeof entity.updateAnimation === 'function'){
                    entity.updateAnimation(deltaTime);
                 }
            }
        });


        if (!this.isTyping) {
            this.cinematicTimer -= deltaTime * 1000;
        }

        switch (this.cinematicStep) {
            case 'DIALOGUE_START':
                if (this.cinematicTimer <= 0) {
                    this.showNextDialogueLine();
                    this.cinematicStep = 'IN_DIALOGUE';
                }
                break;

            case 'IN_DIALOGUE':

                if (this.dialogue && this.dialogue.length > 0) {
                    if (this.cinematicTimer <= 0 && !this.isTyping) {
                        if (this.currentDialogueLine < this.dialogue.length) {
                            this.showNextDialogueLine();
                        } else {
                            this.dialogueUI.overlay.classList.add('hidden');
                            this.cinematicStep = 'BATS_APPEAR';
                            this.cinematicTimer = 1000;
                        }
                    }
                } else {
                     this.dialogueUI.overlay.classList.add('hidden');
                     this.cinematicStep = 'START_GAME';
                     this.cinematicTimer = 500;
                }
                break;

             case 'BATS_APPEAR':
                if(this.enemySpawner) this.enemySpawner.spawnEnemyByType('bat', 5);
                this.cinematicStep = 'VEXIAN_EXIT';
                this.cinematicTimer = 1000;
                break;

             case 'VEXIAN_EXIT':
                if (this.cinematicTimer <= 0) {
                    this.isFlashing = true;
                    this.flashTimer = this.flashDuration;
                    if (this.vexian) {
                        this.vexian.isVanished = true;
                        setTimeout(() => {
                            if (this.vexian) {
                                this.vexian.markedForDeletion = true;
                            }
                        }, 50);
                    }
                    this.cinematicStep = 'START_GAME';
                    this.cinematicTimer = 2000;
                }
                break;

            case 'START_GAME':

                if (this.cinematicTimer <= 0) {
                    this.sceneState = 'PLAYING';

                    if (this.enemySpawner && this.gameMode === 'campaign') {
                         this.enemySpawner.startNextWave();
                         this.game.audioManager.playMusic('audio/batalha_loop.wav', 0.1, 'audio/batalha_intro.wav');
                    } else if (this.gameMode === 'boss_rush' && !this.vexian) {
                         this.vexian = new Vexian(levelData.playerStart.x + 400, levelData.playerStart.y - 100);
                         this.vexian.scene = this;
                         this.entities.push(this.vexian);
                         this.game.audioManager.playMusic('audio/musica_chefe.wav', 0.1);
                    }
                    this.entities = this.entities.filter(e => !(e instanceof Vexian));
                    this.vexian = null;
                }
                break;
        }


        const allQuads = this.terrain.flatMap(p => p.quadrants);
        if (this.player) {
            this.player.applyPhysics(deltaTime, allQuads, null);
             this.player.updateAnimation(deltaTime);
        }
        if(this.vexian) {
             this.vexian.applyPhysics(deltaTime, allQuads);
             if (typeof this.vexian.updateAnimation === 'function'){
                 this.vexian.updateAnimation(deltaTime, this.player);
             }
        }
    }



    showNextDialogueLine() {
        if (this.isTyping || !this.dialogue || this.currentDialogueLine >= this.dialogue.length) return;

        const line = this.dialogue[this.currentDialogueLine];
        this.dialogueUI.speaker.textContent = line.speaker;
        this.dialogueUI.text.textContent = '';


        this.dialogueUI.overlay.style.borderColor = '';
        this.dialogueUI.overlay.style.boxShadow = '';


        if (line.speaker === 'Vexian') {
            this.dialogueUI.overlay.classList.add('vexian-dialogue');
        } else {
            this.dialogueUI.overlay.classList.remove('vexian-dialogue');
             if (this.selectedCharacter) {
                const speakerColor = this.selectedCharacter.color;
                this.dialogueUI.overlay.style.borderColor = speakerColor;
                this.dialogueUI.overlay.style.boxShadow = `0 0 25px ${speakerColor}4D`;
             }
        }

        this.dialogueUI.overlay.classList.remove('hidden');

        let charIndex = 0;
        this.isTyping = true;

        if (this.typewriterInterval) {
            clearInterval(this.typewriterInterval);
        }

        this.typewriterInterval = setInterval(() => {
            if (charIndex < line.text.length) {
                this.dialogueUI.text.textContent += line.text.charAt(charIndex);
                 if (this.game.audioManager) {
                    this.game.audioManager.playSoundEffect('audio/dialogue_blip.wav', 0.2);
                 }
                charIndex++;
            } else {
                clearInterval(this.typewriterInterval);
                this.typewriterInterval = null;
                this.isTyping = false;
                this.currentDialogueLine++;
                this.cinematicTimer = 2000;
            }
        }, 50);
    }

     handleDialogueClick() {
        if (this.isTyping) {
            clearInterval(this.typewriterInterval);
            this.typewriterInterval = null;
             if (this.dialogue && this.currentDialogueLine < this.dialogue.length) {
                 const line = this.dialogue[this.currentDialogueLine];
                 this.dialogueUI.text.textContent = line.text;
                 this.isTyping = false;
                 this.currentDialogueLine++;
                 this.cinematicTimer = 2000;
             } else {
                 this.isTyping = false;
                 this.cinematicTimer = 0;
             }
        } else {
            this.cinematicTimer = 0;
        }
    }


    updateGameplay(deltaTime, unscaledDeltaTime) {

        if (this.state === GameState.PLAYING && !this.isFadingOut && this.game.inputHandler.keys['escape']) {
            this.pauseGame();
            this.game.inputHandler.keys['escape'] = false;
        } else if (this.state === GameState.PAUSED && this.game.inputHandler.keys['escape']) {
             this.resumeGame();
             this.game.inputHandler.keys['escape'] = false;
        }

        if (this.state === GameState.PLAYING && !this.isFadingOut && this.game.inputHandler.keys['+']) {
            this.state = GameState.DEBUG_MENU;
            this.game.uiManager.showDebugMagicSelection();
            this.game.inputHandler.keys['+'] = false;
        }


        const updateEnemies = this.state === GameState.PLAYING && !this.isFadingOut;

        const effectiveDeltaTime = deltaTime;
        const enemyDeltaTime = effectiveDeltaTime * this.game.enemyTimeScale;
        
        if (this.shakeTimer > 0) {
            this.shakeTimer -= effectiveDeltaTime * 1000;
            if (this.shakeTimer <= 0) this.shakeIntensity = 0;
        }
        if (this.zoomTimer > 0) {
            this.zoomTimer -= effectiveDeltaTime * 1000;
            const progress = 1 - Math.max(0, this.zoomTimer) / this.zoomDuration;
            const easeOutProgress = 1 - Math.pow(1 - progress, 3);
            this.currentScale = this.startScale + (this.zoomTargetScale - this.startScale) * easeOutProgress;
            if (this.zoomTimer <= 0) {
                this.currentScale = this.zoomTargetScale;
                this.zoomFocusWorld = null;
            }
        }

        if (this.enemySpawner && this.gameMode !== 'boss_rush' && updateEnemies) this.enemySpawner.update(enemyDeltaTime);

        const worldMouse = { x: this.game.inputHandler.mouse.x + this.camera.x, y: this.game.inputHandler.mouse.y + this.camera.y };
        this.qtree.clear();

        this.entities.forEach(e => { if(e) this.qtree.insert(e); });
        let newEntitiesThisFrame = [];
        this.entities.forEach(entity => {
             if (!entity) return;

             if (this.isFadingOut && (entity.type === EntityType.ENEMY || entity.type === EntityType.ENEMY_PROJECTILE)) {
                 if (entity.updateAnimation) entity.updateAnimation(effectiveDeltaTime, this.player);
                 return;
             }

            let dt = (entity.type === EntityType.ENEMY || entity.type === EntityType.ENEMY_PROJECTILE) ? enemyDeltaTime : effectiveDeltaTime;
            
            if (this.player.stats.isGlacialEraActive && entity.type === EntityType.ENEMY) {
                if (entity instanceof Vexian) {
                    dt *= 0.58;
                } else {
                    dt *= 0.30;
                }
            }
            
            let spawned = null;
            if (typeof entity.update !== 'function') return;

            const allCollidableQuadrants = this.terrain.flatMap(p => p.quadrants);
            const solidCollidables = allCollidableQuadrants.filter(q => q.isSolid);


            switch(entity.constructor.name) {
                case 'Player':
                    spawned = entity.update(dt, this.game.inputHandler, solidCollidables, worldMouse, unscaledDeltaTime);
                    break;
                case 'Vexian':
                    if (this.vexian) spawned = entity.update(dt, this.player, solidCollidables);
                    break;
                case 'Bat':
                     spawned = entity.update(dt, null, solidCollidables, this.player, null, this.entities);
                    break;
                case 'Ghost':
                case 'Errante':
                    spawned = entity.update(dt, this.player, solidCollidables);
                    break;
                case 'Projectile':
                    spawned = entity.update(dt, solidCollidables, this.player, null, this.camera);
                    break;
                case 'SpectralBatProjectile':
                    spawned = entity.update(dt, solidCollidables, this.player, this);
                    break;
                case 'VexianProjectile':
                case 'VexianShatterOriginProjectile':
                    spawned = entity.update(dt, solidCollidables, this.player);
                    break;

                default:
                    spawned = entity.update(dt, solidCollidables, this.player);
                    break;
            }
            if (spawned) newEntitiesThisFrame.push(...spawned);
        });
        this.addEntities(newEntitiesThisFrame);
        this.handleCollisions();
        this.handleEnemyDeaths();
        
        this.vexian = this.entities.find(e => e instanceof Vexian) || null;

        if (this.vexian && this.vexian.markedForDeletion && this.state !== 'WON' && this.state !== 'TRANSITIONING') {
             this.gameWon();
        }

        this.entities = this.entities.filter(e => e && !e.markedForDeletion);
        
        this.vexian = this.entities.find(e => e instanceof Vexian) || null;

        this.game.uiManager.updatePlayerHUD(this.player);
        if(this.gameMode !== 'boss_rush' && updateEnemies) {
            this.updateAntiCampingMechanic(deltaTime);
            this.updateErranteAntiStall(deltaTime);
        }


        if (this.isPlatformInstabilityActive && this.vexian && updateEnemies) {
            this.updatePlatformInstability(deltaTime);
        }

        this.checkBoundaries();
    }

     updatePlatformInstability(deltaTime) {
        if (!this.isPlatformInstabilityActive) return;

        this.instabilityEventTimer -= deltaTime * 1000;
        if (this.rareEventCooldownTimer > 0) {
            this.rareEventCooldownTimer -= deltaTime * 1000;
        }

        let canTriggerEvent = this.instabilityEventTimer <= 0 && !this.currentInstabilityEvent;

        if (canTriggerEvent && this.rareEventCooldownTimer <= 0) {
             const rand = Math.random();
             let cumulativeChance = 0;
             for (const rareEvent of this.rareInstabilityEvents) {
                 cumulativeChance += rareEvent.chance;
                 if (rand < cumulativeChance) {
                     this.currentInstabilityEvent = rareEvent;
                     this.currentInstabilityEvent.execute();
                     this.rareEventCooldownTimer = this.RARE_EVENT_COOLDOWN;
                     canTriggerEvent = false;
                     break;
                 }
             }
        }

        if (canTriggerEvent) {
            const totalWeight = this.instabilityEvents.reduce((sum, ev) => sum + ev.weight, 0);
            let rand = Math.random() * totalWeight;
            for (const event of this.instabilityEvents) {
                rand -= event.weight;
                if (rand <= 0) {
                    this.currentInstabilityEvent = event;
                    this.currentInstabilityEvent.execute();
                    break;
                }
            }
        }

        let activeEventFinished = true;
        this.terrain.forEach(p => p.quadrants?.forEach(q => {
            if (q.type !== 'ground' && !this.obliteratedQuadrants.has(q.id)) {
                this.updateQuadrantInstability(q, deltaTime);
                if (q.instabilityState !== 'VISIBLE' && !q.isRareAffected) {
                    activeEventFinished = false;
                }
                 if (this.temporalFractureQuadrants.has(q.id) && q.instabilityState !== 'HOLE' && this.vexian?.phase === 3) {
                      this.fadeOutQuadrant(q, 999999 * 1000);
                 }
            }
        }));

        if (activeEventFinished && this.currentInstabilityEvent && !this.currentInstabilityEvent.isRare) {
             this.currentInstabilityEvent = null;
             this.instabilityEventTimer = this.INSTABILITY_INTERVAL_MIN + Math.random() * (this.INSTABILITY_INTERVAL_MAX - this.INSTABILITY_INTERVAL_MIN);
        } else if (this.currentInstabilityEvent && this.currentInstabilityEvent.isRare) {
             this.currentInstabilityEvent = null;
             this.instabilityEventTimer = this.INSTABILITY_INTERVAL_MIN + Math.random() * (this.INSTABILITY_INTERVAL_MAX - this.INSTABILITY_INTERVAL_MIN);
        }
    }

    updateQuadrantInstability(q, deltaTime) {
        if (q.instabilityTimer === Infinity) return;

        q.instabilityTimer -= deltaTime * 1000;

        if (q.instabilityState === 'FADING_OUT') {
            const progress = Math.max(0, q.instabilityTimer / q.fadeDuration);
            q.opacity = progress;
        } else if (q.instabilityState === 'FADING_IN') {
             const progress = Math.max(0, 1 - (q.instabilityTimer / q.fadeDuration));
             q.opacity = progress;
        }


        if (q.instabilityTimer <= 0) {

            if (q.instabilityState === 'FADING_OUT') {
                q.opacity = 0;
                q.instabilityState = 'HOLE';
                q.isSolid = false;
                q.instabilityTimer = q.disappearDuration;
                q.fadeDuration = q.disappearDuration;
                q.targetOpacity = 0;
            } else if (q.instabilityState === 'HOLE') {
                 if (!q.isRareAffected) {
                    q.instabilityState = 'FADING_IN';
                    q.isSolid = true;
                    q.instabilityTimer = this.INSTABILITY_FADE_IN_DURATION;
                    q.fadeDuration = this.INSTABILITY_FADE_IN_DURATION;
                    q.targetOpacity = 1;
                 } else {
                      q.instabilityTimer = Infinity;
                 }
            } else if (q.instabilityState === 'FADING_IN') {
                q.opacity = 1;
                q.instabilityState = 'VISIBLE';
                q.isSolid = true;
                q.instabilityTimer = Infinity;
            }
        }
    }

     getWeightedRandomDisappearanceTime() {
         const totalWeight = this.disappearanceTimes.reduce((sum, t) => sum + t.weight, 0);
         let rand = Math.random() * totalWeight;
         for (const timeOption of this.disappearanceTimes) {
             rand -= timeOption.weight;
             if (rand <= 0) {
                 return timeOption.time;
             }
         }
         return this.disappearanceTimes[0].time;
     }

     fadeOutQuadrant(q, disappearDuration) {
         if (q.instabilityState === 'VISIBLE' || q.instabilityState === 'FADING_IN') {
             q.instabilityState = 'FADING_OUT';
             q.instabilityTimer = this.INSTABILITY_FADE_OUT_DURATION * q.opacity;
             q.fadeDuration = this.INSTABILITY_FADE_OUT_DURATION * q.opacity;
             q.targetOpacity = 0;
             q.disappearDuration = disappearDuration;
         } else if (q.instabilityState === 'HOLE' && disappearDuration > q.instabilityTimer) {
             q.disappearDuration = disappearDuration;
             q.instabilityTimer = disappearDuration;
         }
     }

    triggerDoubleDynamic() {
        const quadrants = this.getAllAvailableQuadrants();
        if (quadrants.length < 2) return;
        const q1Index = Math.floor(Math.random() * quadrants.length);
        let q2Index = Math.floor(Math.random() * (quadrants.length - 1));
        if (q2Index >= q1Index) q2Index++;
        const q1 = quadrants[q1Index];
        const q2 = quadrants[q2Index];
        const time1 = this.getWeightedRandomDisappearanceTime();
        const time2 = this.getWeightedRandomDisappearanceTime();
        this.fadeOutQuadrant(q1, time1);
        this.fadeOutQuadrant(q2, time2);
    }

    triggerDominoEffect() {
        const platforms = this.terrain.filter(p => p.type === 'thin' && p.quadrants.some(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id)));
        if (platforms.length === 0) return;
        const platform = platforms[Math.floor(Math.random() * platforms.length)];
        const availableQuadrants = platform.quadrants.filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id));
        if (availableQuadrants.length === 0) return;

        const disappearTime = this.getWeightedRandomDisappearanceTime();
        const delay = Math.random() < 0.5 ? 300 : 800;
        const order = Math.random() < 0.5 ? [...availableQuadrants] : [...availableQuadrants].reverse();

        order.forEach((q, index) => {
            setTimeout(() => {
                if (!this.markedForDeletion && this.isPlatformInstabilityActive) this.fadeOutQuadrant(q, disappearTime);
            }, index * delay);
        });
    }

     triggerCentralSurprise() {
        const leftQuads = this.getPlatformQuadrants('platform_left').filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id));
        const rightQuads = this.getPlatformQuadrants('platform_right').filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractaureQuadrants.has(q.id));
        const centerQuads = this.getPlatformQuadrants('platform_center').filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id));

        if (centerQuads.length === 0) return;

        const disappearTime = 14000;
        centerQuads.forEach(q => this.fadeOutQuadrant(q, disappearTime));
     }

    triggerSweep() {
        const allQuads = this.getAllAvailableQuadrants();
        if (allQuads.length === 0) return;
        const direction = Math.random() < 0.5 ? 1 : -1;
        allQuads.sort((a, b) => direction * (a.x - b.x));
        const disappearTime = 4000;
        const delay = 200;
        allQuads.forEach((q, index) => {
             setTimeout(() => {
                 if (!this.markedForDeletion && this.isPlatformInstabilityActive) this.fadeOutQuadrant(q, disappearTime);
             }, index * delay);
        });
     }

    triggerIsolation() {
        const leftQuads = this.getPlatformQuadrants('platform_left').filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id));
        const rightQuads = this.getPlatformQuadrants('platform_right').filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id));
        if (leftQuads.length === 0 && rightQuads.length === 0) return;
        const disappearTime = 23000;
        [...leftQuads, ...rightQuads].forEach(q => this.fadeOutQuadrant(q, disappearTime));
    }

     triggerAlmostAll() {
        const allQuads = this.getAllAvailableQuadrants();
        if (allQuads.length <= 1) return;
        const safeIndex = Math.floor(Math.random() * allQuads.length);
        const disappearTime = 7000;
        allQuads.forEach((q, index) => {
             if (index !== safeIndex) {
                 this.fadeOutQuadrant(q, disappearTime);
             }
        });
     }

     triggerObliterateQuadrant() {
        const quadrants = this.getAllAvailableQuadrants();
        if (quadrants.length === 0) return;
        const q = quadrants[Math.floor(Math.random() * quadrants.length)];
        this.obliteratedQuadrants.add(q.id);
        q.isRareAffected = true;
        this.fadeOutQuadrant(q, 999999 * 1000);
     }

     triggerTemporalFracture() {
        const quadrants = this.getAllAvailableQuadrants();
        if (quadrants.length < 2) return;
        const q1Index = Math.floor(Math.random() * quadrants.length);
        let q2Index = Math.floor(Math.random() * (quadrants.length - 1));
        if (q2Index >= q1Index) q2Index++;
        const q1 = quadrants[q1Index];
        const q2 = quadrants[q2Index];

        this.temporalFractureQuadrants.add(q1.id);
        this.temporalFractureQuadrants.add(q2.id);
        q1.isRareAffected = true;
        q2.isRareAffected = true;

        this.fadeOutQuadrant(q1, 999999 * 1000);
        this.fadeOutQuadrant(q2, 999999 * 1000);
     }

     triggerProlongedDarkness() {
        const platforms = this.terrain.filter(p => p.type === 'thin' && p.quadrants.some(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFractureQuadrants.has(q.id)));
        if (platforms.length === 0) return;
        const platform = platforms[Math.floor(Math.random() * platforms.length)];
        const disappearTime = this.longDisappearanceTimes[Math.floor(Math.random() * this.longDisappearanceTimes.length)];
        const availableQuadrants = platform.quadrants.filter(q => !this.obliteratedQuadrants.has(q.id) && !this.temporalFracts.has(q.id));
        availableQuadrants.forEach(q => {
             q.isRareAffected = true;
             this.fadeOutQuadrant(q, disappearTime);
        });
     }

     getAllAvailableQuadrants() {
         return this.terrain.flatMap(p => p.quadrants)
                    .filter(q => q.type === 'thin' &&
                                 q.instabilityState === 'VISIBLE' &&
                                 !this.obliteratedQuadrants.has(q.id) &&
                                 !this.temporalFractureQuadrants.has(q.id));
     }

     getPlatformQuadrants(platformId) {
         const platform = this.terrain.find(p => p.id === platformId);
         return platform ? platform.quadrants : [];
     }


    onWaveEnd() {
        if (this.gameMode === 'campaign') {
            const moreWaves = this.enemySpawner.startNextWave();
            if (!moreWaves && !this.vexian) {

            }
        }
    }

    updateAntiCampingMechanic(deltaTime) {
        if (this.player && this.player.onGround && this.player.currentSurface && this.player.currentSurface.type === 'thin' && this.player.vx === 0 && this.player.currentSurface.isSolid) {
            this.playerOnPlatformTimer -= deltaTime * 1000;
        } else {
            this.batSpawnTier = 0;
            this.playerOnPlatformTimer = this.batSpawnIntervals[0];
        }

        if (this.playerOnPlatformTimer <= 0 && this.enemySpawner) {
            if (Math.random() < 0.65) {
                this.enemySpawner.spawnEnemyByType('bat', 3);
            } else {
                this.enemySpawner.spawnEnemyByType('ghost', 2);
            }

            if (this.batSpawnTier < this.batSpawnIntervals.length - 1) {
                this.batSpawnTier++;
            }
            this.playerOnPlatformTimer = this.batSpawnIntervals[this.batSpawnTier];
        }
    }
    
    updateErranteAntiStall(deltaTime) {
        if (!this.player || !this.enemySpawner) return;

        if (this.player.onGround && this.player.currentSurface?.type === 'thin') {
            const activeEnemies = this.entities.filter(e => e.type === EntityType.ENEMY && !e.markedForDeletion);
            const erranteCount = activeEnemies.filter(e => e instanceof Errante).length;
            const otherEnemyCount = activeEnemies.length - erranteCount;

            if (erranteCount > 0 && otherEnemyCount === 0) {
                this.erranteStallTimer -= deltaTime * 1000;
                if (this.erranteStallTimer <= 0) {
                    this.enemySpawner.spawnEnemyByType('bat', 2);
                    this.erranteStallTimer = 8000 + Math.random() * 2000;
                }
            } else {
                this.erranteStallTimer = 8000;
            }
        } else {
            this.erranteStallTimer = 8000;
        }
    }

    resumeFromDebug() {
        this.state = GameState.PLAYING;
        this.game.uiManager.hideAllOverlays();
        this.game.uiManager.showGameHUD();
    }

    handleEnemyDeaths() {
        if (this.state !== GameState.PLAYING && this.sceneState !== 'CINEMATIC') return;

        this.entities.filter(e => e.type === EntityType.ENEMY && e.markedForDeletion).forEach(enemy => {
            if (this.gameMode === 'arcade') {
                this.arcadeScore += enemy.stats.expValue || 10;
                this.game.uiManager.updateArcadeScore(this.arcadeScore);
            }

            const isClone = false;


            const isVexianExitingCinematic = (enemy instanceof Vexian && this.cinematicStep === 'START_GAME');


            if (this.sceneState !== 'CINEMATIC' && !isClone && !isVexianExitingCinematic) {
                 if (this.player) {
                    this.player.onKill(enemy);
                    this.addEntity(new Essence(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 1));
                    if (Math.random() < 0.1) {
                        const availableMagics = Object.keys(MAGICS_DB).filter(id => !MAGICS_DB[id].isInternal);
                        if (availableMagics.length > 0) {
                            const randomMagicId = availableMagics[Math.floor(Math.random() * availableMagics.length)];
                            this.addEntity(new MagicBookDrop(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, randomMagicId));
                        }
                    }
                    if (Math.random() < 0.15) {
                        this.addEntity(new ConsumableDrop(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 'health_orb'));
                    }
                 }
            }
        });
    }


    handleCollisions() {
        for (let i = 0; i < this.entities.length; i++) {
            for (let j = i + 1; j < this.entities.length; j++) {
                const entityA = this.entities[i];
                const entityB = this.entities[j];

                if (!entityA || !entityB || entityA.markedForDeletion || entityB.markedForDeletion) {
                    continue;
                }

                if (this.checkCollision(entityA, entityB)) {

                    if (this.state === GameState.PLAYING) {
                        if (entityA.type === EntityType.PLAYER_PROJECTILE && entityB.type === EntityType.ENEMY) {
                            this.handlePlayerProjectileHit(entityA, entityB);
                        } else if (entityB.type === EntityType.PLAYER_PROJECTILE && entityA.type === EntityType.ENEMY) {
                            this.handlePlayerProjectileHit(entityB, entityA);
                        }
                        else if (entityA.type === EntityType.ENEMY_PROJECTILE && entityB.type === EntityType.PLAYER) {
                            this.handleEnemyProjectileHit(entityA, entityB);
                        } else if (entityB.type === EntityType.ENEMY_PROJECTILE && entityA.type === EntityType.PLAYER) {
                            this.handleEnemyProjectileHit(entityB, entityA);
                        }
                        else if (entityA.type === EntityType.PLAYER && entityB.type === EntityType.ENEMY) {
                            if (!entityA.isInvulnerable && entityB.stats && entityB.stats.damage && entityB.constructor.name !== 'Vexian' && entityB.currentState !== AnimationState.DEATH) {
                                entityA.takeDamage(entityB.stats.damage, false, entityB);
                            } else if (entityB.constructor.name === 'Vexian' && entityB.aiState === 'DASHING' && !entityB.dashHitPlayerThisDash && !entityA.isInvulnerable) {
                                entityA.takeDamage(entityB.stats.dashDamage, false, entityB);
                                entityB.dashHitPlayerThisDash = true;
                            }
                        } else if (entityB.type === EntityType.PLAYER && entityA.type === EntityType.ENEMY) {
                            if (!entityB.isInvulnerable && entityA.stats && entityA.stats.damage && entityA.constructor.name !== 'Vexian' && entityA.currentState !== AnimationState.DEATH) {
                                entityB.takeDamage(entityA.stats.damage, false, entityA);
                            } else if (entityA.constructor.name === 'Vexian' && entityA.aiState === 'DASHING' && !entityA.dashHitPlayerThisDash && !entityB.isInvulnerable) {
                                entityB.takeDamage(entityA.stats.dashDamage, false, entityA);
                                entityA.dashHitPlayerThisDash = true;
                            }
                        }
                        else if (entityA.type === EntityType.PLAYER_EFFECT && entityB.type === EntityType.ENEMY) {
                            this.handlePlayerEffectHit(entityA, entityB);
                        } else if (entityB.type === EntityType.PLAYER_EFFECT && entityA.type === EntityType.ENEMY) {
                            this.handlePlayerEffectHit(entityB, entityA);
                        }
                    }

                     if (entityA.type === EntityType.PLAYER && ['essence', 'magic_book_drop', 'consumable_drop'].includes(entityB.type)) {
                        entityB.collect(entityA);
                    } else if (entityB.type === EntityType.PLAYER && ['essence', 'magic_book_drop', 'consumable_drop'].includes(entityA.type)) {
                        entityA.collect(entityB);
                    }

                }
            }
        }
    }

    handlePlayerProjectileHit(projectile, enemy) {
        if (!projectile || !enemy || projectile.markedForDeletion || enemy.markedForDeletion || projectile.enemiesHit.has(enemy.id || enemy)) return;

        const enemyId = enemy.id || enemy;

        if (projectile.isSticky) {
            projectile.stickTo(enemy, this);
            projectile.enemiesHit.add(enemyId);
            return;
        }

        const damageDealt = enemy.takeDamage(projectile.damage, projectile.type === EntityType.PLAYER_PROJECTILE, projectile);
        if (damageDealt > 0) {
            this.addEntity(new FloatingNumber(enemy.x + enemy.w / 2, enemy.y, damageDealt, projectile.isCritical ? '#FFD700' : 'white'));
        }
        projectile.enemiesHit.add(enemyId);
        const isKill = enemy.stats.currentHp <= 0;

        if (projectile.pierceLeft > 0) {
            projectile.pierceLeft--;
            if (projectile.damageOnPierce > 1.0) projectile.damage *= projectile.damageOnPierce;
            if (projectile.sizeOnPierce > 1.0) projectile.spriteSize *= projectile.sizeOnPierce;
        } else {
            // --- CORREÇÃO: Passa a referência do inimigo para o onHit ---
            projectile.onHit(this, isKill, enemy);
        }
    }

    handleEnemyProjectileHit(projectile, player) {
         if (!projectile || !player || projectile.markedForDeletion || player.markedForDeletion || player.isInvulnerable || (projectile.state && projectile.state === 'IMPACTING')) return;

        if (projectile.damage > 0) {
            player.takeDamage(projectile.damage, true, projectile.owner || null);
        }

        if (typeof projectile.onImpact === 'function') {
            projectile.onImpact(player, this);
        } else {
            projectile.markedForDeletion = true;
        }
    }


    handlePlayerEffectHit(effect, enemy) {
        if (!effect || !enemy || effect.markedForDeletion || enemy.markedForDeletion || !effect.enemiesHit || effect.enemiesHit.has(enemy.id || enemy)) return;

        const enemyId = enemy.id || enemy;
        const radius = effect.getCurrentRadius ? effect.getCurrentRadius() : (effect.radius || 0);
        const distance = Math.hypot(effect.x - (enemy.x + enemy.w / 2), effect.y - (enemy.y + enemy.h / 2));

        if (distance < radius + Math.max(enemy.w, enemy.h) / 2) {
            const damageDealt = enemy.takeDamage(effect.damage);
            if (damageDealt > 0) {
                this.addEntity(new FloatingNumber(enemy.x + enemy.w / 2, enemy.y, damageDealt, '#FFD700'));
            }
            effect.enemiesHit.add(enemyId);
        }
    }


    checkCollision(a, b) {

        const aLeft = a.x;
        const aRight = a.x + (a.w || (a.radius ? a.radius * 2 : 0));
        const aTop = a.y;
        const aBottom = a.y + (a.h || (a.radius ? a.radius * 2 : 0));

        const bLeft = b.x;
        const bRight = b.x + (b.w || (b.radius ? b.radius * 2 : 0));
        const bTop = b.y;
        const bBottom = b.y + (b.h || (b.radius ? b.radius * 2 : 0));

        return aLeft < bRight &&
               aRight > bLeft &&
               aTop < bBottom &&
               aBottom > bTop;
    }

    triggerScreenShake(duration, intensity) {
        this.shakeTimer = Math.max(this.shakeTimer, duration);
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }

    triggerCameraZoom(scale, duration, focusPoint = null) {
        this.zoomTargetScale = scale;
        this.zoomDuration = duration;
        this.zoomTimer = duration;
        this.startScale = this.currentScale;
        
        this.zoomFocusWorld = focusPoint;
    }

    triggerScreenFlash(duration, color) {
        this.isFlashing = true;
        this.flashTimer = duration;
        this.flashDuration = duration;
        this.flashColor = color || '#ffffff';
    }

    handleVortex(data) {
        this.triggerCameraZoom(1.15, data.duration, {x: data.x, y: data.y});
    }

    handleExplosion(data) {
        this.triggerCameraZoom(1.0, data.duration);
        this.triggerScreenFlash(200, data.color);
        this.triggerScreenShake(400, 15);
    }
    
    handleGlacialEraStart() {
        if (this.glacialEraOverlay) {
            this.glacialEraOverlay.classList.remove('hidden');
            this.glacialEraOverlay.style.display = 'block';
            void this.glacialEraOverlay.offsetWidth;
            this.glacialEraOverlay.style.opacity = '0.7';
        }
        this.game.audioManager.playLoopingSoundEffect('audio/nevasca_loop.wav', 0.4, 'glacialEra');

        this.entities.forEach(entity => {
            if (entity.type === EntityType.ENEMY_PROJECTILE) {
                entity.markedForDeletion = true;
            } else if (entity.type === EntityType.ENEMY) {
                entity.isGlacialSlowed = true; 
            }
        });
    }

    handleGlacialEraTick() {
        this.entities.forEach(entity => {
            if (entity.isGlacialSlowed && entity.type === EntityType.ENEMY && !entity.markedForDeletion && entity.stats) {
                const damageDealt = entity.takeDamage(2, false, this.player);
                if (damageDealt > 0) {
                    this.addEntity(new FloatingNumber(entity.x + entity.w / 2, entity.y, damageDealt, '#00ced1'));
                }
            }
        });
    }

    handleGlacialEraEnd() {
        if (this.glacialEraOverlay) {
            this.glacialEraOverlay.style.opacity = '0';
            setTimeout(() => {
                this.glacialEraOverlay.style.display = 'none';
                this.glacialEraOverlay.classList.add('hidden');
            }, 1000);
        }
        this.game.audioManager.stopLoopingSoundEffect('glacialEra');

        this.entities.forEach(entity => {
            if (entity.isGlacialSlowed) {
                entity.isGlacialSlowed = false;
            }
        });
    }

    draw(ctx) {
        ctx.clearRect(0, 0, this.game.canvas.width, this.game.canvas.height);
        
        ctx.save();
        
        const canvas = this.game.canvas;
        
        if (this.currentScale !== 1) {
            let zoomCenterX = canvas.width / 2;
            let zoomCenterY = canvas.height / 2;

            if (this.zoomFocusWorld) {
                zoomCenterX = this.zoomFocusWorld.x - this.camera.x;
                zoomCenterY = this.zoomFocusWorld.y - this.camera.y;
            }

            ctx.translate(zoomCenterX, zoomCenterY);
            ctx.scale(this.currentScale, this.currentScale);
            ctx.translate(-zoomCenterX, -zoomCenterY);
        }

        if (this.shakeTimer > 0 && this.shakeIntensity > 0) {
            const xShake = (Math.random() - 0.5) * this.shakeIntensity * (this.shakeTimer / 500);
            const yShake = (Math.random() - 0.5) * this.shakeIntensity * (this.shakeTimer / 500);
            ctx.translate(xShake, yShake);
        }
        
        ctx.save();
        if (this.player.isUsingSpecial) {
            ctx.filter = 'grayscale(1)';
        }

        this.drawBackground(ctx);
        
        ctx.save();
        ctx.translate(-this.camera.x, -this.camera.y);

        this.drawTerrainAndDecorations(ctx);

        this.entities.forEach(e => {
            const drawMargin = 200;
            if (e && e !== this.player && e.x + (e.w || 0) > this.camera.x - drawMargin && e.x < this.camera.x + WIDTH + drawMargin) {
                e.draw?.(ctx);
            }
        });

        ctx.restore();
        ctx.restore();

        
        ctx.filter = 'none';
        ctx.save();
        ctx.translate(-this.camera.x, -this.camera.y);
        if (this.player) {
            this.player.draw(ctx);
        }
        ctx.restore();

        ctx.restore();


        if (this.vexian) {
            this.drawVexianHealthBar(ctx);
        }

        if (this.isFlashing) {
            const progress = Math.max(0, this.flashTimer / this.flashDuration);
            const opacity = Math.sin(progress * Math.PI) * 0.7;
            
            ctx.fillStyle = this.flashColor;
            ctx.globalAlpha = opacity;
            ctx.fillRect(0, 0, this.game.canvas.width, this.game.canvas.height);
            ctx.globalAlpha = 1.0;
        }

        if (this.player.isUsingSpecial) {
            ctx.save();
            ctx.translate(-this.camera.x, -this.camera.y);

            // Desenha o caminho
            if (this.player.specialPath.length > 1) {
                ctx.strokeStyle = this.player.selectedCharacter.color || '#ff4500';
                ctx.lineWidth = 4;
                ctx.shadowColor = this.player.selectedCharacter.color || '#ff4500';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.moveTo(this.player.specialPath[0].x, this.player.specialPath[0].y);
                for (let i = 1; i < this.player.specialPath.length; i++) {
                    ctx.lineTo(this.player.specialPath[i].x, this.player.specialPath[i].y);
                }
                ctx.stroke();
            }

            // Desenha as particulas
            this.player.specialParticles.forEach(p => {
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1.0;
            
            ctx.restore();
        }
    }

    drawVexianHealthBar(ctx) {
        if (!this.vexian || this.sceneState === 'CINEMATIC' || this.vexian.currentState === AnimationState.DEATH) return;

        const barWidth = 450;
        const barHeight = 20;
        const barX = (this.arena.w - barWidth) / 2;
        const barY = 90;

        ctx.font = "700 28px 'Cinzel'";
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffaaaa';
        ctx.shadowColor = '#ff0000';
        ctx.shadowBlur = 10;
        ctx.fillText('VEXIAN', barX + barWidth / 2, barY - 15);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#1a0505';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        const displayHp = Math.max(0, this.vexian.damageDisplayHp);
        const currentHp = Math.max(0, this.vexian.stats.currentHp);
        const maxHp = this.vexian.stats.maxHp || 1;

        const damageTrailWidth = barWidth * (displayHp / maxHp);
        ctx.fillStyle = '#fce1a9';
        ctx.fillRect(barX, barY, damageTrailWidth, barHeight);

        const currentHealthWidth = barWidth * (currentHp / maxHp);
        const gradient = ctx.createLinearGradient(barX, 0, barX + currentHealthWidth, 0);
        gradient.addColorStop(0, '#b81d1d');
        gradient.addColorStop(1, '#ff4500');
        ctx.fillStyle = gradient;
        ctx.fillRect(barX, barY, currentHealthWidth, barHeight);

        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        for (let i = 0; i < currentHealthWidth; i += 20) {
            for (let j = 0; j < barHeight; j += 20) {
                if ((i / 20 + j / 20) % 2 === 0) ctx.fillRect(barX + i, barY + j, 10, 10);
            }
        }
        ctx.globalCompositeOperation = 'source-over';

        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(barX + barWidth * 0.7 - 1, barY, 3, barHeight);
        ctx.fillRect(barX + barWidth * 0.3 - 1, barY, 3, barHeight);
    }


    drawTerrainAndDecorations(ctx) {
        this.decorations.forEach(p => {
            const img = this.assetImages[p.image];
            if (img?.complete) {
                ctx.drawImage(img, p.x, p.y, p.w, p.h);
            }
        });

        this.terrain.forEach(p => {
            p.quadrants?.forEach(q => {
                 const img = q.image ? this.assetImages[q.image] : null;
                 if (img?.complete) {
                     ctx.save();
                     ctx.globalAlpha = q.opacity;


                     if (q.opacity > 0) {
                        ctx.drawImage(img, q.x, q.y, q.w, q.h);
                     }

                     ctx.restore();
                 }
             });
        });
    }


    drawBackground(ctx) {
        this.backgrounds.forEach((layer, index) => {
            const img = this.assetImages[layer.image];
            if (img?.complete && img.width > 0) {
                const parallaxX = 0;
                const canvasWidth = this.game.canvas.width;
                const canvasHeight = this.game.canvas.height;
                const imgWidth = img.width;

                const numImages = Math.ceil(canvasWidth / imgWidth) + 1;

                const startX = - (parallaxX % imgWidth);

                for (let i = 0; i < numImages; i++) {
                    const drawX = startX + i * imgWidth;
                    ctx.drawImage(img, drawX, 0, imgWidth, canvasHeight);
                }
            }
        });
    }


    pauseGame() {
         if (this.game.audioManager) {
             this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
         }
        if (this.selectedCharacter && this.selectedCharacter.color) {
            this.game.uiManager.setThemeColor(this.selectedCharacter.color);
        }
        this.state = GameState.PAUSED;
        this.game.uiManager.showPauseMenu();
    }

    resumeGame() {
         if (this.game.audioManager) {
             this.game.audioManager.playSoundEffect('audio/ui_back.wav', 0.2);
         }
        this.state = GameState.PLAYING;
        this.game.uiManager.hideAllOverlays();
        this.game.uiManager.showGameHUD();
        this.game.exitSlowMotion();
    }

    gameOver() {
        if (this.state === GameState.GAME_OVER) return;
         if (this.game.audioManager) {
            this.game.audioManager.stopMusic();
            this.game.audioManager.playMusic('audio/game_over.wav', 0.1);
         }

        if (this.player && this.player.stats.essences > 0 && this.game.dataManager) {
             this.game.dataManager.addEssence(this.player.stats.essences);
        }
        this.state = GameState.GAME_OVER;

        const finalScore = this.gameMode === 'arcade' ? this.arcadeScore : null;
        this.game.uiManager.showGameOver(this.selectedCharacter, finalScore);
    }

    triggerEndGameSequence() {
    }


     gameWon() {
        if (this.state === 'WON' || this.state === 'TRANSITIONING') return;
        this.state = 'WON';

        if (this.player && this.player.stats.essences > 0 && this.game.dataManager) {
             this.game.dataManager.addEssence(this.player.stats.essences);
        }


        this.isFadingOut = true;
        this.fadeOutTimer = 0;

        requestAnimationFrame(() => {
            if(this.fadeOutOverlay) {
                this.fadeOutOverlay.style.opacity = '1';
            }
        });

     }


    restartGame() {
         if (this.game.audioManager) {
             this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
         }
        this.game.sceneManager.goToScene(new LevelScene(this.game, this.selectedCharacter, this.gameMode));
    }

    goToMenu() {
         if (this.game.audioManager) {
             this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
         }
        this.game.sceneManager.goToScene(new AnimatedMenuScene(this.game, true));
    }

    checkBoundaries() {
        if (this.player && this.player.y > HEIGHT + this.player.h * 2) {
            this.gameOver();
        }
         this.entities = this.entities.filter(e => e.type === EntityType.PLAYER || e.y < HEIGHT + 300);
    }

}