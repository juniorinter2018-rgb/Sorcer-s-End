import { EntityType, GRAVITY, PROJECTILE_SPEED, AnimationState, WIDTH, PlayerClassType } from '../constants.js';
import { Projectile } from './projectile.js';
import { HABILIDADES_DB } from '../config/habilidades.js';
import { SANCTUARY_UPGRADES } from '../config/sanctuary_upgrades.js';
import { PhysicsEntity } from './physicsEntity.js';
import { ArcaneRupture } from './effects/ArcaneRupture.js';
import { GreyFuryBlade } from './effects/GreyFuryBlade.js';
import { POTIONS_DB } from '../config/potions.js';
import { MAGICS_DB } from '../config/magics.js';

class PlayerStats {
    constructor() {
        this.moveSpeed = 300; this.jumpPower = 700; this.maxHp = 80;
        this.defense = 0; this.power = 1.0; this.cooldown = 1.0;
        this.duration = 1.0; this.luck = 1.0;
        
        this.baseAttributes = {};
        this.initialRunAttributes = {};
        
        this.secondJumpPower = 600; this.maxJumps = 2; this.dashSpeed = 1000;
        this.dashDuration = 150; this.dashCooldown = 800; this.attackCooldown = 500;
        this.currentHp = 80; this.revives = 0; this.lifesteal = 0;
        this.projectilePierce = 0; this.hpRegen = 0; this.flatDamageReduction = 0;
        this.healingMultiplier = 1; this.shield = 0;
        this.level = 1; this.exp = 0; this.expToNext = 100;
        this.essences = 0; this.expMultiplier = 1.0; this.killCount = 0;
        this.specialAttackCharge = 0; this.maxSpecialAttackCharge = 100;

        this.activeHabilidades = new Set();
        this.activePocoes = new Set();
        this.maxStability = 10;
        this.currentStability = 10;
        
        this.projectileSpeedMultiplier = 1.0; this.critChance = 0.05; this.critMultiplier = 1.5;
        this.buffs = []; this.debuffs = [];

        this.isPoisoned = false;
        this.poisonTimer = 0;
        this.poisonDamagePerSecond = 0;
        this.poisonTickTimer = 0;

        this.isGravityDebuffed = false;
        this.gravityDebuffTimer = 0;
        this.originalJumpPower = this.jumpPower;
        this.originalGravityMultiplier = 1.0;
        this.gravityDebuffJumpMultiplier = 0.6;
        this.gravityDebuffGravityMultiplier = 1.5;
        
        this.isSlowed = false;
        this.slowTimer = 0;
        this.slowMultiplier = 1.0;
        this.originalMoveSpeed = this.moveSpeed;
        
        this.isGlacialEraActive = false;
        this.glacialEraTimer = 0;
        this.glacialTickTimer = 0;
        this.glacialDamageMultiplier = 1.0;

        this.isUsingSpecial = false;
        this.specialTimer = 0;
        this.specialPath = [];
    }
}

