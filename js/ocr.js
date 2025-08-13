class OCR {
    constructor() {
        this.API_URL = 'http://localhost:8000/ocr_tts';
    }

    async recognizeText(imageFile) {
        try {
            const formData = new FormData();
            formData.append('file', imageFile);

            const response = await fetch(this.API_URL, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`Lỗi OCR server: ${response.statusText}`);
            }

            return await response.json(); // Trả về { text, audio, error }
        } catch (error) {
            console.error('Lỗi nhận dạng văn bản:', error);
            throw error;
        }
    }
}

export default OCR;
