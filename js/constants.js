// js/constants.js

export const WIDTH = 1280;
export const HEIGHT = 720;
export const GROUND_Y = HEIGHT - 80;
// Gravidade ajustada para tornar a queda menos abrupta
export const GRAVITY = 1600; // Valor original era 2000
export const PROJECTILE_SPEED = 800;

export const GameMode = {
    PLATFORMING: 'PLATFORMING',
    ARENA: 'ARENA',
};

export const GameState = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
    BAG_OPEN: 'BAG_OPEN',
    DEBUG_MENU: 'DEBUG_MENU',
};

export const EntityType = {
    PLAYER: 'player',
    ENEMY: 'enemy',
    PLAYER_PROJECTILE: 'player_projectile',
    ARENA_BARRIER: 'arena_barrier',
    TRIGGER: 'trigger',
    ENEMY_PROJECTILE: 'enemy_projectile',
    PLAYER_EFFECT: 'player_effect',
    // Adicionado para corrigir erro na ExplosionEffect
    ENEMY_EFFECT: 'enemy_effect',
    VISUAL_EFFECT: 'visual_effect', // Para efeitos como o portal
    UI_ELEMENT: 'ui_element' // Para elementos como números flutuantes
};

export const PlayerClassType = {
    ARCHMAGE: 'ARCHMAGE',
    PYROMANCER: 'PYROMANCER',
    CRYOMANCER: 'CRYOMANCER',
};

export const AnimationState = {
    // Comuns
    IDLE: 'idle',
    WALK: 'walk',
    RUN: 'run',
    JUMP: 'jump',
    HURT: 'hurt',
    DEATH: 'dead',

    // Player
    ATTACK_FORWARD: 'attack_forward',
    ATTACK_UP: 'attack_up',

    // Skeleton (Removido se não existir)
    // SPAWN: 'spawn',
    // ATTACK: 'attack',
    // CHARGE: 'charge',

    // Bat
    FLYING: 'flying',

    // Ghost
    SPAWN: 'spawn', // Adicionado para Ghost
    ATTACK: 'attack', // Adicionado para Ghost

    // Vexian
    FALL: 'fall', // Adicionado para Vexian
    DASH: 'dash', // Adicionado para Vexian
    ATTACK_1: 'attack_1', // Adicionado para Vexian (Melee)
    ATTACK_2: 'attack_2', // Adicionado para Vexian (Ranged)
};