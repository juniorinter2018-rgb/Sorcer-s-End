import { EntityType, AnimationState, WIDTH, HEIGHT } from '../constants.js';
import { VexianProjectile, VexianProjectileType } from './effects/VexianProjectile.js';
import { PhysicsEntity } from './physicsEntity.js';
// REMOVIDO: import { createClone } from './VexianClone.js';
import { Projectile } from './projectile.js';

class VexianStats {
    constructor() {
        this.maxHp = 50;
        this.currentHp = 50;
        this.damage = 25;
        this.shatterFragmentDamage = 15;
        this.dashDamage = 20;
        this.moveSpeed = 100;
        this.dashSpeed = 900;
        this.dashDuration = 600;
        this.jumpPower = 600;
        this.expValue = 2000;
    }
}

class VexianShatterOriginProjectile {
    constructor(x, y, scene, damage, launchAngle, launchedFromGround) {
        this.type = EntityType.ENEMY_PROJECTILE;
        this.projectileType = 'shatter_origin';
        this.x = x;
        this.y = y;
        this.scene = scene;
        this.damage = damage;
        this.markedForDeletion = false;
        this.shatterCount = 5;
        this.launchedFromGround = launchedFromGround;

        const initialSpeed = this.launchedFromGround ? 450 : 350;
        this.vx = Math.cos(launchAngle) * initialSpeed;
        this.vy = Math.sin(launchAngle) * initialSpeed;
        this.gravity = this.launchedFromGround ? 300 : 150;
        this.duration = 1200;
        this.lifeTimer = 0;
        this.animation = { spriteSheet: new Image(), src: 'img/vexian/827.png', maxFrame: 10, frameWidth: 64, frameHeight: 67, fps: 10, loop: true };
        this.animation.spriteSheet.src = this.animation.src;
        this.frameX = 0;
        this.frameTimer = 0;
        this.spriteSizeW = 40;
        this.spriteSizeH = 43;
        this.angle = launchAngle;
    }

    update(deltaTime, collidables, player) {
        this.lifeTimer += deltaTime * 1000;
        this.vy += this.gravity * deltaTime;
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.angle = Math.atan2(this.vy, this.vx);
        this.updateAnimation(deltaTime);

        const checkY = this.scene.camera.y + HEIGHT + 100;
        const checkXMin = this.scene.camera.x - 50;
        const checkXMax = this.scene.camera.x + WIDTH + 50;

        let collided = false;

        for (const platform of collidables) {

             if (!platform.isSolid || platform.type !== 'ground') continue;

             const hitboxMargin = 5;
             if (this.x - hitboxMargin < platform.x + platform.w && this.x + this.spriteSizeW / 2 + hitboxMargin > platform.x &&
                 this.y - hitboxMargin < platform.y + platform.h && this.y + this.spriteSizeH / 2 + hitboxMargin > platform.y) {
                 collided = true;
                 break;
             }
        }

        const isOutOfBounds = this.x < checkXMin || this.x > checkXMax || this.y > checkY;

        if (collided || this.lifeTimer >= this.duration || isOutOfBounds) {
            if (!this.markedForDeletion) {
                this.shatter(player);
                this.markedForDeletion = true;
            }
        }
    }

    shatter(player) {
        if (!player || this.scene.markedForDeletion) return;
        this.scene.game.audioManager.playSoundEffect('audio/magic_shatter.wav', 0.5);
        const spawnX = this.x;
        const spawnY = this.y;

        let baseAngle;
        let spreadArc;
        let fragmentBaseSpeed = 300;
        let fragmentSpeedVariance = 100;

        const angleToPlayer = Math.atan2(player.y + player.h / 2 - spawnY, player.x + player.w / 2 - spawnX);
        baseAngle = angleToPlayer;

        if (this.launchedFromGround) {
            spreadArc = Math.PI / 2.5;
        } else {
            spreadArc = Math.PI / 1.5;
            fragmentBaseSpeed = 150;
            fragmentSpeedVariance = 50;
        }

        const angleIncrement = this.shatterCount > 1 ? spreadArc / (this.shatterCount - 1) : 0;
        const startAngle = baseAngle - spreadArc / 2;

        for (let i = 0; i < this.shatterCount; i++) {
            const fragmentAngle = startAngle + i * angleIncrement + (Math.random() - 0.5) * (spreadArc / this.shatterCount);
            const fragmentSpeed = fragmentBaseSpeed + Math.random() * fragmentSpeedVariance;
            const vx = Math.cos(fragmentAngle) * fragmentSpeed;
            const vy = Math.sin(fragmentAngle) * fragmentSpeed;


            const fragment = new VexianProjectile(spawnX, spawnY, fragmentAngle, this.damage);
            fragment.scene = this.scene;
            fragment.speed = fragmentSpeed;
            fragment.vx = vx;
            fragment.vy = vy;
            fragment.w = 20;
            fragment.h = 20;
            fragment.duration = 2000;



            this.scene.addEntity(fragment);
        }
    }

     updateAnimation(deltaTime) {
        const anim = this.animation;
        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer > 1000 / anim.fps) {
            this.frameTimer = 0;
            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else {
                this.frameX = 0;
            }
        }
     }

    draw(ctx) {
         const anim = this.animation;
         if (!anim || !anim.spriteSheet.complete || anim.spriteSheet.naturalWidth === 0) return;
         ctx.save();
         const frameW = anim.frameWidth;
         const frameH = anim.frameHeight;
         ctx.translate(this.x, this.y);
         ctx.rotate(this.angle + Math.PI / 2);
         ctx.translate(-this.x, -this.y);
         ctx.shadowColor = '#8b0000';
         ctx.shadowBlur = 15;
         ctx.drawImage( anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, this.x - this.spriteSizeW / 2, this.y - this.spriteSizeH / 2, this.spriteSizeW, this.spriteSizeH );
         ctx.restore();
    }
}


