import cv2
import base64
import requests
import json
import urllib3
import os

# Suppress SSL verification warnings for localhost development certificate
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# --- DEFAULT CONFIGURATION ---
DEFAULT_API_URL = "https://localhost:7095"
DEFAULT_CAMERA_ID = ""  # You can paste your Camera GUID here permanently
DEFAULT_STREAM_URL = ""  # e.g., "http://192.168.1.134:8080/video" (or "0" to use PC's built-in webcam)

print("=" * 60)
print("            PARKED SMART PARKING - CAMERA EMULATOR")
print("=" * 60)

# 1. Setup API Base URL
api_url = input(f"Enter API Base URL [{DEFAULT_API_URL}]: ").strip()
if not api_url:
    api_url = DEFAULT_API_URL

# 2. Setup Camera ID
camera_id = DEFAULT_CAMERA_ID
if not camera_id:
    camera_id = input("Enter Camera GUID (Id): ").strip()
    while not camera_id:
        camera_id = input("Camera ID is required. Enter Camera GUID (Id): ").strip()

# 3. Setup Camera Stream Source
stream_url = DEFAULT_STREAM_URL
if not stream_url:
    stream_url = input("Enter IP Webcam stream URL (e.g. http://192.168.1.134:8080/video) \nOr press Enter to use local PC webcam [PC Webcam]: ").strip()
    if not stream_url:
        stream_url = "0"

# Parse stream source (integer if webcam index, string if URL)
if stream_url.isdigit():
    source = int(stream_url)
    print(f"\nInitializing local built-in camera index {source}...")
else:
    source = stream_url
    print(f"\nConnecting to IP stream source: {source}...")

# 4. Open Camera Feed
cap = cv2.VideoCapture(source)

if not cap.isOpened():
    print(f"\n[ERROR] Could not open camera source: {source}")
    print("Please check the connection or URL and try again.")
    exit(1)

print("\nCamera connection established successfully!")
print("-" * 60)
print("  CONTROLS IN CAMERA WINDOW:")
print("  - Press 'e' (Entry): Capture frame & simulate a vehicle entering")
print("  - Press 'd' (Departure): Capture frame & simulate a vehicle exiting")
print("  - Press 'q' (Quit): Exit the emulator")
print("-" * 60)

# Set resolution (optional)
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 840)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

def trigger_detection(frame, is_entry):
    action_name = "Entry" if is_entry else "Departure"
    print(f"\n--- Triggering {action_name} Detection ---")
    
    # Prompt user in command line to specify custom plate if they want
    # This allows testing the OCR mock's parsing logic
    custom_plate = input("Enter simulated license plate (e.g. 2-AA-B12345) \nOr press Enter to upload raw camera image: ").strip()
    
    payload_str = ""
    if custom_plate:
        # Format to allow MockOcrService to parse the plate number: "plate_2_AA_B12345"
        formatted_plate = "plate_" + custom_plate.replace('|', '_').replace('-', '_')
        payload_bytes = formatted_plate.encode('utf-8')
        payload_str = base64.b64encode(payload_bytes).decode('utf-8')
        print(f"Uploading text-encoded mock plate: '{custom_plate}'")
    else:
        # Encode the actual OpenCV frame to JPEG, then Base64
        success, buffer = cv2.imencode('.jpg', frame)
        if not success:
            print("[ERROR] Failed to convert frame to JPEG.")
            return
        payload_str = base64.b64encode(buffer).decode('utf-8')
        print("Uploading live camera snapshot...")

    # Make API Request
    endpoint = f"{api_url}/api/cameras/{camera_id}/detect"
    headers = {"Content-Type": "application/json"}
    body = {
        "imagePayload": payload_str,
        "isEntry": is_entry
    }

    try:
        response = requests.post(endpoint, headers=headers, json=body, verify=False)
        print(f"HTTP Status Code: {response.status_code}")
        
        try:
            res_json = response.json()
            print("API Response:")
            print(json.dumps(res_json, indent=2))
        except ValueError:
            print("Raw Response Output:")
            print(response.text)
            
    except Exception as e:
        print(f"[ERROR] API transmission failed: {e}")

while True:
    ret, frame = cap.read()
    if not ret:
        print("[WARNING] Stopped receiving frame feed.")
        break

    # Add instructions text overlay to the video window
    display_frame = frame.copy()
    h, w, _ = display_frame.shape
    overlay_text = "E: Trigger Entry  |  D: Trigger Departure  |  Q: Quit"
    cv2.putText(display_frame, overlay_text, (10, h - 20), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2, cv2.LINE_AA)
    
    cv2.imshow("Parked Smart Parking - Camera Emulator", display_frame)

    # Listen to key presses in the window
    key = cv2.waitKey(1) & 0xFF
    
    if key == ord('e') or key == ord('E'):
        # Pause video update while prompting in console
        trigger_detection(frame, is_entry=True)
        
    elif key == ord('d') or key == ord('D'):
        trigger_detection(frame, is_entry=False)
        
    elif key == ord('q') or key == ord('Q'):
        print("\nExiting Camera Emulator...")
        break

# Clean up resources
cap.release()
cv2.destroyAllWindows()
print("Camera feed released.")
