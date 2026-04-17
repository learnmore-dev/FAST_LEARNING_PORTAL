import os
import sys
import django

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'learnmore.settings')
django.setup()

import requests
from django.conf import settings

api_key = settings.MYOPERATOR_API_KEY
phone = "919771970095"
message = "Test from Learnmore Technologies"

print("="*60)
print("TESTING ALL AUTHENTICATION METHODS")
print("="*60)

# Method 1: Bearer (already tried - failed)
print("\n1️⃣ Method 1: Bearer Token")
headers1 = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
try:
    r1 = requests.post("https://publicapi.myoperator.co/whatsapp/send", 
                       json={"to": phone, "message": message}, 
                       headers=headers1, timeout=10)
    print(f"   Status: {r1.status_code}")
    if r1.status_code == 200:
        print("   ✅ WORKING!")
except Exception as e:
    print(f"   Error: {e}")

# Method 2: Token (without Bearer)
print("\n2️⃣ Method 2: Token (without Bearer)")
headers2 = {"Authorization": api_key, "Content-Type": "application/json"}
try:
    r2 = requests.post("https://publicapi.myoperator.co/whatsapp/send", 
                       json={"to": phone, "message": message}, 
                       headers=headers2, timeout=10)
    print(f"   Status: {r2.status_code}")
    if r2.status_code == 200:
        print("   ✅ WORKING!")
except Exception as e:
    print(f"   Error: {e}")

# Method 3: API Key in URL
print("\n3️⃣ Method 3: API Key in URL")
url3 = f"https://publicapi.myoperator.co/whatsapp/send?api_key={api_key}"
try:
    r3 = requests.post(url3, json={"to": phone, "message": message}, timeout=10)
    print(f"   Status: {r3.status_code}")
    if r3.status_code == 200:
        print("   ✅ WORKING!")
except Exception as e:
    print(f"   Error: {e}")

# Method 4: X-API-Key header
print("\n4️⃣ Method 4: X-API-Key header")
headers4 = {"X-API-Key": api_key, "Content-Type": "application/json"}
try:
    r4 = requests.post("https://publicapi.myoperator.co/whatsapp/send", 
                       json={"to": phone, "message": message}, 
                       headers=headers4, timeout=10)
    print(f"   Status: {r4.status_code}")
    if r4.status_code == 200:
        print("   ✅ WORKING!")
except Exception as e:
    print(f"   Error: {e}")

# Method 5: api_key as parameter in JSON
print("\n5️⃣ Method 5: api_key in JSON body")
payload5 = {"to": phone, "message": message, "api_key": api_key}
try:
    r5 = requests.post("https://publicapi.myoperator.co/whatsapp/send", 
                       json=payload5, timeout=10)
    print(f"   Status: {r5.status_code}")
    if r5.status_code == 200:
        print("   ✅ WORKING!")
except Exception as e:
    print(f"   Error: {e}")

# Method 6: Basic Auth
print("\n6️⃣ Method 6: Basic Auth")
import base64
auth_string = base64.b64encode(f"{api_key}:".encode()).decode()
headers6 = {"Authorization": f"Basic {auth_string}", "Content-Type": "application/json"}
try:
    r6 = requests.post("https://publicapi.myoperator.co/whatsapp/send", 
                       json={"to": phone, "message": message}, 
                       headers=headers6, timeout=10)
    print(f"   Status: {r6.status_code}")
    if r6.status_code == 200:
        print("   ✅ WORKING!")
except Exception as e:
    print(f"   Error: {e}")

print("\n" + "="*60)
print("✅ Test complete!")
print("="*60)