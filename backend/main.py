from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
from PIL import Image
import io
import numpy as np
import logging
import sys
import easyocr
import requests
import base64

# ===== CẤU HÌNH =====
FPT_API_KEY = "OnwL20qfatHhi8cRRXhHgcrN2GdC1Jb8"  # 🔹 Thay bằng API key thật của bạn
FPT_TTS_URL = "https://api.fpt.ai/hmi/tts/v5"

# Cấu hình logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# Khởi tạo FastAPI
app = FastAPI()

# Cấu hình CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Khởi tạo EasyOCR cho tiếng Việt + tiếng Anh
ocr = easyocr.Reader(['vi', 'en'], gpu=False)

@app.post("/ocr_tts")
async def ocr_tts(file: UploadFile = File(...)):
    try:
        # Kiểm tra loại file
        if not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File phải là ảnh (JPEG, PNG, etc.)")

        # Đọc ảnh từ request
        contents = await file.read()
        try:
            image = Image.open(io.BytesIO(contents))
            logger.info(f"Ảnh nhận được: mode={image.mode}, size={image.size}")

            if image.mode != 'RGB':
                logger.info(f"Chuyển ảnh từ {image.mode} sang RGB")
                image = image.convert('RGB')

        except Exception as e:
            logger.error(f"Lỗi khi mở file ảnh: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Không thể đọc file ảnh: {str(e)}")

        # Chuyển sang numpy array
        image_np = np.array(image)

        # Bước 1: OCR nhận dạng văn bản
        logger.info("Bắt đầu OCR...")
        result = ocr.readtext(image_np, detail=0)
        text = " ".join(result).strip()

        if not text:
            return JSONResponse(status_code=200, content={"text": "", "audio": None})

        logger.info(f"OCR thành công: {text}")

        # Bước 2: Gọi API FPT.AI để chuyển text thành audio
        logger.info("Gọi FPT.AI TTS...")
        headers = {
            "api-key": FPT_API_KEY,
            "voice": "banmai",
            "speed": "1.0"
        }
        r = requests.post(FPT_TTS_URL, headers=headers, data=text.encode("utf-8"))
        data = r.json()

        audio_url = data.get("async")
        if not audio_url:
            raise HTTPException(status_code=500, detail="Không lấy được audio từ FPT.AI")

        # Bước 3: Tải file mp3 từ URL trả về
        audio_data = requests.get(audio_url)
        if audio_data.status_code != 200:
            raise HTTPException(status_code=500, detail="Không tải được file audio từ FPT.AI")

        # Chuyển mp3 sang base64 để trả trong JSON
        audio_base64 = base64.b64encode(audio_data.content).decode('utf-8')
        audio_base64_str = f"data:audio/mpeg;base64,{audio_base64}"

        logger.info("Hoàn tất OCR + TTS")
        return {"text": text, "audio": audio_base64_str}

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Lỗi server: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
