import { BaseScene } from './baseScene.js';
import { NarrativeScene } from './NarrativeScene.js'; 
import { AnimationState } from '../constants.js';
import { WIZARD_CLASSES } from '../config/classes.js';
import { LevelScene } from './levelScene.js';
import { EndScene } from './EndScene.js'; 
import { AnimatedMenuScene } from './AnimatedMenuScene.js';

class CursorParticle {
    constructor(x, y, ctx, baseColor = '0, 255, 255') {
        this.ctx = ctx; this.x = x; this.y = y; this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 2 - 1; this.speedY = Math.random() * 2 - 1;
        this.color = `rgba(${baseColor}, ${Math.random() * 0.8 + 0.2})`; this.life = 1;
    }
    update() { this.x += this.speedX; this.y += this.speedY; this.life -= 0.04; }
    draw() {
        if (!this.ctx) return; this.ctx.save(); this.ctx.globalAlpha = this.life;
        this.ctx.fillStyle = this.color; this.ctx.beginPath();
        this.ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); this.ctx.fill(); this.ctx.restore();
    }
}

class ChaoticRune {
    constructor(canvas, ctx) {
        this.canvas = canvas; this.ctx = ctx;
        this.RUNE_MAP_VALUES = [
            '⟊', 'ᛍ', 'ᚹ', 'ᛩ', 'ᚯ⟐', '⟅', '⧜⧈', 'ᛡ', 'ᚴ⧈', 'ᛃ ◯', 
            '⩘⩘', '⟑', '⟁ᛗ', 'ᚾ⨂', '⦙', 'ᛈ', '⧁', '⧖', '⧜ᛋ', 
            '⟜', 'ᚢᚢ', '⟆', '⦙⦙⦙', 'ᛪ', 'ᛇ', 'ᛉ'
        ];
        this.respawn(); this.y = Math.random() * this.canvas.height;
    }
    respawn() {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) { this.x = Math.random() * this.canvas.width; this.y = -20; }
        else if (edge === 1) { this.x = this.canvas.width + 20; this.y = Math.random() * this.canvas.height; }
        else if (edge === 2) { this.x = Math.random() * this.canvas.width; this.y = this.canvas.height + 20; }
        else { this.x = -20; this.y = Math.random() * this.canvas.height; }
        this.char = this.RUNE_MAP_VALUES[Math.floor(Math.random() * this.RUNE_MAP_VALUES.length)];
        this.speedX = (Math.random() - 0.5) * 1.5; this.speedY = (Math.random() - 0.5) * 1.5;
        this.size = Math.random() * 20 + 10; this.opacity = Math.random() * 0.4 + 0.1;
    }
    update() {
        this.x += this.speedX; this.y += this.speedY;
        if (this.x < -30 || this.x > this.canvas.width + 30 || this.y < -30 || this.y > this.canvas.height + 30) this.respawn();
    }
    draw() {
        if (!this.ctx) return; const baseColor = window.runeColor || '0, 255, 255';
        this.ctx.fillStyle = `rgba(${baseColor}, ${this.opacity})`;
        this.ctx.font = `${this.size}px "Cinzel Decorative", serif`;
        this.ctx.fillText(this.char, this.x, this.y);
    }
}

const ATTRIBUTE_NAMES = {
    power: "PODER", cooldown: "RECARGA", maxHp: "VIDA", moveSpeed: "VELOCIDADE",
    jumpPower: "SALTO", defense: "DEFESA", duration: "DURAÇÃO", luck: "SORTE"
};

export class CharacterSelectionScene_v2 extends BaseScene {
    constructor(game, gameMode = 'campaign') {
        super(game);
        this.gameMode = gameMode;
        this.selectedCharacter = null; 
        this.bgCanvas = document.getElementById('background-canvas');
        this.bgCtx = this.bgCanvas.getContext('2d');
        this.cursorCanvas = document.getElementById('cursor-canvas');
        this.cursorCtx = this.cursorCanvas.getContext('2d');
        this.mouse = { x: 0, y: 0 };
        this.overlay = document.getElementById('character-selection-overlay');
        this.listContainer = document.getElementById('character-list-v2');
        this.detailsContainer = document.getElementById('character-details-v2');
        this.portraitDisplay = document.getElementById('portrait-display-v2');
        this.nameDisplay = document.getElementById('name-display-v2');
        this.titleDisplay = document.getElementById('title-display-v2');
        this.bonusList = document.getElementById('bonus-list-v2');
        this.confirmButton = document.getElementById('confirm-character-btn-v2');
        this.backButton = document.getElementById('back-to-menu-btn-v2');
        
        this.confirmHandler = () => this.startGame();
        this.backHandler = () => this.goToMenu();
        this.handleMouseMove = this.handleMouseMove.bind(this);
        this.animateBackground = this.animateBackground.bind(this);
        
        // --- CORREÇÃO: Flag para evitar múltiplas transições ---
        this.isTransitioning = false;
    }

