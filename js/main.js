import VoiceControl from './voiceControl.js';
import OCR from './ocr.js';
import NotificationSystem from './notifications.js';

class App {
    constructor() {
        this.voiceControl = new VoiceControl();
        this.ocr = new OCR();
        NotificationSystem.init();

        this.currentText = '';
        this.currentAudioUrl = null;
        this.audioPlayer = null;

        this.setupEventListeners();
        this.setupVoiceCommands();
    }

    setupEventListeners() {
        const uploadButton = document.getElementById('uploadButton');
        const imageInput = document.getElementById('imageInput');

        uploadButton.addEventListener('click', () => {
            imageInput.click();
        });

        imageInput.addEventListener('change', async (e) => {
            if (e.target.files && e.target.files[0]) {
                const file = e.target.files[0];
                this.handleImageUpload(file);
            }
        });

        // Control buttons
        document.getElementById('startButton').addEventListener('click', () => this.startReading());
        document.getElementById('pauseButton').addEventListener('click', () => this.pauseAudioFromOCR());
        document.getElementById('stopButton').addEventListener('click', () => this.stopAudioFromOCR());
    }

    setupVoiceCommands() {
        this.voiceControl.registerCommand('đọc văn bản', () => this.startReading());
        this.voiceControl.registerCommand('dừng đọc', () => this.stopAudioFromOCR());
        this.voiceControl.registerCommand('tạm dừng', () => this.pauseAudioFromOCR());
        this.voiceControl.registerCommand('đọc tiếp', () => this.resumeAudioFromOCR());
    }

    async handleImageUpload(file) {
        let previewUrl = null;
        try {
            console.log('Bắt đầu nhận dạng văn bản từ ảnh:', file.name);
            const result = await this.ocr.recognizeText(file);
            console.log('Kết quả OCR:', result);

            if (!result.text || result.text.trim().length === 0) {
                throw new Error('Không tìm thấy văn bản trong ảnh.');
            }

            this.currentText = result.text;
            this.currentAudioUrl = result.audio || null;

            document.getElementById('recognizedText').textContent = this.currentText;
            NotificationSystem.show('Nhận dạng văn bản thành công!', 'success');
        } catch (error) {
            console.error('Lỗi xử lý ảnh:', error.message, error.stack);
            NotificationSystem.show(error.message || 'Có lỗi xảy ra khi xử lý ảnh', 'error');
            document.getElementById('recognizedText').textContent = '';
        } finally {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        }
    }

    // Điều khiển audio
    playAudioFromOCR() {
        if (!this.currentAudioUrl) {
            alert('Không có audio để phát');
            return;
        }
        if (this.audioPlayer) {
            this.audioPlayer.pause();
        }
        this.audioPlayer = new Audio(this.currentAudioUrl);
        this.audioPlayer.play();
    }

    stopAudioFromOCR() {
        if (this.audioPlayer) {
            this.audioPlayer.pause();
            this.audioPlayer.currentTime = 0;
        }
    }

    pauseAudioFromOCR() {
        if (this.audioPlayer) {
            this.audioPlayer.pause();
        }
    }

    resumeAudioFromOCR() {
        if (this.audioPlayer) {
            this.audioPlayer.play();
        }
    }

    // Đọc audio OCR thay vì gọi TTS.js
    async startReading() {
        if (!this.currentAudioUrl) {
            NotificationSystem.show('Không có audio để đọc.', 'error');
            return;
        }
        this.playAudioFromOCR();
    }
}

// Khởi tạo ứng dụng
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
