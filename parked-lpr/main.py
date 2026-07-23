from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
import re

app = FastAPI(title="Parked LPR Service", version="1.0")

class UrlOcrRequest(BaseModel):
    image_url: str

class OcrResponse(BaseModel):
    isSuccess: bool
    licensePlate: str
    confidence: float
    errorMessage: str | None = None

@app.post("/ocr/url", response_model=OcrResponse)
async def ocr_by_url(request: UrlOcrRequest):
    image_url = request.image_url
    if "fail" in image_url.lower():
        return OcrResponse(
            isSuccess=False,
            licensePlate="",
            confidence=0.4,
            errorMessage="OCR engine confidence too low."
        )
    
    # Default plate
    plate = "2|AA|B01243"
    confidence = 0.95

    # Extract plate from URL if formatted as plate_XX_YY_ZZZZZ
    match = re.search(r"plate_([a-zA-Z0-9_]+)", image_url, re.IGNORECASE)
    if match:
        plate_part = match.group(1)
        plate = plate_part.replace('_', '|')
        confidence = 0.98

    return OcrResponse(
        isSuccess=True,
        licensePlate=plate,
        confidence=confidence
    )

@app.post("/ocr/bytes", response_model=OcrResponse)
async def ocr_by_bytes(file: UploadFile = File(...)):
    try:
        content = await file.read()
        text = content.decode("utf-8", errors="ignore")
        
        if "fail" in text.lower():
            return OcrResponse(
                isSuccess=False,
                licensePlate="",
                confidence=0.3,
                errorMessage="OCR engine failed to parse image bytes."
            )
        
        match = re.search(r"plate_([a-zA-Z0-9_]+)", text, re.IGNORECASE)
        if match:
            plate_part = match.group(1).strip()
            plate = plate_part.replace('_', '|')
            return OcrResponse(
                isSuccess=True,
                licensePlate=plate,
                confidence=0.98
            )
    except Exception as e:
        return OcrResponse(
            isSuccess=False,
            licensePlate="",
            confidence=0.0,
            errorMessage=f"Failed to read image bytes: {str(e)}"
        )

    return OcrResponse(
        isSuccess=True,
        licensePlate="2|AA|B01243",
        confidence=0.95
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
