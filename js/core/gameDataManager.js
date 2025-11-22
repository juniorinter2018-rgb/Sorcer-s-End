export class GameDataManager {
    constructor() {
        this.prefix = 'feiticeiros_save_';
        this.playerData = this.loadData();
    }

    hasSaveData() {
        if (!this.playerData) return false;
        return Object.keys(this.playerData.sanctuaryUpgrades).length > 0 ||
               this.playerData.unlockedHabilidades.length > 0 ||
               this.playerData.unlockedPocoes.length > 0;
    }

    loadData() {
        const defaultData = {
            totalEssence: 0,
            unlockedClasses: ['ARCHMAGE'],
            sanctuaryUpgrades: {},
            characterUsage: {}, 
            unlockedHabilidades: [],
            unlockedPocoes: []
        };

        try {
            const savedData = localStorage.getItem(this.prefix + 'playerData');
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                return { ...defaultData, ...parsedData };
            } else {
                return defaultData;
            }
        } catch (error) {
            console.error("Erro ao carregar os dados:", error);
            return defaultData;
        }
    }

    saveData() {
        try {
            localStorage.setItem(this.prefix + 'playerData', JSON.stringify(this.playerData));
            console.log("Dados guardados com sucesso!", this.playerData);
        } catch (error) {
            console.error("Erro ao guardar os dados:", error);
        }
    }
    
    recordCharacterChoice(characterId) {
        if (!this.playerData.characterUsage) {
            this.playerData.characterUsage = {};
        }
        this.playerData.characterUsage[characterId] = (this.playerData.characterUsage[characterId] || 0) + 1;
        this.saveData();
        console.log(`Personagem escolhido: ${characterId}. Uso total:`, this.playerData.characterUsage);
    }
    
    getFavoriteCharacterId() {
        const usage = this.playerData.characterUsage;
        if (!usage || Object.keys(usage).length === 0) {
            return null;
        }

        let favorite = null;
        let maxPlays = 0;

        for (const charId in usage) {
            if (usage[charId] > maxPlays) {
                maxPlays = usage[charId];
                favorite = charId;
            }
        }
        
        const tiedFavorites = Object.keys(usage).filter(id => usage[id] === maxPlays);
        if (tiedFavorites.length > 1) {
            return null;
        }

        return favorite;
    }


    addEssence(amount) {
        if (amount > 0) {
            const essenceBonusLevel = this.getUpgradeLevel('bonus_essence');
            const bonusMultiplier = 1 + (essenceBonusLevel * 0.05);
            this.playerData.totalEssence += Math.ceil(amount * bonusMultiplier);
            this.saveData();
        }
    }

    spendEssence(amount) {
        if (this.playerData.totalEssence >= amount) {
            this.playerData.totalEssence -= amount;
            this.saveData();
            return true;
        }
        return false;
    }

    unlockClass(classId) {
        if (!this.playerData.unlockedClasses.includes(classId)) {
            this.playerData.unlockedClasses.push(classId);
            this.saveData();
        }
    }

    isClassUnlocked(classId) {
        return this.playerData.unlockedClasses.includes(classId);
    }
    
    getTotalEssence() {
        return this.playerData.totalEssence;
    }

    getUpgradeLevel(upgradeId) {
        return this.playerData.sanctuaryUpgrades[upgradeId] || 0;
    }

    purchaseUpgrade(upgradeId, cost) {
        if (this.spendEssence(cost)) {
            const currentLevel = this.getUpgradeLevel(upgradeId);
            this.playerData.sanctuaryUpgrades[upgradeId] = currentLevel + 1;
            this.saveData();
            return true;
        }
        return false;
    }

    isHabilidadeUnlocked(id) {
        return this.playerData.unlockedHabilidades.includes(id);
    }

    unlockHabilidade(id, cost) {
        if (this.spendEssence(cost)) {
            this.playerData.unlockedHabilidades.push(id);
            this.saveData();
            return true;
        }
        return false;
    }

    isPocaoUnlocked(id) {
        return this.playerData.unlockedPocoes.includes(id);
    }

    unlockPocao(id, cost) {
        if (this.spendEssence(cost)) {
            this.playerData.unlockedPocoes.push(id);
            this.saveData();
            return true;
        }
        return false;
    }
    
    resetData() {
        if (confirm("Tem a certeza que quer apagar todo o seu progresso? Esta ação não pode ser desfeita.")) {
            localStorage.removeItem(this.prefix + 'playerData');
            this.playerData = this.loadData();
            console.log("Dados resetados!");
            window.location.reload();
        }
    }
}