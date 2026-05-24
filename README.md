# Parked - Smart Parking Management System 🚗

![Status](https://img.shields.io/badge/status-in%20development-yellow)
![.NET](https://img.shields.io/badge/.NET-8.0-purple)
![License](https://img.shields.io/badge/license-MIT-green)

> **IoT-enabled parking management system for Ethiopia with automated license plate recognition, mobile payments, and smart billing.**

---

## 📖 Overview

**Parked** is a comprehensive parking management solution designed specifically for the Ethiopian market. It combines IoT cameras, license plate recognition, and mobile payment integration (TeleBirr & CBE Birr) to automate the entire parking experience - from vehicle detection to payment collection.

### Key Features

🎥 **Automatic Vehicle Detection** - IP cameras with OCR detect vehicles and read license plates  
📍 **GPS-Powered Space Finder** - Unlike static parking, users can locate **free** parking spaces in real-time via GPS, providing a premium experience over government parking.  
💳 **Integrated Payments** - Seamless TeleBirr & CBE Birr payment integration  
📄 **Automatic Receipts** - SMS receipts sent automatically after parking  
👮 **Security Guard Workflow** - Guards register vehicles on-site linking plates to phone numbers  
💰 **Revenue Sharing** - Automated payment split between building owners and system  
⏱️ **Smart Billing** - 5-minute grace period, 20 ETB per 30 minutes  

---

## 🏗️ Architecture

Built with **Clean Architecture** principles:

```
┌──────────────────────────────────────────────────────┐
│              ParkingSystem.API                       │
│         (REST API, SignalR, Controllers)             │
└──────────────────────────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────┐
│          ParkingSystem.Application                   │
│      (Business Logic, Services, CQRS)                │
└──────────────────────────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────┐
│            ParkingSystem.Domain                      │
│      (Entities, Events, Value Objects)               │
└──────────────────────────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────┐
│         ParkingSystem.Infrastructure                 │
│   (EF Core, Identity, Redis, Payment APIs, OCR)      │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│        ParkingSystem.IoTProcessor                    │
│    (Background Worker, Event Processing)             │
└──────────────────────────────────────────────────────┘
```

---

## 🚀 User Journey

### 1️⃣ **First-Time Registration** (On-Site)
```
User parks → Security guard approaches → Guard app opens
→ Enter license plate → Enter phone number  
→ Link TeleBirr/CBE account → Registration complete
```

### 2️⃣ **Finding Parking**
```
User searches nearby parking → System shows available spaces  
→ Navigate to building → Park in assigned space
```

### 3️⃣ **Parking Session**
```
Camera detects entry (10:00 AM) → OCR reads license plate  
→ System creates session → Billing starts at 10:05 (grace period)  
→ User parks and leaves
```

### 4️⃣ **Exit & Payment**
```
Camera detects exit (11:00 AM) → Calculate: 55 min = 40 ETB  
→ Wait 5 minutes (11:05) → Charge TeleBirr/CBE  
→ Generate receipt → Send SMS
```

### 5️⃣ **Payment Failure**
```
Payment fails → Create persistent invoice in TeleBirr/CBE  
→ User sees pending bill → Daily SMS reminder → Payment completed
```

---

## 💻 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | .NET 8, ASP.NET Core |
| **Database** | SQL Server, EF Core |
| **Caching** | Redis |
| **Real-time** | SignalR (WebSocket) |
| **Auth** | ASP.NET Core Identity, JWT |
| **Payments** | TeleBirr API, CBE Star Pay |
| **OCR** | Mindee License Plate API / OpenALPR |
| **SMS** | Ethio Telecom SMS Gateway |
| **Validation** | FluentValidation |
| **Logging** | Serilog |
| **Scheduling** | Hangfire |

---

## 📁 Project Structure

```
Parked/
├── ParkingSystem/
│   ├── ParkingSystem.API/              # REST API & SignalR
│   ├── ParkingSystem.Application/      # Business logic & services
│   ├── ParkingSystem.Domain/           # Domain entities & events
│   ├── ParkingSystem.Infrastructure/   # Data access & external APIs
│   └── ParkingSystem.IoTProcessor/     # Background worker
├── ARCHITECTURE.md                     # Detailed architecture docs
├── IMPLEMENTATION_PLAN.md              # Step-by-step roadmap
└── README.md                           # This file
```

---

## 🎯 Domain Model

### Core Entities

- **User** - System users (Admin, Building Owner, Security Guard, Regular User)
- **Vehicle** - Registered vehicles with license plates
- **Building** - Parking buildings with geolocation
- **ParkingSpace** - Individual parking spots
- **Camera** - IoT cameras for vehicle detection
- **ParkingSession** - Parking sessions with entry/exit tracking
- **Transaction** - Payment transactions
- **Receipt** - SMS receipts
- **PaymentAccount** - Linked TeleBirr/CBE accounts
- **PendingPayment** - Unpaid invoices with persistent billing

### Domain Events

- **VehicleDetected** - Camera detected vehicle entry
- **VehicleDeparted** - Camera detected vehicle exit
- **PaymentDue** - Payment scheduled 5 min after exit
- **ParkingStarted** - Session started
- **ParkingEnded** - Session ended
- **CameraHeartbeat** - Camera health check
- **OcrFailed** - Manual review needed

---

## 💰 Pricing Logic

| Duration | Cost |
|----------|------|
| 0-5 min | **0 ETB** (grace period) |
| 6-30 min | **20 ETB** |
| 31-60 min | **40 ETB** |
| 61-90 min | **60 ETB** |
| *Every additional 30 min* | **+20 ETB** |

**Billing Rules:**
- First 5 minutes are FREE (grace period)
- Billing starts 5 minutes after entry
- Rate: 20 ETB per 30 minutes
- **Always round UP** to nearest 30-minute block
- Payment triggered 5 minutes after exit

---

## 🛠️ Getting Started

### Prerequisites

- .NET 8 SDK
- SQL Server (LocalDB or instance)
- Redis (optional, for caching)
- Visual Studio 2022 / VS Code

### Setup

1. **Clone the repository**
   ```bash
   git clone <repo-url>
   cd Parked
   ```

2. **Update connection strings**
   ```json
   // ParkingSystem.API/appsettings.json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Server=localhost;Database=ParkedDb;Trusted_Connection=True;",
       "Redis": "localhost:6379"
     }
   }
   ```

3. **Apply migrations**
   ```bash
   cd ParkingSystem/ParkingSystem.Infrastructure
   dotnet ef database update --startup-project ../ParkingSystem.API
   ```

4. **Run API**
   ```bash
   cd ../ParkingSystem.API
   dotnet run
   ```

5. **Run IoT Processor (separate terminal)**
   ```bash
   cd ParkingSystem/ParkingSystem.IoTProcessor
   dotnet run
   ```

---

## 📋 Development Roadmap

| Phase | Description | Status |
|-------|-------------|--------|
| ✅ **Phase 1** | Domain Model Refinement | **Complete** |
| 🔄 **Phase 2** | Database & Infrastructure Setup | **Next** |
| ⏳ **Phase 3** | Application Layer - Core Services | Pending |
| ⏳ **Phase 4** | IoT Integration | Pending |
| ⏳ **Phase 5** | Payment Integration (TeleBirr/CBE) | Pending |
| ⏳ **Phase 6** | Session & Billing Logic | Pending |
| ⏳ **Phase 7** | Communication (SMS) | Pending |
| ⏳ **Phase 8** | API Layer | Pending |
| ⏳ **Phase 9** | IoT Processor Worker | Pending |
| ⏳ **Phase 10** | Testing & QA | Pending |
| ⏳ **Phase 11** | Deployment & DevOps | Pending |

See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for detailed tasks.

---

## 📚 Documentation

- **[ARCHITECTURE.md](ARCHITECTURE.md)** - System architecture, user flows, IoT integration
- **[IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)** - Development roadmap with code examples
- **API Documentation** - Swagger available at `/swagger` when running

---

## 🔐 Security

- JWT-based authentication with refresh tokens
- Role-based authorization (Admin, BuildingOwner, SecurityGuard, User)
- Phone number verification via OTP
- Payment webhook signature verification
- HTTPS enforced in production
- Input validation with FluentValidation

---

## 🤝 Integration Partners

### Payment Providers
- **TeleBirr** - Primary payment provider (30M+ users in Ethiopia)
- **CBE Birr** - Secondary payment provider via Star Pay

### OCR Services
- **Mindee License Plate API** - Cloud-based OCR (recommended)
- **OpenALPR** - Self-hosted option (requires training for Ethiopian plates)

### SMS Gateway
- **Ethio Telecom SMS API** - Receipt delivery and reminders

---

## 📊 Current Status

**✅ Completed:**
- Domain model with 10+ entities
- Domain events for IoT workflows
- Clean architecture structure
- Comprehensive documentation

**🔄 In Progress:**
- Database configuration & migrations

**⏳ Next Steps:**
- Authentication service implementation
- Building & vehicle management
- Payment gateway integration
- IoT camera hub setup

---

## 🐛 Known Issues

- [ ] Database migrations not yet created
- [ ] API endpoints not implemented
- [ ] Payment providers need merchant accounts
- [ ] OCR service not integrated
- [ ] SMS gateway not configured

---

## 📝 License

This project is licensed under the MIT License.

---

## 📧 Contact

For questions or collaboration opportunities, please reach out via GitHub issues.

---

**Built with ❤️ for Ethiopia's smart parking future**
