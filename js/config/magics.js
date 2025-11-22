// js/config/magics.js

import { PlayerClassType } from '../constants.js';

/**
 * Define o comportamento da magia teleguiada.
 * Esta função será injetada no projétil.
 * @param {Projectile} projectile A instância do projétil a ser atualizada.
 * @param {LevelScene} scene A cena atual para encontrar alvos.
 */
const homingBehavior = (projectile, scene) => {
    const homingRange = 400; 
    let closestEnemy = null;
    let minDistance = homingRange;

    for (const entity of scene.entities) {
        if (entity.type === 'enemy' && !entity.markedForDeletion) {
            const distance = Math.hypot(projectile.x - entity.x, projectile.y - entity.y);
            if (distance < minDistance) {
                minDistance = distance;
                closestEnemy = entity;
            }
        }
    }

    if (closestEnemy) {
        const targetAngle = Math.atan2(closestEnemy.y + closestEnemy.h / 2 - projectile.y, closestEnemy.x + closestEnemy.w / 2 - projectile.x);
        const currentSpeed = Math.hypot(projectile.vx, projectile.vy);
        const turnSpeed = 0.08;

        projectile.vx = projectile.vx * (1 - turnSpeed) + Math.cos(targetAngle) * currentSpeed * turnSpeed;
        projectile.vy = projectile.vy * (1 - turnSpeed) + Math.sin(targetAngle) * currentSpeed * turnSpeed;

        const newSpeed = Math.hypot(projectile.vx, projectile.vy);
        projectile.vx = (projectile.vx / newSpeed) * currentSpeed;
        projectile.vy = (projectile.vy / newSpeed) * currentSpeed;

        projectile.angle = Math.atan2(projectile.vy, projectile.vx);
    }
};


