import urllib.request
import sys

req = urllib.request.Request(
    'http://localhost:8000/chat', 
    method='OPTIONS',
    headers={
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type'
    }
)

try:
    response = urllib.request.urlopen(req)
    print("SUCCESS: OPTIONS request passed.")
    print("Headers:", response.headers)
except Exception as e:
    print("ERROR:")
    if hasattr(e, 'read'):
        print(e.code, e.reason)
        print(e.read().decode('utf-8'))
    else:
        print(str(e))