class DashParticle {
    constructor(x, y, direction) { this.x = x + Math.random() * 20 - 10; this.y = y + Math.random() * 40 - 20; this.size = Math.random() * 5 + 3; this.vx = -direction * (Math.random() * 50 + 20); this.vy = (Math.random() - 0.5) * 50; this.life = 0.5 + Math.random() * 0.5; this.decay = 1.0; const colors = ['#4a0000', '#8b0000', '#ffaaaa']; this.color = colors[Math.floor(Math.random() * colors.length)]; }
    update(deltaTime) { this.x += this.vx * deltaTime; this.y += this.vy * deltaTime; this.life -= this.decay * deltaTime; }
    draw(ctx) { ctx.save(); ctx.globalAlpha = Math.max(0, this.life); ctx.fillStyle = this.color; ctx.shadowColor = this.color; ctx.shadowBlur = 5; ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
 }


export class Vexian extends PhysicsEntity {
    constructor(x, y) {
        const width = 90; const height = 110; super(x, y, width, height);
        this.type = EntityType.ENEMY; this.stats = new VexianStats(); this.scene = null; this.visualYOffset = 128; this.markedForDeletion = false;
        this.aiState = 'IDLE';
        this.actionTimer = 1500; this.repositionTarget = null; this.dashTargetX = null; this.dashTimer = 0; this.phase = 1; this.isVanished = false;
        this.damageDisplayHp = this.stats.maxHp; this.enrageTimer = 0;
        this.barrageDuration = 0; this.dashParticles = []; this.isInvulnerable = false; this.dashHitPlayerThisDash = false;

        this.currentPattern = null;
        this.patternIndex = 0;
        this.arcaneLeapState = { active: false, count: 0, timer: 0 };


        this.patterns = [

            ['SIMPLE_SHOT', 'REPOSITION_SHOOT', 'ARCANE_LEAP_TRIPLE', 'SHATTER_SHOT_GROUND', 'DASH_AWAY_SHOOT'],
            ['TELEPORT_AWAY_SHOOT', 'SIMPLE_SHOT', 'SIMPLE_SHOT', 'REPOSITION_SHOOT', 'ARCANE_LEAP_TRIPLE'],
            ['SHATTER_SHOT_GROUND', 'DASH_AWAY_SHOOT', 'TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT', 'SIMPLE_SHOT'],
            ['ARCANE_LEAP_TRIPLE', 'SHATTER_SHOT_GROUND', 'SIMPLE_SHOT', 'DASH_AWAY_SHOOT', 'TELEPORT_AWAY_SHOOT'],
            ['REPOSITION_SHOOT', 'TELEPORT_AWAY_SHOOT', 'DASH_AWAY_SHOOT', 'SHATTER_SHOT_GROUND', 'ARCANE_LEAP_TRIPLE'],
            ['DASH_AWAY_SHOOT', 'ARCANE_LEAP_TRIPLE', 'REPOSITION_SHOOT', 'SIMPLE_SHOT', 'SHATTER_SHOT_GROUND'],
            ['SIMPLE_SHOT', 'SHATTER_SHOT_GROUND', 'TELEPORT_AWAY_SHOOT', 'ARCANE_LEAP_TRIPLE', 'REPOSITION_SHOOT'],
            ['TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT', 'SHATTER_SHOT_GROUND', 'SIMPLE_SHOT', 'DASH_AWAY_SHOOT'],
            ['SHATTER_SHOT_GROUND', 'SIMPLE_SHOT', 'ARCANE_LEAP_TRIPLE', 'TELEPORT_AWAY_SHOOT', 'DASH_AWAY_SHOOT'],
            ['ARCANE_LEAP_TRIPLE', 'DASH_AWAY_SHOOT', 'SIMPLE_SHOT', 'REPOSITION_SHOOT', 'TELEPORT_AWAY_SHOOT'],
            ['REPOSITION_SHOOT', 'SHATTER_SHOT_GROUND', 'DASH_AWAY_SHOOT', 'ARCANE_LEAP_TRIPLE', 'SIMPLE_SHOT'],
            ['DASH_AWAY_SHOOT', 'TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT', 'SHATTER_SHOT_GROUND', 'SIMPLE_SHOT'],
            ['SIMPLE_SHOT', 'ARCANE_LEAP_TRIPLE', 'SHATTER_SHOT_GROUND', 'DASH_AWAY_SHOOT', 'REPOSITION_SHOOT'],
            ['TELEPORT_AWAY_SHOOT', 'SHATTER_SHOT_GROUND', 'REPOSITION_SHOOT', 'ARCANE_LEAP_TRIPLE', 'TELEPORT_AWAY_SHOOT'],
            ['SHATTER_SHOT_GROUND', 'REPOSITION_SHOOT', 'TELEPORT_AWAY_SHOOT', 'SIMPLE_SHOT', 'ARCANE_LEAP_TRIPLE'],
            ['ARCANE_LEAP_TRIPLE', 'SIMPLE_SHOT', 'DASH_AWAY_SHOOT', 'SHATTER_SHOT_GROUND', 'REPOSITION_SHOOT'],
            ['REPOSITION_SHOOT', 'DASH_AWAY_SHOOT', 'ARCANE_LEAP_TRIPLE', 'TELEPORT_AWAY_SHOOT', 'SHATTER_SHOT_GROUND'],
            ['DASH_AWAY_SHOOT', 'SHATTER_SHOT_GROUND', 'SIMPLE_SHOT', 'REPOSITION_SHOOT', 'TELEPORT_AWAY_SHOOT'],
            ['SIMPLE_SHOT', 'TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT', 'ARCANE_LEAP_TRIPLE', 'DASH_AWAY_SHOOT'],
            ['TELEPORT_AWAY_SHOOT', 'ARCANE_LEAP_TRIPLE', 'DASH_AWAY_SHOOT', 'SIMPLE_SHOT', 'SHATTER_SHOT_GROUND'],
            ['SHATTER_SHOT_GROUND', 'DASH_AWAY_SHOOT', 'REPOSITION_SHOOT', 'TELEPORT_AWAY_SHOOT', 'ARCANE_LEAP_TRIPLE'],
            ['ARCANE_LEAP_TRIPLE', 'REPOSITION_SHOOT', 'TELEPORT_AWAY_SHOOT', 'SHATTER_SHOT_GROUND', 'SIMPLE_SHOT'],
            ['REPOSITION_SHOOT', 'SIMPLE_SHOT', 'ARCANE_LEAP_TRIPLE', 'DASH_AWAY_SHOOT', 'TELEPORT_AWAY_SHOOT'],
            ['DASH_AWAY_SHOOT', 'SIMPLE_SHOT', 'SHATTER_SHOT_GROUND', 'TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT'],
            ['SIMPLE_SHOT', 'DASH_AWAY_SHOOT', 'TELEPORT_AWAY_SHOOT', 'SHATTER_SHOT_GROUND', 'ARCANE_LEAP_TRIPLE'],
            ['TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT', 'SIMPLE_SHOT', 'ARCANE_LEAP_TRIPLE', 'SHATTER_SHOT_GROUND'],
            ['SHATTER_SHOT_GROUND', 'ARCANE_LEAP_TRIPLE', 'SIMPLE_SHOT', 'REPOSITION_SHOOT', 'DASH_AWAY_SHOOT'],
            ['ARCANE_LEAP_TRIPLE', 'TELEPORT_AWAY_SHOOT', 'REPOSITION_SHOOT', 'DASH_AWAY_SHOOT', 'SIMPLE_SHOT'],
            ['REPOSITION_SHOOT', 'ARCANE_LEAP_TRIPLE', 'SHATTER_SHOT_GROUND', 'SIMPLE_SHOT', 'TELEPORT_AWAY_SHOOT'],
            ['DASH_AWAY_SHOOT', 'REPOSITION_SHOOT', 'SIMPLE_SHOT', 'TELEPORT_AWAY_SHOOT', 'SHATTER_SHOT_GROUND']
        ];


        this.animations = {
            [AnimationState.IDLE]: { spriteSheet: new Image(), src: 'img/vexian/Idle.png', maxFrame: 8, fps: 8, loop: true },
            [AnimationState.WALK]: { spriteSheet: new Image(), src: 'img/vexian/walk.png', maxFrame: 8, fps: 10, loop: true },
            [AnimationState.HURT]: { spriteSheet: new Image(), src: 'img/vexian/Take hit.png', maxFrame: 3, fps: 8, loop: false },
            [AnimationState.DEATH]: { spriteSheet: new Image(), src: 'img/vexian/Death.png', maxFrame: 7, fps: 8, loop: false },
            'ATTACK_2': { spriteSheet: new Image(), src: 'img/vexian/Attack2.png', maxFrame: 8, fps: 12, loop: false },
            [AnimationState.JUMP]: { spriteSheet: new Image(), src: 'img/vexian/Jump.png', maxFrame: 2, fps: 5, loop: false },
            'FALL': { spriteSheet: new Image(), src: 'img/vexian/Fall.png', maxFrame: 2, fps: 5, loop: true },
            'DASH': { spriteSheet: new Image(), src: 'img/vexian/walk.png', maxFrame: 8, fps: 20, loop: true }

         };
        for (const key in this.animations) { this.animations[key].spriteSheet.src = this.animations[key].src; }
        this.currentState = AnimationState.IDLE; this.frameX = 0; this.frameTimer = 0; this.lastLookDirection = -1;
        this.hasFired = false;
    }
     setState(newState) { if (this.currentState !== newState) { this.currentState = newState; this.frameX = 0; this.frameTimer = 0; if (newState === 'ATTACK_2') this.hasFired = false; } }