export class Player extends PhysicsEntity {
    constructor(startX, startY, scene, selectedCharacter) {
        super(startX, startY, 40, 60);
        this.type = EntityType.PLAYER;
        this.stats = new PlayerStats();
        this.scene = scene;
        this.selectedCharacter = selectedCharacter;
        this.ProjectileClass = Projectile;
        this.activeMagic = null;
        this.projectileAnimation = selectedCharacter?.projectileAnimation;
        this.currentSurface = null;
        this.habilidadeTimers = {};

        this.deathSound = selectedCharacter?.deathSound || null;
        this.hurtSound = selectedCharacter?.hurtSound || 'audio/player_hurt.wav';
        this.attackSound = selectedCharacter?.attackSound || 'audio/azrael_attack.wav';

        this.walkSoundTimer = 0;
        this.walkSoundInterval = 350;

        if (selectedCharacter && selectedCharacter.attributes) {
            this.stats.baseAttributes = { ...selectedCharacter.attributes };
        }
        
        this.applySanctuaryUpgrades();
        this.recalculateStats();
        this.stats.currentHp = this.stats.maxHp;

        const defaultAnimations = {
            [AnimationState.IDLE]: { src: 'img/azrael/Idle_corrigido.png', maxFrame: 8, fps: 8, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.RUN]: { src: 'img/azrael/Run.png', maxFrame: 7, fps: 12, loop: true, spriteW: 128, spriteH: 128 },
            [AnimationState.JUMP]: { src: 'img/azrael/Jump.png', maxFrame: 6, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_FORWARD]: { src: 'img/azrael/Attack_2.png', maxFrame: 7, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.ATTACK_UP]: { src: 'img/azrael/Attack_1.png', maxFrame: 7, fps: 15, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.HURT]: { src: 'img/azrael/hurt.png', maxFrame: 4, fps: 10, loop: false, spriteW: 128, spriteH: 128 },
            [AnimationState.DEATH]: { src: 'img/azrael/Dead.png', maxFrame: 7, fps: 10, loop: false, spriteW: 128, spriteH: 128 }
        };
        this.animations = selectedCharacter?.animations || defaultAnimations;
        Object.values(this.animations).forEach(anim => { anim.spriteSheet = new Image(); anim.spriteSheet.src = anim.src; });
        this.currentState = AnimationState.IDLE;
        this.frameX = 0; this.frameTimer = 0;
        this.lastMoveDir = 1; this.jumpsLeft = this.stats.maxJumps;
        this.isDashing = false; this.dashTimer = 0; this.lastDashTime = -Infinity;
        this.lastAttackTime = 0; this.isInvulnerable = false; this.invulnerabilityTimer = 0;
        this.worldMouse = { x: 0, y: 0 };

        this.isUsingSpecial = false;
        this.specialTimer = 0;
        this.specialPath = [];
        
        // Flag para controlar o estado de cast (imobilidade/voo)
        this.isCastingSpecial = false;
        
        this.specialParticles = [];

        this.visualYOffset = 0;
    }

    recalculateStats() {
        let finalAttributes = { ...this.stats.baseAttributes };
        
        this.stats.activePocoes.forEach(potionId => {
            const potionData = POTIONS_DB[potionId];
            if (potionData && potionData.applyEffect) {
                potionData.applyEffect(finalAttributes);
            }
        });
        
        this.stats.initialRunAttributes = { ...finalAttributes };
        
        const oldMaxHp = this.stats.maxHp;
        
        this.stats.power = 1.0 + (finalAttributes.power - 1) * 0.10;
        this.stats.cooldown = 1.0 - (finalAttributes.cooldown - 1) * 0.04;
        this.stats.maxHp = 80 + (finalAttributes.maxHp - 1) * 10;
        this.stats.moveSpeed = 300 + (finalAttributes.moveSpeed - 1) * 15;
        this.stats.jumpPower = 700 + (finalAttributes.jumpPower - 1) * 25;
        this.stats.defense = 0.0 + (finalAttributes.defense - 1) * 0.03;
        this.stats.duration = 1.0 + (finalAttributes.duration - 1) * 0.08;
        this.stats.luck = 1.0 + (finalAttributes.luck - 1) * 0.10;
        
        this.applySanctuaryUpgrades();

        if (this.stats.maxHp > oldMaxHp) {
            this.scene.game.uiManager.triggerMaxHpIncreaseEffect();
        }
        
        this.stats.currentHp = Math.min(this.stats.currentHp, this.stats.maxHp);
        
        this.stats.originalJumpPower = this.stats.jumpPower;
        this.stats.originalMoveSpeed = this.stats.moveSpeed;
    }

    applySanctuaryUpgrades() {
        const dataManager = this.scene.game.dataManager;
        for (const upgradeId in SANCTUARY_UPGRADES) {
            const level = dataManager.getUpgradeLevel(upgradeId);
            if (level > 0) SANCTUARY_UPGRADES[upgradeId].applyEffect(this.stats, level);
        }
        
        this.stats.currentHp = Math.min(this.stats.currentHp, this.stats.maxHp);
        this.stats.currentStability = this.stats.maxStability;
    }

    equipHabilidade(id) {
        const data = HABILIDADES_DB[id];
        if (!data || this.stats.currentStability < data.stabilityCost) return;
        
        this.stats.currentStability -= data.stabilityCost;
        this.stats.activeHabilidades.add(id);
        
        if (data.applyEffect) data.applyEffect(this.stats);
        if (data.onEquip) data.onEquip(this);
    }
    
    unequipHabilidade(id) {
        const data = HABILIDADES_DB[id];
        if (!data || !this.stats.activeHabilidades.has(id)) return;
        
        this.stats.currentStability += data.stabilityCost;
        this.stats.activeHabilidades.delete(id);
        
        if (data.removeEffect) data.removeEffect(this.stats);
        if (data.onUnequip) data.onUnequip(this);
    }

