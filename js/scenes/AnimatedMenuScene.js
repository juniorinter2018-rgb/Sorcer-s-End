import { BaseScene } from './baseScene.js';
import { CharacterSelectionScene_v2 } from './CharacterSelectionScene_v2.js';
import { WIZARD_CLASSES } from '../config/classes.js';
import { EndScene } from './EndScene.js';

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


export class AnimatedMenuScene extends BaseScene {
    constructor(game, skipIntro = false, startOnGameModes = false) {
        super(game);

        this.startPrompt = document.getElementById('start-prompt-overlay');
        this.introScreen = document.getElementById('intro-overlay');
        this.mainMenuScreen = document.getElementById('main-menu-screen');

        this.bgCanvas = document.getElementById('background-canvas');
        this.bgCtx = this.bgCanvas.getContext('2d');
        this.cursorCanvas = document.getElementById('cursor-canvas');
        this.cursorCtx = this.cursorCanvas.getContext('2d');

        this.skipIntro = skipIntro;
        this.startOnGameModes = startOnGameModes;
        this.sceneState = 'start_prompt';
        this.introVideoElement = null;

        window.activeAnimationId = null;
        window.backgroundRunes = [];
        window.cursorParticles = [];
        window.runeColor = '138, 43, 226';

        this.mouse = { x: 0, y: 0 };

        this.INITIAL_RUNE_COUNT = 150;
        this.STORM_RUNE_COUNT = 600;
        this.CALM_RUNE_COUNT = 75;

        this.RUNE_MAP = { 
            'A': '⟊', 'B': 'ᛍ', 'C': 'ᚹ', 'D': 'ᛩ', 'E': 'ᚯ⟐', 
            'F': '⟅', 'G': '⧜⧈', 'H': 'ᛡ', 'I': 'ᚴ⧈', 'J': 'ᛃ ◯', 
            'K': '⩘⩘', 'L': '⟑', 'M': '⟁ᛗ', 'N': 'ᚾ⨂', 'O': '⦙', 
            'P': 'ᛈ', 'Q': '⧁', 'R': '⧖', 'S': '⧜ᛋ', 'T': '⟜', 
            'U': 'ᚢᚢ', 'V': '⟆', 'W': '⦙⦙⦙', 'X': 'ᛪ', 'Y': 'ᛇ', 
            'Z': 'ᛉ', "'": "'", ' ': '⋇' 
        };
        this.GAME_TITLE_TEXT = "Sorcer's End";

        this.handleInitialClick = this.handleInitialClick.bind(this);
        this.handleMouseMove = this.handleMouseMove.bind(this);
        this.handleMenuOptionClick = this.handleMenuOptionClick.bind(this);
        this.handleMenuOptionHover = this.handleMenuOptionHover.bind(this);
        this.handleMenuMouseLeave = this.handleMenuMouseLeave.bind(this);
        this.initialOptions = null;
        this.gameModeOptions = null;
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
    }

