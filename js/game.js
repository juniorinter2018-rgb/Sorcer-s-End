// js/game.js

import { InputHandler } from './core/inputHandler.js';
import { UIManager } from './core/uiManager.js';
import { SceneManager } from './core/sceneManager.js';
import { AnimatedMenuScene } from './scenes/AnimatedMenuScene.js'; 
import { AudioManager } from './core/audioManager.js';
import { GameDataManager } from './core/gameDataManager.js';
import { EventEmitter } from './core/eventEmitter.js';

export class Game {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.lastTime = 0;
        this.deltaTime = 0;
        this.unscaledDeltaTime = 0;
        
        this.timeScale = 1.0;
        this.enemyTimeScale = 1.0;

        // --- GESTORES DO JOGO ---
        this.events = new EventEmitter();
        this.dataManager = new GameDataManager();
        this.inputHandler = new InputHandler();
        this.audioManager = new AudioManager();
        this.sceneManager = new SceneManager(this);
        this.uiManager = new UIManager(this); 
    }

    init() {
        this.canvas = document.getElementById('game-canvas'); 
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 1280;
        this.canvas.height = 720;
        
        this.ctx.imageSmoothingEnabled = false;
        
        this.inputHandler.setupEventListeners(this.canvas); 
        
        this.sceneManager.goToScene(new AnimatedMenuScene(this)); 
        
        this.lastTime = performance.now();
        requestAnimationFrame(this.gameLoop.bind(this));
    }
    
    gameLoop(now) {
        if (!this.lastTime) {
            this.lastTime = now;
        }

        this.unscaledDeltaTime = (now - this.lastTime) / 1000.0;
        this.deltaTime = this.unscaledDeltaTime * this.timeScale;
        this.lastTime = now;
        
        this.sceneManager.update(this.deltaTime, this.unscaledDeltaTime);
        
        this.sceneManager.draw(this.ctx);
        
        requestAnimationFrame(this.gameLoop.bind(this));
    }

    enterSlowMotion(scale = 0.1) {
        this.timeScale = scale;
    }

    exitSlowMotion() {
        this.timeScale = 1.0;
    }
}