    equipPocao(id) {
        const data = POTIONS_DB[id];
        if (!data || this.stats.currentStability < data.stabilityCost) return;

        this.stats.currentStability -= data.stabilityCost;
        this.stats.activePocoes.add(id);
        this.recalculateStats();
    }
    
    unequipPocao(id) {
        const data = POTIONS_DB[id];
        if (!data || !this.stats.activePocoes.has(id)) return;

        this.stats.currentStability += data.stabilityCost;
        this.stats.activePocoes.delete(id);
        this.recalculateStats();
    }

    applyKnockback(forceX, forceY) {
        this.vx = forceX;
        this.vy = forceY;
        this.onGround = false;
        this.jumpsLeft = this.stats.maxJumps -1;
    }

    equipMagic(magicId) {
        this.activeMagic = MAGICS_DB[magicId];
    }

    update(deltaTime, input, collidables, worldMouse, unscaledDeltaTime) {
        if (this.currentState === AnimationState.DEATH) {
            this.updateAnimation(deltaTime); return null;
        }
        
        const newEntities = [];
        this.worldMouse = worldMouse;

        if (this.isUsingSpecial) {
            this.specialTimer -= unscaledDeltaTime * 1000;
            
            this.updateSpecialParticles(unscaledDeltaTime);
            
            if (this.specialPath.length === 0 || Math.hypot(worldMouse.x - this.specialPath[this.specialPath.length - 1].x, worldMouse.y - this.specialPath[this.specialPath.length - 1].y) > 10) {
                this.specialPath.push({ x: worldMouse.x, y: worldMouse.y });
            }

            if (this.specialTimer <= 0) {
                this.executeSpecialAttack(newEntities);
            }
        }
        
        if (this.stats.isGlacialEraActive) {
            this.stats.glacialEraTimer -= deltaTime;
            this.stats.glacialTickTimer -= deltaTime;

            if (this.stats.glacialTickTimer <= 0) {
                this.scene.game.events.emit('glacialEra:tick');
                this.stats.glacialTickTimer = 2.6;
            }

            if (this.stats.glacialEraTimer <= 0) {
                this.stats.isGlacialEraActive = false;
                this.stats.glacialDamageMultiplier = 1.0;
                this.scene.game.events.emit('glacialEra:end');
            }
        }
        
        this.updatePassiveEffects(deltaTime);
        this.updateHabilidadeTimers(deltaTime);
        if (this.currentState === AnimationState.HURT) {
            this.updateAnimation(deltaTime);
            this.applyPhysics(deltaTime, collidables, input);
            return null;
        }

        if (!this.isUsingSpecial && !this.isCastingSpecial) {
            this.handleAttack(input, newEntities);
            this.handleSpecialAttack(input, newEntities);
        }

        if (this.isDashing) this.updateDash(deltaTime);
        else if (!this.isUsingSpecial) this.updateMovement(deltaTime, input);
        else if (this.isUsingSpecial) {
            this.vx = 0;
            this.setState(AnimationState.ATTACK_FORWARD);
        }
        
        if (this.isInvulnerable) this.updateInvulnerability(deltaTime);
        
        if (!this.isUsingSpecial && !this.isCastingSpecial) {
            const isAttacking = [AnimationState.ATTACK_FORWARD, AnimationState.ATTACK_UP].includes(this.currentState);
            if (!this.isDashing && !isAttacking) {
                this.setState(this.onGround ? (this.vx !== 0 ? AnimationState.RUN : AnimationState.IDLE) : AnimationState.JUMP);
            }
        } else if (this.isCastingSpecial) {
            // Mantém a animação atual ou força uma específica se necessário
        }

        this.updateAnimation(deltaTime);
        this.applyPhysics(deltaTime, collidables, input);
        return newEntities.length > 0 ? newEntities : null;
    }

    updateSpecialParticles(unscaledDeltaTime) {
        for (let i = 0; i < 4; i++) {
            this.specialParticles.push({
                x: this.worldMouse.x + (Math.random() - 0.5) * 10,
                y: this.worldMouse.y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 80,
                vy: (Math.random() * 80) + 20,
                life: 1.0,
                decay: Math.random() * 2.0 + 1.0,
                size: Math.random() * 3 + 2,
                color: Math.random() < 0.3 ? '#ffffff' : (Math.random() < 0.6 ? '#ffd700' : '#ff4500')
            });
        }

        for (let i = this.specialParticles.length - 1; i >= 0; i--) {
            let p = this.specialParticles[i];
            p.x += p.vx * unscaledDeltaTime;
            p.y += p.vy * unscaledDeltaTime;
            p.life -= p.decay * unscaledDeltaTime;

            if (p.life <= 0) {
                this.specialParticles.splice(i, 1);
            }
        }
    }

