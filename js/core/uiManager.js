import { HABILIDADES_DB } from '../config/habilidades.js';
import { WIZARD_CLASSES } from '../config/classes.js';
import { SANCTUARY_UPGRADES } from '../config/sanctuary_upgrades.js';
import { POTIONS_DB } from '../config/potions.js';
import { MAGICS_DB } from '../config/magics.js';

export class UIManager {
    constructor(game) {
        this.game = game;
        this.elements = {};
        this.selectedUpgrade = null;
        this.selectedSanctuaryUpgradeId = null;
        this.selectedSanctuaryHabilidadeId = null;
        this.selectedSanctuaryPocaoId = null;
        this.tooltipElement = null;

        this.lastMusicParams = null;

        this.elements.bgCanvas = document.getElementById('background-canvas');
        this.elements.cursorCanvas = document.getElementById('cursor-canvas');

        this.elements.hudContainer = document.getElementById('hud-container');
        this.elements.sigilHud = document.getElementById('sigil-hud');
        this.elements.healthClip = document.querySelector('#health-clip rect');
        this.elements.xpClip = document.querySelector('#xp-clip rect');
        this.elements.specialClip = document.querySelector('#special-clip rect');
        this.elements.levelNumber = document.getElementById('level-number');
        this.elements.fireIconPath = document.getElementById('fire-icon-path');
        this.elements.fireIconContainer = document.querySelector('.fire-icon');
        
        this.elements.specialBarVisual = document.getElementById('special-bar-visual'); 
        this.elements.healthBarVisual = document.getElementById('health-bar-visual');
        
        this.elements.essenceCounter = document.getElementById('essence-counter');
        this.elements.essenceCount = document.getElementById('essence-count');

        this.elements.arcadeScoreContainer = document.getElementById('arcade-score-container');
        this.elements.arcadeScore = document.getElementById('arcade-score');
        this.elements.finalScoreDisplay = document.getElementById('final-score-display');
        
        this.elements.gameOverOverlay = document.getElementById('game-over-overlay');
        this.elements.pauseMenuOverlay = document.getElementById('pause-menu-overlay');
        
        this.elements.sanctuaryOverlay = document.getElementById('sanctuary-overlay');
        this.elements.sanctuaryCurrentSouls = document.getElementById('sanctuary-current-souls');
        this.elements.sanctuaryCloseBtn = document.getElementById('sanctuary-close-btn');
        
        this.elements.sanctuaryTabs = document.querySelectorAll('.sanctuary-tab-btn');
        this.elements.sanctuaryViews = document.querySelectorAll('.sanctuary-view');
        
        this.elements.sanctuaryItemsGrid = document.getElementById('sanctuary-items-grid');
        this.elements.sanctuaryDetailName = document.getElementById('sanctuary-detail-name');
        this.elements.sanctuaryDetailDesc = document.getElementById('sanctuary-detail-desc');
        this.elements.sanctuaryDetailLevel = document.getElementById('sanctuary-detail-level');
        this.elements.sanctuaryDetailCost = document.getElementById('sanctuary-detail-cost');
        this.elements.sanctuaryPurchaseBtn = document.getElementById('sanctuary-purchase-btn');

        this.elements.sanctuaryHabilidadesGrid = document.getElementById('sanctuary-habilidades-grid');
        this.elements.sanctuaryHabilidadeName = document.getElementById('sanctuary-habilidade-name');
        this.elements.sanctuaryHabilidadeDesc = document.getElementById('sanctuary-habilidade-desc');
        this.elements.sanctuaryHabilidadeStability = document.getElementById('sanctuary-habilidade-stability');
        this.elements.sanctuaryHabilidadeCost = document.getElementById('sanctuary-habilidade-cost');
        this.elements.sanctuaryHabilidadePurchaseBtn = document.getElementById('sanctuary-habilidade-purchase-btn');

        this.elements.sanctuaryPocoesGrid = document.getElementById('sanctuary-pocoes-grid');
        this.elements.sanctuaryPocaoName = document.getElementById('sanctuary-pocao-name');
        this.elements.sanctuaryPocaoDesc = document.getElementById('sanctuary-pocao-desc');
        this.elements.sanctuaryPocaoStability = document.getElementById('sanctuary-pocao-stability');
        this.elements.sanctuaryPocaoCost = document.getElementById('sanctuary-pocao-cost');
        this.elements.sanctuaryPocaoPurchaseBtn = document.getElementById('sanctuary-pocao-purchase-btn');

        this.elements.inventoryOverlay = document.getElementById('inventory-overlay');
        this.elements.inventoryCloseBtn = document.getElementById('inventory-close-btn');
        
        this.elements.invTabItems = document.getElementById('inv-tab-items');
        this.elements.invTabAttributes = document.getElementById('inv-tab-attributes');
        this.elements.invItemsView = document.getElementById('inv-items-view');
        this.elements.invAttributesView = document.getElementById('inv-attributes-view');
        
        this.elements.activePocoesGrid = document.getElementById('active-items-grid');
        this.elements.bagPocoesGrid = document.getElementById('bag-items-grid');
        this.elements.activeHabilidadesGrid = document.getElementById('active-habilidades-grid');
        this.elements.bagHabilidadesGrid = document.getElementById('bag-habilidades-grid');

        this.elements.invStabilityBar = document.getElementById('inv-stability-bar');
        this.elements.invStabilityText = document.getElementById('inv-stability-text');
        this.elements.tunnelVisionOverlay = document.getElementById('tunnel-vision-overlay');

        this.elements.debugMagicOverlay = document.getElementById('debug-magic-selection-overlay');
        this.elements.debugMagicGrid = document.getElementById('debug-magic-grid');
        this.elements.debugCloseBtn = document.getElementById('debug-close-btn');

        this.addEventListeners();
        this.createTooltipElement();
    }

