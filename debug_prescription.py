import requests
import base64
import os
from dotenv import load_dotenv

load_dotenv()

API_URL = "http://localhost:8000/prescription"

# Create a tiny dummy base64 image (1x1 white pixel)
dummy_image_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="

def test_prescription():
    payload = {
        "image_base64": dummy_image_base64,
        "language": "en"
    }

    print(f"--- Sending request to {API_URL} ---")
    try:
        response = requests.post(API_URL, json=payload)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_prescription()