    updateHabilidadeTimers(deltaTime) {
        for (const key in this.habilidadeTimers) {
            const habilidade = this.habilidadeTimers[key];
            habilidade.timer -= deltaTime * 1000;
            if (habilidade.timer <= 0) {
                habilidade.logic(this);
                habilidade.timer = habilidade.interval;
            }
        }
    }

    heal(amount) {
        const finalHeal = amount * this.stats.healingMultiplier;
        this.stats.currentHp = Math.min(this.stats.maxHp, this.stats.currentHp + finalHeal);
        if (amount > 0) {
            this.scene.game.uiManager.triggerHealEffect();
        }
        return finalHeal;
    }

    addShield(amount) { this.stats.shield += amount; }

    updatePassiveEffects(deltaTime) {
        this.updateHpRegen(deltaTime);
        this.updatePoison(deltaTime);
        this.updateGravityDebuff(deltaTime);
        this.updateSlow(deltaTime);
    }

    updateHpRegen(deltaTime) { if (this.stats.hpRegen > 0) { this.heal(this.stats.hpRegen * deltaTime); } }

    applyPoison(duration, damagePerSecond) {
        this.stats.isPoisoned = true;
        this.stats.poisonTimer = Math.max(this.stats.poisonTimer, duration);
        this.stats.poisonDamagePerSecond = Math.max(this.stats.poisonDamagePerSecond, damagePerSecond);
        this.stats.poisonTickTimer = 1000;
    }

    updatePoison(deltaTime) {
        if (!this.stats.isPoisoned) return;

        this.stats.poisonTimer -= deltaTime * 1000;
        this.stats.poisonTickTimer -= deltaTime * 1000;

        if (this.stats.poisonTickTimer <= 0) {
            this.takeDamage(this.stats.poisonDamagePerSecond, true);
            this.stats.poisonTickTimer = 1000;
        }

        if (this.stats.poisonTimer <= 0) {
            this.stats.isPoisoned = false;
            this.stats.poisonDamagePerSecond = 0;
        }
    }

    applyGravityDebuff(duration) {
        this.stats.isGravityDebuffed = true;
        this.stats.gravityDebuffTimer = Math.max(this.stats.gravityDebuffTimer, duration);
        this.stats.jumpPower = this.stats.originalJumpPower * this.stats.gravityDebuffJumpMultiplier;
    }

    updateGravityDebuff(deltaTime) {
        if (!this.stats.isGravityDebuffed) return;

        this.stats.gravityDebuffTimer -= deltaTime * 1000;

        if (this.stats.gravityDebuffTimer <= 0) {
            this.stats.isGravityDebuffed = false;
            this.stats.jumpPower = this.stats.originalJumpPower;
        }
    }

    applySlow(duration, multiplier) {
        this.stats.isSlowed = true;
        this.stats.slowTimer = Math.max(this.stats.slowTimer, duration);
        this.stats.slowMultiplier = multiplier;
        this.stats.moveSpeed = this.stats.originalMoveSpeed * this.stats.slowMultiplier;
    }

    updateSlow(deltaTime) {
        if (!this.stats.isSlowed) return;

        this.stats.slowTimer -= deltaTime * 1000;

        if (this.stats.slowTimer <= 0) {
            this.stats.isSlowed = false;
            this.stats.moveSpeed = this.stats.originalMoveSpeed;
            this.stats.slowMultiplier = 1.0;
        }
    }