    showArcadeScore() {
        this.elements.arcadeScoreContainer.classList.remove('hidden');
    }

    hideArcadeScore() {
        this.elements.arcadeScoreContainer.classList.add('hidden');
    }

    updateArcadeScore(score) {
        this.elements.arcadeScore.textContent = score;
    }
    
    showGameOver(character, score = null) {
        if (character && character.color) {
            this.setThemeColor(character.color);
        }
        
        if (score !== null) {
            this.elements.finalScoreDisplay.textContent = `PONTUAÇÃO FINAL: ${score}`;
            this.elements.finalScoreDisplay.classList.remove('hidden');
        } else {
            this.elements.finalScoreDisplay.classList.add('hidden');
        }

        this.hideAnimatedBackground();
        this.hideAllOverlays();
        this.showOverlay(this.elements.gameOverOverlay);
        this.hideGameHUD();
    }
    
    setHudTheme(character) {
        const themes = {
            ARCHMAGE: { gradient: 'url(#fire-azrael)', glow: '#d1a3ff' },
            PYROMANCER: { gradient: 'url(#fire-camica)', glow: '#ff3c4d' },
            CRYOMANCER: { gradient: 'url(#fire-zek)', glow: '#87CEFA' }
        };
        const theme = themes[character.id] || themes.ARCHMAGE;
        this.elements.fireIconPath.setAttribute('fill', theme.gradient);
        this.elements.fireIconContainer.style.setProperty('--fire-glow-color', theme.glow);
    }

    updatePlayerHUD(player) {
        if (!player || !player.stats) return;
        const stats = player.stats;
        const SVG_WIDTH = 380;

        const healthWidth = Math.max(0, (stats.currentHp / stats.maxHp) * SVG_WIDTH);
        const xpWidth = Math.max(0, (stats.exp / stats.expToNext) * SVG_WIDTH);
        
        this.elements.healthClip.setAttribute('width', healthWidth);
        this.elements.xpClip.setAttribute('width', xpWidth);
        this.elements.levelNumber.textContent = stats.level;

        if (this.elements.specialClip) {
            const charge = stats.specialAttackCharge || 0;
            const maxCharge = stats.maxSpecialAttackCharge || 100;
            const specialWidth = Math.max(0, (charge / maxCharge) * SVG_WIDTH);
            this.elements.specialClip.setAttribute('width', specialWidth);
            
            if (charge >= maxCharge) {
                this.elements.specialBarVisual.classList.add('special-ready');
            } else {
                this.elements.specialBarVisual.classList.remove('special-ready');
            }
        }

        if (this.elements.essenceCount) {
            this.elements.essenceCount.textContent = Math.floor(stats.essences);
        }
    }
    