    getSafeQuadrants() {
        if (!this.scene || !this.scene.getSafeQuadrants) {

            return this.scene.terrain.flatMap(p => p.quadrants);
        }
        return this.scene.getSafeQuadrants();
    }


    findShortRepositionTarget(player) {
         const safeQuadrants = this.getSafeQuadrants();
         const currentPlatform = this.currentSurface ? this.scene.terrain.find(p => p.quadrants.some(q => q.id === this.currentSurface.id)) : null;

         if (!currentPlatform) return { x: this.x, y: this.y };

         const safeCurrentSurfaceQuadrants = currentPlatform.quadrants.filter(q => safeQuadrants.some(safeQ => safeQ.id === q.id));

         if (safeCurrentSurfaceQuadrants.length === 0) {
             return { x: this.x, y: this.y };
         }

         const maxDist = 200;
         const direction = Math.sign(player.x - this.x) * -1 || (Math.random() < 0.5 ? -1 : 1);
         let targetX = this.x + direction * (Math.random() * maxDist * 0.5 + maxDist * 0.5);

         const minX = Math.min(...safeCurrentSurfaceQuadrants.map(q => q.x));
         const maxX = Math.max(...safeCurrentSurfaceQuadrants.map(q => q.x + q.w));
         targetX = Math.max(minX, Math.min(targetX, maxX - this.w));

         if (Math.abs(targetX - this.x) < 5 && maxX - minX > this.w + 10) {
             if (this.x > minX + 5) targetX = this.x - 50;
             else targetX = this.x + 50;
             targetX = Math.max(minX, Math.min(targetX, maxX - this.w));
         }

         return { x: targetX, y: this.y };
    }

    findStrategicTarget(player) {
        const safeQuadrants = this.getSafeQuadrants();
        const safePlatforms = this.scene.terrain.filter(p => p.quadrants.some(q => safeQuadrants.some(safeQ => safeQ.id === q.id)));
        const safeThinPlatforms = safePlatforms.filter(p => p.type === 'thin');
        const safeGroundPlatform = safePlatforms.find(p => p.type === 'ground');

        const playerPlatform = player.currentSurface ? safePlatforms.find(p => p.quadrants.some(q => q.id === player.currentSurface.id)) : null;
        const vexianPlatform = this.currentSurface ? safePlatforms.find(p => p.quadrants.some(q => q.id === this.currentSurface.id)) : null;

        let targetOptions = [];


        const farSafePlatforms = safeThinPlatforms.filter(p => p.id !== playerPlatform?.id && p.id !== vexianPlatform?.id);
        if (farSafePlatforms.length > 0) {
             const targetPlatform = farSafePlatforms[Math.floor(Math.random() * farSafePlatforms.length)];
             targetOptions.push({ platform: targetPlatform, reason: 'Far Safe Platform' });
        }


        if (vexianPlatform?.type !== 'ground' && safeGroundPlatform) {
            targetOptions.push({ platform: safeGroundPlatform, reason: 'Go To Safe Ground' });
        }


        if (vexianPlatform?.type === 'ground' && safeThinPlatforms.length > 0) {
             const targetPlatform = safeThinPlatforms[Math.floor(Math.random() * safeThinPlatforms.length)];
             targetOptions.push({ platform: targetPlatform, reason: 'Go To Safe Platform from Ground' });
        }


        if (targetOptions.length === 0 && safePlatforms.length > 1) {
             const otherSafePlatforms = safePlatforms.filter(p => p.id !== vexianPlatform?.id);
             if (otherSafePlatforms.length > 0) {
                 const randomFallback = otherSafePlatforms[Math.floor(Math.random() * otherSafePlatforms.length)];
                 targetOptions.push({ platform: randomFallback, reason: 'Fallback Safe Different Platform' });
             }
        }


        if (targetOptions.length === 0 && safePlatforms.length > 0) {
             const randomFallback = safePlatforms[0];
             targetOptions.push({ platform: randomFallback, reason: 'Fallback Safe Any Platform' });
        }


        if (targetOptions.length > 0) {
            const chosenOption = targetOptions[Math.floor(Math.random() * targetOptions.length)];
            const targetPlatform = chosenOption.platform;

            const safeQsOnTarget = targetPlatform.quadrants.filter(q => safeQuadrants.some(safeQ => safeQ.id === q.id));
            if (safeQsOnTarget.length > 0) {
                 const targetQ = safeQsOnTarget[Math.floor(Math.random()*safeQsOnTarget.length)];
                 const targetX = targetQ.x + Math.random() * (targetQ.w - this.w);
                 const targetY = targetQ.y - this.h;
                 return { x: targetX, y: targetY };
            } else {

                 const targetX = targetPlatform.x + targetPlatform.w / 2 - this.w / 2;
                 const targetY = targetPlatform.y - this.h;
                 return { x: targetX, y: targetY };
            }
        }


        return { x: this.x, y: this.y };
    }


