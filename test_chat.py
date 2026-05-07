import urllib.request
import json
import sys

data = {
    "message": "hello",
    "language": "en",
    "history": [],
    "settings": {
        "responseStyle": "concise",
        "medicalTerms": "layman",
        "fontSize": "base",
        "theme": "slate"
    },
    "sessionId": "123"
}

req = urllib.request.Request(
    'http://localhost:8000/chat', 
    data=json.dumps(data).encode('utf-8'), 
    headers={'Content-Type': 'application/json'}
)

try:
    response = urllib.request.urlopen(req)
    print("SUCCESS:", response.read().decode('utf-8'))
except Exception as e:
    print("ERROR:")
    if hasattr(e, 'read'):
        print(e.read().decode('utf-8'))
    else:
        print(str(e))
