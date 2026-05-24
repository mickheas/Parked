# Parked - Smart Parking Management System

## 🎯 Project Overview

**Parked** is an IoT-enabled smart parking management system designed for the Ethiopian market. It uses IP cameras with license plate recognition to automatically detect, track, and bill parking sessions.

### Key Features
- 🚗 **Automatic Detection**: IoT cameras detect vehicles and read license plates
- 📍 **Location-Based Search**: Find nearby available parking spaces
- 💳 **Integrated Payments**: TeleBirr & CBE Birr integration
- 📄 **Automatic Receipts**: SMS receipts sent after parking session
- 👮 **Security Guard Registration**: Guards link license plates to phone numbers on-site
- 💰 **Revenue Sharing**: Automated split between building owners and system owners

---

## 🏗️ System Architecture

### Clean Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                    ParkingSystem.API                     │
│              (Controllers, Middleware, SignalR)          │
└─────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│               ParkingSystem.Application                  │
│         (Services, Commands, Queries, DTOs, Validators)  │
└─────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│                 ParkingSystem.Domain                     │
│           (Entities, Events, Value Objects, Enums)       │
└─────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│              ParkingSystem.Infrastructure                │
│    (EF Core, Identity, Redis, Payment Gateways, OCR)     │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│             ParkingSystem.IoTProcessor                   │
│         (Background Worker, Event Processing)            │
└─────────────────────────────────────────────────────────┘
```

---

## 📐 Domain Model

### Core Entities

#### **User**
- Id (Guid)
- FullName
- Email
- Phone (Primary contact for SMS receipts)
- WalletBalance (Optional prepaid balance)
- Role (Admin, BuildingOwner, User)
- Vehicles (Collection)
- PaymentAccounts (Collection)

#### **Vehicle**
- Id (Guid)
- UserId (Owner)
- LicensePlate (Unique, uppercase, trimmed)
- IsActive (Can be deactivated)
- RegisteredByGuardId (Guard who registered it)
- RegisteredAt

#### **Building**
- Id (Guid)
- Name
- Location (GeoLocation value object)
- TotalSpaces
- OwnerId (Building owner user)
- PricePerHalfHour (20 ETB default)
- ParkingSpaces (Collection)
- Cameras (Collection)
- IsActive

#### **ParkingSpace**
- Id (Guid)
- BuildingId
- SpaceNumber
- IsOccupied
- CurrentVehiclePlate
- OccupiedSinceUtc
- CameraId (Monitoring camera)

#### **Camera**
- Id (Guid)
- BuildingId
- SpaceId (Optional - one camera can monitor one or multiple spaces)
- Name/Identifier
- IpAddress
- WebSocketEndpoint
- IsOnline
- LastHeartbeat
- Configuration (JSON for OCR settings, etc.)

#### **ParkingSession**
- Id (Guid)
- UserId
- VehicleId
- SpaceId
- EntryTimeUtc (Raw camera detection time)
- BillingStartTimeUtc (EntryTime + 5 min grace period)
- ExitTimeUtc (Raw exit detection time)
- BillingEndTimeUtc (ExitTime - if duration > 5 min)
- TotalAmount (Calculated: 20 ETB per 30 min)
- IsPaid
- PaymentDueDate (ExitTime + 5 min)
- EntryImageUrl (For disputes)
- ExitImageUrl (For disputes)

#### **Transaction**
- Id (Guid)
- UserId
- SessionId (Optional - if parking payment)
- Amount
- Type (ParkingPayment, WalletTopUp, Refund)
- Status (Pending, Completed, Failed)
- PaymentMethod (TeleBirr, CBEBirr)
- PaymentReference (External payment ID)
- DateUtc

#### **Receipt**
- Id (Guid)
- SessionId
- UserId
- GeneratedAt
- SentViaSMS
- SMSStatus (Pending, Sent, Failed)
- Content (Text receipt)

#### **PaymentAccount**
- Id (Guid)
- UserId
- Provider (TeleBirr, CBEBirr)
- PhoneNumber (Account identifier)
- IsVerified
- IsDefault
- LinkedAt

#### **PendingPayment**
- Id (Guid)
- SessionId
- UserId
- Amount
- DueDate (Session exit + 5 min)
- InvoiceReference (TeleBirr/CBE invoice ID)
- Status (Pending, Paid, Overdue)
- RemindersSent
- CreatedAt

---

## 🔄 User Journey Flow

### 1️⃣ First-Time User Registration (On-Site)
```
User parks → Guard approaches → Guard opens admin app → 
Enters license plate → Enters phone number → 
Links to TeleBirr/CBE account → User verified
```

### 2️⃣ Finding Parking
```
User opens app/calls → Searches for nearby parking → 
System shows available spaces within radius → 
GPS navigation to building
```

### 3️⃣ Parking Session
```
Car enters space → Camera detects vehicle → OCR reads plate → 
System finds user by plate → Creates session (Entry at 10:00) → 
Billing starts at 10:05 (grace period) → User parks
```

### 4️⃣ Exit & Payment
```
Car exits space → Camera detects exit (e.g., 11:00) → 
Calculate duration: 10:05 - 11:00 = 55 min → 
Cost: 2 × 20 ETB = 40 ETB (2 half-hour blocks) →
Wait 5 min (until 11:05) → 
Trigger payment via TeleBirr/CBE API → 
Generate receipt → Send SMS
```

### 5️⃣ Payment Failure Handling
```
Payment fails → Create PendingPayment record → 
Send persistent invoice to TeleBirr/CBE → 
User sees pending bill in their app → 
Send reminder SMS daily until paid
```

---

## 🎥 IoT Integration Architecture

### Camera → System Flow

```
┌─────────────┐         WebSocket          ┌─────────────────┐
│   Camera    │ ─────────────────────────▶ │  API Gateway    │
│  (IP Cam)   │   (Vehicle Detection)      │   (SignalR)     │
└─────────────┘                            └─────────────────┘
                                                     │
                                                     ▼
                                          ┌─────────────────┐
                                          │  OCR Service    │
                                          │  (Plate Reader) │
                                          └─────────────────┘
                                                     │
                                                     ▼
                                          ┌─────────────────┐
                                          │   Event Bus     │
                                          │  (RabbitMQ/     │
                                          │   In-Memory)    │
                                          └─────────────────┘
                                                     │
                                    ┌────────────────┼────────────────┐
                                    ▼                ▼                ▼
                            VehicleDetected   VehicleDeparted   Heartbeat
                                    │                │                │
                                    ▼                ▼                ▼
                        ┌──────────────────────────────────────────────┐
                        │      IoTProcessor (Background Worker)        │
                        │  - Start Session Handler                     │
                        │  - End Session Handler                       │
                        │  - Payment Trigger (5 min delay)             │
                        │  - Receipt Generator                         │
                        └──────────────────────────────────────────────┘
