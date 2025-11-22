// js/core/audioManager.js

export class AudioManager {
    constructor() {
        this.musicAudio = null;
        this.currentTrack = '';
        this.sfxEnabled = true;
        this.musicEnabled = true;
        this.fadeInterval = null;
        
        // --- NOVO: Sistema para controlar sons em loop ---
        this.loopingSounds = new Map(); // Guarda os sons que estão em loop
        
        this.currentMusicParams = {
            trackPath: null,
            volume: 0.5,
            introPath: null
        };
    }

    fade(audio, targetVolume, duration, onComplete) {
        if (this.fadeInterval) {
            clearInterval(this.fadeInterval);
        }

        const startVolume = audio.volume;
        const volumeChange = targetVolume - startVolume;
        if (Math.abs(volumeChange) < 0.01) {
            if (onComplete) onComplete();
            return;
        }

        const stepTime = 50;
        const totalSteps = Math.max(1, duration / stepTime);
        const volumeStep = volumeChange / totalSteps;
        let currentStep = 0;

        this.fadeInterval = setInterval(() => {
            currentStep++;
            const newVolume = startVolume + volumeStep * currentStep;

            audio.volume = Math.max(0, Math.min(1, newVolume));

            if (currentStep >= totalSteps) {
                audio.volume = targetVolume;
                clearInterval(this.fadeInterval);
                this.fadeInterval = null;
                if (onComplete) {
                    onComplete();
                }
            }
        }, stepTime);
    }

    playMusic(trackPath, volume = 0.5, introPath = null) {
        if (this.currentTrack === trackPath && this.musicAudio && !this.musicAudio.paused) {
            return;
        }
        
        this.currentMusicParams = { trackPath, volume, introPath };

        const FADE_DURATION = 1500;

        const startNewMusic = (isIntro) => {
            const pathToPlay = isIntro ? introPath : trackPath;
            const newAudio = new Audio(pathToPlay);
            this.musicAudio = newAudio;

            if (isIntro) {
                const playLoopPart = () => {
                    newAudio.removeEventListener('ended', playLoopPart);
                    this.playMusic(trackPath, volume);
                };
                newAudio.addEventListener('ended', playLoopPart);
            } else {
                newAudio.loop = true;
                this.currentTrack = trackPath;
            }

            newAudio.volume = 0;
            newAudio.play().catch(error => console.warn(`Não foi possível tocar ${pathToPlay}`, error));
            if (this.musicEnabled) {
                this.fade(newAudio, volume, FADE_DURATION);
            }
        };

        if (this.musicAudio && !this.musicAudio.paused && this.musicAudio.volume > 0) {
            this.fade(this.musicAudio, 0, FADE_DURATION, () => {
                this.musicAudio.pause();
                this.musicAudio.currentTime = 0;
                startNewMusic(!!introPath);
            });
        } else {
            startNewMusic(!!introPath);
        }
    }

    playSoundEffect(soundPath, volume = 0.7) {
        if (!this.sfxEnabled) return;
        const sfx = new Audio(soundPath);
        sfx.volume = volume;
        sfx.play().catch(error => console.warn("Efeito sonoro não pôde ser iniciado.", error));
    }

    // --- NOVA FUNÇÃO PARA TOCAR SONS EM LOOP ---
    playLoopingSoundEffect(soundPath, volume, loopId) {
        if (!this.sfxEnabled || this.loopingSounds.has(loopId)) return;

        const sfx = new Audio(soundPath);
        sfx.volume = volume;
        sfx.loop = true;
        sfx.play().catch(error => console.warn("Efeito sonoro em loop não pôde ser iniciado.", error));
        
        this.loopingSounds.set(loopId, sfx);
    }

    // --- NOVA FUNÇÃO PARA PARAR SONS EM LOOP ---
    stopLoopingSoundEffect(loopId) {
        if (this.loopingSounds.has(loopId)) {
            const sfx = this.loopingSounds.get(loopId);
            sfx.pause();
            sfx.currentTime = 0;
            this.loopingSounds.delete(loopId);
        }
    }


    stopMusic() {
        if (this.musicAudio) {
            this.fade(this.musicAudio, 0, 1000, () => {
                this.musicAudio.pause();
                this.musicAudio.currentTime = 0;
                this.currentTrack = '';
                this.currentMusicParams = { trackPath: null, volume: 0.5, introPath: null };
            });
        }
    }

    toggleMute() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicAudio) {
            this.musicAudio.muted = !this.musicEnabled;
        }
        return this.musicEnabled;
    }
}