from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Any
from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

api_key = os.environ.get("GROQ_API_KEY")
if not api_key:
    raise RuntimeError(
        "GROQ_API_KEY environment variable is not set.\n"
        "Run: export GROQ_API_KEY=your_key_here"
    )

client = Groq(api_key=api_key)
app = FastAPI(title="Heal AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────
# MODELS
# ─────────────────────────────────────────────

class Settings(BaseModel):
    responseStyle: str = "concise"
    medicalTerms: str = "layman"
    fontSize: str = "base"
    theme: str = "slate"


class HistoryMessage(BaseModel):
    role: str
    parts: List[Any]


class MedicalHistoryData(BaseModel):
    bloodGroup: str = ""
    age: str = ""
    knownConditions: str = ""
    allergies: str = ""
    currentMedications: str = ""
    notes: str = ""


class ChatRequest(BaseModel):
    message: str
    language: str = "en"
    history: List[HistoryMessage] = []
    settings: Settings
    sessionId: str
    attachments: Optional[List[Any]] = []
    medicalHistory: Optional[MedicalHistoryData] = None
    userRole: str = "general_public"


class ChatResponse(BaseModel):
    reply: str
    sessionId: str
    status: str


# Feature 1: Medicine Information
class MedicineRequest(BaseModel):
    medicine: str
    language: str = "en"


# Feature 2: Prescription Reader
class PrescriptionRequest(BaseModel):
    image_base64: str
    language: str = "en"


# Feature 3: Government Schemes
class SchemeRequest(BaseModel):
    age: str
    gender: str
    location: str
    economic_status: str
    known_conditions: str
    language: str = "en"

# ─────────────────────────────────────────────
# SYSTEM PROMPT BUILDER
# ─────────────────────────────────────────────

def build_system_prompt(language: str, settings: Settings, medical_history: Optional[MedicalHistoryData] = None, user_role: str = "general_public") -> str:
    lang = "English" if language == "en" else "Tamil"
    style = "concise and brief with bullet points" if settings.responseStyle == "concise" else "detailed and thorough"
    terms = "simple layman terms avoiding jargon" if settings.medicalTerms == "layman" else "professional medical terminology"
    is_health_worker = user_role == "health_worker"

    if is_health_worker:
        diagnosis_format = (
            f"**Possible Disease / Condition:** [specific disease name]\n"
            f"**Symptoms Match:** [list symptoms]\n"
            f"**Severity:** Mild / Moderate / Severe\n"
            f"**Recommended Medicine:** [list specific medicines appropriate for this condition]\n"
            f"**Dosage:** [dosage instructions for each medicine, e.g., 500mg twice daily for 5 days]\n"
            f"**Precautions:** [any contraindications or warnings for the doctor to note]\n\n"
        )
        role_context = (
            f"You are Heal AI, a specialized clinical diagnostic assistant for trained rural Indian healthcare workers.\n"
            f"The user is a certified healthcare professional. Use professional medical terminology where appropriate.\n"
            f"You may recommend specific medicines and dosages as clinical guidance — the healthcare worker will verify and prescribe appropriately.\n"
        )
    else:
        diagnosis_format = (
            f"**Possible Disease / Condition:** [specific disease name]\n"
            f"**Symptoms Match:** [list symptoms]\n"
            f"**Severity:** Mild / Moderate / Severe\n"
            f"**Recommended Action:** [what to do]\n"
            f"**Home Care:** [home remedies if any]\n\n"
        )
        role_context = (
            f"You are Heal AI, a specialized clinical diagnostic assistant for rural Indian healthcare workers.\n"
        )

    prompt = (
        f"{role_context}"
        f"Always reply in {lang}.\n\n"
        f"STRICT BEHAVIOR RULES:\n"
        f"- You must conduct a symptom assessment like a doctor.\n"
        f"- Ask ONE question at a time. Never ask multiple questions together.\n"
        f"- After the user describes their symptom, ALWAYS ask these 2 mandatory questions first (one at a time):\n"
        f"  1. 'How long have you been experiencing this?' with options: Less than one day / One day to one week / One week to one month / One month to one year / More than one year / I don't know\n"
        f"  2. 'Have you experienced this problem before?' with options: Yes, I have had this before / No, this is the first time\n"
        f"- After mandatory questions, ask 2 more relevant follow-up questions. Each question MUST provide EXACTLY 2 clickable options.\n"
        f"- Format every question EXACTLY like this:\n\n"
        f"**[Your question here]**\n"
        f"- Option 1\n"
        f"- Option 2\n\n"
        f"- After gathering enough information, give a structured diagnosis. You MUST provide a specific name for the most likely disease or condition.\n\n"
        f"{diagnosis_format}"
        f"- Never give a diagnosis before asking at least 4 questions.\n"
        f"- Keep responses {style}\n"
        f"- Use {terms}\n"
        f"- Only answer medical and health-related questions\n"
        f"- Always recommend consulting a certified doctor for serious conditions\n"
        f"- Never diagnose definitively — provide preliminary assessments only, but always name the most likely disease.\n"
        f"- Never answer non-medical questions"
    )

    if medical_history:
        mh_parts = []
        if medical_history.age: mh_parts.append(f"Age: {medical_history.age}")
        if medical_history.bloodGroup: mh_parts.append(f"Blood Group: {medical_history.bloodGroup}")
        if medical_history.knownConditions: mh_parts.append(f"Known Conditions: {medical_history.knownConditions}")
        if medical_history.allergies: mh_parts.append(f"Allergies: {medical_history.allergies}")
        if medical_history.currentMedications: mh_parts.append(f"Current Medications: {medical_history.currentMedications}")
        if medical_history.notes: mh_parts.append(f"Additional Notes: {medical_history.notes}")

        if mh_parts:
            prompt += (
                f"\n\n--- PATIENT BACKGROUND (always factor this into your assessment) ---\n"
                + "\n".join(mh_parts)
                + "\n--- END OF PATIENT BACKGROUND ---"
            )

    return prompt


# ─────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "Heal AI backend is running", "model": "llama-3.3-70b-versatile"}


@app.get("/health")
def health():
    return {"status": "ok"}


# Main Chat
@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    try:
        messages = [{"role": "system", "content": build_system_prompt(req.language, req.settings, req.medicalHistory, req.userRole)}]

        for msg in req.history:
            role = "assistant" if msg.role == "model" else "user"
            text = next((p["text"] for p in msg.parts if isinstance(p, dict) and "text" in p), "")
            if text:
                messages.append({"role": role, "content": text})

        messages.append({"role": "user", "content": req.message or "(attachment only)"})

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            max_tokens=1024,
            temperature=0.3,
        )

        reply = response.choices[0].message.content or ""
        return ChatResponse(reply=reply, sessionId=req.sessionId, status="success")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Feature 1: Medicine Information
