class FptTTS {
    constructor() {
        this.API_URL = 'http://localhost:8000/tts'; // Gọi qua backend
        this.currentAudio = null;
    }

    async convertToSpeech(text, voice = 'banmai', speed = 1.0) {
        try {
            const response = await fetch(this.API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                // Gửi text dạng JSON object để backend FastAPI đọc được
                body: JSON.stringify({ text })
            });

            if (!response.ok) {
                throw new Error(`Lỗi TTS server: ${response.statusText}`);
            }

            // Backend trả về mp3, tạo blob URL
            const audioBlob = await response.blob();
            return URL.createObjectURL(audioBlob);
        } catch (error) {
            console.error('Lỗi chuyển đổi text to speech:', error);
            throw error;
        }
    }

    async playText(text, voice = 'banmai', speed = 1.0) {
        try {
            if (this.currentAudio) {
                this.currentAudio.pause();
                this.currentAudio = null;
            }

            const audioUrl = await this.convertToSpeech(text, voice, speed);
            this.currentAudio = new Audio(audioUrl);
            await this.currentAudio.play();

            return new Promise((resolve) => {
                this.currentAudio.onended = () => {
                    this.currentAudio = null;
                    resolve();
                };
            });
        } catch (error) {
            console.error('Lỗi phát audio:', error);
            throw error;
        }
    }

    stop() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio = null;
        }
    }

    pause() {
        if (this.currentAudio) {
            this.currentAudio.pause();
        }
    }

    resume() {
        if (this.currentAudio) {
            this.currentAudio.play();
        }
    }

    splitLongText(text, maxLength = 4900) {
        const sentences = text.split(/[.!?]+/);
        const chunks = [];
        let currentChunk = '';

        for (let sentence of sentences) {
            sentence = sentence.trim() + '. ';
            if (currentChunk.length + sentence.length > maxLength) {
                chunks.push(currentChunk);
                currentChunk = sentence;
            } else {
                currentChunk += sentence;
            }
        }

        if (currentChunk) {
            chunks.push(currentChunk);
        }

        return chunks;
    }

    async playLongText(text, voice = 'banmai', speed = 1.0) {
        const chunks = this.splitLongText(text);
        for (let chunk of chunks) {
            await this.playText(chunk, voice, speed);
        }
    }
}

export default FptTTS;