    triggerDamageEffect() {
        this.elements.hudContainer.classList.add('hud-damage');
        setTimeout(() => this.elements.hudContainer.classList.remove('hud-damage'), 400);
    }
    
    triggerHealEffect() {
        this.elements.sigilHud.classList.add('hud-regenerating');
        setTimeout(() => this.elements.sigilHud.classList.remove('hud-regenerating'), 800);
    }
    
    triggerLevelUpEffect() {
        this.elements.hudContainer.classList.add('hud-levelup');
        setTimeout(() => this.elements.hudContainer.classList.remove('hud-levelup'), 700);
    }

    triggerSpecialAttackEffect() {
        this.elements.hudContainer.classList.add('hud-special-attack');
        setTimeout(() => this.elements.hudContainer.classList.remove('hud-special-attack'), 500);
    }

    triggerMaxHpIncreaseEffect() {
        if (this.elements.healthBarVisual) {
            this.elements.healthBarVisual.classList.add('hud-max-hp-increase');
            setTimeout(() => this.elements.healthBarVisual.classList.remove('hud-max-hp-increase'), 600);
        }
    }
    
    showGameHUD() {
        if (this.elements.hudContainer) this.elements.hudContainer.parentElement.style.display = 'block';
    }

    hideGameHUD() {
        if (this.elements.hudContainer) this.elements.hudContainer.parentElement.style.display = 'none';
    }
    
    setThemeColor(hexColor) {
        const hexToRgb = (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
        };
        const rgb = hexToRgb(hexColor);
        if (rgb) {
            document.documentElement.style.setProperty('--char-color-main', hexColor);
            document.documentElement.style.setProperty('--char-color-dark', `rgba(${rgb}, 0.2)`);
            document.documentElement.style.setProperty('--char-color-shadow', `rgba(${rgb}, 0.5)`);
        }
    }

    showAnimatedBackground() {
        if (this.elements.bgCanvas) {
            this.elements.bgCanvas.style.display = 'block';
            this.elements.bgCanvas.width = window.innerWidth;
            this.elements.bgCanvas.height = window.innerHeight;
        }
        if (this.elements.cursorCanvas) {
            this.elements.cursorCanvas.style.display = 'block';
            this.elements.cursorCanvas.width = window.innerWidth;
            this.elements.cursorCanvas.height = window.innerHeight;
        }
        document.body.style.cursor = 'none';
    }

    hideAnimatedBackground() {
        if (this.elements.bgCanvas) this.elements.bgCanvas.style.display = 'none';
        if (this.elements.cursorCanvas) this.elements.cursorCanvas.style.display = 'none';
        document.body.style.cursor = 'auto';
    }
    
    createTooltipElement() {
        this.tooltipElement = document.createElement('div');
        this.tooltipElement.className = 'inventory-tooltip';
        this.tooltipElement.style.position = 'absolute';
        this.tooltipElement.style.display = 'none';
        this.tooltipElement.style.zIndex = '9999';
        this.tooltipElement.style.background = '#111';
        this.tooltipElement.style.color = '#ddd';
        this.tooltipElement.style.border = '1px solid #444';
        this.tooltipElement.style.borderRadius = '4px';
        this.tooltipElement.style.padding = '8px 12px';
        this.tooltipElement.style.fontSize = '0.9em';
        this.tooltipElement.style.fontFamily = "'IM Fell English', serif";
        this.tooltipElement.style.whiteSpace = 'pre-wrap';
        this.tooltipElement.style.width = '250px';
        this.tooltipElement.style.textAlign = 'left';
        this.tooltipElement.style.pointerEvents = 'none';
        document.body.appendChild(this.tooltipElement);
    }
    
    showTooltip(event, text) {
        if (!this.tooltipElement) return;
        this.tooltipElement.innerHTML = text;
        this.tooltipElement.style.display = 'block';
        
        const rect = event.target.getBoundingClientRect();
        this.tooltipElement.style.left = `${rect.left + rect.width / 2 - this.tooltipElement.offsetWidth / 2}px`;
        this.tooltipElement.style.top = `${rect.top - this.tooltipElement.offsetHeight - 10}px`;
    }

    hideTooltip() {
        if (!this.tooltipElement) return;
        this.tooltipElement.style.display = 'none';
    }

