import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'learnmore/enquiries.settings')
django.setup()

import requests
from django.conf import settings

api_key = settings.MYOPERATOR_API_KEY

url = "https://publicapi.myoperator.co/whatsapp/send"

headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json"
}

data = {
    "to": "919771970095",
    "message": "Test from Learnmore Technologies"
}

print("Sending WhatsApp...")
try:
    response = requests.post(url, json=data, headers=headers, timeout=10)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")