    handleAttack(input, newEntities) {
        if (this.isCastingSpecial) return; // Bloqueia ataque durante o especial
        if (!input || !input.mouse.down || (performance.now() - this.lastAttackTime <= this.stats.attackCooldown)) return;

        this.lastAttackTime = performance.now();

        const soundToPlay = this.activeMagic?.attackSound || this.attackSound;
        const soundVolume = this.activeMagic ? 0.4 : 0.7;

        if (soundToPlay) {
            this.scene.game.audioManager.playSoundEffect(soundToPlay, soundVolume);
        }

        const angle = Math.atan2(this.worldMouse.y - (this.y + this.h / 2), this.worldMouse.x - (this.x + this.w / 2));
        this.lastMoveDir = (this.worldMouse.x > this.x + this.w / 2) ? 1 : -1;
        if (this.onGround && this.vx === 0) {
            this.setState(angle > -2.35 && angle < -0.78 ? AnimationState.ATTACK_UP : AnimationState.ATTACK_FORWARD);
        }
        let projectileConfig = this.activeMagic ? this.activeMagic.projectileConfig : {};
        const speedMultiplier = projectileConfig.speedMultiplier || 1.0;
        const damageMultiplier = projectileConfig.damageMultiplier || 1.0;
        const vx = Math.cos(angle) * PROJECTILE_SPEED * this.stats.projectileSpeedMultiplier * speedMultiplier;
        const vy = Math.sin(angle) * PROJECTILE_SPEED * this.stats.projectileSpeedMultiplier * speedMultiplier;
        
        let damage = (10 * this.stats.power) * damageMultiplier * this.stats.glacialDamageMultiplier;
        
        let isCritical = Math.random() < this.stats.critChance;
        if (isCritical) damage *= this.stats.critMultiplier;
        let animationData = this.projectileAnimation;
        if (projectileConfig.animations) {
            animationData = projectileConfig.animations[this.scene.selectedCharacter.id];
        }
        const projectileOptions = {
            pierceCount: this.stats.projectilePierce,
            ...projectileConfig,
            animationData: animationData
        };
        if (this.activeMagic?.id === 'grimorio_dos_ecos_ricocheteantes') {
            projectileOptions.bounceSound = this.activeMagic.attackSound;
        }

        const projectile = new Projectile(this.x + this.w / 2, this.y + this.h / 2, vx, vy, damage, projectileOptions);
        projectile.isCritical = isCritical;
        newEntities.push(projectile);
    }

    handleSpecialAttack(input, newEntities) {
        if (this.isCastingSpecial) return; // Evita múltiplos casts
        if (input.keys['q']) {
            if (this.isUsingSpecial) {
                this.executeSpecialAttack(newEntities);
            } else if (this.stats.specialAttackCharge >= this.stats.maxSpecialAttackCharge) {
                this.useSpecialAttack(newEntities);
            }
            input.keys['q'] = false;
        }
    }

    useSpecialAttack(newEntities) {
        this.scene.game.uiManager.triggerSpecialAttackEffect();
        
        if (this.selectedCharacter.id === PlayerClassType.CRYOMANCER) {
            this.stats.specialAttackCharge = 0;
            this.stats.isGlacialEraActive = true;
            this.stats.glacialEraTimer = 10.0;
            this.stats.glacialTickTimer = 2.6;
            this.stats.glacialDamageMultiplier = 2.7;
            this.scene.game.events.emit('glacialEra:start');
        
        } else if (this.selectedCharacter.id === PlayerClassType.ARCHMAGE) {
            this.stats.specialAttackCharge = 0;
            const consumedEssences = Math.floor(this.stats.essences);
            this.stats.essences = 0;
            
            // --- MODIFICAÇÃO: Imobilizar e Invulnerabilidade ---
            this.isCastingSpecial = true;
            this.vx = 0;
            this.vy = 0; // Para o movimento vertical imediatamente (flutua)
            this.isInvulnerable = true;
            this.setState(AnimationState.ATTACK_UP); 
            
            const baseDamage = 200 * this.stats.power;
            const essenceDamage = consumedEssences * 2 * this.stats.power;
            const totalDamage = baseDamage + essenceDamage;
            
            const baseRadius = 300;
            const essenceRadius = consumedEssences * 1.5;
            const totalRadius = Math.min(baseRadius + essenceRadius, 800);
            
            const vortexDuration = 500;
            const explosionDuration = 300;

            this.scene.game.events.emit('specialAttack:vortex', { 
                x: this.x + this.w / 2, 
                y: this.y + this.h / 2, 
                radius: totalRadius, 
                duration: vortexDuration 
            });
            
            setTimeout(() => {
                this.scene.game.events.emit('specialAttack:explosion', { 
                    x: this.x + this.w / 2, 
                    y: this.y + this.h / 2, 
                    radius: totalRadius, 
                    duration: explosionDuration, 
                    color: this.selectedCharacter.color 
                });
            }, vortexDuration);
            
            // --- MODIFICAÇÃO: Libertar o jogador após a explosão ---
            setTimeout(() => {
                this.isCastingSpecial = false;
                this.isInvulnerable = false;
                this.setState(AnimationState.IDLE);
            }, vortexDuration + explosionDuration);

            const rupture = new ArcaneRupture(
                this.x + this.w / 2, 
                this.y + this.h / 2, 
                totalRadius, 
                totalDamage, 
                this.scene,
                this.selectedCharacter.color,
                vortexDuration,
                explosionDuration
            );
            newEntities.push(rupture);
            
        } else if (this.selectedCharacter.id === PlayerClassType.PYROMANCER) {
            this.stats.specialAttackCharge = 0;
            this.isUsingSpecial = true;
            this.specialTimer = 5000; // TEMPO AUMENTADO PARA 5 SEGUNDOS
            this.specialPath = [];
            this.specialParticles = []; 
            this.scene.game.enterSlowMotion(0.1);
            this.scene.game.audioManager.playSoundEffect('audio/fire_charge.wav', 0.5);
        }
    }

