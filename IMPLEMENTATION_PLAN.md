# Parked - Implementation Roadmap

## ✅ Phase 1: Domain Model Refinement (COMPLETED)

### Completed Tasks:
- [x] Created comprehensive architecture documentation (ARCHITECTURE.md)
- [x] Added new domain entities:
  - Vehicle (license plate management)
  - Camera (IoT device management)
  - Receipt (SMS receipt tracking)
  - PaymentAccount (TeleBirr/CBE linking)
  - PendingPayment (persistent billing)
- [x] Enhanced existing entities:
  - ParkingSession (billing times, vehicle ref, images)
  - Transaction (payment status, method, reference)
  - Building (active flag, cameras, owner)
  - ParkingSpace (camera reference)
  - User (collections for relationships)
- [x] Added new enums:
  - PaymentProvider (TeleBirr, CBEBirr)
  - PaymentStatus (Pending, Completed, Failed, Overdue)
  - SmsStatus (Pending, Sent, Failed)
  - UserRole (added SecurityGuard)
- [x] Created new domain events:
  - VehicleDetected
  - VehicleDeparted
  - PaymentDue
  - CameraHeartbeat
  - OcrFailed

---

## 🔄 Phase 2: Database & Infrastructure Setup

### 2.1 Update DbContext Configurations
**Files to update:**
- `ParkingSystem.Infrastructure/Persistence/ParkingDbContext.cs`

**Tasks:**
- [x] Add DbSet properties for new entities (Vehicle, Camera, Receipt, PaymentAccount, PendingPayment)
- [x] Configure entity relationships in OnModelCreating:
  - [x] Vehicle → User (one-to-many)
  - [x] Vehicle → User (RegisteredByGuard, one-to-many)
  - [x] Vehicle → ParkingSession (one-to-many)
  - [x] Camera → Building (many-to-one)
  - [x] Camera → ParkingSpace (one-to-one nullable)
  - [x] PaymentAccount → User (many-to-one)
  - [x] PendingPayment → Session (one-to-one)
  - [x] Receipt → Session (one-to-one)
  - [x] Building → User (Owner, many-to-one)
- [x] Add indexes:
  - [x] Vehicle.LicensePlate (unique, uppercase)
  - [x] Camera.IpAddress (unique)
  - [x] PaymentAccount (UserId, Provider, IsDefault)
  - [x] PendingPayment.Status
- [x] Configure decimal precision for new Amount fields
- [x] Add value conversions (e.g., uppercase license plates)

### 2.2 Create Initial Migration
**Commands:**
```bash
cd ParkingSystem/ParkingSystem.Infrastructure
dotnet ef migrations add InitialDomainModel --startup-project ../ParkingSystem.API
dotnet ef database update --startup-project ../ParkingSystem.API
```

