// js/scenes/mainMenuScene.js

import { BaseScene } from './baseScene.js';
import { LevelScene } from './levelScene.js';

export class MainMenuScene extends BaseScene {
    constructor(game) {
        super(game);
        this.selectedClass = null;

        // Guarda as referências das funções para podermos remover os listeners depois
        this.startHandler = () => this.game.uiManager.showClassSelection(this);
        this.confirmHandler = () => this.startGame();
    }

    enter() {
        // Mostra o menu principal e regista os seus botões
        this.game.uiManager.showMainMenu();
        this.game.uiManager.elements.startGameBtn.addEventListener('click', this.startHandler);
        this.game.uiManager.elements.confirmClassBtn.addEventListener('click', this.confirmHandler);
    }

    exit() {
        // Limpa os listeners para evitar erros quando a cena é destruída
        this.game.uiManager.elements.startGameBtn.removeEventListener('click', this.startHandler);
        this.game.uiManager.elements.confirmClassBtn.removeEventListener('click', this.confirmHandler);
    }

    // Esta função é chamada pelo uiManager quando uma classe é selecionada
    onClassSelected(classData) {
        this.selectedClass = classData;
    }

    // Esta função é chamada quando o botão "Começar Partida" é clicado
    startGame() {
        if (this.selectedClass) {
            // Primeiro, escondemos TODOS os menus abertos
            this.game.uiManager.hideAllOverlays();
            
            // Depois, iniciamos o jogo com a classe selecionada
            this.game.sceneManager.goToScene(new LevelScene(this.game, this.selectedClass));
        }
    }

    draw(ctx) {
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, 0, this.game.canvas.width, this.game.canvas.height);
    }
}