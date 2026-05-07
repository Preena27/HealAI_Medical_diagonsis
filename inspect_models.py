from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()
api_key = os.environ.get("GROQ_API_KEY")
client = Groq(api_key=api_key)

try:
    print("--- Detailed Model List ---")
    models = client.models.list()
    for model in models.data:
        print(f"ID: {model.id}, Owned By: {model.owned_by}")
except Exception as e:
    print(f"Error: {e}")
