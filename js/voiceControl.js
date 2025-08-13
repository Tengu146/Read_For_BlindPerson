class VoiceControl {
    constructor() {
        this.recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        this.setupRecognition();
        this.isListening = false;
        this.commandCallbacks = {};
        this.setupKeyboardListener();
    }

    setupRecognition() {
        this.recognition.lang = 'vi-VN';
        this.recognition.continuous = false;
        this.recognition.interimResults = false;

        this.recognition.onresult = (event) => {
            const command = event.results[0][0].transcript.toLowerCase().trim();
            this.handleCommand(command);
        };

        this.recognition.onerror = (event) => {
            console.error('Lỗi nhận dạng giọng nói:', event.error);
            this.updateStatus('Có lỗi xảy ra khi nhận dạng giọng nói');
        };

        this.recognition.onend = () => {
            this.isListening = false;
            this.updateStatus('');
        };
    }

    setupKeyboardListener() {
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !this.isListening) {
                e.preventDefault();
                this.startListening();
            }
        });

        document.addEventListener('keyup', (e) => {
            if (e.code === 'Space' && this.isListening) {
                e.preventDefault();
                this.stopListening();
            }
        });
    }

    startListening() {
        if (!this.isListening) {
            this.isListening = true;
            this.recognition.start();
            this.updateStatus('Đang lắng nghe...');
        }
    }

    stopListening() {
        if (this.isListening) {
            this.isListening = false;
            this.recognition.stop();
            this.updateStatus('');
        }
    }

    updateStatus(message) {
        const statusElement = document.getElementById('commandStatus');
        if (statusElement) {
            statusElement.textContent = message;
        }
    }

    registerCommand(command, callback) {
        this.commandCallbacks[command] = callback;
    }

    handleCommand(command) {
        console.log('Nhận được lệnh:', command);
        this.updateStatus(`Đã nhận lệnh: ${command}`);

        for (const [key, callback] of Object.entries(this.commandCallbacks)) {
            if (command.includes(key)) {
                callback();
                return;
            }
        }

        this.updateStatus('Không nhận dạng được lệnh');
    }
}

export default VoiceControl;
