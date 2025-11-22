// js/main.js

import { Game } from './game.js';

// Adiciona um "ouvinte" que espera a página HTML ser completamente carregada.
window.addEventListener('DOMContentLoaded', () => {
    console.log("Página carregada. Iniciando o jogo...");
    
    // Criamos uma 'instância' do nosso jogo a partir da Classe Game.
    const gameInstance = new Game();
    
    // Chamamos a função init() na instância que acabamos de criar.
    gameInstance.init();
});