**Connection String (appsettings.json):**
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=ParkedDb;Trusted_Connection=True;TrustServerCertificate=True",
    "Redis": "localhost:6379"
  }
}
```

### 2.3 Repository Pattern (Optional)
**Decision Point:** Use EF Core directly or implement Repository pattern?
- **Recommended:** Start with EF Core directly via DbContext injection
- **Future:** Add repositories if business logic requires complex queries

---

## 🎯 Phase 3: Application Layer - Core Services

### 3.1 Authentication & User Management
**Priority:** HIGH
**Architecture & Standards:**
* **Identity Roles**: Using standard ASP.NET Core Identity with Roles (`Admin`, `Guard`, `BuildingOwner`, `Driver`) and resource-based claims, which is the industry standard for secure, maintainable identity management.
* **OTP Verification**: Implement a mock OTP verification service interface (`IOtpService`) that logs OTPs or handles them in memory, ready to be swapped with an Ethiopian SMS aggregator later.

**Files to create:**
#### Service Implementations
```
ParkingSystem.Application/
├── Auth/
│   ├── AuthService.cs (implements IAuthService)
│   ├── JwtTokenService.cs (implements IJwtTokenService)
│   └── IOtpService.cs / MockOtpService.cs
```

**Tasks:**
- [x] Implement `MockOtpService` - Send and verify OTP codes in-memory/via logs
- [x] Implement `AuthService.RegisterAsync()` - User registration with ASP.NET Identity
- [x] Implement `AuthService.LoginAsync()` - JWT login
- [x] Implement `AuthService.RefreshAsync()` - Refresh token flow
- [x] Implement `JwtTokenService.CreateAccessToken()` - Generate JWT containing role and phone claims
- [x] Implement `JwtTokenService.GenerateRefreshToken()` - Generate refresh token
- [x] Add phone number validation (Ethiopian format: `+251` or `09`/`07` prefixes)

#### JWT Configuration (appsettings.json)
```json
{
  "Jwt": {
    "SecretKey": "<generate-secret-key>",
    "Issuer": "ParkedAPI",
    "Audience": "ParkedApp",
    "AccessTokenExpiryMinutes": 15,
    "RefreshTokenExpiryDays": 7
  }
}
```

### 3.2 Vehicle Management Service
**Priority:** HIGH
**Specifications:**
* **Unique Plate Identifier**: Enforce format `{Code}|{Region}|{PlateNumber}` (e.g. `2|AA|B01243`). Each plate registration will split into structured fields (Code, Region, Number) and be saved as a concatenated string as the primary unique key.
* **Verification State**: 
  * If registered at home: status set to `PendingVerification` (requires a guard validation on-site or document upload).
  * If registered on-site by a Guard: status is immediately set to `Verified`.
* **Multiple Drivers**: Separate vehicle ownership from driver associations. A vehicle has a `PrimaryOwnerId` but can be linked to multiple driver accounts (`AssociatedDrivers`) so family members or company drivers can pay for or view sessions.

**Files to create:**
```
ParkingSystem.Application/
├── Vehicles/
│   ├── IVehicleService.cs
│   ├── VehicleService.cs
│   ├── Contracts/
│   │   ├── RegisterVehicleRequest.cs
│   │   ├── VehicleDto.cs
│   │   └── GuardRegistrationRequest.cs
```

**Methods:**
- [x] `RegisterVehicleAsync(licensePlate, userId)` - Register from home (default: `IsVerified = false`)
- [x] `GuardRegisterVehicleAsync(licensePlate, phone)` - Register on-site (default: `IsVerified = true`, creates provisional user if phone unregistered)
- [x] `VerifyVehicleAsync(vehicleId)` - Mark vehicle as verified by Admin/Guard
- [x] `AddAssociatedDriverAsync(vehicleId, driverPhone)` - Allow another user to access the vehicle
- [x] `GetUserVehiclesAsync(userId)` - List user's owned and associated vehicles
- [x] `DeactivateVehicleAsync(vehicleId)` - Mark vehicle inactive
- [x] `FindVehicleByPlateAsync(licensePlate)` - Lookup for IoT events

### 3.3 Building & Parking Space Management
**Priority:** HIGH
**Specifications:**
* **Dynamic Pricing**: Building owners configure their own rates. If `PricePerHalfHour` is not configured, the default rate of **20 ETB per 30 minutes** is automatically applied.
* **Globally Fixed Grace Period**: The 5-minute grace period is globally fixed and hardcoded/configured in application settings.

**Files to create:**
```
ParkingSystem.Application/
├── Buildings/
│   ├── IBuildingService.cs
│   ├── BuildingService.cs
│   ├── Contracts/
│   │   ├── CreateBuildingRequest.cs
│   │   ├── UpdateBuildingRequest.cs
│   │   ├── BuildingDto.cs
│   │   └── ParkingSpaceDto.cs
```

**Methods:**
- [ ] `CreateBuildingAsync()` - Add new building (applies default rate if not specified)
- [ ] `UpdateBuildingAsync()` - Update building details and rates
- [ ] `AddParkingSpacesAsync()` - Bulk add spaces
- [ ] `GetBuildingsByOwnerAsync(ownerId)` - Owner's buildings
- [ ] `GetAvailableSpacesAsync(buildingId)` - Real-time availability (free parking space count)

### 3.4 Location-Based Search Service
**Priority:** HIGH
**Specifications:**
* **Dynamic Search Radius**: Dynamic search support. Default is **5.0 km**, but users can specify a preferred radius in their search request.
* **Free Geocoding API**: Integrate with **OpenStreetMap Nominatim API** (free, no API key required) to convert text addresses into coordinates when buildings are registered.
* **Automated Free Space Detection**: Search results include the real-time count of free parking spaces and suggest the closest available building.

**Files to create:**
```
ParkingSystem.Application/
├── Search/
│   ├── ILocationSearchService.cs
│   ├── LocationSearchService.cs
│   ├── Contracts/
│   │   ├── SearchRequest.cs (latitude, longitude, radius)
│   │   └── NearbyBuildingDto.cs
```

**Methods:**
- [ ] `FindNearbyParkingAsync(lat, lon, radius)` - Search within radius, returns building metadata and available space counts
- [ ] `GeocodeAddressAsync(address)` - OpenStreetMap Nominatim geocoder integration
- [ ] Calculate distance using Haversine formula
- [ ] Return buildings with available spaces, sorted by distance

**Algorithm (Haversine Distance):**
```csharp
public static double CalculateDistance(double lat1, double lon1, double lat2, double lon2)
{
    const double R = 6371; // Earth radius in km
    var dLat = ToRadians(lat2 - lat1);
    var dLon = ToRadians(lon2 - lon1);
    var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
            Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
            Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
    var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
    return R * c; // Distance in km
}
```

---

## 🎥 Phase 4: IoT Integration Architecture

### 4.1 Camera Management Service
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Application/
├── Cameras/
│   ├── ICameraService.cs
│   ├── CameraService.cs
│   ├── Contracts/
│   │   ├── RegisterCameraRequest.cs
│   │   ├── CameraDto.cs
│   │   └── CameraConfigurationDto.cs
```

