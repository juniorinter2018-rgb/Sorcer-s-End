import { BaseScene } from './baseScene.js';
import { AnimatedMenuScene } from './AnimatedMenuScene.js';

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
        this.speedX = (Math.random() - 0.5) * 1.5;
        this.speedY = (Math.random() - 0.5) * 1.5;
        this.size = Math.random() * 20 + 10;
        this.opacity = Math.random() * 0.4 + 0.1;
    }
    update() {
        this.x += this.speedX; this.y += this.speedY;
        if (this.x < -30 || this.x > this.canvas.width + 30 || this.y < -30 || this.y > this.canvas.height + 30) this.respawn();
    }
    draw() {
        if (!this.ctx) return;
        const baseColor = window.runeColor || '138, 43, 226';
        this.ctx.fillStyle = `rgba(${baseColor}, ${this.opacity})`;
        this.ctx.font = `${this.size}px "Cinzel Decorative", serif`;
        this.ctx.fillText(this.char, this.x, this.y);
    }
}

class CursorParticle {
    constructor(x, y, ctx, baseColor = '138, 43, 226') {
        this.ctx = ctx;
        this.x = x; this.y = y;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 2 - 1;
        this.speedY = Math.random() * 2 - 1;
        this.color = `rgba(${baseColor}, ${Math.random() * 0.8 + 0.2})`;
        this.life = 1;
    }
    update() { this.x += this.speedX; this.y += this.speedY; this.life -= 0.04; }
    draw() {
        if (!this.ctx) return;
        this.ctx.save();
        this.ctx.globalAlpha = this.life;
        this.ctx.fillStyle = this.color;
        this.ctx.beginPath();
        this.ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
    }
}


export class EndScene extends BaseScene {

    static ChaoticRune = ChaoticRune;

    constructor(game, characterColor = '#8a2be2') {
        super(game);
        this.characterColor = characterColor;
        this.overlay = document.getElementById('end-game-overlay');
        this.titleElement = document.getElementById('end-game-title');
        this.subtitleElement = document.getElementById('end-game-subtitle');
        this.companyElement = document.getElementById('end-game-company');
        this.backButton = document.getElementById('end-game-back-btn');

        this.bgCanvas = document.getElementById('background-canvas');
        this.bgCtx = this.bgCanvas.getContext('2d');
        this.cursorCanvas = document.getElementById('cursor-canvas');
        this.cursorCtx = this.cursorCanvas.getContext('2d');
        this.mouse = { x: 0, y: 0 };

        this.STORM_RUNE_COUNT = 100;
        this.CALM_RUNE_COUNT = 20;

        this.GAME_TITLE_TEXT = "Sorcer's End";
        this.SUBTITLE_LINES = [
            "O Arauto foi derrotado.",
            "A jornada do Feiticeiro apenas começou...",
            "Fim da Beta. Obrigado por jogar!"
        ];


        this.handleMouseMove = this.handleMouseMove.bind(this);
        this.goToMenuHandler = this.goToMenu.bind(this);
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
    }

    enter() {
        this.game.audioManager.playMusic('audio/victory_theme.wav', 0.3);

        const rgbColor = this.hexToRgb(this.characterColor);
        window.runeColor = rgbColor || '138, 43, 226';
        document.documentElement.style.setProperty('--char-color-main', this.characterColor);
        const shadowColor = `rgba(${rgbColor || '138, 43, 226'}, 0.5)`;
        document.documentElement.style.setProperty('--char-color-shadow', shadowColor);


        this.overlay.style.opacity = '0';
        this.titleElement.style.opacity = '0';
        this.subtitleElement.style.opacity = '0';
        this.subtitleElement.innerHTML = '';
        this.companyElement.style.opacity = '0';
        this.backButton.style.opacity = '0';
        this.backButton.style.display = 'none';

        this.game.uiManager.hideAllOverlays();
        this.game.uiManager.showAnimatedBackground();
        this.showOverlay(this.overlay);

        document.getElementById('game-canvas').style.display = 'none';


        if (!window.activeAnimationId) {

             if (!window.backgroundRunes || window.backgroundRunes.length === 0) {
                 window.backgroundRunes = [];
                 for (let i = 0; i < this.CALM_RUNE_COUNT; i++) {
                     window.backgroundRunes.push(new ChaoticRune(this.bgCanvas, this.bgCtx));
                 }
             }
            this.animateBackground();
        }

        this.startTextSequence();

        document.addEventListener('mousemove', this.handleMouseMove);
        this.backButton.addEventListener('click', this.goToMenuHandler);
    }

    exit() {
        document.removeEventListener('mousemove', this.handleMouseMove);
        this.backButton.removeEventListener('click', this.goToMenuHandler);



        this.hideOverlay(this.overlay);
    }

    showOverlay(element) {
        if (element) {
            element.classList.remove('hidden');
            element.style.display = 'flex';
            element.classList.add('visible');
             void element.offsetWidth;
             requestAnimationFrame(() => {
                 element.style.transition = 'opacity 1s ease-in-out';
                 element.style.opacity = '1';
             });
        }
    }

     hideOverlay(element) {
        if(element){
            element.style.transition = 'opacity 0.5s ease-out';
            element.style.opacity = '0';
            setTimeout(() => {

                if (this.game.sceneManager.currentScene === this) {
                     element.classList.remove('visible');
                     element.style.display = 'none';
                }
            }, 500);
        }
    }

    startTextSequence() {


        this.subtitleElement.innerHTML = this.SUBTITLE_LINES.join('<br>');

        setTimeout(() => {
            if (this.game.sceneManager.currentScene !== this) return;
            this.titleElement.style.transition = 'opacity 2.5s ease-in-out';
            this.titleElement.style.opacity = '1';
        }, 1500);

        setTimeout(() => {
            if (this.game.sceneManager.currentScene !== this) return;
            this.subtitleElement.style.transition = 'opacity 2.5s ease-in-out';
            this.subtitleElement.style.opacity = '1';
        }, 3000);

        setTimeout(() => {
            if (this.game.sceneManager.currentScene !== this) return;
            this.companyElement.style.transition = 'opacity 2.5s ease-in-out';
            this.companyElement.style.opacity = '1';
        }, 4000);

        setTimeout(() => {
            if (this.game.sceneManager.currentScene !== this) return;
            this.backButton.style.display = 'block';
             void this.backButton.offsetWidth;
            this.backButton.style.transition = 'opacity 2.5s ease-in-out';
            this.backButton.style.opacity = '1';
        }, 5000);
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

            if (this.game.sceneManager.currentScene !== this) {
                 console.log("EndScene: Stopping background animation because scene changed.");
                 window.activeAnimationId = null;
                 return;
            }
            this.bgCtx.clearRect(0, 0, this.bgCanvas.width, this.bgCanvas.height);
            this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);


            window.backgroundRunes.forEach(r => { r.update(); r.draw(); });
            for (let i = window.cursorParticles.length - 1; i >= 0; i--) {
                window.cursorParticles[i].update();
                window.cursorParticles[i].draw();
                if (window.cursorParticles[i].life <= 0) window.cursorParticles.splice(i, 1);
            }
            window.activeAnimationId = requestAnimationFrame(loop);
        }

        if (!window.activeAnimationId) {
             console.log("EndScene: Starting background animation.");
             window.activeAnimationId = requestAnimationFrame(loop);
        } else {
             console.log("EndScene: Background animation already running.");
        }
    }

    goToMenu() {
        this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
        this.game.sceneManager.goToScene(new AnimatedMenuScene(this.game, true));
    }

    update(deltaTime, unscaledDeltaTime) {}
    draw(ctx) {}
}