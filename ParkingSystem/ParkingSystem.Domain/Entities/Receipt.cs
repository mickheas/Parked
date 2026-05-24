using ParkingSystem.Domain.Common;
using ParkingSystem.Domain.Enums;

namespace ParkingSystem.Domain.Entities;

public sealed class Receipt : Entity
{
    public Guid Id { get; set; }

    public Guid SessionId { get; set; }

    public Guid UserId { get; set; }

    public DateTime GeneratedAt { get; set; }

    public bool SentViaSMS { get; set; }

    public SmsStatus SmsStatus { get; set; }

    public string Content { get; set; } = default!;

    public ParkingSession? Session { get; set; }

    public User? User { get; set; }
}
