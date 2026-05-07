from groq import Groq
import os
import base64
from dotenv import load_dotenv

load_dotenv()
api_key = os.environ.get("GROQ_API_KEY")
client = Groq(api_key=api_key)

dummy_image_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="

test_models = [
    "llama-3.2-11b-vision-preview",
    "llama-3.2-90b-vision-preview",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "llama-3.3-70b-versatile",
    "llama3-70b-8192"
]

for model_id in test_models:
    print(f"--- Testing model: {model_id} ---")
    try:
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "What is in this image?"},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{dummy_image_base64}"}}
                ]
            }
        ]
        response = client.chat.completions.create(
            model=model_id,
            messages=messages,
            max_tokens=10
        )
        print(f"SUCCESS: {model_id} works!")
        break
    except Exception as e:
        print(f"FAILED: {model_id} - {e}")
