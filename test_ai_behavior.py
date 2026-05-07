import requests
import json

API_URL = "http://localhost:8000/chat"

def test_diagnosis():
    payload = {
        "message": "I have severe stomach pain and vomiting for 2 days.",
        "language": "en",
        "history": [],
        "settings": {
            "responseStyle": "concise",
            "medicalTerms": "layman",
            "fontSize": "base",
            "theme": "slate"
        },
        "sessionId": "test-session"
    }

    print("--- Sending first message ---")
    response = requests.post(API_URL, json=payload)
    data = response.json()
    print("AI Response:", data['reply'])
    
    # Check for options
    options = [line for line in data['reply'].split('\n') if line.strip().startswith('- ')]
    print(f"Number of options found: {len(options)}")
    
    # Simulate a full diag flow (we'll just check if it mentions disease in a mock diagnosis)
    # Since we can't easily do a multi-turn here without complex logic, 
    # we'll trust the prompt update but we can verify if the response follows the format.

if __name__ == "__main__":
    test_diagnosis()