export const MAGICS_DB = {
    '_magic_fogo_fatuo_shard': {
        isInternal: true,
        projectileConfig: {
            damageMultiplier: 0.3,
            duration: 500,
            bounces: 0,
            animations: {
                [PlayerClassType.ARCHMAGE]: { src: 'azrael/fogo_fatuo_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 10, spriteSize: 15 },
                [PlayerClassType.PYROMANCER]: { src: 'camica/fogo_fatuo_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 10, spriteSize: 15 },
                [PlayerClassType.CRYOMANCER]: { src: 'drazek/fogo_fatuo_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 10, spriteSize: 15 }
            }
        }
    },

    'tome_ethereal_hunter': {
        id: 'tome_ethereal_hunter',
        name: 'Tomo do Caçador Etéreo',
        description: 'Os teus projéteis perseguem lentamente o inimigo mais próximo.',
        rarity: 'rare',
        exclusiveTo: null,
        dropImage: 'img/drops/tome_of_homing.png',
        attackSound: 'audio/magic_homing.wav',
        projectileConfig: {
            speedMultiplier: 0.7,
            damageMultiplier: 0.85,
            onUpdate: homingBehavior,
            animations: {
                [PlayerClassType.ARCHMAGE]: { src: 'azrael/homing_projectile.png', maxFrame: 11, frameWidth: 100, frameHeight: 100, fps: 5, spriteSize: 60, reverse: true, flipX: true },
                [PlayerClassType.PYROMANCER]: { src: 'camica/homing_projectile.png', maxFrame: 11, frameWidth: 100, frameHeight: 100, fps: 5, spriteSize: 60, reverse: true, flipX: true },
                [PlayerClassType.CRYOMANCER]: { src: 'drazek/homing_projectile.png', maxFrame: 10, frameWidth: 100, frameHeight: 100, fps: 12, spriteSize: 60, reverse: true, flipX: true }
            }
        }
    },

    'grimorio_dos_ecos_ricocheteantes': {
        id: 'grimorio_dos_ecos_ricocheteantes',
        name: 'Grimório dos Ecos Ricocheteantes',
        description: 'Começa lento, mas ganha velocidade a cada ricochete. Ricocheteia 3 vezes.',
        rarity: 'uncommon',
        exclusiveTo: null,
        dropImage: 'img/drops/magiaricoche.png',
        attackSound: 'audio/magic_ricochet.wav',
        projectileConfig: {
            bounces: 3,
            speedMultiplier: 0.6,
            speedOnBounce: 1.25,
            animations: {
                [PlayerClassType.ARCHMAGE]: { src: 'azrael/ricochete_projectile.png', maxFrame: 5, frameWidth: 192, frameHeight: 150, fps: 1.5, spriteSize: 35 },
                [PlayerClassType.PYROMANCER]: { src: 'camica/ricochete_projectile.png', maxFrame: 5, frameWidth: 192, frameHeight: 150, fps: 1.5, spriteSize: 35 },
                [PlayerClassType.CRYOMANCER]: { src: 'drazek/ricochete_projectile.png', maxFrame: 5, frameWidth: 192, frameHeight: 150, fps: 1.5, spriteSize: 35 }
            }
        }
    },

    'edito_do_conquistador': {
        id: 'edito_do_conquistador',
        name: 'Édito do Conquistador',
        description: 'Dispara um projétil perfurante que aumenta de tamanho e dano a cada inimigo atingido.',
        rarity: 'epic',
        exclusiveTo: null,
        dropImage: 'img/drops/livro_conquistador.png',
        attackSound: 'audio/magic_piercing.wav',
        projectileConfig: {
            pierceCount: 5,
            damageOnPierce: 1.20,
            sizeOnPierce: 1.15,
            speedMultiplier: 0.8,
            animations: {
                [PlayerClassType.ARCHMAGE]: { src: 'azrael/conquistador_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 10, spriteSize: 40 },
                [PlayerClassType.PYROMANCER]: { src: 'camica/conquistador_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 10, spriteSize: 40 },
                [PlayerClassType.CRYOMANCER]: { src: 'drazek/conquistador_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 10, spriteSize: 40 }
            }
        }
    },
    
    'tratado_do_fogo_fatuo': {
        id: 'tratado_do_fogo_fatuo',
        name: 'Tratado do Fogo-Fátuo',
        description: 'O projétil explode ao atingir um inimigo ou ao expirar. A explosão tem chance de libertar estilhaços (maior chance ao matar).',
        rarity: 'rare',
        exclusiveTo: null,
        dropImage: 'img/drops/livro_fogo_fatuo.png',
        attackSound: 'audio/magic_shatter.wav',
        projectileConfig: {
            duration: 2000,
            bounces: 0,
            shatterOnHitChance: 0.2,
            shatterOnKillChance: 0.7,
            shatterOnExpireChance: 0.2,
            shatterCount: [4, 5],
            shatterMagicId: '_magic_fogo_fatuo_shard',
            animations: {
                [PlayerClassType.ARCHMAGE]: { src: 'azrael/fogo_fatuo_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 5, spriteSize: 25 },
                [PlayerClassType.PYROMANCER]: { src: 'camica/fogo_fatuo_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 5, spriteSize: 25 },
                [PlayerClassType.CRYOMANCER]: { src: 'drazek/fogo_fatuo_projectile.png', maxFrame: 8, frameWidth: 23.75, frameHeight: 19, fps: 5, spriteSize: 25 }
            }
        }
    },

    'manual_bomba_relogio': {
        id: 'manual_bomba_relogio',
        name: 'Manual da Bomba-Relógio Arcana',
        description: 'Dispara um projétil que se gruda no primeiro inimigo atingido, explodindo após 2 segundos.',
        rarity: 'epic',
        exclusiveTo: null,
        dropImage: 'img/drops/livro_bomba_relogio.png',
        // --- SONS CORRIGIDOS ---
        attackSound: 'audio/dialogue_blip.wav', // O "tic" inicial ao lançar
        projectileConfig: {
            explosionSound: 'audio/magic_sticky_bomb.wav', // O "boom" final
            loopSound: 'audio/bomb_music_loop.wav',       // A música de tensão que toca APENAS quando está preso
            loopSoundInterval: 1000,                      // Intervalo para a música (se for curta e precisar de loop)
            isSticky: true,
            detonationTime: 2000,
            isExplosive: true,
            explosionRadius: 150,
            damageMultiplier: 2.5,
            speedMultiplier: 0.7,
            animations: {
                [PlayerClassType.ARCHMAGE]: { src: 'azrael/bomba_relogio_projectile.png', maxFrame: 4, frameWidth: 30, frameHeight: 30, fps: 5, spriteSize: 30 },
                [PlayerClassType.PYROMANCER]: { src: 'camica/bomba_relogio_projectile.png', maxFrame: 4, frameWidth: 30, frameHeight: 30, fps: 5, spriteSize: 30 },
                [PlayerClassType.CRYOMANCER]: { src: 'drazek/bomba_relogio_projectile.png', maxFrame: 4, frameWidth: 30, frameHeight: 30, fps: 5, spriteSize: 30 }
            }
        }
    }
};