    enter() {
        this.overlay.style.opacity = '1';

        this.game.uiManager.showAnimatedBackground();
        this.game.uiManager.showOverlay(this.overlay);
        this.setupCharacterSelection();
        this.confirmButton.addEventListener('click', this.confirmHandler);
        this.backButton.addEventListener('click', this.backHandler);
        if (!window.activeAnimationId) {
            this.animateBackground();
        }
        document.addEventListener('mousemove', this.handleMouseMove);
    }

    exit() {
        if (window.activeAnimationId && !(this.game.sceneManager.currentScene instanceof EndScene)) {
             cancelAnimationFrame(window.activeAnimationId);
             window.activeAnimationId = null;
        }
         if (!(this.game.sceneManager.currentScene instanceof EndScene)){
             this.game.uiManager.hideAnimatedBackground();
         }


        document.documentElement.style.setProperty('--char-color-main', '#00ffff');
        document.documentElement.style.setProperty('--char-color-dark', 'rgba(0, 80, 120, 0.9)');
        document.documentElement.style.setProperty('--char-color-shadow', 'rgba(0, 255, 255, 0.3)');
        this.game.uiManager.hideAllOverlays();
        this.confirmButton.removeEventListener('click', this.confirmHandler);
        this.backButton.removeEventListener('click', this.backHandler);
        document.removeEventListener('mousemove', this.handleMouseMove);
    }

    goToMenu() {
        this.game.audioManager.playSoundEffect('audio/ui_back.wav', 0.2);
        this.game.sceneManager.goToScene(new AnimatedMenuScene(this.game, true, true));
    }

    handleMouseMove(e) {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
        for (let i = 0; i < 4; i++) {
            window.cursorParticles.push(new CursorParticle(this.mouse.x, this.mouse.y, this.cursorCtx, window.runeColor));
        }
    }

