"""Send one TEST reading to a ThingSpeak test channel. Usage: python test_thingspeak.py WRITE_KEY"""
import sys
import urllib.parse
import urllib.request

values = [45, 26, 1.4, 6.5, 72, 26, 122, 1]  # field1..field8
data = {"api_key": sys.argv[1], **{f"field{i}": v for i, v in enumerate(values, 1)}}
with urllib.request.urlopen("https://api.thingspeak.com/update",
                            urllib.parse.urlencode(data).encode(), timeout=10) as response:
    entry = response.read().decode()
print("entry", entry if entry != "0" else "rejected (check key, wait 15 s)")