    findSafestRepositionTarget(player) {
         const safeQuadrants = this.getSafeQuadrants();
         const safePlatforms = this.scene.terrain.filter(p => p.quadrants.some(q => safeQuadrants.some(safeQ => safeQ.id === q.id)));

        let bestTarget = null;
        let maxDist = 0;

        safePlatforms.forEach(p => {
            const targetX = p.x + p.w / 2 - this.w / 2;
            const targetY = p.y - this.h;
            const dist = Math.hypot(player.x - targetX, player.y - targetY);
            if (dist > maxDist) {
                maxDist = dist;
                bestTarget = { x: targetX, y: targetY, platform: p };
            }
        });


        if (!bestTarget && safePlatforms.length > 0) {
             const fallbackPlatform = safePlatforms[Math.floor(Math.random() * safePlatforms.length)];
             bestTarget = { x: fallbackPlatform.x + fallbackPlatform.w/2 - this.w/2, y: fallbackPlatform.y - this.h, platform: fallbackPlatform };
        }


        if (bestTarget) {
            const targetPlatform = bestTarget.platform;
            const safeQsOnTarget = targetPlatform.quadrants.filter(q => safeQuadrants.some(safeQ => safeQ.id === q.id));
             if (safeQsOnTarget.length > 0) {
                 const targetQ = safeQsOnTarget[Math.floor(Math.random()*safeQsOnTarget.length)];
                 bestTarget.x = targetQ.x + Math.random() * (targetQ.w - this.w);
                 bestTarget.y = targetQ.y - this.h;
            }
        }


        return bestTarget ? {x: bestTarget.x, y: bestTarget.y} : {x: this.x, y: this.y};
    }



     chooseNextAction(player) {

         if (!this.currentPattern || this.patternIndex >= this.currentPattern.length) {
            this.currentPattern = this.patterns[Math.floor(Math.random() * this.patterns.length)];
            this.patternIndex = 0;
         }

         if (this.currentPattern && this.currentPattern.length > 0) {
             const nextMove = this.currentPattern[this.patternIndex];
             this.patternIndex++;
             this.executeMove(nextMove, player);
         } else {

             this.aiState = 'IDLE';
             this.actionTimer = 500;
             this.executeMove('SIMPLE_SHOT', player);
         }
     }

     executeMove(move, player) {
         this.aiState = 'ACTION';
         if (player && move !== 'DASH_AWAY_SHOOT' && move !== 'TELEPORT_AWAY_SHOOT' && move !== 'REPOSITION_SHOOT') {

             this.lastLookDirection = Math.sign(player.x - this.x) || this.lastLookDirection;
         }

         switch (move) {
             case 'ARCANE_LEAP_TRIPLE':
                 this.performArcaneLeapTriple(player);
                 break;
             case 'SHATTER_SHOT_GROUND':

                 if (this.onGround) this.performShatterShotPrep();

                 else this.chooseNextAction(player);
                 break;
             case 'DASH_AWAY_SHOOT':
             case 'DASH_ESCAPE_SHOOT':

                 if (this.onGround && this.currentSurface?.type === 'ground') {
                     if (player) {
                         this.lastLookDirection = Math.sign(this.x - player.x) || (this.x < WIDTH / 2 ? 1 : -1);
                     } else {
                         this.lastLookDirection = (this.x < WIDTH / 2 ? 1 : -1);
                     }
                     this.performDash(player, 'cross_platform', 'SIMPLE_SHOT');
                 } else {

                     this.chooseNextAction(player);
                 }
                 break;
             case 'TELEPORT_AWAY_SHOOT':
             case 'TELEPORT_AWAY_SHOOT_SAFE':

                 this.performTeleport(player, false, false);
                 break;
             case 'SIMPLE_SHOT':

                 this.performSimpleShot(player);
                 break;
             case 'REPOSITION_SHOOT':
             case 'REPOSITION_SHOOT_SAFE':

                 this.aiState = 'REPOSITIONING';
                 this.setState(AnimationState.WALK);

                 this.repositionTarget = this.findShortRepositionTarget(player);

                 if (this.repositionTarget.x !== this.x) {
                    this.lastLookDirection = Math.sign(this.repositionTarget.x - this.x);
                 }

                 this.actionPostReposition = 'SIMPLE_SHOT';
                 break;
             default:

                 console.warn("Movimento desconhecido ou removido encontrado no padrão:", move);
                 this.aiState = 'IDLE';
                 this.actionTimer = 500;
         }
     }

     performArcaneLeapTriple(player) {
         if (!player) { this.chooseNextAction(null); return; }
         this.arcaneLeapState.active = true;
         this.arcaneLeapState.count = 0;
         this.arcaneLeapState.timer = 0;
         this.performArcaneLeapStep(player);
     }

