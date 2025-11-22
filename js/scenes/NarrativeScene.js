import { BaseScene } from './baseScene.js';
import { LevelScene } from './levelScene.js';
import { NARRATIVES } from '../config/narratives.js';

export class NarrativeScene extends BaseScene {
    constructor(game, selectedCharacter, gameMode) {
        super(game);
        this.selectedCharacter = selectedCharacter;
        this.gameMode = gameMode;
        this.overlay = document.getElementById('narrative-overlay');
        this.textContainer = document.getElementById('narrative-text-container');
        
        this.titleContainer = document.getElementById('narrative-title-container');
        this.title = document.getElementById('narrative-title');

        this.storyText = NARRATIVES[selectedCharacter.id] || NARRATIVES['ARCHMAGE'];
        this.transitionTimeout = null;

        this.canSkip = false;
        this.handleSkip = (e) => {
            if (e.key === ' ' && this.canSkip) {
                this.skipNarrative();
            }
        };
    }

    enter() {
        this.game.audioManager.playMusic('audio/narrativa.wav', 0.1);

        this.game.uiManager.hideAllOverlays();
        this.game.uiManager.showOverlay(this.overlay);
        
        this.textContainer.innerHTML = '';
        this.titleContainer.classList.remove('animate-title');
        
        const charColor = this.selectedCharacter.color;
        const shadowColor = `${charColor}80`;
        document.documentElement.style.setProperty('--char-color-main', charColor);
        document.documentElement.style.setProperty('--char-color-shadow', shadowColor);

        if (window.activeAnimationId) {
            cancelAnimationFrame(window.activeAnimationId);
            window.activeAnimationId = null;
        }
        this.game.uiManager.hideAnimatedBackground(); 

        this.startNarrativeSequence();
        
        document.addEventListener('keydown', this.handleSkip);
        setTimeout(() => { this.canSkip = true; }, 500);
    }

    skipNarrative() {
        if (this.transitionTimeout) {
            clearTimeout(this.transitionTimeout);
        }
        this.canSkip = false;
        
        this.overlay.style.opacity = '0';
        setTimeout(() => {
            this.game.sceneManager.goToScene(new LevelScene(this.game, this.selectedCharacter, this.gameMode));
        }, 1500);
    }

    startNarrativeSequence() {
        const titleAnimationDuration = 2500;
        const textScrollDuration = 40000;
        
        this.titleContainer.classList.add('animate-title');

        const scrollContent = document.createElement('div');
        scrollContent.className = 'scroll-content';

        this.storyText.forEach((paragraph) => {
            const p = document.createElement('p');
            p.textContent = paragraph;
            scrollContent.appendChild(p);
        });
        this.textContainer.appendChild(scrollContent);

        void scrollContent.offsetWidth; 

        scrollContent.classList.add('scrolling-text');

        const totalDuration = 2500 + textScrollDuration; 
        this.transitionTimeout = setTimeout(() => {
            this.skipNarrative();
        }, totalDuration);
    }

    exit() {
        if(this.transitionTimeout) {
            clearTimeout(this.transitionTimeout);
        }
        document.removeEventListener('keydown', this.handleSkip);
        this.game.uiManager.hideAllOverlays();
    }
    
    update(deltaTime, unscaledDeltaTime) {}
}