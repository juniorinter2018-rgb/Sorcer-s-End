import { PlayerClassType, AnimationState } from '../constants.js';

export const WIZARD_CLASSES = [
    {
        id: PlayerClassType.ARCHMAGE,
        name: "AZRAEL",
        title: "O Tecelão Arcano",
        description: "Um mestre das artes arcanas, versátil e com um toque de sorte. Os seus feitiços são eficazes e duradouros.",
        color: '#8a2be2',
        image: './img/15.png',
        deathSound: 'audio/azrael_death.wav',
        hurtSound: 'audio/azrael_hurt.wav',
        attackSound: 'audio/azrael_attack.wav',
        projectileAnimation: {
            src: 'azrael/magic.png',
            maxFrame: 6,
            frameWidth: 459,
            frameHeight: 425,
            fps: 5,
            spriteSize: 60
        },
        attributes: {
            power: 4, cooldown: 4, maxHp: 3, moveSpeed: 3,
            jumpPower: 4, defense: 3, duration: 4, luck: 4,
        },
        animations: {
            [AnimationState.IDLE]: { src: 'img/azrael/Idle_corrigido.png', maxFrame: 8, fps: 8, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.RUN]: { src: 'img/azrael/Run.png', maxFrame: 7, fps: 12, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.JUMP]: { src: 'img/azrael/Jump.png', maxFrame: 6, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_FORWARD]: { src: 'img/azrael/Attack_2.png', maxFrame: 7, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_UP]: { src: 'img/azrael/Attack_1.png', maxFrame: 7, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.HURT]: { src: 'img/azrael/hurt.png', maxFrame: 4, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.DEATH]: { src: 'img/azrael/Dead.png', maxFrame: 7, fps: 10, loop: false, spriteW: 128, spriteH: 128 }
        },
        unlockCost: 0,
        isUnlocked: true
    },
    {
        id: PlayerClassType.PYROMANCER,
        name: "CAMICA",
        title: "A Fúria Cinzenta",
        description: "Focada em dano massivo e rápido. O que lhe falta em resistência, compensa em poder de fogo bruto e velocidade.",
        color: '#ff4500',
        image: './img/18.png',
        deathSound: 'audio/camica_death.wav',
        hurtSound: 'audio/camica_hurt.wav',
        attackSound: 'audio/camica_attack.wav',
        projectileAnimation: {
            src: 'camica/fire.png',
            maxFrame: 12,
            frameWidth: 64,
            frameHeight: 64,
            fps: 12,
            spriteSize: 64,
            loopStart: 2,
            loopEnd: 4,
            impactStart: 5
        },
        attributes: {
            power: 5, cooldown: 3, maxHp: 2, moveSpeed: 4,
            jumpPower: 3, defense: 1, duration: 2, luck: 3,
        },
        animations: { 
            [AnimationState.IDLE]: { src: 'img/camica/Idle.png', maxFrame: 7, fps: 7, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.RUN]: { src: 'img/camica/Run.png', maxFrame: 8, fps: 12, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.JUMP]: { src: 'img/camica/Jump.png', maxFrame: 8, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_FORWARD]: { src: 'img/camica/ataque1.png', maxFrame: 2, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_UP]: { src: 'img/camica/ataque1.png', maxFrame: 2, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.HURT]: { src: 'img/camica/Hurt.png', maxFrame: 3, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.DEATH]: { src: 'img/camica/Dead.png', maxFrame: 5, fps: 10, loop: false, spriteW: 128, spriteH: 128 }
        },
        unlockCost: 100,
        isUnlocked: false
    },
    {
        id: PlayerClassType.CRYOMANCER,
        name: "ZEK",
        title: "O Guardião do Inverno",
        description: "Uma muralha de gelo. Lento e com pouco poder bruto, mas a sua capacidade de sobrevivência é inigualável e os seus efeitos de controlo perduram.",
        color: '#00ced1',
        image: './img/17.png',
        deathSound: 'audio/zek_death.wav',
        hurtSound: 'audio/zek_hurt.wav',
        attackSound: 'audio/zek_attack.wav',
        projectileAnimation: {
            src: 'drazek/ice.png',
            maxFrame: 4,
            frameWidth: 100,
            frameHeight: 100,
            fps: 6,
            spriteSize: 80
        },
        attributes: {
            power: 2, cooldown: 5, maxHp: 5, moveSpeed: 2,
            jumpPower: 2, defense: 5, duration: 5, luck: 2,
        },
        animations: {
            [AnimationState.IDLE]: { src: 'img/drazek/ZECK_IDLE.png', maxFrame: 8, fps: 8, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.RUN]: { src: 'img/drazek/Run.png', maxFrame: 8, fps: 12, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.JUMP]: { src: 'img/drazek/Jump.png', maxFrame: 7, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_FORWARD]: { src: 'img/drazek/Attack_2.png', maxFrame: 9, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_UP]: { src: 'img/drazek/Attack_1.png', maxFrame: 7, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.HURT]: { src: 'img/drazek/Hurt.png', maxFrame: 4, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.DEATH]: { src: 'img/drazek/Dead.png', maxFrame: 4, fps: 10, loop: false, spriteW: 128, spriteH: 128 }
        },
        unlockCost: 100,
        isUnlocked: false
    }
];