     performArcaneLeapStep(player) {

         if (!this.arcaneLeapState.active || this.arcaneLeapState.count >= 3 || this.markedForDeletion || !player) {
             this.arcaneLeapState.active = false;
             this.aiState = 'IDLE';
             this.actionTimer = 800 + Math.random() * 400;

             if (this.currentPattern && this.patternIndex < this.currentPattern.length) {
                  const nextMove = this.currentPattern[this.patternIndex];
                  this.patternIndex++;
                  this.executeMove(nextMove, player);
             } else {

                  this.currentPattern = null;
                  this.patternIndex = 0;
                  this.chooseNextAction(player);
             }
             return;
         }


         this.isVanished = true;
         this.scene.game.audioManager.playSoundEffect('audio/teleport_out.wav', 0.5);
         this.arcaneLeapState.timer = 350;


         setTimeout(() => {

             if (!this.arcaneLeapState.active || this.markedForDeletion || !player) {
                this.arcaneLeapState.active = false;
                return;
             }
             this.scene.game.audioManager.playSoundEffect('audio/teleport_in.wav', 0.5);


             let minDistance = (this.arcaneLeapState.count === 1) ? 150 : 350;
             let maxDistance = (this.arcaneLeapState.count === 1) ? 250 : 500;


             let targetX = this.x;
             let targetY = this.y;
             let foundSpot = false;
             let attempts = 0;
             const maxAttempts = 20;


             const safeQuadrants = this.getSafeQuadrants();
             const safeSurfaces = this.scene.terrain.filter(p => p.quadrants.some(q => safeQuadrants.some(safeQ => safeQ.id === q.id)));


             while (!foundSpot && attempts < maxAttempts) {
                 attempts++;
                 const angle = Math.random() * Math.PI * 2;
                 const distance = minDistance + Math.random() * (maxDistance - minDistance);

                 const potentialX = player.x + player.w / 2 + Math.cos(angle) * distance - this.w / 2;
                 const potentialY = player.y + player.h / 2 + Math.sin(angle) * distance - this.h / 2;

                 let bestSurface = null;
                 let minDistToPotentialY = Infinity;


                 for (const surface of safeSurfaces) {
                     const surfaceY = surface.y - this.h;

                     const isWithinHorizontalBounds = potentialX + this.w > surface.x && potentialX < surface.x + surface.w;

                     if (isWithinHorizontalBounds) {
                         const distY = Math.abs(surfaceY - potentialY);

                          if (distY < minDistToPotentialY && distY < 150) {
                             minDistToPotentialY = distY;
                             bestSurface = surface;
                         }
                     }
                 }


                 if (bestSurface) {

                     targetX = Math.max(bestSurface.x, Math.min(potentialX, bestSurface.x + bestSurface.w - this.w));
                     targetY = bestSurface.y - this.h;

                     const targetIsSafe = bestSurface.quadrants.some(q =>
                         targetX < q.x + q.w && targetX + this.w > q.x && safeQuadrants.some(safeQ => safeQ.id === q.id)
                     );

                     if (targetIsSafe && Math.hypot(targetX - player.x, targetY - player.y) >= minDistance - 20) {
                         foundSpot = true;
                     }
                 }
             }


             if (!foundSpot && safeSurfaces.length > 0) {

                 const randomSurface = safeSurfaces[Math.floor(Math.random() * safeSurfaces.length)];

                 const safeQsOnSurface = randomSurface.quadrants.filter(q => safeQuadrants.some(safeQ => safeQ.id === q.id));
                 if (safeQsOnSurface.length > 0) {

                     const targetQ = safeQsOnSurface[Math.floor(Math.random()*safeQsOnSurface.length)];

                     targetX = targetQ.x + Math.random() * (targetQ.w - this.w);
                     targetY = targetQ.y - this.h;
                     foundSpot = true;
                 }
             }

             if (!foundSpot) {
                 targetX = WIDTH / 2 - this.w / 2;
                 targetY = HEIGHT / 2 - this.h / 2;
                 console.warn("Arcane Leap: No safe spot found, using fallback position.");
             }


             this.x = Math.max(0, Math.min(WIDTH - this.w, targetX));
             this.y = targetY;
             this.vy = 0;
             this.onGround = true;

             this.currentSurface = this.scene.terrain.flatMap(p => p.quadrants).find(q =>
                 this.y + this.h >= q.y && this.y + this.h < q.y + 10 &&
                 this.x < q.x + q.w && this.x + this.w > q.x && q.isSolid
             ) || null;

             if (this.currentSurface) {
                 this.y = this.currentSurface.y - this.h;
             } else {
                 this.onGround = false;
             }

             this.isVanished = false;

             this.lastLookDirection = Math.sign(player.x - this.x) || this.lastLookDirection;


             this.performSimpleShot(player, 1, true);

             this.arcaneLeapState.count++;
             this.arcaneLeapState.timer = 600;


             if (this.arcaneLeapState.count >= 3) {
                 this.arcaneLeapState.active = false;

             }

         }, 150);
     }


    performDash(player, type = 'cross_platform', postAction = null) {
        if (!player || !this.onGround) { this.chooseNextAction(player); return; }
        this.aiState = 'DASHING';
        this.setState('DASH');
        this.dashTimer = this.stats.dashDuration;
        this.actionPostDash = postAction;
        this.dashHitPlayerThisDash = false;

        let targetX;
        const currentX = this.x + this.w / 2;


        switch (type) {

            case 'short':
                const shortDashDistance = 250;
                this.lastLookDirection = Math.sign((player.x + player.w / 2) - currentX) || 1;
                targetX = this.x + this.lastLookDirection * shortDashDistance;
                break;

            case 'cross_platform':

                targetX = (currentX < WIDTH / 2) ? WIDTH - this.w - 50 : 50;
                this.lastLookDirection = Math.sign(targetX - this.x);
                break;

            case 'aggressive':
                this.lastLookDirection = Math.sign((player.x + player.w / 2) - currentX) || 1;

                targetX = player.x - this.lastLookDirection * 100;
                break;

            default:
                targetX = (currentX < WIDTH / 2) ? WIDTH - this.w - 50 : 50;
                this.lastLookDirection = Math.sign(targetX - this.x);
                break;
        }


        this.dashTargetX = Math.max(0, Math.min(WIDTH - this.w, targetX));

        this.dashVX = this.lastLookDirection * this.stats.dashSpeed;
        this.dashVY = 0;


        if (this.phase >= 2) {
            this.isInvulnerable = true;
        }
        this.scene.game.audioManager.playSoundEffect('audio/dash.wav', 0.6);
    }

     performShatterShotPrep() {

          this.aiState = 'PREPARING_SHATTER';
          this.setState('ATTACK_2');
          this.vx = 0;
          this.hasFired = false;
     }