**Methods:**
- [ ] `RegisterCameraAsync()` - Add new IoT camera
- [ ] `UpdateCameraStatusAsync()` - Online/offline status
- [ ] `AssignCameraToSpaceAsync()` - Link camera to space
- [ ] `GetBuildingCamerasAsync()` - List cameras

### 4.2 OCR Service Integration
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Infrastructure/
├── Ocr/
│   ├── IOcrService.cs
│   ├── MindeeOcrService.cs (or OpenAlprOcrService.cs)
│   └── OcrResult.cs
```

**Tasks:**
- [ ] Research & choose OCR provider (Mindee vs OpenALPR)
- [ ] Implement image upload to OCR API
- [ ] Parse response for Ethiopian license plates
- [ ] Handle OCR confidence scores (< 80% = manual review)
- [ ] Store failed images for manual processing

**API Options:**
1. **Mindee License Plate API** - Cloud, pay-per-call
2. **OpenALPR Cloud** - May need custom training for Ethiopian plates
3. **Self-hosted OpenALPR** - Requires GPU server + training data

### 4.3 WebSocket/SignalR Hub for Camera Events
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.API/
├── Hubs/
│   └── CameraHub.cs
```

**SignalR Methods:**
- [ ] `CameraHub.OnConnectedAsync()` - Camera connection
- [ ] `CameraHub.ReportDetection(image)` - Vehicle detected
- [ ] `CameraHub.ReportDeparture(image)` - Vehicle departed
- [ ] `CameraHub.SendHeartbeat()` - Keep-alive

**Camera → SignalR Flow:**
```
Camera captures image → POST to /api/camera/detect →
Upload to blob storage → Call OCR service →
Read plate → Publish VehicleDetected event →
IoTProcessor handles event
```

### 4.4 Event Bus Setup
**Priority:** MEDIUM
**Options:**
1. **In-Memory (MediatR)** - Simple, local only
2. **RabbitMQ** - Production-ready, distributed
3. **Azure Service Bus** - Cloud-hosted

**Recommended for MVP:** In-Memory (MediatR)
**Production:** RabbitMQ