    executeSpecialAttack(newEntities) {
        if (!this.isUsingSpecial) return;

        this.isUsingSpecial = false;
        this.scene.game.exitSlowMotion();
        
        if (this.specialPath.length > 1) {
            const damage = 50 * this.stats.power;
            const blade = new GreyFuryBlade(this, this.specialPath, damage);
            newEntities.push(blade);
        }
        
        this.specialPath = [];
        this.specialParticles = []; 
    }

    chargeSpecialAttack(amount) { this.stats.specialAttackCharge = Math.min(this.stats.maxSpecialAttackCharge, this.stats.specialAttackCharge + amount); }

    updateMovement(deltaTime, input) {
        // --- MODIFICAÇÃO: Bloqueio de movimento ---
        if (this.isCastingSpecial) {
            this.vx = 0;
            return;
        }

        let moveDir = (input.keys['a'] || input.keys['arrowleft']) ? -1 : (input.keys['d'] || input.keys['arrowright']) ? 1 : 0;
        this.vx = moveDir * this.stats.moveSpeed;

        if (moveDir !== 0) {
            this.lastMoveDir = moveDir;
            if (this.onGround) {
                this.walkSoundTimer -= deltaTime * 1000;
                if (this.walkSoundTimer <= 0) {
                    this.scene.game.audioManager.playSoundEffect('audio/walk.wav', 0.3);
                    this.walkSoundTimer = this.walkSoundInterval;
                }
            }
        } else {
            this.walkSoundTimer = 0;
        }

        this.handleJumpAndDash(input);
    }
    gainExp(amount) {
        this.stats.exp += amount * this.stats.expMultiplier;
        while (this.stats.exp >= this.stats.expToNext) this.levelUp();
    }

    levelUp() {
        this.stats.exp -= this.stats.expToNext;
        this.stats.level++;
        this.stats.expToNext = Math.floor(this.stats.expToNext * 1.5);
        this.heal(this.stats.maxHp * 0.25);
        this.scene.game.uiManager.triggerLevelUpEffect();
        this.scene.game.audioManager.playSoundEffect('audio/level_up.wav', 0.8);
    }

    onKill(enemy) { this.stats.killCount++; this.chargeSpecialAttack(10); }

    takeDamage(amount, sourceIsProjectile = false, attacker = null) {
        if (this.isInvulnerable || this.currentState === AnimationState.DEATH) return 0;
        
        if (this.isUsingSpecial) {
            this.isUsingSpecial = false;
            this.specialPath = [];
            this.specialParticles = [];
            this.scene.game.exitSlowMotion();
        }

        this.scene.game.audioManager.playSoundEffect(this.hurtSound, 0.7);

        if (amount > 0) { this.scene.game.uiManager.triggerDamageEffect(); }
        if (this.stats.shield > 0) {
            const damageToShield = Math.min(this.stats.shield, amount);
            this.stats.shield -= damageToShield;
            amount -= damageToShield;
            if (amount <= 0) return 0;
        }
        let finalDamage = Math.max(0, amount * (1 - this.stats.defense) - this.stats.flatDamageReduction);
        if (finalDamage < 1 && amount > 0) finalDamage = 1;
        this.stats.currentHp -= finalDamage;
        this.setState(AnimationState.HURT);
        this.isInvulnerable = true;
        this.invulnerabilityTimer = 1000;
        if (this.stats.currentHp <= 0) {
            if (this.stats.revives > 0) {
                this.stats.revives--;
                this.stats.currentHp = this.stats.maxHp * 0.5;
                this.isInvulnerable = true; this.invulnerabilityTimer = 3000;
            } else {
                this.stats.currentHp = 0;
                this.die();
            }
        }
        return finalDamage;
    }

