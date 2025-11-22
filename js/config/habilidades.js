export const HABILIDADES_DB = {
    'item_gema_de_foco': {
        id: 'item_gema_de_foco',
        name: 'Gema de Foco',
        description: 'Concede +15% de Potência de Feitiço.',
        rarity: 'rare',
        stabilityCost: 4,
        unlockCost: 300,
        exclusiveTo: null,
        image: 'img/itens/gema.png',
        applyEffect: (stats) => { 
            stats.power = (stats.power || 1) * 1.15; 
        },
        removeEffect: (stats) => { 
            stats.power /= 1.15; 
        }
    },
    'habilidade_raio_arcano': {
        id: 'habilidade_raio_arcano',
        name: 'Raio Arcano',
        description: 'A cada 10s, um raio cai num inimigo aleatório, causando 50 de dano.',
        rarity: 'epic',
        stabilityCost: 5,
        unlockCost: 500,
        exclusiveTo: null,
        image: 'img/drops/livro_conquistador.png', 
        
        onEquip: (player) => {
            player.habilidadeTimers.raioArcano = {
                timer: 10000,
                interval: 10000,
                logic: (p) => {
                    const enemies = p.scene.entities.filter(e => e.type === 'enemy' && !e.markedForDeletion);
                    if (enemies.length > 0) {
                        const target = enemies[Math.floor(Math.random() * enemies.length)];
                        p.scene.game.audioManager.playSoundEffect('audio/magic_shatter.wav', 0.4); 
                        target.takeDamage(50);
                    }
                }
            };
        },
        
        onUnequip: (player) => {
            delete player.habilidadeTimers.raioArcano;
        }
    },
};