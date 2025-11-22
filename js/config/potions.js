export const POTIONS_DB = {
    'potion_forca_bruta': {
        id: 'potion_forca_bruta',
        name: 'Poção de Força Bruta',
        description: 'Concede +1 de PODER base para a partida.',
        rarity: 'common',
        image: 'img/potions/forca_bruta.png', 
        unlockCost: 0,
        stabilityCost: 1,
        applyEffect: (attributes) => { attributes.power = (attributes.power || 0) + 1; }
    },
    'potion_celeridade': {
        id: 'potion_celeridade',
        name: 'Poção de Celeridade',
        description: 'Concede +1 de RECARGA base para a partida.',
        rarity: 'common',
        image: 'img/potions/celeridade.png',
        unlockCost: 0,
        stabilityCost: 1,
        applyEffect: (attributes) => { attributes.cooldown = (attributes.cooldown || 0) + 1; }
    },
    'potion_pele_de_pedra': {
        id: 'potion_pele_de_pedra',
        name: 'Poção de Pele de Pedra',
        description: 'Concede +1 de DEFESA base para a partida.',
        rarity: 'common',
        image: 'img/potions/pele_pedra.png',
        unlockCost: 0,
        stabilityCost: 1,
        applyEffect: (attributes) => { attributes.defense = (attributes.defense || 0) + 1; }
    },
    'potion_agilidade': {
        id: 'potion_agilidade',
        name: 'Poção de Agilidade',
        description: 'Concede +1 de VELOCIDADE base para a partida.',
        rarity: 'common',
        image: 'img/potions/agilidade.png',
        unlockCost: 0,
        stabilityCost: 1,
        applyEffect: (attributes) => { attributes.moveSpeed = (attributes.moveSpeed || 0) + 1; }
    },
    'potion_impeto': {
        id: 'potion_impeto',
        name: 'Poção de Ímpeto',
        description: 'Concede +1 de SALTO base para a partida.',
        rarity: 'common',
        image: 'img/potions/impeto.png',
        unlockCost: 0,
        stabilityCost: 1,
        applyEffect: (attributes) => { attributes.jumpPower = (attributes.jumpPower || 0) + 1; }
    },
    'potion_fortuna': {
        id: 'potion_fortuna',
        name: 'Poção da Fortuna',
        description: 'Concede +1 de SORTE base para a partida.',
        rarity: 'uncommon',
        image: 'img/potions/fortuna.png',
        unlockCost: 100,
        stabilityCost: 2,
        applyEffect: (attributes) => { attributes.luck = (attributes.luck || 0) + 1; }
    },
    'elixir_do_vampiro': {
        id: 'elixir_do_vampiro',
        name: 'Elixir do Vampiro',
        description: 'Concede +1 de VIDA base para a partida.',
        rarity: 'rare',
        image: 'img/potions/elixir_vampiro.png',
        unlockCost: 200,
        stabilityCost: 2,
        applyEffect: (attributes) => { attributes.maxHp = (attributes.maxHp || 0) + 1; }
    },
    'destilado_arcano': {
        id: 'destilado_arcano',
        name: 'Destilado Arcano',
        description: 'Concede +1 de DURAÇÃO base para a partida.',
        rarity: 'rare',
        image: 'img/potions/destilado_arcano.png',
        unlockCost: 200,
        stabilityCost: 2,
        applyEffect: (attributes) => { attributes.duration = (attributes.duration || 0) + 1; }
    },
    'elixir_furia_cega': {
        id: 'elixir_furia_cega',
        name: 'Elixir da Fúria Cega',
        description: '+4 de PODER, mas -2 de SORTE.',
        rarity: 'epic',
        image: 'img/potions/elixir_furia_cega.png',
        unlockCost: 500,
        stabilityCost: 4,
        applyEffect: (attributes) => {
            attributes.power = (attributes.power || 0) + 4;
            attributes.luck = (attributes.luck || 0) - 2;
        }
    },
    'elixir_montanha': {
        id: 'elixir_montanha',
        name: 'Elixir da Montanha Inabalável',
        description: '+4 de DEFESA, mas -2 de VELOCIDADE.',
        rarity: 'epic',
        image: 'img/potions/elixir_montanha.png',
        unlockCost: 500,
        stabilityCost: 4,
        applyEffect: (attributes) => {
            attributes.defense = (attributes.defense || 0) + 4;
            attributes.moveSpeed = (attributes.moveSpeed || 0) - 2;
        }
    },
    'pacto_do_lich': {
        id: 'pacto_do_lich',
        name: 'Pacto do Lich',
        description: '+3 de DURAÇÃO, mas -3 de VIDA.',
        rarity: 'epic',
        image: 'img/potions/pacto_do_lich.png',
        unlockCost: 500,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.duration = (attributes.duration || 0) + 3;
            attributes.maxHp = (attributes.maxHp || 0) - 3;
        }
    },
    'danca_laminas_quebradas': {
        id: 'danca_laminas_quebradas',
        name: 'Dança das Lâminas Quebradas',
        description: '+3 de RECARGA, mas -3 de PODER.',
        rarity: 'epic',
        image: 'img/potions/danca_laminas.png',
        unlockCost: 500,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.cooldown = (attributes.cooldown || 0) + 3;
            attributes.power = (attributes.power || 0) - 3;
        }
    },
    'concoacao_mestre_tempo': {
        id: 'concoacao_mestre_tempo',
        name: 'Concoção do Mestre do Tempo',
        description: '+4 de RECARGA, mas -2 de DURAÇÃO.',
        rarity: 'epic',
        image: 'img/potions/concoacao_tempo.png',
        unlockCost: 500,
        stabilityCost: 4,
        applyEffect: (attributes) => {
            attributes.cooldown = (attributes.cooldown || 0) + 4;
            attributes.duration = (attributes.duration || 0) - 2;
        }
    },
    'elixir_vidente_cego': {
        id: 'elixir_vidente_cego',
        name: 'Elixir do Vidente Cego',
        description: '+4 de SORTE, mas -2 de PODER.',
        rarity: 'epic',
        image: 'img/potions/elixir_vidente.png',
        unlockCost: 500,
        stabilityCost: 4,
        applyEffect: (attributes) => {
            attributes.luck = (attributes.luck || 0) + 4;
            attributes.power = (attributes.power || 0) - 2;
        }
    },
    'elixir_resistencia_efemera': {
        id: 'elixir_resistencia_efemera',
        name: 'Elixir da Resistência Efémera',
        description: '+3 de VIDA, mas -3 de DURAÇÃO.',
        rarity: 'epic',
        image: 'img/potions/elixir_resistencia.png',
        unlockCost: 500,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.maxHp = (attributes.maxHp || 0) + 3;
            attributes.duration = (attributes.duration || 0) - 3;
        }
    },
    'essencia_mago_batalha': {
        id: 'essencia_mago_batalha',
        name: 'Essência do Mago de Batalha',
        description: '+2 de PODER, mas -1 de DEFESA.',
        rarity: 'rare',
        image: 'img/potions/essencia_batalha.png',
        unlockCost: 250,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.power = (attributes.power || 0) + 2;
            attributes.defense = (attributes.defense || 0) - 1;
        }
    },
    'essencia_vigia_veloz': {
        id: 'essencia_vigia_veloz',
        name: 'Essência do Vigia Veloz',
        description: '+2 de VELOCIDADE, mas -1 de VIDA.',
        rarity: 'rare',
        image: 'img/potions/essencia_vigia.png',
        unlockCost: 250,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.moveSpeed = (attributes.moveSpeed || 0) + 2;
            attributes.maxHp = (attributes.maxHp || 0) - 1;
        }
    },
    'essencia_escudo_runico': {
        id: 'essencia_escudo_runico',
        name: 'Essência do Escudo Rúnico',
        description: '+2 de DEFESA, mas -1 de RECARGA.',
        rarity: 'rare',
        image: 'img/potions/essencia_escudo.png',
        unlockCost: 250,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.defense = (attributes.defense || 0) + 2;
            attributes.cooldown = (attributes.cooldown || 0) - 1;
        }
    },
    'essencia_saltimbanco': {
        id: 'essencia_saltimbanco',
        name: 'Essência do Saltimbanco',
        description: '+2 de SALTO, mas -1 de SORTE.',
        rarity: 'rare',
        image: 'img/potions/essencia_saltimbanco.png',
        unlockCost: 250,
        stabilityCost: 2,
        applyEffect: (attributes) => {
            attributes.jumpPower = (attributes.jumpPower || 0) + 2;
            attributes.luck = (attributes.luck || 0) - 1;
        }
    },
    'essencia_corredor_pesado': {
        id: 'essencia_corredor_pesado',
        name: 'Essência do Corredor Pesado',
        description: '+3 de VELOCIDADE, mas -2 de SALTO.',
        rarity: 'rare',
        image: 'img/potions/essencia_corredor.png',
        unlockCost: 250,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.moveSpeed = (attributes.moveSpeed || 0) + 3;
            attributes.jumpPower = (attributes.jumpPower || 0) - 2;
        }
    },
    'essencia_paciencia_mortal': {
        id: 'essencia_paciencia_mortal',
        name: 'Essência da Paciência Mortal',
        description: '+3 de DURAÇÃO, mas -1 de RECARGA.',
        rarity: 'rare',
        image: 'img/potions/essencia_paciencia.png',
        unlockCost: 250,
        stabilityCost: 3,
        applyEffect: (attributes) => {
            attributes.duration = (attributes.duration || 0) + 3;
            attributes.cooldown = (attributes.cooldown || 0) - 1;
        }
    },
    'troca_equivalente': {
        id: 'troca_equivalente',
        name: 'Poção da Troca Equivalente',
        description: '+2 PODER, +2 DEFESA, mas -2 VELOCIDADE, -2 SALTO.',
        rarity: 'legendary',
        image: 'img/potions/troca_equivalente.png',
        unlockCost: 1000,
        stabilityCost: 5,
        applyEffect: (attributes) => {
            attributes.power = (attributes.power || 0) + 2;
            attributes.defense = (attributes.defense || 0) + 2;
            attributes.moveSpeed = (attributes.moveSpeed || 0) - 2;
            attributes.jumpPower = (attributes.jumpPower || 0) - 2;
        }
    },
    'filtro_sabio_distraido': {
        id: 'filtro_sabio_distraido',
        name: 'Filtro do Sábio Distraído',
        description: '+4 de DURAÇÃO, mas -1 PODER, -1 RECARGA.',
        rarity: 'legendary',
        image: 'img/potions/filtro_sabio.png',
        unlockCost: 1000,
        stabilityCost: 5,
        applyEffect: (attributes) => {
            attributes.duration = (attributes.duration || 0) + 4;
            attributes.power = (attributes.power || 0) - 1;
            attributes.cooldown = (attributes.cooldown || 0) - 1;
        }
    },
    'tonico_gigante_veloz': {
        id: 'tonico_gigante_veloz',
        name: 'Tónico do Gigante Veloz',
        description: '+3 de VIDA, +3 de VELOCIDADE, mas -3 de DEFESA.',
        rarity: 'legendary',
        image: 'img/potions/tonico_gigante.png',
        unlockCost: 1000,
        stabilityCost: 5,
        applyEffect: (attributes) => {
            attributes.maxHp = (attributes.maxHp || 0) + 3;
            attributes.moveSpeed = (attributes.moveSpeed || 0) + 3;
            attributes.defense = (attributes.defense || 0) - 3;
        }
    },
    'bebida_acrobata_vidro': {
        id: 'bebida_acrobata_vidro',
        name: 'Bebida do Acrobata de Vidro',
        description: '+4 de SALTO, mas -2 de DEFESA.',
        rarity: 'legendary',
        image: 'img/potions/bebida_acrobata.png',
        unlockCost: 1000,
        stabilityCost: 4,
        applyEffect: (attributes) => {
            attributes.jumpPower = (attributes.jumpPower || 0) + 4;
            attributes.defense = (attributes.defense || 0) - 2;
        }
    },
    'sangue_do_demonio': {
        id: 'sangue_do_demonio',
        name: 'Sangue do Demónio',
        description: '+5 de PODER, mas -2 em todos os outros atributos.',
        rarity: 'legendary',
        image: 'img/potions/sangue_demonio.png',
        unlockCost: 1000,
        stabilityCost: 6,
        applyEffect: (attributes) => {
            attributes.power = (attributes.power || 0) + 5;
            attributes.cooldown = (attributes.cooldown || 0) - 2;
            attributes.maxHp = (attributes.maxHp || 0) - 2;
            attributes.moveSpeed = (attributes.moveSpeed || 0) - 2;
            attributes.jumpPower = (attributes.jumpPower || 0) - 2;
            attributes.defense = (attributes.defense || 0) - 2;
            attributes.duration = (attributes.duration || 0) - 2;
            attributes.luck = (attributes.luck || 0) - 2;
        }
    },
    'calice_rei_sacrificado': {
        id: 'calice_rei_sacrificado',
        name: 'Cálice do Rei Sacrificado',
        description: '+4 de VIDA, +4 de DEFESA, mas -3 de PODER e -3 de RECARGA.',
        rarity: 'legendary',
        image: 'img/potions/calice_rei.png',
        unlockCost: 1000,
        stabilityCost: 6,
        applyEffect: (attributes) => {
            attributes.maxHp = (attributes.maxHp || 0) + 4;
            attributes.defense = (attributes.defense || 0) + 4;
            attributes.power = (attributes.power || 0) - 3;
            attributes.cooldown = (attributes.cooldown || 0) - 3;
        }
    }
};