     fireShatterShot(player) {
        if (!player) return;

        let launchAngle;
        const launchedFromGround = this.onGround;


        if(!launchedFromGround) {
             console.warn("Shatter Shot attempted while Vexian was airborne. Aborting.");
             this.aiState = 'IDLE';
             this.actionTimer = 500;
             this.chooseNextAction(player);
             return;
        }


        const angleToPlayerHorizontal = Math.atan2(0, player.x - this.x);

        launchAngle = angleToPlayerHorizontal > -Math.PI/2 && angleToPlayerHorizontal < Math.PI/2 ? -Math.PI / 3.5 : -2 * Math.PI / 3.5;



        const shatterOrigin = new VexianShatterOriginProjectile(
            this.x + this.w / 2,
            this.y + this.h * 0.3,
            this.scene,
            this.stats.shatterFragmentDamage,
            launchAngle,
            launchedFromGround
        );

        this.scene.addEntity(shatterOrigin);
        this.scene.game.audioManager.playSoundEffect('audio/vexian_attack.wav', 0.5);

     }


     performSimpleShot(player, count = 1, fromArcaneLeap = false) {
        if (!player) { this.chooseNextAction(null); return; }

        this.lastLookDirection = Math.sign(player.x - this.x) || this.lastLookDirection;


        if (!fromArcaneLeap) {
             this.aiState = 'ACTION';
        }

        this.setState('ATTACK_2');
        this.vx = 0;
        this.hasFired = false;
     }

     performTeleport(player, forceMelee = false, isProvocation = false) {
         if (!player) { this.chooseNextAction(null); return; }

         if (!isProvocation) this.aiState = 'ACTION';
         else this.aiState = 'IDLE';

        this.isVanished = true;
        this.scene.game.audioManager.playSoundEffect('audio/teleport_out.wav', 0.6);

        setTimeout(() => {

             if (this.markedForDeletion || !player) {
                 this.isVanished = false;
                 return;
             }
             this.scene.game.audioManager.playSoundEffect('audio/teleport_in.wav', 0.6);


            const safeQuadrants = this.getSafeQuadrants();
            const safeSurfaces = this.scene.terrain.filter(p => p.quadrants.some(q => safeQuadrants.some(safeQ => safeQ.id === q.id)));


            if (safeSurfaces.length === 0) {
                 this.x = WIDTH / 2 - this.w / 2;
                 this.y = HEIGHT / 2 - this.h / 2;
                 this.isVanished = false;
                 this.aiState = 'IDLE';
                 this.actionTimer = 500;
                 console.warn("Vexian Teleport: No safe surfaces found!");
                 return;
            }

            let targetPlatform = null;

            const playerPlatformId = player.currentSurface ? player.currentSurface.platformId : null;
            const currentPlatformId = this.currentSurface ? this.currentSurface.platformId : null;


            const farPlatforms = safeSurfaces.filter(p => p.id !== playerPlatformId && p.id !== currentPlatformId);
            const otherPlatforms = safeSurfaces.filter(p => p.id !== currentPlatformId);

            if(farPlatforms.length > 0) {

                 targetPlatform = farPlatforms[Math.floor(Math.random() * farPlatforms.length)];
            } else if (otherPlatforms.length > 0) {

                 targetPlatform = otherPlatforms[Math.floor(Math.random() * otherPlatforms.length)];
            } else {

                 targetPlatform = safeSurfaces[Math.floor(Math.random() * safeSurfaces.length)];
            }


            let targetX = this.x;
            let targetY = this.y;


            if (targetPlatform) {

                 const safeQsOnTarget = targetPlatform.quadrants.filter(q => safeQuadrants.some(safeQ => safeQ.id === q.id));
                 if (safeQsOnTarget.length > 0) {

                     const targetQ = safeQsOnTarget[Math.floor(Math.random()*safeQsOnTarget.length)];

                     targetX = targetQ.x + Math.random() * (targetQ.w - this.w);
                     targetY = targetQ.y - this.h;
                 } else {

                     targetX = targetPlatform.x + targetPlatform.w / 2 - this.w / 2;
                     targetY = targetPlatform.y - this.h;
                 }
            } else {

                 targetX = WIDTH/2 - this.w/2;
                 targetY = HEIGHT/2 - this.h/2;
            }


            this.x = Math.max(0, Math.min(WIDTH - this.w, targetX));
            this.y = targetY;
            this.vy = 0;
             this.onGround = true;

             this.currentSurface = this.scene.terrain.flatMap(p => p.quadrants).find(q =>
                 this.y + this.h >= q.y && this.y + this.h < q.y + 10 &&
                 this.x < q.x + q.w && this.x + this.w > q.x && q.isSolid
             ) || null;

             if (this.currentSurface) {
                 this.y = this.currentSurface.y - this.h;
             } else {
                 this.onGround = false;
             }

             this.isVanished = false;

             this.lastLookDirection = Math.sign(player.x - this.x) || this.lastLookDirection;


             if (!isProvocation) {

                 if (this.currentPattern && this.patternIndex < this.currentPattern.length) {
                    const nextMove = this.currentPattern[this.patternIndex];
                    this.patternIndex++;
                    this.executeMove(nextMove, player);
                 } else {

                     this.currentPattern = null;
                     this.patternIndex = 0;
                     this.performSimpleShot(player);
                 }
             } else {
                  this.setState(AnimationState.IDLE);
                  this.aiState = 'IDLE';
                  this.actionTimer = 1200;

             }

        }, 500);
    }