```

### Event Types
1. **VehicleDetectedEvent**: CameraId, Plate, Timestamp, ImageUrl
2. **VehicleDepartedEvent**: CameraId, Plate, Timestamp, ImageUrl
3. **PaymentDueEvent**: SessionId, Amount (Triggered 5 min after exit)
4. **CameraHeartbeatEvent**: CameraId, Status
5. **OcrFailedEvent**: CameraId, Reason, ImageUrl (Manual review needed)

---

## 💳 Payment Integration

### Payment Provider Abstraction

```csharp
public interface IPaymentService
{
    Task<PaymentResult> ChargeAsync(PaymentAccount account, decimal amount, 
        string description, CancellationToken ct);
    
    Task<InvoiceResult> CreatePersistentInvoiceAsync(PaymentAccount account, 
        decimal amount, string description, CancellationToken ct);
    
    Task<PaymentStatus> CheckPaymentStatusAsync(string paymentReference, 
        CancellationToken ct);
}

// Implementations:
// - TeleBirrPaymentService
// - CbeBirrPaymentService
```

### TeleBirr Integration Points
- **Webhook URL**: `/api/webhooks/telebirr` (Payment confirmations)
- **Invoice API**: Create persistent invoice for unpaid sessions
- **Merchant Account**: Required for API access

### CBE Birr Integration Points
- **Star Pay API**: QR code generation for manual payment (fallback)
- **Merchant App Integration**: For guard on-site registrations

---

## 📱 Communication Services

### SMS Gateway (Ethiopian Providers)
- **Primary Use**: Receipt delivery, payment reminders
- **Providers**: Ethio Telecom SMS API, 3rd party aggregators
- **Template**: 
  ```
  Parked Receipt
  Building: [Name]
  Time: [Entry] - [Exit]
  Duration: [Duration] min
  Total: [Amount] ETB
  Thank you!
  ```

### Push Notifications (Future)
- Mobile app notifications for session start/end

---

## 🧮 Pricing Logic

### Billing Rules
1. **Grace Period**: First 5 minutes FREE (not billed)
2. **Rate**: 20 ETB per 30 minutes
3. **Rounding**: Always round UP to nearest 30-min block
4. **Minimum**: 0 ETB if session < 5 min

### Examples
- **4 min**: 0 ETB (under grace period)
- **35 min**: 40 ETB (1 half-hour + partial = 2 blocks)
- **60 min**: 40 ETB (exactly 2 half-hours)
- **61 min**: 60 ETB (3 blocks due to rounding up)

### Calculation
```csharp
public decimal CalculateParkingCost(DateTime billingStart, DateTime billingEnd, 
    decimal pricePerHalfHour)
{
    var duration = billingEnd - billingStart;
    if (duration.TotalMinutes <= 0) return 0;
    
    var halfHourBlocks = (int)Math.Ceiling(duration.TotalMinutes / 30.0);
    return halfHourBlocks * pricePerHalfHour;
}
```

---

## 🔐 Security & Authorization

### Roles & Permissions
- **Admin**: Full system access, manage buildings/cameras/users
- **BuildingOwner**: Manage own buildings, view revenue, manage guards
- **SecurityGuard**: Register vehicles, view sessions for assigned building
- **User**: View own sessions, manage vehicles, top up wallet

### Authentication
- **JWT Tokens**: Access token (15 min), Refresh token (7 days)
- **Phone Verification**: OTP via SMS for registration

---

## 📊 Revenue Sharing (Future)

### Split Logic
```
Total Payment: 100 ETB
├─ Tax (15% VAT): 15 ETB
├─ System Owner: (100 - 15) × 30% = 25.5 ETB
└─ Building Owner: (100 - 15) × 70% = 59.5 ETB
```

**Settlement**: Weekly automated transfers to building owner accounts

---

## 🚀 Implementation Roadmap

### Phase 1: Foundation (Current)
- [x] Domain model refinement
- [ ] Database migrations
- [ ] Authentication & user management
- [ ] Building & parking space CRUD

### Phase 2: Core Features
- [ ] Vehicle registration (guard workflow)
- [ ] Location-based search
- [ ] Payment account linking

### Phase 3: IoT Integration
- [ ] Camera management API
- [ ] WebSocket endpoint for camera events
- [ ] OCR service integration (Mindee/OpenALPR)
- [ ] Event bus setup

### Phase 4: Session & Billing
- [ ] Session start/end handlers
- [ ] Pricing calculation service
- [ ] Payment integration (TeleBirr & CBE)
- [ ] Receipt generation & SMS

### Phase 5: Advanced Features
- [ ] Persistent invoice system
- [ ] Mobile app API
- [ ] Revenue sharing automation
- [ ] Analytics dashboard
- [ ] Dispute management

---

## 🛠️ Technology Stack

- **.NET 8**: Backend framework
- **EF Core + SQL Server**: Data persistence
- **ASP.NET Core Identity**: Authentication
- **Redis**: Caching, session storage
- **SignalR/WebSockets**: Real-time camera communication
- **RabbitMQ** (or in-memory): Event bus
- **Mindee/OpenALPR**: License plate OCR
- **TeleBirr API**: Primary payment provider
- **CBE Star Pay/Merchant API**: Secondary payment provider
- **Ethiopian SMS Gateway**: Receipt delivery
- **FluentValidation**: Input validation
- **MediatR** (optional): CQRS pattern

---

## 📝 License & Compliance

- Ethiopian traffic regulations compliance
- Data privacy (GDPR-inspired for Ethiopia)
- Payment provider terms of service
- Camera surveillance regulations (building owner consent required)