    addEventListeners() {
        if (this.elements.sanctuaryCloseBtn) {
            this.elements.sanctuaryCloseBtn.addEventListener('click', () => {
                this.game.audioManager.playSoundEffect('audio/ui_back.wav', 0.2);
                this.hideAllOverlays();
                const mainMenuScreen = document.getElementById('main-menu-screen');
                const menuContent = document.getElementById('menu-content');
                if (mainMenuScreen) this.showOverlay(mainMenuScreen);
                if (menuContent) menuContent.style.opacity = '1';
            });
        }
        if (this.elements.sanctuaryPurchaseBtn) {
            this.elements.sanctuaryPurchaseBtn.addEventListener('click', () => {
                if (this.selectedSanctuaryUpgradeId) {
                    const upgrade = SANCTUARY_UPGRADES[this.selectedSanctuaryUpgradeId];
                    const level = this.game.dataManager.getUpgradeLevel(this.selectedSanctuaryUpgradeId);
                    const cost = upgrade.getCost(level);
                    if (this.game.dataManager.purchaseUpgrade(this.selectedSanctuaryUpgradeId, cost)) {
                        this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
                        this.showSanctuary();
                    }
                }
            });
        }

        if (this.elements.sanctuaryHabilidadePurchaseBtn) {
            this.elements.sanctuaryHabilidadePurchaseBtn.addEventListener('click', () => {
                if (this.selectedSanctuaryHabilidadeId) {
                    const hab = HABILIDADES_DB[this.selectedSanctuaryHabilidadeId];
                    if (this.game.dataManager.unlockHabilidade(this.selectedSanctuaryHabilidadeId, hab.unlockCost)) {
                        this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
                        this.renderSanctuaryHabilidades();
                        this.updateSanctuaryHabilidadesDetails(this.selectedSanctuaryHabilidadeId);
                    }
                }
            });
        }

        if (this.elements.sanctuaryPocaoPurchaseBtn) {
            this.elements.sanctuaryPocaoPurchaseBtn.addEventListener('click', () => {
                if (this.selectedSanctuaryPocaoId) {
                    const pocao = POTIONS_DB[this.selectedSanctuaryPocaoId];
                    if (this.game.dataManager.unlockPocao(this.selectedSanctuaryPocaoId, pocao.unlockCost)) {
                        this.game.audioManager.playSoundEffect('audio/ui_confirm.wav', 0.2);
                        this.renderSanctuaryPocoes();
                        this.updateSanctuaryPocoesDetails(this.selectedSanctuaryPocaoId);
                    }
                }
            });
        }

        this.elements.sanctuaryTabs.forEach(tab => {
            tab.addEventListener('click', () => this.switchSanctuaryTab(tab.dataset.view));
        });
        
        if (this.elements.invTabItems) {
            this.elements.invTabItems.addEventListener('click', () => this.switchInventoryTab('items'));
        }
        if (this.elements.invTabAttributes) {
            this.elements.invTabAttributes.addEventListener('click', () => this.switchInventoryTab('attributes'));
        }
        
        if (this.elements.debugCloseBtn) {
            this.elements.debugCloseBtn.addEventListener('click', () => {
                const scene = this.game.sceneManager.currentScene;
                if (scene && scene.state === GameState.DEBUG_MENU) {
                    scene.resumeFromDebug();
                }
            });
        }
    }

    showDebugMagicSelection() {
        const scene = this.game.sceneManager.currentScene;
        if (!scene || !scene.player) return;

        const grid = this.elements.debugMagicGrid;
        grid.innerHTML = '';

        const noMagicSlot = document.createElement('div');
        noMagicSlot.className = 'slot';
        noMagicSlot.style.border = '2px solid #ff5555';
        noMagicSlot.innerHTML = `<p style="font-size: 12px; text-align: center; margin: 0;">Remover<br>Magia</p>`;
        noMagicSlot.addEventListener('click', () => {
            scene.player.activeMagic = null;
            scene.resumeFromDebug();
            console.log("Magia removida.");
        });
        grid.appendChild(noMagicSlot);

        for (const magicId in MAGICS_DB) {
            const magicData = MAGICS_DB[magicId];
            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.dataset.magicId = magicId;
            
            const icon = document.createElement('img');
            icon.src = 'img/drops/tome_of_homing.png'; 
            slot.appendChild(icon);

            const tooltipText = `${magicData.name}\n\n${magicData.description}`;
            slot.addEventListener('mouseenter', (e) => this.showTooltip(e, tooltipText));
            slot.addEventListener('mouseleave', () => this.hideTooltip());

            slot.addEventListener('click', () => {
                scene.player.equipMagic(magicId);
                scene.resumeFromDebug();
            });

            grid.appendChild(slot);
        }

        this.hideAllOverlays();
        this.showOverlay(this.elements.debugMagicOverlay);
    }