**Files to create:**
```
ParkingSystem.Application/
├── Events/
│   ├── EventHandlers/
│   │   ├── VehicleDetectedHandler.cs
│   │   ├── VehicleDepartedHandler.cs
│   │   ├── PaymentDueHandler.cs
│   │   └── OcrFailedHandler.cs
```

---

## 💰 Phase 5: Payment Integration

### 5.1 Payment Service Abstraction
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Application/
├── Payments/
│   ├── IPaymentService.cs
│   ├── Models/
│   │   ├── PaymentResult.cs
│   │   ├── InvoiceResult.cs
│   │   └── PaymentStatus.cs
```

**Interface:**
```csharp
public interface IPaymentService
{
    Task<PaymentResult> ChargeAsync(PaymentAccount account, decimal amount, string description, CancellationToken ct);
    Task<InvoiceResult> CreatePersistentInvoiceAsync(PaymentAccount account, decimal amount, string description, CancellationToken ct);
    Task<PaymentStatus> CheckPaymentStatusAsync(string reference, CancellationToken ct);
}
```

### 5.2 TeleBirr Implementation
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Infrastructure/
├── Payments/
│   ├── TeleBirr/
│   │   ├── TeleBirrPaymentService.cs
│   │   ├── TeleBirrConfig.cs
│   │   └── TeleBirrModels.cs
```

**Tasks:**
- [ ] Register TeleBirr merchant account
- [ ] Obtain API keys (sandbox first)
- [ ] Implement payment request API
- [ ] Implement invoice creation API
- [ ] Set up webhook endpoint for payment confirmations
- [ ] Handle SHA256 signature verification

**Configuration (appsettings.json):**
```json
{
  "TeleBirr": {
    "MerchantId": "<merchant-id>",
    "ApiKey": "<api-key>",
    "ApiSecret": "<api-secret>",
    "BaseUrl": "https://api.telebirr.et",
    "NotifyUrl": "https://yourapp.com/api/webhooks/telebirr"
  }
}
```

### 5.3 CBE Birr Implementation
**Priority:** MEDIUM (Secondary provider)
**Files to create:**
```
ParkingSystem.Infrastructure/
├── Payments/
│   ├── CbeBirr/
│   │   ├── CbeBirrPaymentService.cs
│   │   ├── CbeBirrConfig.cs
│   │   └── CbeBirrModels.cs
```

### 5.4 Webhook Controllers
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.API/
├── Controllers/
│   └── WebhooksController.cs
```

**Methods:**
- [ ] `POST /api/webhooks/telebirr` - TeleBirr payment confirmation
- [ ] `POST /api/webhooks/cbe` - CBE payment confirmation
- [ ] Verify signature, update transaction status, publish PaymentCompleted event

---

## 📝 Phase 6: Session & Billing Logic

### 6.1 Parking Session Service
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Application/
├── Sessions/
│   ├── ISessionService.cs
│   ├── SessionService.cs
│   ├── IPricingCalculator.cs
│   ├── PricingCalculator.cs
│   ├── Contracts/
│   │   ├── SessionDto.cs
│   │   └── SessionSummaryDto.cs
```

**Methods:**
- [ ] `StartSessionAsync(vehicleId, spaceId, entryTime, imageUrl)` - Create session
- [ ] `EndSessionAsync(sessionId, exitTime, imageUrl)` - End session
- [ ] `CalculateCostAsync(session)` - Pricing logic
- [ ] `GetActiveSessionsAsync(userId)` - User's active sessions
- [ ] `GetSessionHistoryAsync(userId)` - Past sessions

### 6.2 Pricing Calculator
**Priority:** HIGH

**Rules:**
- First 5 minutes: FREE
- 20 ETB per 30 minutes
- Round UP to nearest 30-min block

**Implementation:**
```csharp
public decimal CalculateCost(DateTime billingStart, DateTime billingEnd)
{
    var duration = billingEnd - billingStart;
    if (duration.TotalMinutes <= 0) return 0;
    
    var halfHourBlocks = (int)Math.Ceiling(duration.TotalMinutes / 30.0);
    return halfHourBlocks * 20; // 20 ETB per 30 min
}
```