    die() {
        if (this.currentState !== AnimationState.DEATH) {
            this.setState(AnimationState.DEATH);
            this.vx = 0; this.vy = 0;

            if (this.deathSound) {
                this.scene.game.audioManager.playSoundEffect(this.deathSound, 0.8);
            }

            setTimeout(() => this.scene.gameOver(), 1500);
        }
    }

    updateAnimation(deltaTime) {
        const anim = this.animations[this.currentState];
        if (!anim) return;
        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer >= 1000 / anim.fps) {
            this.frameTimer = 0;
            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else if (anim.loop) {
                this.frameX = 0;
            } else if ([AnimationState.HURT, AnimationState.ATTACK_FORWARD, AnimationState.ATTACK_UP].includes(this.currentState)) {
                // Se estiver castando especial, não volta para IDLE/RUN automaticamente
                if (!this.isCastingSpecial) {
                    this.setState(this.onGround ? (this.vx !== 0 ? AnimationState.RUN : AnimationState.IDLE) : AnimationState.JUMP);
                }
            }
        }
    }

    handleJumpAndDash(input) {
        if (this.isCastingSpecial) return; // Bloqueia pulo e dash durante o especial

        if ((input.keys[' '] || input.keys['w'] || input.keys['arrowup']) && this.jumpsLeft > 0) {
            this.performJump();
            input.keys[' '] = input.keys['w'] = input.keys['arrowup'] = false;
        }
        if (input.keys['shift'] && (performance.now() - this.lastDashTime) > this.stats.dashCooldown) {
            this.startDash();
            input.keys['shift'] = false;
        }
    }

    setState(newState) { if (this.currentState !== newState) { this.currentState = newState; this.frameX = 0; this.frameTimer = 0; } }

    startDash() {
        this.scene.game.audioManager.playSoundEffect('audio/dash.wav', 0.7);
        this.lastDashTime = performance.now();
        this.isDashing = true;
        this.dashTimer = this.stats.dashDuration;
        this.isInvulnerable = true;
    }

    updateDash(deltaTime) {
        this.dashTimer -= deltaTime * 1000;
        if (this.dashTimer <= 0) {
            this.isDashing = false;
            this.isInvulnerable = false;
        }
    }
    updateInvulnerability(deltaTime) {
        if (this.isDashing || this.isCastingSpecial) return; // Mantém invulnerabilidade se estiver castando
        this.invulnerabilityTimer -= deltaTime * 1000;
        if (this.invulnerabilityTimer <= 0) this.isInvulnerable = false;
    }

    performJump() {
        if (this.jumpsLeft > 0) {
            this.scene.game.audioManager.playSoundEffect('audio/jump.wav', 0.5);
            this.onGround = false;
            this.vy = -this.stats.jumpPower;
            this.jumpsLeft--;
        }
    }

    applyPhysics(deltaTime, collidables, input) {
        if (this.isCastingSpecial) {
            // --- MODIFICAÇÃO: Se estiver no especial, zera movimento e ignora gravidade ---
            this.vx = 0;
            this.vy = 0;
        } else if (this.isDashing) {
            this.vx = this.lastMoveDir * this.stats.dashSpeed;
            this.vy = 0;
        }

        const effectiveGravity = GRAVITY * (this.stats.isGravityDebuffed ? this.stats.gravityDebuffGravityMultiplier : this.stats.originalGravityMultiplier);

        // --- MODIFICAÇÃO: Não aplica gravidade se estiver castando especial ---
        if (!this.onGround && !this.isDashing && !this.isCastingSpecial) {
            this.vy += effectiveGravity * deltaTime;
        }

        this.x += this.vx * deltaTime;
        if (this.x < 0) {
            this.x = 0;
            this.vx *= -0.5;
        } else if (this.x + this.w > WIDTH) {
            this.x = WIDTH - this.w;
            this.vx *= -0.5;
        }

        this.y += this.vy * deltaTime;
        this.checkVerticalCollisions(collidables, deltaTime, input);


        this.checkThinPlatformPassThrough(collidables, input);

        this.checkHorizontalCollisions(collidables);
        this.checkLevelBounds();
    }


    checkVerticalCollisions(collidables, deltaTime, input) {
        const wasOnGround = this.onGround;
        this.onGround = false;
        this.currentSurface = null;

        for (const platform of collidables) {

            if (platform.isSolid === false) continue;

            const isFalling = this.vy >= 0;
            const isHorizontallyAligned = this.x < platform.x + platform.w && this.x + this.w > platform.x;

            if (isFalling && isHorizontallyAligned) {
                const entityBottom = this.y + this.h;
                const prevEntityBottom = entityBottom - (this.vy * (deltaTime || 1/60));

                if (prevEntityBottom <= platform.y && entityBottom >= platform.y) {

                     if (platform.type === 'thin' && input && (input.keys['s'] || input.keys['arrowdown'])) {
                        continue;
                     }

                    if (platform.type === 'ground' || platform.type === 'thin') {
                        this.y = platform.y - this.h;
                        this.vy = 0;
                        this.onGround = true;
                        this.currentSurface = platform;
                        if (!wasOnGround) {
                            this.scene.game.audioManager.playSoundEffect('audio/land.wav', 0.5);
                            this.jumpsLeft = this.stats.maxJumps;
                        }
                        return;
                    }
                }
            }
        }
    }


    checkThinPlatformPassThrough(collidables, input) {
        if (!this.onGround || !input || !(input.keys['s'] || input.keys['arrowdown'])) {
            return;
        }
        if (this.currentSurface && this.currentSurface.type === 'thin') {
            this.y += 2;
            this.onGround = false;
            this.currentSurface = null;
        }
    }

    checkHorizontalCollisions(collidables) {
        for (const platform of collidables) {
            if (platform.type === 'thin' || !platform.isSolid) continue;
            if (this.x < platform.x + platform.w && this.x + this.w > platform.x && this.y < platform.y + this.h && this.y + this.h > platform.y) {
                if (this.vx > 0) this.x = platform.x - this.w;
                else if (this.vx < 0) this.x = platform.x + platform.w;
                this.vx = 0; if (this.isDashing) this.isDashing = false;
            }
        }
    }

    checkLevelBounds() {
        if (this.x < 0) this.x = 0;
        if (this.scene && this.x + this.w > this.scene.levelWidth) this.x = this.scene.levelWidth - this.w;
    }

    draw(ctx) {
        let currentAlpha = (this.isDashing || (this.isInvulnerable && !this.isCastingSpecial)) && this.currentState !== AnimationState.DEATH ? 0.5 : 1.0;
        
        if (this.isUsingSpecial || this.isCastingSpecial) {
            currentAlpha = 1.0;
        }

        ctx.save();
        ctx.globalAlpha = currentAlpha;

        let appliedFilter = 'none';
        if (this.isUsingSpecial) {
            // Não aplica filtro cinza no player aqui, isso é feito no scene
        } else if (this.stats.isPoisoned) {
             appliedFilter = 'sepia(0.5) hue-rotate(90deg) brightness(0.9)';
        } else if (this.stats.isGravityDebuffed) {
             appliedFilter = 'grayscale(0.8) brightness(0.7)';
        } else if (this.stats.isSlowed) {
             appliedFilter = 'hue-rotate(180deg) saturate(1.5)';
        }
        ctx.filter = appliedFilter;


        if (this.stats.shield > 0) {
            const centerX = this.x + this.w / 2;
            const centerY = this.y + this.h / 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, this.w / 1.5, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(135, 206, 250, ${0.5 + (this.stats.shield / 50) * 0.5})`;
            ctx.lineWidth = 2 + (this.stats.shield / 50) * 4;
            ctx.stroke();
        }
        const anim = this.animations[this.currentState];
        if (anim?.spriteSheet?.complete) {
            const spriteW = anim.spriteW || 128;
            const spriteH = anim.spriteH || 128;

            if (this.lastMoveDir === -1) ctx.scale(-1, 1);

            const drawX = this.lastMoveDir === 1 ? this.x - (spriteW - this.w) / 2 : -(this.x - (spriteW - this.w) / 2) - spriteW;
            const drawY = this.y - (spriteH - this.h) + (this.visualYOffset || 0);

            ctx.drawImage(anim.spriteSheet, this.frameX * spriteW, 0, spriteW, spriteH, drawX, drawY, spriteW, spriteH);

        }

        ctx.restore();
    }
}