     update(deltaTime, player, collidables) {

        if (this.damageDisplayHp > this.stats.currentHp) {
             this.damageDisplayHp -= 100 * deltaTime;
             if (this.damageDisplayHp < this.stats.currentHp) this.damageDisplayHp = this.stats.currentHp;
        } else {
            this.damageDisplayHp = this.stats.currentHp;
        }


        if (this.currentState === AnimationState.DEATH || this.markedForDeletion || this.isVanished) {
            this.updateAnimation(deltaTime, player);
            this.updateDashParticles(deltaTime);
            return;
        }


        if (this.aiState === 'DASHING') this.dashTimer -= deltaTime * 1000;

        if (this.enrageTimer > 0) this.enrageTimer -= deltaTime * 1000;



        let currentSpeed = this.stats.moveSpeed;
        if (this.enrageTimer > 0) {
             currentSpeed *= 1.2;
        }



        this.vx = 0;


         if (this.arcaneLeapState.active) {
            this.arcaneLeapState.timer -= deltaTime * 1000;

            if (this.arcaneLeapState.timer <=0 && !this.isVanished && this.currentState === AnimationState.IDLE) {
                this.performArcaneLeapStep(player);
            }
         }


        if ( this.phase >= 3 && this.onGround && this.currentSurface && this.currentSurface.type === 'thin' &&
             (this.currentSurface.instabilityState === 'FADING_OUT' || (this.currentSurface.instabilityState === 'VISIBLE' && this.currentSurface.instabilityTimer <= 500)) &&
             this.aiState !== 'DASHING' && this.aiState !== 'HURT' && !this.arcaneLeapState.active && !this.isVanished
            ) {
             console.log("Vexian escaping unstable platform!");
             this.performTeleport(player, false, true);
             return;
        }


        switch (this.aiState) {
            case 'IDLE':

                if (this.currentState === AnimationState.IDLE) {
                    this.actionTimer -= deltaTime * 1000;

                    if (player) {
                        const distanceToPlayer = player.x - this.x;
                        if (Math.abs(distanceToPlayer) > 10) this.lastLookDirection = Math.sign(distanceToPlayer);
                    }

                    if (this.actionTimer <= 0 && !this.arcaneLeapState.active) {

                        this.chooseNextAction(player);
                    }
                }
                break;
            case 'REPOSITIONING':

                if (!this.repositionTarget) this.repositionTarget = { x: this.x, y: this.y };
                const dxRepo = this.repositionTarget.x - this.x;
                const distToTarget = Math.abs(dxRepo);


                if (distToTarget < 15) {
                     this.vx = 0;

                     if (this.actionPostReposition) {
                         const action = this.actionPostReposition;
                         this.actionPostReposition = null;
                         this.executeMove(action, player);
                     } else {

                        this.aiState = 'IDLE';
                        this.actionTimer = 500 + Math.random() * 500;
                        this.setState(AnimationState.IDLE);

                     }
                } else {

                    this.vx = Math.sign(dxRepo) * currentSpeed;
                    this.lastLookDirection = Math.sign(this.vx);
                    this.setState(AnimationState.WALK);
                }
                break;
            case 'DASHING':
                this.vx = this.dashVX;
                this.vy = 0;

                if (Math.random() < 0.8) { this.dashParticles.push(new DashParticle(this.x + this.w / 2, this.y + this.h / 2, this.lastLookDirection)); }


                if (this.phase >= 2 && !this.dashHitPlayerThisDash && this.scene.checkCollision(this, player) && !player.isInvulnerable) {
                    player.takeDamage(this.stats.dashDamage, false, this);

                    player.applyKnockback(this.lastLookDirection * 300, -200);
                    this.dashHitPlayerThisDash = true;
                }


                const reachedTargetX = (this.dashVX > 0 && this.x >= this.dashTargetX) || (this.dashVX < 0 && this.x <= this.dashTargetX) || this.dashVX === 0;


                let collidedWithWall = false;
                if (this.vx > 0 && this.x + this.w >= WIDTH) { collidedWithWall = true; this.x = WIDTH - this.w;}
                if (this.vx < 0 && this.x <= 0) { collidedWithWall = true; this.x = 0; }


                if (reachedTargetX || this.dashTimer <= 0 || collidedWithWall) {
                    this.vx = 0;
                    this.aiState = 'IDLE';
                    this.setState(AnimationState.IDLE);
                    this.isInvulnerable = false;

                    if (this.actionPostDash) {
                        const action = this.actionPostDash;
                        this.actionPostDash = null;
                        this.executeMove(action, player);
                    } else {

                        this.actionTimer = 200;

                    }
                }
                break;

            case 'PREPARING_SHATTER':

                 this.vx = 0;
                 break;
            case 'HURT':

                 this.vx = 0;
                 break;
            case 'ACTION':

                 this.vx = 0;
                 break;
            case 'DEAD':

                 this.vx = 0; this.vy = 0;
                 break;
        }


        if (this.aiState !== 'DEAD' && !this.isVanished && !this.arcaneLeapState.active) {
             const safeQuadrants = this.getSafeQuadrants();
             this.applyPhysics(deltaTime, safeQuadrants);
        }



        const currentAnimData = this.animations[this.currentState];

        const canOverrideAnimation = !currentAnimData || currentAnimData.loop || this.aiState === 'IDLE' || this.aiState === 'REPOSITIONING' || this.aiState === 'DASHING';


        if (canOverrideAnimation && !this.isVanished && !this.arcaneLeapState.active) {

             if (this.aiState === 'DASHING') {
                  this.setState('DASH');
             } else if (!this.onGround) {
                  if (this.vy < 0) this.setState(AnimationState.JUMP);
                  else this.setState('FALL');
             } else if (this.vx !== 0 && this.aiState === 'REPOSITIONING') {
                  this.setState(AnimationState.WALK);
             } else if (this.vx === 0 && this.aiState === 'IDLE') {
                  this.setState(AnimationState.IDLE);
             }
        }



        this.updateAnimation(deltaTime, player);
        this.updateDashParticles(deltaTime);
     }


     checkHorizontalCollisions(collidables) {

        if (this.aiState !== 'REPOSITIONING') return false;

        let collided = false;
        for (const platform of collidables) {

             if (!platform.isSolid || platform.type === 'thin') continue;

             if (this.x < platform.x + platform.w && this.x + this.w > platform.x &&
                 this.y < platform.y + platform.h && this.y + this.h > platform.y) {

                 if (this.vx > 0) { this.x = platform.x - this.w; }
                 else if (this.vx < 0) { this.x = platform.x + platform.w; }
                 this.vx = 0;

                 this.aiState = 'IDLE';
                 this.setState(AnimationState.IDLE);
                 this.actionTimer = 500;
                 collided = true;
                 break;
             }
        }
        return collided;
    }