### 6.3 Event Handlers
**Priority:** HIGH

**VehicleDetectedHandler:**
1. Find vehicle by license plate
2. If not found → Trigger OcrFailed (guard registration needed)
3. Find parking space by camera
4. Create ParkingSession (EntryTime = now, BillingStart = now + 5 min)
5. Update ParkingSpace.IsOccupied = true

**VehicleDepartedHandler:**
1. Find active session by vehicle + space
2. Set ExitTime = now
3. If duration > 5 min → Set BillingEndTime, calculate cost
4. Else → Set cost = 0
5. Update ParkingSpace.IsOccupied = false
6. Schedule PaymentDue event (now + 5 min)

**PaymentDueHandler:**
1. Find session payment method (user's default PaymentAccount)
2. Call IPaymentService.ChargeAsync()
3. If success → Mark IsPaid = true, create Transaction, generate Receipt
4. If fail → Create PendingPayment, call CreatePersistentInvoiceAsync()

---

## 📧 Phase 7: Communication Services

### 7.1 SMS Gateway Integration
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Infrastructure/
├── Sms/
│   ├── ISmsService.cs
│   ├── EthioTelecomSmsService.cs
│   └── SmsTemplate.cs
```

**Tasks:**
- [ ] Research Ethiopian SMS providers (Ethio Telecom, 3rd party)
- [ ] Register SMS gateway account
- [ ] Implement `SendSmsAsync(phone, message)`
- [ ] Create receipt template

**Receipt Template:**
```
Parked Receipt
Building: [BuildingName]
Time: [Entry] - [Exit]
Duration: [Duration] min
Total: [Amount] ETB
Thank you!
```

### 7.2 Receipt Generation Service
**Priority:** HIGH
**Files to create:**
```
ParkingSystem.Application/
├── Receipts/
│   ├── IReceiptService.cs
│   ├── ReceiptService.cs
│   └── ReceiptTemplate.cs
```

**Methods:**
- [ ] `GenerateReceiptAsync(sessionId)` - Create receipt text
- [ ] `SendReceiptAsync(receiptId)` - Send via SMS
- [ ] `RetryFailedReceiptsAsync()` - Retry sending

---

## 🌐 Phase 8: API Layer

### 8.1 Setup API Project
**Priority:** HIGH
**Files to create in `ParkingSystem.API/`:**

```
ParkingSystem.API/
├── Program.cs
├── appsettings.json
├── appsettings.Development.json
├── Controllers/
│   ├── AuthController.cs
│   ├── VehiclesController.cs
│   ├── BuildingsController.cs
│   ├── ParkingSpacesController.cs
│   ├── SessionsController.cs
│   ├── PaymentAccountsController.cs
│   ├── CamerasController.cs
│   ├── SearchController.cs
│   └── WebhooksController.cs
├── Middleware/
│   ├── ExceptionHandlingMiddleware.cs
│   └── RequestLoggingMiddleware.cs
├── Hubs/
│   └── CameraHub.cs
```

### 8.2 Program.cs Configuration
**Tasks:**
- [ ] Add services from Infrastructure layer
- [ ] Configure JWT authentication
- [ ] Add SignalR
- [ ] Configure CORS
- [ ] Add FluentValidation
- [ ] Add Swagger/OpenAPI
- [ ] Add middleware pipeline

### 8.3 API Endpoints

#### AuthController
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token

#### VehiclesController
- `POST /api/vehicles/register` - Guard registers vehicle
- `GET /api/vehicles` - List user's vehicles
- `DELETE /api/vehicles/{id}` - Deactivate vehicle

#### BuildingsController
- `POST /api/buildings` - Create building (BuildingOwner)
- `GET /api/buildings` - List buildings
- `GET /api/buildings/{id}` - Get building details
- `PUT /api/buildings/{id}` - Update building
- `GET /api/buildings/owner/{ownerId}` - Owner's buildings

#### SearchController
- `GET /api/search/nearby?lat={lat}&lon={lon}&radius={km}` - Find nearby parking

#### SessionsController
- `GET /api/sessions/active` - User's active sessions
- `GET /api/sessions/history` - Past sessions
- `GET /api/sessions/{id}` - Session details

#### CamerasController
- `POST /api/cameras` - Register camera (Admin)
- `PUT /api/cameras/{id}/status` - Update status
- `POST /api/cameras/{id}/detect` - Report vehicle detection (called by camera)

---

## 🔧 Phase 9: IoT Processor Background Worker

### 9.1 Setup Worker Service
**Priority:** HIGH
**Files to create in `ParkingSystem.IoTProcessor/`:**

```
ParkingSystem.IoTProcessor/
├── Program.cs
├── appsettings.json
├── Workers/
│   ├── EventProcessorWorker.cs
│   ├── PaymentSchedulerWorker.cs
│   └── CameraHealthCheckWorker.cs
```

**Tasks:**
- [ ] Create EventProcessorWorker - Subscribes to domain events
- [ ] Create PaymentSchedulerWorker - Triggers payment 5 min after exit
- [ ] Create CameraHealthCheckWorker - Monitors camera heartbeats
- [ ] Add Hangfire or Quartz.NET for scheduling

### 9.2 Delayed Task Scheduling
**Use Hangfire for delayed jobs:**
```csharp
BackgroundJob.Schedule<IPaymentService>(
    x => x.ChargeAsync(account, amount, desc, ct),
    TimeSpan.FromMinutes(5)
);
```

---

## 🧪 Phase 10: Testing & Quality Assurance

### 10.1 Unit Tests
**Files to create:**
```
ParkingSystem.Tests/
├── Domain/
│   ├── PricingCalculatorTests.cs
│   ├── SessionTests.cs
│   └── VehicleTests.cs
├── Application/
│   ├── AuthServiceTests.cs
│   ├── SessionServiceTests.cs
│   └── LocationSearchTests.cs
```

### 10.2 Integration Tests
**Files to create:**
```
ParkingSystem.IntegrationTests/
├── API/
│   ├── AuthEndpointsTests.cs
│   ├── SessionEndpointsTests.cs
│   └── SearchEndpointsTests.cs
```

---

## 🚀 Phase 11: Deployment & DevOps

### 11.1 Docker Setup
**Files to create:**
```
Parked/
├── docker-compose.yml
├── Dockerfile.API
├── Dockerfile.IoTProcessor
```

### 11.2 CI/CD Pipeline
- GitHub Actions or Azure DevOps
  - Build
  - Test
  - Docker image build
  - Deploy to staging → production

### 11.3 Monitoring
- Add Application Insights (Azure)
- Add Serilog for structured logging
- Health check endpoints

---

## 📊 Progress Tracking

| Phase | Status | Completion |
|-------|--------|-----------|
| 1. Domain Model | ✅ Complete | 100% |
| 2. Database Setup | ✅ Complete | 100% |
| 3. Application Services | 🔄 In Progress | 50% |
| 4. IoT Integration | ⏳ Pending | 0% |
| 5. Payment Integration | ⏳ Pending | 0% |
| 6. Session & Billing | ⏳ Pending | 0% |
| 7. Communication | ⏳ Pending | 0% |
| 8. API Layer | ⏳ Pending | 0% |
| 9. IoT Processor | ⏳ Pending | 0% |
| 10. Testing | ⏳ Pending | 0% |
| 11. Deployment | ⏳ Pending | 0% |

---

## 🎯 Next Immediate Steps

1. **Update DbContext** with new entities and relationships
2. **Create initial migration** and apply to database
3. **Implement AuthService** for user authentication
4. **Create VehicleService** for guard registration workflow
5. **Implement BuildingService** for parking space management
6. **Set up OCR service integration** (choose provider)
7. **Create SignalR CameraHub** for IoT events
8. **Implement payment abstraction** and TeleBirr integration

---

**Would you like me to start with Phase 2: Database Setup?**