    enter() {
        this.game.audioManager.playMusic('audio/menu.wav', 0.2);

        const favoriteId = this.game.dataManager.getFavoriteCharacterId();
        const favoriteChar = WIZARD_CLASSES.find(char => char.id === favoriteId);
        const defaultColor = '#8a2be2';

        let themeColor = defaultColor;
        if (favoriteChar) {
            themeColor = favoriteChar.color;
        }

        const rgb = this.hexToRgb(themeColor);
        window.runeColor = rgb;
        document.documentElement.style.setProperty('--char-color-main', themeColor);
        document.documentElement.style.setProperty('--char-color-dark', `rgba(${rgb}, 0.2)`);
        document.documentElement.style.setProperty('--char-color-shadow', `rgba(${rgb}, 0.5)`);
        document.documentElement.style.setProperty('--char-color-medium-alpha', `rgba(${rgb}, 0.8)`);

        this.game.uiManager.showAnimatedBackground();

        document.getElementById('game-canvas').style.display = 'none';
        this.game.uiManager.hideGameHUD();
        this.game.uiManager.hideAllOverlays();

        this.initialOptions = document.getElementById('options-container');
        this.gameModeOptions = document.getElementById('game-modes-container');

        // --- CORREÇÃO: Desativa pointer-events inicialmente ---
        this.initialOptions.style.pointerEvents = 'none';
        this.gameModeOptions.style.pointerEvents = 'none';

        if (!this.skipIntro) {
            this.initialOptions.classList.remove('visible');
            this.initialOptions.style.opacity = '0';
            this.gameModeOptions.classList.add('hidden');
            this.gameModeOptions.style.display = 'none';
            this.gameModeOptions.style.opacity = '0';
        } else {
             this.initialOptions.style.opacity = '0';
             this.initialOptions.classList.remove('visible');
             this.gameModeOptions.classList.add('hidden');
             this.gameModeOptions.style.display = 'none';
             this.gameModeOptions.style.opacity = '0';
        }


        if (this.skipIntro) {
            this.game.audioManager.playMusic('audio/menu.wav', 0.2);
            this.sceneState = 'main_menu';
            this.game.uiManager.showOverlay(this.mainMenuScreen);
            this.setInitialRunes(this.CALM_RUNE_COUNT);
            if (!window.activeAnimationId) {
                this.animateBackground();
            }
            this.showMainMenuDirectly(this.startOnGameModes);
        } else {
            this.game.uiManager.showOverlay(this.startPrompt);
            this.startPrompt.addEventListener('click', this.handleInitialClick, { once: true });
        }

        document.addEventListener('mousemove', this.handleMouseMove);
        this.addMenuListeners(this.initialOptions);
        this.addMenuListeners(this.gameModeOptions);
    }

    exit() {
        this.game.uiManager.hideAllOverlays();
        document.removeEventListener('mousemove', this.handleMouseMove);

        if (this.introVideoElement && this.introVideoElement.parentNode) {
            this.introVideoElement.parentNode.removeChild(this.introVideoElement);
            this.introVideoElement = null;
        }

        if (this.initialOptions) {
            this.initialOptions.removeEventListener('mouseleave', this.handleMenuMouseLeave);
            this.initialOptions.querySelectorAll('.menu-option').forEach(option => {
                option.removeEventListener('click', this.handleMenuOptionClick);
                option.removeEventListener('mouseenter', this.handleMenuOptionHover);
            });
        }
         if (this.gameModeOptions) {
            this.gameModeOptions.removeEventListener('mouseleave', this.handleMenuMouseLeave);
            this.gameModeOptions.querySelectorAll('.menu-option').forEach(option => {
                option.removeEventListener('click', this.handleMenuOptionClick);
                option.removeEventListener('mouseenter', this.handleMenuOptionHover);
            });
        }

        const nextScene = this.game.sceneManager.currentScene;
        if (!(nextScene instanceof CharacterSelectionScene_v2) && !(nextScene instanceof EndScene) && window.activeAnimationId) {
            cancelAnimationFrame(window.activeAnimationId);
            window.activeAnimationId = null;
            this.game.uiManager.hideAnimatedBackground();
        }
    }

    handleInitialClick() {
        this.startPrompt.style.opacity = '0';
        setTimeout(() => { this.startPrompt.style.display = 'none'; }, 800);

        this.game.audioManager.stopMusic();
        
        this.game.uiManager.hideAnimatedBackground();

        this.sceneState = 'intro_video';

        this.introVideoElement = document.createElement('video');
        this.introVideoElement.src = 'video/catraca_intro.mp4';
        this.introVideoElement.style.position = 'absolute';
        this.introVideoElement.style.top = '50%';
        this.introVideoElement.style.left = '50%';
        this.introVideoElement.style.transform = 'translate(-50%, -50%)';
        this.introVideoElement.style.width = '70%';
        this.introVideoElement.style.height = '70%';
        this.introVideoElement.style.objectFit = 'contain';
        this.introVideoElement.style.zIndex = '150';
        this.introVideoElement.muted = false;
        this.introVideoElement.preload = 'auto';

        document.body.appendChild(this.introVideoElement);

        this.introVideoElement.play().then(() => {
        }).catch(error => {
            console.error("Erro ao tentar tocar o vídeo (pode ser devido a restrições de autoplay com som):", error);
            this.introVideoElement.muted = true;
            this.introVideoElement.play().catch(finalError => {
                 console.error("Erro ao tentar tocar o vídeo mesmo sem som:", finalError);
                 this.cleanupVideoAndShowMenu();
            });
        });

        this.introVideoElement.onended = () => {
            this.game.audioManager.playMusic('audio/menu.wav', 0.2);
            this.cleanupVideoAndShowMenu();
        };
    }

