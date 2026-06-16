# Parked - System Use Cases

This document provides a detailed breakdown of all the functional use cases within the **Parked** Smart Parking Management System. It spans the entire system lifecycle from user registration and authentication, vehicle onboarding, parking space management, real-time IoT vehicle detection, session billing, payment processing, and automatic receipt generation.

---

## Table of Contents
1. [User Authentication & Access Control](#1-user-authentication--access-control)
2. [Vehicle & Driver Management](#2-vehicle--driver-management)
3. [Building & Space Management](#3-building--space-management)
4. [Location-Based Search](#4-location-based-search)
5. [IoT Camera Integration & OCR Detection](#5-iot-camera-integration--ocr-detection)
6. [Parking Session & Billing Cycle](#6-parking-session--billing-cycle)
7. [Payments & Invoice Processing](#7-payments--invoice-processing)
8. [Receipt Generation & Communication](#8-receipt-generation--communication)

---

## 1. User Authentication & Access Control

### UC-1.1: Driver Self-Registration & OTP Verification
* **Actor**: Driver (User)
* **Description**: A driver signs up using their mobile phone number (the primary channel for billing and SMS receipts) and is verified using a Mock/SMS OTP.
* **Preconditions**: The phone number must not already be linked to an active fully-registered account.
* **Main Flow**:
  1. Driver inputs registration details: Full Name, Phone Number, Password, and Email (optional).
  2. The system validates the phone number format (must match Ethiopian prefixes: `+251`, `09`, or `07`).
  3. The system generates and sends a One-Time Password (OTP) to the driver's phone (via `MockOtpService` logging/in-memory queue for dev, or SMS API in production).
  4. Driver inputs the received OTP.
  5. System validates the OTP and activates the user account, assigning the role `Driver`.
* **Alternative Flows**:
  * **Invalid Phone Format**: The system rejects registration with a validation message.
  * **Provisional Account Promotion**: If a guard had previously registered a vehicle under this phone number (creating a provisional account), the registration process promotes this provisional user to a full user and preserves their vehicle links.

### UC-1.2: User Login & JWT Generation
* **Actor**: All Roles (Driver, Guard, BuildingOwner, Admin)
* **Description**: Authenticate a registered user and provide access tokens for API requests.
* **Preconditions**: The user has an active, verified account.
* **Main Flow**:
  1. User enters their phone number and password.
  2. System validates credentials using ASP.NET Core Identity.
  3. System generates a JSON Web Token (JWT) containing user claims (User ID, Phone Number, and Role).
  4. System generates a secure Refresh Token with a longer expiration period (e.g., 7 days) and saves it to the database (`RefreshToken` entity).
  5. System returns the Access Token, expiration time, and Refresh Token to the client.
* **Alternative Flows**:
  * **Invalid Credentials**: The system returns an authentication failure response.

### UC-1.3: Token Refresh Flow
* **Actor**: Client Application
* **Description**: Automatically refresh the short-lived JWT Access Token using a valid Refresh Token without prompting the user.
* **Preconditions**: The client holds an expired Access Token and a valid, unused Refresh Token.
* **Main Flow**:
  1. Client sends the expired Access Token and the Refresh Token.
  2. System validates the Refresh Token (checks expiration, deactivation, and whether it has been revoked or used).
  3. System retrieves the associated User, generates a new JWT Access Token, and generates a new Refresh Token (rotating the old token).
  4. System updates the database and returns the new tokens.

---

## 2. Vehicle & Driver Management

### UC-2.1: Driver Register Vehicle (From Home)
* **Actor**: Driver (User)
* **Description**: A driver registers their vehicle's license plate prior to parking.
* **Preconditions**: The driver is authenticated.
* **Main Flow**:
  1. Driver inputs their license plate (e.g., `2|AA|B01243`).
  2. System validates the plate format: `{Code}|{Region}|{Serial}`.
  3. System normalises the plate (trims whitespace, converts to uppercase).
  4. System verifies that the plate is not registered to another active vehicle.
  5. System creates the `Vehicle` entity and links it to the Driver, setting the status `IsVerified = false` (marked as `PendingVerification`).
* **Alternative Flows**:
  * **Already Registered**: If the plate is registered to another active account, registration is blocked. The user is prompted to contact support for ownership transfer.
  * **Re-activating Inactive Vehicle**: If the vehicle was previously registered but deactivated, the system re-activates it and transfers ownership to the current user (setting `IsVerified = false`).

### UC-2.2: Guard On-Site Vehicle Registration
* **Actor**: Security Guard
* **Description**: A guard registers a vehicle on-site when a driver enters a building but does not have the app or has not registered their vehicle.
* **Preconditions**: Guard is authenticated and assigned to a building.
* **Main Flow**:
  1. Guard inputs the vehicle's license plate and the driver's phone number.
  2. System validates the plate and phone number formats.
  3. System normalises the plate.
  4. System checks if a user account exists for the phone number.
     * *If no account exists*, the system creates a *Provisional User* with a random password and the `Driver` role.
  5. System checks if the plate is already registered:
     * *If unregistered*, creates a new `Vehicle` entity linked to the driver, setting `IsVerified = true` (since a physical guard witnessed it) and recording `RegisteredByGuardId`.
     * *If registered but unverified*, sets `IsVerified = true` and updates `RegisteredByGuardId`.
* **Alternative Flows**:
  * **Vehicle Active & Owned by Someone Else**: Reg validation blocks registration. Guard is informed to contact support.

### UC-2.3: Link Associated Driver
* **Actor**: Driver (Primary Owner)
* **Description**: The primary owner of a vehicle authorizes other users (e.g., family members, company drivers) to drive the vehicle. This allows them to view active sessions and pay for them.
* **Preconditions**: Primary owner is authenticated. The vehicle is active.
* **Main Flow**:
  1. Owner enters the phone number of the driver to associate.
  2. System validates the phone number format.
  3. System verifies the target driver has a registered account.
  4. System creates a `VehicleDriver` link in the database.
* **Alternative Flows**:
  * **Target Driver Unregistered**: System returns an error indicating the driver must register first.
  * **Self-Linking**: System blocks the action since the primary owner is implicitly linked.

### UC-2.4: Deactivate/Remove Vehicle
* **Actor**: Driver (Primary Owner)
* **Description**: Deactivate a vehicle to stop tracking, billing, or remove it from the account.
* **Preconditions**: Driver is authenticated and is the primary owner of the vehicle.
* **Main Flow**:
  1. Owner requests deactivation of a specific vehicle.
  2. System deactivates the `Vehicle` entity (`IsActive = false`).
  3. System deletes all active `VehicleDriver` links associated with the vehicle.
  4. System saves changes.

---

## 3. Building & Space Management

### UC-3.1: Create Building
* **Actor**: Building Owner, Admin
* **Description**: Register a new building with physical location details, custom pricing, and optional images.
* **Preconditions**: User is authenticated and has the `BuildingOwner` or `Admin` role.
* **Main Flow**:
  1. Owner provides: Name, Address, Price Per Hour (optional), Image URL.
  2. System calls `ILocationSearchService` to geocode the address using the OpenStreetMap Nominatim API, obtaining coordinates (latitude/longitude).
  3. If pricing is not provided, the default price (**40 ETB/hour**, equivalent to **20 ETB per 30 minutes**) is assigned.
  4. System creates the `Building` entity with `IsActive = true` and `TotalSpaces = 0`.
* **Alternative Flows**:
  * **Geocoding Fails**: System falls back to coordinates `(0, 0)` but allows creation.

### UC-3.2: Add Parking Spaces in Bulk
* **Actor**: Building Owner, Admin
* **Description**: Dynamically populate a building's parking slots by generating spaces with a custom prefix.
* **Preconditions**: User owns the building.
* **Main Flow**:
  1. Owner specifies: Building ID, number of spaces to add, and an optional prefix (e.g., `A-` or `P-`).
  2. System retrieves the building and verifies ownership.
  3. System checks the building's existing spaces and generates new unique space numbers (e.g., `A-1`, `A-2`...).
  4. System creates and inserts the `ParkingSpace` entities.
  5. System increments the building's `TotalSpaces` counter.

### UC-3.3: Manage IoT Cameras
* **Actor**: Admin
* **Description**: Register and configure physical IP cameras installed at building gates or parking spaces.
* **Main Flow**:
  1. Admin registers a camera providing: Name, IP Address, WebSocket Endpoint, and Building ID.
  2. System validates that the IP address is unique.
  3. Optionally, the Admin links the camera to a specific `ParkingSpace`.
  4. System creates the `Camera` entity.

---

## 4. Location-Based Search

### UC-4.1: Find Nearby Available Parking
* **Actor**: Driver (User)
* **Description**: Locate parking facilities near the driver's current coordinates.
* **Main Flow**:
  1. Driver inputs their current GPS coordinates (latitude, longitude) and an optional search radius (defaults to 5.0 km).
  2. System retrieves all active buildings within the specified radius.
  3. Distance is calculated in database queries/application code using the **Haversine formula**.
  4. System counts the occupied vs. free spaces for each building in real-time.
  5. System returns a list of buildings sorted by distance, detailing:
     * Building Name and Address
     * Image URL
     * Distance from user
     * Total parking spaces
     * Real-time count of free parking spaces
     * Price per hour

---

## 5. IoT Camera Integration & OCR Detection

### UC-5.1: Camera Heartbeat Monitoring
* **Actor**: IoT Camera Device / Gateway
* **Description**: Cameras periodically send heartbeat signals to keep the system informed of their status.
* **Main Flow**:
  1. Camera connects via WebSocket (`CameraHub` SignalR connection) and sends a heartbeat packet containing its ID.
  2. System updates the camera's `LastHeartbeat` timestamp and sets `IsOnline = true`.
* **Alternative Flows**:
  * **Heartbeat Timeout**: A background checker (`CameraHealthCheckWorker`) runs periodically. If a camera has not reported a heartbeat within a threshold (e.g., 2 minutes), its status is flagged `IsOnline = false`, and an alert is logged.

### UC-5.2: Vehicle Entrance Detection & OCR
* **Actor**: IoT Camera Device / Gateway
* **Description**: An entry camera detects a vehicle and reads the license plate to initiate a session.
* **Main Flow**:
  1. A vehicle pulls into a parking space monitored by an IP camera.
  2. The camera streams the captured image of the license plate to the API endpoint `/api/cameras/{id}/detect`.
  3. The API uploads the image to blob storage and sends it to the OCR engine (Mindee/OpenALPR).
  4. The OCR engine reads the plate and returns a text string along with a confidence score.
  5. **If confidence is high (>= 80%)**:
     * System publishes a `VehicleDetected` domain event containing the plate, camera ID, timestamp, and image URL.
* **Alternative/Error Flows**:
  * **Low OCR Confidence (< 80%) / Failure**: The system publishes an `OcrFailed` event. The image is flagged, and an alert is sent to on-site guards or administrators to manually review and edit the plate number.

---

## 6. Parking Session & Billing Cycle

### UC-6.1: Start Parking Session
* **Actor**: IoTProcessor (Event Handler)
* **Description**: Automatically trigger a parking session when a `VehicleDetected` event is handled.
* **Preconditions**: The detected license plate is registered and active in the system.
* **Main Flow**:
  1. `VehicleDetectedHandler` receives the event.
  2. System looks up the `Vehicle` entity using the normalised plate.
  3. System looks up the `ParkingSpace` mapped to the camera.
  4. System creates a `ParkingSession` containing:
     * User ID (Vehicle Owner)
     * Vehicle ID
     * Space ID
     * EntryTimeUtc (timestamp from camera detection)
     * BillingStartTimeUtc = EntryTimeUtc + 5 minutes (Grace Period)
     * EntryImageUrl
     * IsPaid = false
  5. System marks the `ParkingSpace` as occupied (`IsOccupied = true`, sets `CurrentVehiclePlate` and `OccupiedSinceUtc`).
* **Alternative Flows**:
  * **Vehicle Not Registered**: If the plate is unregistered, the system initiates the `OcrFailed` workflow, flagging the vehicle for guard registration (which triggers [UC-2.2](#uc-22-guard-on-site-vehicle-registration)).

### UC-6.2: End Parking Session & Cost Calculation
* **Actor**: IoTProcessor (Event Handler)
* **Description**: End the active session when a vehicle departs and calculate the billing amount.
* **Main Flow**:
  1. Camera detects a vehicle departure, triggering a `VehicleDeparted` event.
  2. `VehicleDepartedHandler` retrieves the active session for the vehicle and space.
  3. System sets:
     * ExitTimeUtc (timestamp from camera departure detection)
     * BillingEndTimeUtc = ExitTimeUtc
     * ExitImageUrl
  4. System updates the `ParkingSpace` state (`IsOccupied = false`, clears plate and occupied timestamp).
  5. **Cost Calculation**:
     * System calculates the total duration: `ExitTimeUtc` - `EntryTimeUtc`.
     * **If total duration <= 5 minutes (Grace Period)**: Session cost is set to `0 ETB`. The session is marked `IsPaid = true` and closed.
     * **If duration > 5 minutes**:
       * The system calculates the chargeable duration: `BillingEndTimeUtc` - `BillingStartTimeUtc`.
       * Total cost is calculated in 30-minute blocks (rounded up): `Ceiling(ChargeableDurationMinutes / 30) * (PricePerHour / 2)`.
       * The calculated total is saved in the session's `TotalAmount`.
  6. The handler schedules a `PaymentDue` event to fire after 5 minutes (grace window for payment confirmation).

---

## 7. Payments & Invoicing

### UC-7.1: Add / Link Payment Account
* **Actor**: Driver (User)
* **Description**: Link a mobile money wallet (TeleBirr or CBE Birr) to the user's account for automatic checkout.
* **Preconditions**: Driver is authenticated.
* **Main Flow**:
  1. Driver selects payment provider (TeleBirr or CBE Birr) and enters their wallet phone number.
  2. System sends a verification request to the provider or performs an OTP verification.
  3. System saves the `PaymentAccount` entity and sets it as the default payment method if it's the first linked account.

### UC-7.2: Automatic Session Checkout (Standard Flow)
* **Actor**: IoTProcessor (Payment Handler)
* **Description**: Process payment automatically for an ended session after the 5-minute exit window.
* **Preconditions**: A `PaymentDue` event is triggered for a session.
* **Main Flow**:
  1. `PaymentDueHandler` retrieves the session.
  2. System checks the driver's default `PaymentAccount`.
  3. System invokes the `IPaymentService` (e.g., `TeleBirrPaymentService`) to charge the required `TotalAmount` directly.
  4. **Payment Succeeds**:
     * System marks the session `IsPaid = true`.
     * System creates a `Transaction` entity with `Status = Completed` and records the external payment reference.
     * System publishes a `PaymentCompleted` event to trigger [UC-8.1](#uc-81-generate-and-send-sms-receipt).

### UC-7.3: Failed Payment & Persistent Invoicing
* **Actor**: IoTProcessor & Payment Gateways
* **Description**: Handle billing failures when automatic charges fail (e.g., insufficient wallet balance).
* **Main Flow**:
  1. The payment provider returns a transaction failure response.
  2. The system creates a `PendingPayment` record with status `Pending` and a due date (Exit Time + 5 minutes).
  3. System calls `IPaymentService.CreatePersistentInvoiceAsync()`. This registers an invoice with TeleBirr or CBE Birr.
  4. The user is notified (via SMS/App) of the pending invoice. The next time they open their mobile wallet app, they will see a payment request from "Parked".
  5. The driver manually approves the invoice in their mobile wallet.
  6. The payment provider sends a secure notification to the Parked Webhook endpoint `/api/webhooks/telebirr` (or CBE equivalent).
  7. The Webhook controller:
     * Verifies the SHA256 signature of the notification.
     * Resolves the associated transaction.
     * Updates the `PendingPayment` status to `Paid`.
     * Marks the `ParkingSession` as `IsPaid = true`.
     * Generates a completed `Transaction` log.

### UC-7.4: Overdue Payment Reminders
* **Actor**: System (Cron Background Job)
* **Description**: Regularly check for unpaid sessions and send reminders.
* **Main Flow**:
  1. A daily background task selects all `PendingPayment` records where `Status = Pending` and the current date exceeds the due date.
  2. For each unpaid session, the system increments the `RemindersSent` counter and sends an SMS payment request with instructions on how to pay the invoice.
  3. If payment remains outstanding beyond a limit (e.g., 30 days), the system flags the vehicle/user as `Overdue` which may block future bookings.

---

## 8. Receipt Generation & Communication

### UC-8.1: Generate and Send SMS Receipt
* **Actor**: IoTProcessor (Receipt Handler)
* **Description**: Send a digital receipt via SMS immediately after a successful payment transaction.
* **Preconditions**: Session status is `IsPaid = true` and transaction status is `Completed`.
* **Main Flow**:
  1. System triggers receipt generation for the session.
  2. System retrieves: Building details, Session duration, Entry/Exit times, Payment method, and Total amount.
  3. System generates a text receipt based on the template:
     ```text
     Parked Receipt
     Building: [BuildingName]
     Time: [EntryTimeUtc] - [ExitTimeUtc]
     Duration: [DurationMinutes] min
     Total: [Amount] ETB
     Paid Via: [Provider]
     Thank you!
     ```
  4. System calls `ISmsService` to deliver the text message to the Driver's phone number.
  5. System records the `Receipt` entity in the database, setting `SMSStatus = Sent`.
* **Alternative Flows**:
  * **SMS Delivery Fails**: System logs the failure and sets `SMSStatus = Failed`. A background worker periodically retries failed receipt transmissions.
