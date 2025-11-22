// js/config/consumables.js

export const CONSUMABLES_DB = {
    'health_orb': {
        id: 'health_orb',
        name: 'Orbe de Vida',
        description: 'Recupera 15% da sua vida máxima.',
        image: 'img/potions/health_orb.png',
        applyEffect: (player) => {
            // Cura o jogador em 15% de sua vida máxima
            player.heal(player.stats.maxHp * 0.15);
        }
    }
    // Pode adicionar outros consumíveis aqui no futuro
};