    cleanupVideoAndShowMenu() {
        if (this.introVideoElement && this.introVideoElement.parentNode) {
            this.introVideoElement.parentNode.removeChild(this.introVideoElement);
            this.introVideoElement = null;
        }

        if (!this.game.audioManager.musicAudio || this.game.audioManager.musicAudio.paused) {
             this.game.audioManager.playMusic('audio/menu.wav', 0.2);
        }
        
        this.game.uiManager.showAnimatedBackground();

        this.game.uiManager.showOverlay(this.mainMenuScreen);
        this.sceneState = 'main_menu';
        this.setInitialRunes();
        if (!window.activeAnimationId) {
            this.animateBackground();
        }
        this.animateTitleSequence();
    }


    handleMenuOptionHover(e) {
        if (e.target.hasAttribute('disabled')) return;
        this.game.audioManager.playSoundEffect('audio/ui_select.wav', 0.2);
        const container = e.target.parentElement;
        container.classList.add('is-hovering');
        container.querySelectorAll('.menu-option').forEach(opt => opt.classList.remove('is-active'));
        e.target.classList.add('is-active');
    }

    handleMenuMouseLeave(e) {
        const container = e.target;
        container.classList.remove('is-hovering');
        container.querySelectorAll('.menu-option').forEach(opt => opt.classList.remove('is-active'));
    }

    handleMenuOptionClick(e) {
        const action = e.target.dataset.action;

        if (e.target.hasAttribute('disabled')) {
            this.game.audioManager.playSoundEffect('audio/ui_error.wav', 0.2);
            return;
        }

        this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);

