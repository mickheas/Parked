# Manual Testing Guide: Swagger & WebSockets

This guide walks you through the step-by-step process of testing each component of the **Parked** smart parking system, starting from admin authentication to simulating real-time vehicle entry/departure events over both HTTP and WebSockets (SignalR).

---

## 🚀 Step 1: Run the API Server

1. Open your terminal in the `ParkingSystem` directory.
2. Run the application:
   ```powershell
   dotnet run --project ParkingSystem.API
   ```
3. Verify that the server is running by opening the Swagger UI in your browser:
   [https://localhost:7095/swagger/index.html](https://localhost:7095/swagger/index.html)

---

## 🔐 Step 2: Authentication (Admin)

To create buildings, spaces, and register cameras, you must authenticate as an Admin user.

1. In Swagger, locate the **Auth** section and expand `POST /api/Auth/login-admin`.
2. Click **Try it out** and enter the seeded Admin credentials:
   ```json
   {
     "email": "mikyasabebe76@gmail.com",
     "password": "Admin_Parked123!"
   }
   ```
3. Click **Execute**.
4. Upon a successful `200 OK` response, copy the JWT string under the `token` field (do not copy the quotes).
5. Scroll to the top of the Swagger page, click the green **Authorize** button.
6. Paste your copied token into the text field and click **Authorize**, then **Close**.
   > [!NOTE]
   > You are now authenticated. Any request you make that requires authorization will automatically include this token in the header.

---

## 🏢 Step 3: Create a Building

1. Locate the **Buildings** section and expand `POST /api/Buildings`.
2. Click **Try it out** and use the following body:
   ```json
   {
     "name": "Bole Mall Parking Lot",
     "location": {
       "latitude": 9.0112,
       "longitude": 38.7885
     },
     "totalSpaces": 20,
     "pricePerHalfHour": 20
   }
   ```
3. Click **Execute**.
4. From the `201 Created` response body, copy the **`id`** of the building (e.g. `3fa85f64-5717-4562-b3fc-2c963f66afa6`).

---

## 🅿️ Step 4: Create a Parking Space

1. Expand `POST /api/Buildings/{id}/spaces` in the **Buildings** section.
2. Click **Try it out**.
3. In the `id` field of the parameters, paste your **Building ID**.
4. In the request body, specify the space number:
   ```json
   {
     "spaceNumber": "A-1"
   }
   ```
5. Click **Execute**.
6. Copy the **`id`** of the created space from the response.

---

## 📷 Step 5: Register a Camera

Now, register the camera mapping it to the building and space you just created.

1. Go to the **Cameras** section and expand `POST /api/Cameras`.
2. Click **Try it out** and populate the JSON body (replace the placeholder IDs with the GUIDs from Steps 3 and 4):
   ```json
   {
     "buildingId": "PASTE_YOUR_BUILDING_ID_HERE",
     "spaceId": "PASTE_YOUR_SPACE_ID_HERE",
     "name": "Bole Mall Entry Cam A-1",
     "ipAddress": "192.168.1.150",
     "webSocketEndpoint": "wss://localhost:7095/hubs/camera"
     "configurationJson": "{}"
   }
   ```
3. Click **Execute**.
4. Copy the **`id`** of the newly registered camera from the response. This is the **Camera GUID** needed for testing.

---

## 🧪 Step 6: Testing Vehicle Detection

You can test vehicle detection using two methods: **HTTP Simulation** (e.g. directly in Swagger, very quick) or **WebSocket Simulation** (real-time stream testing via our custom Web UI).

### Method A: HTTP Simulation (Directly in Swagger)
This method allows you to mock the OCR results using simple HTTP requests without setting up WebSocket clients.

1. Go to the **Cameras** section and expand `POST /api/cameras/{id}/detect`.
2. Click **Try it out**.
3. Set the `id` path parameter to your **Camera GUID**.
4. **Simulate Car Entry**:
   Use the following body:
   ```json
   {
     "imagePayload": "ET-3-A12345",
     "isEntry": true
   }
   ```
   Click **Execute**. The API will invoke the mock OCR reader, verify the plate `ET-3-A12345`, and start a parking session. You will see a `200 OK` response.
5. **Simulate Car Exit**:
   Change `isEntry` to `false`:
   ```json
   {
     "imagePayload": "ET-3-A12345",
     "isEntry": false
   }
   ```
   Click **Execute**. The API will calculate the parking duration and complete the session, preparing a bill.

---

### Method B: WebSocket & SignalR Simulation (Real-Time Control Dashboard)
Since standard IP webcam apps stream video feed (MJPEG/RTSP) but do not speak the SignalR real-time messaging protocol, we created a dashboard to act as a bridge.

1. Locate [camera-tester.html](file:///c:/Users/Bruker/source/repos/Parked/camera-tester.html) in your workspace root.
2. Double-click it to open it in your browser.
3. In the **Connection Setup** card:
   - Ensure the Host URL is set to `https://localhost:7095`.
   - Paste your **Camera GUID** into the Camera ID field.
4. Click **Connect Hub**.
   - The status badge in the top right will change from **Offline** to **Online** (green glow).
   - The terminal logs will print: `Successfully connected to Camera Hub! Stream Session Active.`
5. **Test Send Alive Heartbeat**:
   - Click **Send Alive Heartbeat**. The dashboard will emit a `SendHeartbeat` event.
   - Check the console output log to verify the receipt.
6. **Test Simulate Vehicle Entry**:
   - Type a plate number (e.g. `ET-3-B99999`) in the plate input box.
   - Click **Trigger Entry Detection**.
   - The console log will trace the execution. A new active parking session is now running for that plate in the database.
7. **Test Simulate Vehicle Departure**:
   - Ensure the plate number is the same.
   - Click **Trigger Departure**.
   - The session ends, calculates fees, and prints verification trace logs.

---

### Method C: IP Webcam Video Stream Simulation (Python & OpenCV)
If you want to feed real video frames directly from your **IP Webcam** mobile app (or your PC's built-in webcam) to the server and trigger OCR simulation:

1. **Install Python dependencies**:
   Run the following command in your terminal:
   ```bash
   pip install opencv-python requests
   ```
2. **Configure the script**:
   Open [camera_feed_tester.py](file:///c:/Users/Bruker/source/repos/Parked/camera_feed_tester.py) in the root of the workspace. You can edit the default configuration constants at the top to avoid typing them every time:
   - `DEFAULT_CAMERA_ID` = `"YOUR_REGISTERED_CAMERA_GUID"`
   - `DEFAULT_STREAM_URL` = `"http://<phone-ip-address>:8080/video"` (or use `"0"` for your local PC webcam)
3. **Run the script**:
   ```bash
   python camera_feed_tester.py
   ```
4. **Interactive Controls**:
   - A window displaying your webcam/phone stream will open.
   - Press **`e`** (Entry) or **`d`** (Departure) inside the video window.
   - The Python console will prompt you:
     `Enter simulated license plate (e.g. 2-AA-B12345) Or press Enter to upload raw camera image: `
     - If you enter a plate (like `3-A-77777`), it will format and encode it as `plate_3_A_77777`, triggering the Mock OCR service to detect that exact license plate.
     - If you press **Enter** without typing, it will upload the **actual image frame** captured from your phone/PC webcam, and the OCR service will fall back to its default plate `2|AA|B01243`.
