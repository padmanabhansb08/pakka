import os
import sys
from pathlib import Path

from sarvamai import SarvamAI

# Load .env into the environment without an extra dependency.
env_file = Path(__file__).with_name(".env")
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        name, separator, value = line.partition("=")
        if separator and not name.lstrip().startswith("#"):
            os.environ.setdefault(name.strip(), value.strip().strip("\"'"))

api_key = os.environ.get("SARVAM_API_KEY")
if not api_key:
    sys.exit("SARVAM_API_KEY is empty. Paste your key into .env and run this again.")

sys.stdout.reconfigure(encoding="utf-8")  # Lets Windows print Indian scripts.

client = SarvamAI(api_subscription_key=api_key)
response = client.chat.completions_v2(
    model="sarvam-105b-conversations",
    messages=[{"role": "user", "content": "Say hello in Hindi, Tamil and English, one line each."}],
)
print(response.choices[0].message.content)