        switch(action) {
            case 'start':
                this.transitionToGameModes();
                break;
            case 'campaign':
                document.getElementById('menu-content').style.opacity = '0';
                this.triggerRuneStorm(() => {
                    this.game.sceneManager.goToScene(new CharacterSelectionScene_v2(this.game, 'campaign'));
                });
                break;
             case 'arcade':
                document.getElementById('menu-content').style.opacity = '0';
                this.triggerRuneStorm(() => {
                    this.game.sceneManager.goToScene(new CharacterSelectionScene_v2(this.game, 'arcade'));
                });
                break;
            case 'boss_rush':
                 document.getElementById('menu-content').style.opacity = '0';
                 this.triggerRuneStorm(() => {
                    this.game.sceneManager.goToScene(new CharacterSelectionScene_v2(this.game, 'boss_rush'));
                 });
                 break;
            case 'sanctuary':
                document.getElementById('menu-content').style.opacity = '0';
                this.triggerRuneStorm(() => {
                    this.game.uiManager.showSanctuary();
                    const closeBtn = document.getElementById('sanctuary-close-btn');
                    const onSanctuaryClose = () => {
                        document.getElementById('menu-content').style.opacity = '1';
                        closeBtn.removeEventListener('click', onSanctuaryClose);
                        if (!window.activeAnimationId) this.animateBackground();
                    };
                    closeBtn.addEventListener('click', onSanctuaryClose);
                });
                break;
            case 'back':
                this.transitionToInitialMenu();
                break;
            default:

                 this.game.audioManager.playSoundEffect('audio/ui_error.wav', 0.2);
        }
    }

    transitionToGameModes() {
        this.initialOptions.style.pointerEvents = 'none'; // Disable clicks
        this.initialOptions.style.opacity = 0;
        this.initialOptions.classList.remove('visible');

        setTimeout(() => {
            this.initialOptions.style.display = 'none';
            this.initialOptions.classList.add('hidden');

            this.gameModeOptions.classList.remove('hidden');
            this.gameModeOptions.style.display = 'flex';


            const continueButton = this.gameModeOptions.querySelector('[data-action="continue"]');
            if (continueButton) {
                if (this.game.dataManager.hasSaveData()) {
                    continueButton.removeAttribute('disabled');
                } else {
                    continueButton.setAttribute('disabled', 'true');
                }
            }


            void this.gameModeOptions.offsetWidth;
            this.gameModeOptions.style.opacity = 1;
            this.gameModeOptions.classList.add('visible');
            this.gameModeOptions.style.pointerEvents = 'auto'; // Enable clicks when visible

        }, 800);
    }

    transitionToInitialMenu() {
        this.gameModeOptions.style.pointerEvents = 'none'; // Disable clicks
        this.gameModeOptions.style.opacity = 0;
        this.gameModeOptions.classList.remove('visible');

        setTimeout(() => {
            this.gameModeOptions.style.display = 'none';
            this.gameModeOptions.classList.add('hidden');

            this.initialOptions.classList.remove('hidden');
            this.initialOptions.style.display = 'flex';

            void this.initialOptions.offsetWidth;
            this.initialOptions.style.opacity = 1;
            this.initialOptions.classList.add('visible');
            this.initialOptions.style.pointerEvents = 'auto'; // Enable clicks when visible

        }, 800);
    }

    triggerRuneStorm(onComplete) {
        const increaseIntervalTime = 40;
        const increaseAmount = 20;
        const stormPeakTime = 1200;

        const increaseRunesInterval = setInterval(() => {
            if (window.backgroundRunes.length < this.STORM_RUNE_COUNT) {
                for (let i = 0; i < increaseAmount; i++) {
                    if (window.backgroundRunes.length < this.STORM_RUNE_COUNT) {
                        window.backgroundRunes.push(new ChaoticRune(this.bgCanvas, this.bgCtx));
                    }
                }
            } else {
                clearInterval(increaseRunesInterval);
            }
        }, increaseIntervalTime);

        setTimeout(() => {
            clearInterval(increaseRunesInterval);
            const decreaseRunesInterval = setInterval(() => {
                if (window.backgroundRunes.length > this.CALM_RUNE_COUNT) {
                    window.backgroundRunes.splice(0, 10);
                } else {
                    clearInterval(decreaseRunesInterval);
                    if (onComplete) onComplete();
                }
            }, increaseIntervalTime);
        }, stormPeakTime);
    }

    handleMouseMove(e) {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
        
        if (this.game.sceneManager.currentScene.constructor.name !== 'LevelScene') {
            for (let i = 0; i < 4; i++) {
                window.cursorParticles.push(new CursorParticle(this.mouse.x, this.mouse.y, this.cursorCtx, window.runeColor));
            }
        }
    }

    typeRunic(element, text, speed, onComplete) {
        let i = 0;
        const runicText = text.toUpperCase().split('').map(char => this.RUNE_MAP[char] || char).join('');
        element.innerHTML = '';
        const type = () => {
            if (i < runicText.length) {
                element.innerHTML += runicText.charAt(i);
                i++;
                setTimeout(type, speed);
            } else if (onComplete) onComplete();
        }
        type();
    }

    addMenuListeners(container) {
        if (!container) return;
        container.querySelectorAll('.menu-option').forEach(option => {
            option.removeEventListener('click', this.handleMenuOptionClick);
            option.removeEventListener('mouseenter', this.handleMenuOptionHover);
            option.addEventListener('click', this.handleMenuOptionClick);
            option.addEventListener('mouseenter', this.handleMenuOptionHover);
        });
        container.removeEventListener('mouseleave', this.handleMenuMouseLeave);
        container.addEventListener('mouseleave', this.handleMenuMouseLeave);
    }

    showMainMenuDirectly(showGameModes = false) {
        const titleContainer = document.getElementById('title-container');
        const finalTitleEl = document.getElementById('game-title');
        const runicTitleEl = document.getElementById('game-title-runic-intro');
        const menuContent = document.getElementById('menu-content');

        runicTitleEl.style.display = 'none';
        finalTitleEl.textContent = this.GAME_TITLE_TEXT;
        finalTitleEl.style.opacity = '1';
        finalTitleEl.classList.remove('revealed');

        titleContainer.classList.add('slid-up');
        menuContent.style.opacity = '1';

        if (showGameModes) {
            this.initialOptions.classList.add('hidden');
            this.initialOptions.style.display = 'none';
            this.initialOptions.style.opacity = '0';
            this.initialOptions.classList.remove('visible');

            this.gameModeOptions.classList.remove('hidden');
            this.gameModeOptions.style.display = 'flex';
            this.gameModeOptions.style.opacity = '1';
            this.gameModeOptions.classList.add('visible');
            this.gameModeOptions.style.pointerEvents = 'auto'; // Enable interaction
        } else {
            this.initialOptions.classList.remove('hidden');
            this.initialOptions.style.display = 'flex';
            this.initialOptions.style.opacity = '1';
            this.initialOptions.classList.add('visible');
            this.initialOptions.style.pointerEvents = 'auto'; // Enable interaction

            this.gameModeOptions.classList.add('hidden');
            this.gameModeOptions.style.display = 'none';
            this.gameModeOptions.style.opacity = '0';
            this.gameModeOptions.classList.remove('visible');
        }
    }

    animateTitleSequence() {
        const titleContainer = document.getElementById('title-container');
        const runicTitleEl = document.getElementById('game-title-runic-intro');
        const finalTitleEl = document.getElementById('game-title');
        const menuContent = document.getElementById('menu-content');

        runicTitleEl.style.opacity = '1';
        this.typeRunic(runicTitleEl, this.GAME_TITLE_TEXT, 100, () => {
            setTimeout(() => {
                const runes = runicTitleEl.innerText.split('');
                runicTitleEl.innerHTML = '';
                runes.forEach(rune => {
                    const span = document.createElement('span');
                    span.innerText = rune;
                    span.style.setProperty('--rand-x', `${(Math.random() - 0.5) * 200}px`);
                    span.style.setProperty('--rand-y', `${(Math.random() - 0.5) * 200}px`);
                    span.style.setProperty('--rand-rotate', `${(Math.random() - 0.5) * 90}deg`);
                    runicTitleEl.appendChild(span);
                });
                runicTitleEl.classList.add('exploding');
                setTimeout(() => {
                    finalTitleEl.style.opacity = '1';
                    finalTitleEl.classList.add('revealed');
                }, 100);

                setTimeout(() => {
                    runicTitleEl.style.display = 'none';
                    titleContainer.classList.add('slid-up');
                    menuContent.style.opacity = '1';

                    setTimeout(() => {
                        this.initialOptions.classList.remove('hidden');
                        this.initialOptions.style.display = 'flex';
                        this.initialOptions.style.opacity = '1';
                        this.initialOptions.classList.add('visible');
                        this.initialOptions.style.pointerEvents = 'auto'; // Enable interaction ONLY after animation

                    }, 800);

                }, 1200);

            }, 500);
        });
    }

    setInitialRunes(count = this.INITIAL_RUNE_COUNT) {
        window.backgroundRunes = [];
        for (let i = 0; i < count; i++) {
            window.backgroundRunes.push(new ChaoticRune(this.bgCanvas, this.bgCtx));
        }
    }

    animateBackground() {
        if (!this.bgCtx || !this.cursorCtx) return;
        if (window.activeAnimationId) {
            cancelAnimationFrame(window.activeAnimationId);
            window.activeAnimationId = null;
        }

        const loop = () => {
            const currentSceneName = this.game.sceneManager.currentScene?.constructor?.name;
            
            if (currentSceneName !== 'AnimatedMenuScene' && currentSceneName !== 'CharacterSelectionScene_v2' && currentSceneName !== 'EndScene') {
                 window.activeAnimationId = null;
                 return;
            }

            this.bgCtx.clearRect(0, 0, this.bgCanvas.width, this.bgCanvas.height);
            this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);

            window.backgroundRunes.forEach(r => { r.update(); r.draw(); });

            if (currentSceneName !== 'LevelScene') {
                for (let i = window.cursorParticles.length - 1; i >= 0; i--) {
                    window.cursorParticles[i].update();
                    window.cursorParticles[i].draw();
                    if (window.cursorParticles[i].life <= 0) window.cursorParticles.splice(i, 1);
                }
            } else {
                window.cursorParticles = [];
            }
            
            window.activeAnimationId = requestAnimationFrame(loop);
        }
        window.activeAnimationId = requestAnimationFrame(loop);
    }

    update(deltaTime, unscaledDeltaTime) {}
    draw(ctx) {}
}