export const SANCTUARY_UPGRADES = {
    'bonus_stability': {
        name: "Estabilidade Arcana",
        description: "Aumenta a tua Estabilidade Máxima em +1.",
        maxLevel: 10,
        getCost: (level) => 150 * (level + 1), 
        applyEffect: (stats, level) => {
            stats.maxStability += 1 * level;
        }
    },
    'bonus_essence': {
        name: "Afinidade com Essência",
        description: "Ganhe +5% de Essências de todas as fontes.",
        maxLevel: 10,
        getCost: (level) => 250 * (level + 1),
        applyEffect: (stats, level) => {
        }
    }
};