     takeDamage(amount) {

         if (this.currentState === AnimationState.DEATH || this.isVanished || this.isInvulnerable) return 0;
         this.stats.currentHp -= amount;
         this.setState(AnimationState.HURT);
         this.aiState = 'HURT';
         this.vx = 0;

         this.arcaneLeapState.active = false;
         this.actionPostDash = null;
         this.actionPostReposition = null;
         this.currentPattern = null;
         this.patternIndex = 0;

         const healthPercent = this.stats.currentHp / this.stats.maxHp;

         if (this.phase === 1 && healthPercent <= 0.7) {
             this.phase = 2;
             this.enrageTimer = 3000;
             this.scene.game.audioManager.playSoundEffect('audio/vexian_phase_change.wav', 0.5);
         }

         if (this.phase === 2 && healthPercent <= 0.3) {
             this.phase = 3;
             this.enrageTimer = 5000;
             this.scene.startPlatformInstability();
             this.scene.game.audioManager.playSoundEffect('audio/vexian_phase_change.wav', 0.5);
         }

         if (this.stats.currentHp <= 0) {
             this.aiState = 'DEAD';
             this.setState(AnimationState.DEATH);
             this.vx = 0; this.vy = 0;

             this.scene.game.audioManager.playSoundEffect('audio/vexian_death.wav', 0.6);

             if (this.scene.isPlatformInstabilityActive) {
                 this.scene.stopPlatformInstability();
             }
         } else {

             this.scene.game.audioManager.playSoundEffect('audio/vexian_hurt.wav', 0.4);
             this.actionTimer = 400;
         }
         return amount;
     }

     summonClones() {
        // Esta função não faz mais nada
     }


     updateAnimation(deltaTime, player) {
        const anim = this.animations[this.currentState];
        if (!anim) return;

        const fireFrameAttack2 = 5;

        let hasFiredThisAnimation = this.hasFired;

        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer > 1000 / anim.fps) {
            this.frameTimer = 0;


            if (this.currentState === 'ATTACK_2' && this.frameX === fireFrameAttack2 && !hasFiredThisAnimation) {

                 if (this.aiState === 'PREPARING_SHATTER' && this.onGround) {
                     this.fireShatterShot(player);
                     hasFiredThisAnimation = true;
                 }

                 else if (this.aiState === 'ACTION' || this.arcaneLeapState.active) {
                     if (player) {

                        const angle = Math.atan2(player.y + player.h / 2 - (this.y + this.h / 2), player.x + player.w / 2 - (this.x + this.w / 2));

                        const bolt = new VexianProjectile(this.x + this.w / 2, this.y + this.h / 2, angle, this.stats.damage);
                        bolt.scene = this.scene;
                        this.scene.addEntity(bolt);
                        this.scene.game.audioManager.playSoundEffect('audio/vexian_attack.wav', 0.5);
                        hasFiredThisAnimation = true;
                     }
                 }
            }


            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else {

                if (anim.loop) {
                    this.frameX = 0;
                } else {

                    let nextState = AnimationState.IDLE;
                    let nextAIState = 'IDLE';
                    let nextActionTimer = 500 + Math.random() * 500;
                    let shouldChooseAction = false;
                    let continuePattern = true;

                    if (this.currentState === AnimationState.HURT) {

                         nextActionTimer = this.actionTimer > 0 ? this.actionTimer : 300;
                         shouldChooseAction = true;
                         continuePattern = false;
                    } else if (this.currentState === 'ATTACK_2') {

                        if (this.aiState === 'PREPARING_SHATTER') {

                            nextActionTimer = 1000 + Math.random() * 500;
                        } else if (this.arcaneLeapState.active) {

                            nextActionTimer = this.arcaneLeapState.timer;
                            shouldChooseAction = false;
                            continuePattern = false;
                        } else {

                             nextActionTimer = 800 + Math.random() * 400;
                        }
                    } else if (this.currentState === AnimationState.DEATH) {

                         this.frameX = anim.maxFrame - 1;

                         nextState = this.currentState;
                         nextAIState = 'DEAD';
                         shouldChooseAction = false;
                         continuePattern = false;
                    }


                    this.aiState = nextAIState;
                    this.setState(nextState);
                    this.actionTimer = nextActionTimer;
                    this.hasFired = false;

                    if (this.currentState === AnimationState.DEATH && this.frameX >= anim.maxFrame -1) {
                        this.markedForDeletion = true;
                    }


                    if (shouldChooseAction) {

                        if (continuePattern && this.currentPattern && this.patternIndex < this.currentPattern.length) {
                             const nextMove = this.currentPattern[this.patternIndex]; this.patternIndex++; this.executeMove(nextMove, player);
                        } else {

                             this.currentPattern = null;
                             this.patternIndex = 0;
                             this.chooseNextAction(player);
                        }
                    } else if (this.aiState === 'IDLE' && !this.arcaneLeapState.active && this.currentState !== AnimationState.DEATH) {

                         if (!this.currentPattern || this.patternIndex >= this.currentPattern.length) {
                              this.chooseNextAction(player);
                         } else if (continuePattern) {

                              const nextMove = this.currentPattern[this.patternIndex]; this.patternIndex++; this.executeMove(nextMove, player);
                         }
                    }
                }
            }

            this.hasFired = hasFiredThisAnimation;
        }
     }

     updateDashParticles(deltaTime) {
        for (let i = this.dashParticles.length - 1; i >= 0; i--) { this.dashParticles[i].update(deltaTime); if (this.dashParticles[i].life <= 0) { this.dashParticles.splice(i, 1); } }
     }
     draw(ctx) {

         ctx.save(); ctx.globalCompositeOperation = 'lighter'; this.dashParticles.forEach(p => p.draw(ctx)); ctx.restore();

         if (this.isVanished) return;
         const anim = this.animations[this.currentState];

         if (!anim || !anim.spriteSheet.complete || anim.spriteSheet.naturalWidth === 0) return;
         ctx.save();
         const frameW = anim.spriteSheet.width / anim.maxFrame;
         const frameH = anim.spriteSheet.height;
         const drawScale = 1.5;
         const drawW = frameW * drawScale;
         const drawH = frameH * drawScale;

         const drawX = this.x - (drawW - this.w) / 2;
         const drawY = this.y - (drawH - this.h) + this.visualYOffset;


         if (this.enrageTimer > 0 || this.aiState === 'PREPARING_SHATTER' || this.aiState === 'DASHING') {
             ctx.filter = 'saturate(2) brightness(1.5)';
             ctx.shadowColor = '#8b0000';
             ctx.shadowBlur = 20;
         }

         if (this.lastLookDirection === -1) {
             ctx.scale(-1, 1);

             ctx.drawImage(anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, -drawX - drawW, drawY, drawW, drawH);
         } else {

             ctx.drawImage(anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, drawX, drawY, drawW, drawH);
         }
         ctx.restore();
    }
}