    hideAllOverlays() {
        document.querySelectorAll('.overlay, .screen').forEach(el => {
            el.classList.remove('visible');
            el.style.display = 'none';
        });
    }

    showOverlay(element) {
        if (element) {
            const displayStyle = (element.id === 'ui-container') ? 'block' : 'flex';
            element.classList.remove('hidden');
            element.classList.add('visible');
            element.style.display = displayStyle;
        }
    }

    showSanctuary() {
        this.hideAllOverlays();
        this.showAnimatedBackground();
        this.elements.sanctuaryCurrentSouls.textContent = this.game.dataManager.getTotalEssence();
        
        this.renderSanctuaryMelhorias();
        this.renderSanctuaryHabilidades();
        this.renderSanctuaryPocoes();
        
        this.updateSanctuaryMelhoriasDetails(null);
        this.updateSanctuaryHabilidadesDetails(null);
        this.updateSanctuaryPocoesDetails(null);
        
        this.switchSanctuaryTab('sanctuary-view-melhorias');
        this.showOverlay(this.elements.sanctuaryOverlay);
    }
    
    switchSanctuaryTab(viewId) {
        this.elements.sanctuaryTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.view === viewId);
        });
        this.elements.sanctuaryViews.forEach(view => {
            view.classList.toggle('active', view.id === viewId);
        });
    }

    renderSanctuaryMelhorias() {
        const container = this.elements.sanctuaryItemsGrid;
        if (!container) return;
        container.innerHTML = '';

        for (const upgradeId in SANCTUARY_UPGRADES) {
            const upgrade = SANCTUARY_UPGRADES[upgradeId];
            const level = this.game.dataManager.getUpgradeLevel(upgradeId);

            const item = document.createElement('div');
            item.className = 'sanctuary-item';
            item.dataset.upgradeId = upgradeId;

            if (level >= upgrade.maxLevel) {
                item.classList.add('max-level');
            }

            item.innerHTML = `<h4>${upgrade.name}</h4><p>Nível ${level}/${upgrade.maxLevel}</p>`;
            
            item.addEventListener('mouseenter', () => this.updateSanctuaryMelhoriasDetails(upgradeId));
            item.addEventListener('click', () => {
                this.game.audioManager.playSoundEffect('audio/ui_select.wav', 0.2);
                container.querySelectorAll('.sanctuary-item.selected').forEach(el => el.classList.remove('selected'));
                item.classList.add('selected');
                this.selectedSanctuaryUpgradeId = upgradeId;
                this.updateSanctuaryMelhoriasDetails(upgradeId);
            });
            container.appendChild(item);
        }
    }

    updateSanctuaryMelhoriasDetails(upgradeId) {
        if (!upgradeId) {
            this.elements.sanctuaryDetailName.textContent = 'Selecione uma Melhoria';
            this.elements.sanctuaryDetailDesc.textContent = 'Passe o rato ou clique numa melhoria para ver os seus detalhes e custo.';
            this.elements.sanctuaryDetailLevel.textContent = 'Nível: --/--';
            this.elements.sanctuaryDetailCost.textContent = 'Custo: ---';
            this.elements.sanctuaryPurchaseBtn.disabled = true;
            this.selectedSanctuaryUpgradeId = null;
            return;
        }

        const upgrade = SANCTUARY_UPGRADES[upgradeId];
        const level = this.game.dataManager.getUpgradeLevel(upgradeId);
        const currentEssence = this.game.dataManager.getTotalEssence();

        this.elements.sanctuaryDetailName.textContent = upgrade.name;
        this.elements.sanctuaryDetailDesc.textContent = upgrade.description;
        this.elements.sanctuaryDetailLevel.textContent = `Nível: ${level}/${upgrade.maxLevel}`;

        if (level < upgrade.maxLevel) {
            const cost = upgrade.getCost(level);
            this.elements.sanctuaryDetailCost.textContent = `Custo: ${cost} Essências`;
            this.elements.sanctuaryPurchaseBtn.disabled = currentEssence < cost || !this.selectedSanctuaryUpgradeId;
            this.elements.sanctuaryPurchaseBtn.textContent = 'Melhorar';
        } else {
            this.elements.sanctuaryDetailCost.textContent = 'Nível Máximo Atingido';
            this.elements.sanctuaryPurchaseBtn.disabled = true;
            this.elements.sanctuaryPurchaseBtn.textContent = 'MAX';
        }
    }
    
    renderSanctuaryHabilidades() {
        const grid = this.elements.sanctuaryHabilidadesGrid;
        grid.innerHTML = '';
        for (const id in HABILIDADES_DB) {
            const item = HABILIDADES_DB[id];
            const isUnlocked = this.game.dataManager.isHabilidadeUnlocked(id);
            
            const slot = this.createSanctuarySlot(item, isUnlocked);
            slot.addEventListener('mouseenter', () => this.updateSanctuaryHabilidadesDetails(id));
            slot.addEventListener('click', () => {
                this.game.audioManager.playSoundEffect('audio/ui_select.wav', 0.2);
                grid.querySelectorAll('.slot.selected').forEach(el => el.classList.remove('selected'));
                slot.classList.add('selected');
                this.selectedSanctuaryHabilidadeId = id;
                this.updateSanctuaryHabilidadesDetails(id);
            });
            grid.appendChild(slot);
        }
    }

    updateSanctuaryHabilidadesDetails(id) {
        const btn = this.elements.sanctuaryHabilidadePurchaseBtn;
        if (!id) {
            this.elements.sanctuaryHabilidadeName.textContent = 'Selecione uma Habilidade';
            this.elements.sanctuaryHabilidadeDesc.textContent = 'Desbloqueie habilidades passivas para equipar durante as partidas.';
            this.elements.sanctuaryHabilidadeStability.textContent = 'Custo de Estabilidade: --';
            this.elements.sanctuaryHabilidadeCost.textContent = 'Custo: ---';
            btn.disabled = true;
            this.selectedSanctuaryHabilidadeId = null;
            return;
        }
        
        const item = HABILIDADES_DB[id];
        const isUnlocked = this.game.dataManager.isHabilidadeUnlocked(id);
        const currentEssence = this.game.dataManager.getTotalEssence();
        
        this.elements.sanctuaryHabilidadeName.textContent = item.name;
        this.elements.sanctuaryHabilidadeDesc.textContent = item.description;
        this.elements.sanctuaryHabilidadeStability.textContent = `Custo de Estabilidade: ${item.stabilityCost}`;
        
        if (isUnlocked) {
            this.elements.sanctuaryHabilidadeCost.textContent = 'Já Desbloqueado';
            btn.disabled = true;
            btn.textContent = 'DESBLOQUEADO';
        } else {
            const cost = item.unlockCost;
            this.elements.sanctuaryHabilidadeCost.textContent = `Custo: ${cost} Essências`;
            btn.disabled = currentEssence < cost || !this.selectedSanctuaryHabilidadeId;
            btn.textContent = 'Desbloquear';
        }
    }
    
    renderSanctuaryPocoes() {
        const grid = this.elements.sanctuaryPocoesGrid;
        grid.innerHTML = '';
        for (const id in POTIONS_DB) {
            const item = POTIONS_DB[id];
            if (item.rarity === 'common') continue;
            
            const isUnlocked = this.game.dataManager.isPocaoUnlocked(id);
            const slot = this.createSanctuarySlot(item, isUnlocked);
            
            slot.addEventListener('mouseenter', () => this.updateSanctuaryPocoesDetails(id));
            slot.addEventListener('click', () => {
                this.game.audioManager.playSoundEffect('audio/ui_select.wav', 0.2);
                grid.querySelectorAll('.slot.selected').forEach(el => el.classList.remove('selected'));
                slot.classList.add('selected');
                this.selectedSanctuaryPocaoId = id;
                this.updateSanctuaryPocoesDetails(id);
            });
            grid.appendChild(slot);
        }
    }

    updateSanctuaryPocoesDetails(id) {
        const btn = this.elements.sanctuaryPocaoPurchaseBtn;
        if (!id) {
            this.elements.sanctuaryPocaoName.textContent = 'Selecione uma Poção';
            this.elements.sanctuaryPocaoDesc.textContent = 'Desbloqueie poções raras para usar nas suas builds.';
            this.elements.sanctuaryPocaoStability.textContent = 'Custo de Estabilidade: --';
            this.elements.sanctuaryPocaoCost.textContent = 'Custo: ---';
            btn.disabled = true;
            this.selectedSanctuaryPocaoId = null;
            return;
        }
        
        const item = POTIONS_DB[id];
        const isUnlocked = this.game.dataManager.isPocaoUnlocked(id);
        const currentEssence = this.game.dataManager.getTotalEssence();
        
        this.elements.sanctuaryPocaoName.textContent = item.name;
        this.elements.sanctuaryPocaoDesc.textContent = item.description;
        this.elements.sanctuaryPocaoStability.textContent = `Custo de Estabilidade: ${item.stabilityCost}`;
        
        if (isUnlocked) {
            this.elements.sanctuaryPocaoCost.textContent = 'Já Desbloqueado';
            btn.disabled = true;
            btn.textContent = 'DESBLOQUEADO';
        } else {
            const cost = item.unlockCost;
            this.elements.sanctuaryPocaoCost.textContent = `Custo: ${cost} Essências`;
            btn.disabled = currentEssence < cost || !this.selectedSanctuaryPocaoId;
            btn.textContent = 'Desbloquear';
        }
    }

    createSanctuarySlot(item, isUnlocked) {
        const slot = document.createElement('div');
        slot.className = 'slot';
        slot.dataset.id = item.id;
        
        const icon = document.createElement('img');
        icon.src = item.image || 'img/itens.png';
        slot.appendChild(icon);
        
        if (!isUnlocked) {
            slot.classList.add('locked');
        }

        return slot;
    }

    toggleInventory() {
        const scene = this.game.sceneManager.currentScene;
        if (!scene || !scene.player) return;

        const isVisible = this.elements.inventoryOverlay.classList.contains('visible');
        const audioManager = this.game.audioManager;

        audioManager.playSoundEffect('audio/inventory_open.wav', 0.2);

        if (isVisible) {
            this.hideAllOverlays();
            this.showGameHUD();
            scene.state = 'PLAYING';

            if (this.lastMusicParams && this.lastMusicParams.trackPath) {
                const { trackPath, volume, introPath } = this.lastMusicParams;
                audioManager.playMusic(trackPath, volume, introPath);
            }
        } else {
            scene.state = 'BAG_OPEN';

            if (audioManager.musicAudio && !audioManager.musicAudio.paused) {
                this.lastMusicParams = { ...audioManager.currentMusicParams };
            } else {
                this.lastMusicParams = null;
            }
            audioManager.stopMusic();

            setTimeout(() => {
                audioManager.playMusic('audio/transicao.wav', 0.2);
            }, 200);

            this.hideAllOverlays();
            this.renderInventory(scene.player);
            this.showOverlay(this.elements.inventoryOverlay);
        }
    }

    switchInventoryTab(tab) {
        this.elements.invTabItems.classList.remove('active');
        this.elements.invTabAttributes.classList.remove('active');
        this.elements.invItemsView.classList.remove('active');
        this.elements.invAttributesView.classList.remove('active');

        if (tab === 'items') {
            this.elements.invTabItems.classList.add('active');
            this.elements.invItemsView.classList.add('active');
        } else if (tab === 'attributes') {
            this.elements.invTabAttributes.classList.add('active');
            this.elements.invAttributesView.classList.add('active');
        }
    }

    renderInventory(player) {
        const scene = this.game.sceneManager.currentScene;
        if (scene && scene.selectedCharacter) {
            this.setThemeColor(scene.selectedCharacter.color);
        }

        this.renderInventoryPocoes(player);
        this.renderInventoryHabilidades(player);
        this.updateStability(player.stats);
        this.switchInventoryTab('items');
    }

    renderInventoryPocoes(player) {
        const activeGrid = this.elements.activePocoesGrid;
        const bagGrid = this.elements.bagPocoesGrid;
        if (!activeGrid || !bagGrid) return;
        
        activeGrid.innerHTML = '';
        bagGrid.innerHTML = '';

        for (const pocaoId in POTIONS_DB) {
            const pocaoData = POTIONS_DB[pocaoId];
            const isCommon = pocaoData.rarity === 'common';
            const isUnlocked = isCommon || this.game.dataManager.isPocaoUnlocked(pocaoId);

            const slot = document.createElement('div');
            slot.className = 'slot';
            
            const icon = document.createElement('img');
            icon.src = pocaoData.image || 'img/itens.png';
            slot.appendChild(icon);

            const cost = document.createElement('span');
            cost.className = 'slot-stability-cost';
            cost.textContent = pocaoData.stabilityCost;
            slot.appendChild(cost);
            
            const tooltipText = `${pocaoData.name} (Est: ${pocaoData.stabilityCost})\n\n${pocaoData.description}`;
            slot.addEventListener('mouseenter', (e) => this.showTooltip(e, tooltipText));
            slot.addEventListener('mouseleave', () => this.hideTooltip());
            
            if (!isUnlocked) {
                slot.classList.add('locked');
            } else if (player.stats.activePocoes.has(pocaoId)) {
                slot.classList.add('active');
                slot.onclick = () => {
                    player.unequipPocao(pocaoId);
                    this.renderInventory(player);
                };
                activeGrid.appendChild(slot);
            } else {
                slot.onclick = () => {
                    player.equipPocao(pocaoId);
                    this.renderInventory(player);
                };
                bagGrid.appendChild(slot);
            }
        }
    }

    renderInventoryHabilidades(player) {
        const activeGrid = this.elements.activeHabilidadesGrid;
        const bagGrid = this.elements.bagHabilidadesGrid;
        if (!activeGrid || !bagGrid) return;
        
        activeGrid.innerHTML = '';
        bagGrid.innerHTML = '';

        const charId = player.selectedCharacter.id;

        for (const habId in HABILIDADES_DB) {
            const habData = HABILIDADES_DB[habId];
            const isUnlocked = this.game.dataManager.isHabilidadeUnlocked(habId);
            
            const isGeneral = !habData.exclusiveTo;
            const isForThisClass = habData.exclusiveTo === charId;
            if (!isGeneral && !isForThisClass) continue;

            const slot = document.createElement('div');
            slot.className = 'slot';
            
            const icon = document.createElement('img');
            icon.src = habData.image || 'img/itens.png';
            slot.appendChild(icon);
            
            const cost = document.createElement('span');
            cost.className = 'slot-stability-cost';
            cost.textContent = habData.stabilityCost;
            slot.appendChild(cost);

            const tooltipText = `${habData.name} (Est: ${habData.stabilityCost})\n\n${habData.description}`;
            slot.addEventListener('mouseenter', (e) => this.showTooltip(e, tooltipText));
            slot.addEventListener('mouseleave', () => this.hideTooltip());

            if (!isUnlocked) {
                slot.classList.add('locked');
            } else if (player.stats.activeHabilidades.has(habId)) {
                slot.classList.add('active');
                slot.onclick = () => {
                    player.unequipHabilidade(habId);
                    this.renderInventory(player);
                };
                activeGrid.appendChild(slot);
            } else {
                slot.onclick = () => {
                    player.equipHabilidade(habId);
                    this.renderInventory(player);
                };
                bagGrid.appendChild(slot);
            }
        }
    }

    updateStability(stats) {
        if (this.elements.invStabilityBar) {
            const percentage = (stats.currentStability / stats.maxStability) * 100;
            this.elements.invStabilityBar.style.width = `${Math.max(0, percentage)}%`;
        }
        if (this.elements.invStabilityText) {
            this.elements.invStabilityText.textContent = `${stats.currentStability} / ${stats.maxStability}`;
        }
    }
    
    showPauseMenu() { this.showOverlay(this.elements.pauseMenuOverlay); }
    
    showPotionSelection() {
    }

    renderAvailablePotions() {
    }

    togglePotion(potionId) {
    }

    updateEquippedPotionsDisplay() {
    }

    getPotionData(potionId) {
        return POTIONS_DB[potionId];
    }
}