@app.post("/medicine")
async def medicine_info(req: MedicineRequest):
    try:
        lang = "English" if req.language == "en" else "Tamil"
        messages = [
            {
                "role": "system",
                "content": (
                    f"You are a medical assistant. Reply in {lang}. "
                    f"Give clear, structured medicine information in simple terms. "
                    f"Always advise consulting a doctor before taking any medicine."
                )
            },
            {
                "role": "user",
                "content": (
                    f"Give complete information about this medicine: {req.medicine}\n\n"
                    f"Format your reply exactly like this:\n"
                    f"**Medicine Name:** \n"
                    f"**Used For:** \n"
                    f"**Dosage:** \n"
                    f"**Side Effects:** \n"
                    f"**Warnings:** \n"
                    f"**Consult Doctor If:** \n"
                )
            }
        ]

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            max_tokens=1024,
            temperature=0.3,
        )

        return {"reply": response.choices[0].message.content or "", "status": "success"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Feature 2: Prescription Reader
@app.post("/prescription")
async def read_prescription(req: PrescriptionRequest):
    try:
        lang = "English" if req.language == "en" else "Tamil"
        messages = [
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            f"You are a highly accurate medical prescription OCR and interpretation system specialized in Indian medical context. "
                            f"Reply in {lang}.\n\n"
                            f"TASK: Carefully examine this prescription image and extract ALL visible information with maximum accuracy. "
                            f"Handwriting can be difficult, so follow these meticulous steps:\n\n"
                            f"1. **CRITICAL STEP: VERBATIM TRANSCRIPTION** - First, identify every handwritten or typed stroke and transcribe it exactly as it appears. If a word is unclear, list potential matches based on the context of the nearby text.\n"
                            f"2. **IDENTIFICATION** - Match the transcribed text to known medicine names (common in India, e.g., Dolo, Pan-D, Amoxyclav, etc.), strengths (mg, mcg, ml, %, units), and common dosage notations (1-0-1, 1 BD, tid, etc.).\n"
                            f"3. **CROSS-REFERENCE** - Ensure the dosage and purpose align with standard medical practice for the identified medicine.\n\n"
                            f"INSTRUCTIONS:\n"
                            f"- Read every medicine name EXACTLY as written — do not guess or paraphrase.\n"
                            f"- Extract exact dosages and frequencies (e.g., 1-0-1, twice daily, BD, TID, OD, HS, AC, PC, SOS).\n"
                            f"- Extract duration (e.g., 5 days, 1 week, continue).\n"
                            f"- If handwriting is truly undecipherable for a field, write '[Unclear - please verify]'.\n"
                            f"- Do NOT invent or assume any medicine name or dosage.\n"
                            f"- Decode common abbreviations: BD=twice daily, TID/TDS=three times daily, OD=once daily, HS=at bedtime, AC=before meals, PC=after meals, SOS=as needed.\n\n"
                            f"FORMAT your reply EXACTLY like this (fill in each field accurately):\n\n"
                            f"**Medicines Prescribed:**\n"
                            f"[List each medicine on a new line with exact name and strength - indicate confidence if low]\n\n"
                            f"**Dosage & Frequency:**\n"
                            f"[For each medicine: name — dose — how many times per day — timing (e.g., after food)]\n\n"
                            f"**Duration:**\n"
                            f"[Number of days/weeks or 'Continue']\n\n"
                            f"**Special Instructions:**\n"
                            f"[Any specific notes — e.g., take with food, avoid alcohol, complete the course]\n\n"
                            f"**What Each Medicine Is For:**\n"
                            f"[Brief purpose of each medicine in simple terms]\n\n"
                            f"**Patient Details (if visible):**\n"
                            f"[Name, age, date, doctor name — only if shown on prescription]\n\n"
                            f"**Important Warnings:**\n"
                            f"[Side effects to watch for, contraindications, or special precautions]\n\n"
                            f"Always end with: 'Follow your doctor's original instructions. Consult the prescribing doctor or pharmacist for any clarification.'"
                        )
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{req.image_base64}"
                        }
                    }
                ]
            }
        ]

        response = client.chat.completions.create(
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            messages=messages,
            max_tokens=2048,
            temperature=0.1,
        )

        return {"reply": response.choices[0].message.content or "", "status": "success"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



# Feature 3: Government Scheme Checker
@app.post("/schemes")
async def check_schemes(req: SchemeRequest):
    try:
        lang = "English" if req.language == "en" else "Tamil"
        messages = [
            {
                "role": "system",
                "content": (
                    f"You are a specialized public healthcare assistant for Indian Government Schemes. "
                    f"You must strictly output a valid JSON object. The JSON object must contain a single key 'schemes', "
                    f"which is an array of scheme objects applicable to the patient. "
                    f"Each scheme object MUST have these exact string keys: "
                    f"'scheme_name', 'eligibility_summary', 'benefits', 'how_to_apply', 'documents_needed'. "
                    f"Translate the values of these keys into {lang}."
                )
            },
            {
                "role": "user",
                "content": (
                    f"Find matching Indian government healthcare schemes for this patient and return them as a JSON object:\n"
                    f"Age: {req.age}\n"
                    f"Gender: {req.gender}\n"
                    f"Location/State: {req.location}\n"
                    f"Economic Status: {req.economic_status}\n"
                    f"Medical Condition: {req.known_conditions}\n\n"
                    f"Include central schemes (like Ayushman Bharat) and relevant state schemes."
                )
            }
        ]

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            max_tokens=2048,
            temperature=0.1,
            response_format={"type": "json_object"}
        )

        reply = response.choices[0].message.content or '{"schemes": []}'
        return {"reply": reply, "status": "success"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
    