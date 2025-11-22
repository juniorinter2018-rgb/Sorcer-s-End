// js/config/items.js

/**
 * Banco de dados de todos os itens passivos que podem ser encontrados no jogo.
 * O novo sistema foca-se em itens colecionáveis que melhoram o jogador.
 */
export const ITEMS_DB = {
    // === PRIMEIRO ITEM DO NOVO SISTEMA ===
    'item_gema_de_foco': {
        id: 'item_gema_de_foco',
        name: 'Gema de Foco',
        description: 'Concede +15% de Potência de Feitiço.',
        rarity: 'rare',
        stabilityCost: 4,
        image: 'img/itens/gema.png', // <-- CAMINHO ATUALIZADO AQUI
        
        // A função que é chamada quando o item é ativado
        applyEffect: (stats) => { 
            stats.power = (stats.power || 1) * 1.15; 
        },
        
        // A função que é chamada quando o item é desativado
        removeEffect: (stats) => { 
            stats.power /= 1.15; 
        }
    },

    // (Aqui adicionaremos os nossos novos itens no futuro)
};