    animateBackground() {
        if (!this.bgCtx || !this.cursorCtx) return;
        const loop = () => {
             if (this.game.sceneManager.currentScene !== this && !(this.game.sceneManager.currentScene instanceof EndScene)) {
                  window.activeAnimationId = null;
                  return;
             }
            this.bgCtx.clearRect(0, 0, this.bgCanvas.width, this.bgCanvas.height);
            this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);
            window.backgroundRunes.forEach(rune => { rune.update(); rune.draw(); });
            for (let i = window.cursorParticles.length - 1; i >= 0; i--) {
                window.cursorParticles[i].update();
                window.cursorParticles[i].draw();
                if (window.cursorParticles[i].life <= 0) window.cursorParticles.splice(i, 1);
            }
            window.activeAnimationId = requestAnimationFrame(loop);
        }
        if (!window.activeAnimationId) {
             window.activeAnimationId = requestAnimationFrame(loop);
        }
    }

    startGame() {
        // --- CORREÇÃO: Verifica se já está a transitar ---
        if (this.isTransitioning || !this.selectedCharacter) {
            return;
        }
        
        this.isTransitioning = true;
        this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
        this.overlay.style.transition = 'opacity 2.5s ease-out';
        this.overlay.style.opacity = '0';

        setTimeout(() => {
            this.triggerTransition();
        }, 2500);
    }

    triggerTransition() {
        this.game.audioManager.stopMusic();
        this.game.audioManager.playMusic('audio/transicao.wav', 0.2);

        const STORM_RUNE_COUNT = 800;
        const increaseIntervalTime = 30;
        const increaseAmount = 25;

        const increaseRunesInterval = setInterval(() => {
            if (window.backgroundRunes.length < STORM_RUNE_COUNT) {
                for (let i = 0; i < increaseAmount; i++) {
                    if (window.backgroundRunes.length < STORM_RUNE_COUNT) {
                        window.backgroundRunes.push(new ChaoticRune(this.bgCanvas, this.bgCtx));
                    }
                }
            } else {
                clearInterval(increaseRunesInterval);
            }
        }, increaseIntervalTime);

        setTimeout(() => {
            const blackOverlay = document.createElement('div');
            blackOverlay.style.position = 'absolute';
            blackOverlay.style.top = '0';
            blackOverlay.style.left = '0';
            blackOverlay.style.width = '100%';
            blackOverlay.style.height = '100%';
            blackOverlay.style.backgroundColor = 'black';
            blackOverlay.style.opacity = '0';
            blackOverlay.style.zIndex = '400';
            blackOverlay.style.transition = 'opacity 2s ease-in';
            document.body.appendChild(blackOverlay);

            requestAnimationFrame(() => {
                blackOverlay.style.opacity = '1';
            });

            setTimeout(() => {
                if (this.gameMode === 'campaign') {
                    this.game.sceneManager.goToScene(new NarrativeScene(this.game, this.selectedCharacter, this.gameMode));
                } else {
                    this.game.sceneManager.goToScene(new LevelScene(this.game, this.selectedCharacter, this.gameMode));
                }

                setTimeout(() => document.body.removeChild(blackOverlay), 500);
            }, 2000);

        }, 1000);
    }

    setupCharacterSelection() {
        this.listContainer.innerHTML = '';
        WIZARD_CLASSES.forEach(char => {
            const nameEl = document.createElement('div');
            nameEl.className = 'character-name-v2';
            nameEl.textContent = char.name;
            nameEl.dataset.charId = char.id;
            nameEl.style.setProperty('--glow-color', char.color);
            this.listContainer.appendChild(nameEl);
            nameEl.addEventListener('click', () => this.selectCharacter(char));
        });
        
        if (WIZARD_CLASSES.length > 0) {
            this.selectCharacter(WIZARD_CLASSES[0]);
        }
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
    }

    selectCharacter(char) {
        if (this.selectedCharacter && this.selectedCharacter.id !== char.id) {
            this.game.audioManager.playSoundEffect('audio/ui_select.wav', 0.2);
        }
        this.selectedCharacter = char;
        window.runeColor = this.hexToRgb(char.color);
        const rgb = this.hexToRgb(char.color);
        document.documentElement.style.setProperty('--char-color-main', char.color);
        document.documentElement.style.setProperty('--char-color-dark', `rgba(${rgb}, 0.2)`);
        document.documentElement.style.setProperty('--char-color-shadow', `rgba(${rgb}, 0.5)`);
        document.querySelectorAll('.character-name-v2').forEach(el => {
            el.classList.toggle('active', el.dataset.charId === char.id);
        });
        this.portraitDisplay.src = char.image;
        this.portraitDisplay.style.setProperty('--glow-color', char.color);
        this.nameDisplay.textContent = char.name;
        this.titleDisplay.textContent = char.title;
        this.titleDisplay.style.setProperty('--glow-color', char.color);
        this.updateAttributeDisplay();
        this.detailsContainer.querySelectorAll('.details-section-v2').forEach(sec => {
            sec.style.setProperty('--glow-color', char.color);
        });
    }

    updateAttributeDisplay() {
        if (!this.selectedCharacter) return;
        const baseAttributes = this.selectedCharacter.attributes;
        
        this.bonusList.innerHTML = '';
        for (const key in baseAttributes) {
            const baseValue = baseAttributes[key];
            const name = ATTRIBUTE_NAMES[key] || key.toUpperCase();
            const li = document.createElement('li');
            li.className = 'attribute-item';
            li.style.setProperty('--glow-color', this.selectedCharacter.color);
            const nameSpan = document.createElement('span');
            nameSpan.className = 'attribute-name';
            nameSpan.textContent = name;
            li.appendChild(nameSpan);
            const barContainer = document.createElement('div');
            barContainer.className = 'attribute-bar-container';
            const totalSegments = Math.max(5, baseValue);
            
            for(let i = 0; i < totalSegments; i++) {
                const segment = document.createElement('div');
                segment.className = 'attribute-bar-segment';
                if (i < baseValue) {
                    segment.classList.add('filled');
                }
                barContainer.appendChild(segment);
            }
            li.appendChild(barContainer);
            this.bonusList.appendChild(li);
        }
    }
    
    update(deltaTime, unscaledDeltaTime) {}
    draw(ctx) {}
}