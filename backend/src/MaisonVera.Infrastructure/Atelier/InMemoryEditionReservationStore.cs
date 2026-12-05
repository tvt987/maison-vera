using System.Security.Cryptography;
using System.Text;
using MaisonVera.Domain.Atelier;

namespace MaisonVera.Infrastructure.Atelier;

/// <summary>
/// Thread-safe Numbered Atelier Edition Serial Reservation Vault (MV-MIL-01/50 .. MV-MIL-50/50)
/// enforcing HTTP 201 Created, HTTP 200 Idempotent Replay, and HTTP 409 Conflict serial locks.
/// </summary>
public sealed class InMemoryEditionReservationStore : IEditionReservationStore
{
    private readonly Lock _gate = new();
    private readonly Dictionary<int, NumberedEditionSlot> _slots = new();
    private readonly Dictionary<string, (string Fingerprint, EditionReserveOutcome Outcome)> _byIdempotencyKey =
        new(StringComparer.Ordinal);

    public InMemoryEditionReservationStore()
    {
        for (var i = 1; i <= 50; i++)
        {
            _slots[i] = new NumberedEditionSlot(
                SerialNumber: i,
                SerialCode: AtelierBespokeEngine.FormatSerialCode(i),
                Status: "available",
                LockId: null,
                ClientMask: null,
                FrameMaterialId: null,
                LensOpticId: null,
                ReservedAtUtc: null,
                Currency: null,
                GrandTotalUsd: null);
        }

        SeedReserved(1, "MVL-2026-0001", "L. Visconti · Milano", "champagne-gold", "zeiss-polarized");
        SeedReserved(2, "MVL-2026-0002", "K. Takahashi · Tokyo", "japanese-titanium", "blue-cut-ar");
        SeedReserved(3, "MVL-2026-0003", "E. Laurent · Paris", "mazzucchelli-tortoise", "gradient-amber");
        SeedReserved(7, "MVL-2026-0007", "M. Bellini · Como", "smoked-horn", "zeiss-polarized");
        SeedReserved(12, "MVL-2026-0012", "A. Sterling · London", "japanese-titanium", "photochromic-uv");
        SeedReserved(18, "MVL-2026-0018", "N. Minh · Saigon", "champagne-gold", "gradient-amber");
        SeedReserved(24, "MVL-2026-0024", "S. Lindqvist · Zurich", "mazzucchelli-tortoise", "blue-cut-ar");
        SeedReserved(33, "MVL-2026-0033", "C. Moreau · Geneva", "smoked-horn", "photochromic-uv");
    }

    private void SeedReserved(int serial, string lockId, string clientMask, string matId, string lensId)
    {
        _slots[serial] = new NumberedEditionSlot(
            SerialNumber: serial,
            SerialCode: AtelierBespokeEngine.FormatSerialCode(serial),
            Status: "reserved",
            LockId: lockId,
            ClientMask: clientMask,
            FrameMaterialId: matId,
            LensOpticId: lensId,
            ReservedAtUtc: new DateTimeOffset(2026, 11, 20, 10, 0, 0, TimeSpan.Zero),
            Currency: "EUR",
            GrandTotalUsd: 875m);
    }

    public IReadOnlyList<NumberedEditionSlot> ListSlots()
    {
        lock (_gate)
        {
            return _slots.Values.OrderBy(s => s.SerialNumber).ToList();
        }
    }

    public EditionReserveOutcome TryReserve(ReserveEditionCommand command)
    {
        if (command.SerialNumber < 1 || command.SerialNumber > 50)
        {
            return new EditionReserveOutcome(
                EditionReserveStatus.ValidationFailed,
                "SerialNumber must be between 1 and 50.",
                null,
                null);
        }

        var name = (command.ClientName ?? string.Empty).Trim();
        var email = (command.ClientEmail ?? string.Empty).Trim().ToLowerInvariant();
        var key = (command.IdempotencyKey ?? string.Empty).Trim();

        if (name.Length < 2)
        {
            return new EditionReserveOutcome(
                EditionReserveStatus.ValidationFailed,
                "ClientName must be at least 2 characters.",
                null,
                null);
        }
        if (!email.Contains('@') || email.Length < 5)
        {
            return new EditionReserveOutcome(
                EditionReserveStatus.ValidationFailed,
                "A valid ClientEmail is required.",
                null,
                null);
        }
        if (key.Length < 6)
        {
            return new EditionReserveOutcome(
                EditionReserveStatus.ValidationFailed,
                "Idempotency-Key must be at least 6 characters.",
                null,
                null);
        }

        var fingerprint = $"{command.SerialNumber}|{email}|{command.Config.FrameMaterialId}|{command.Config.LensOpticId}";

        lock (_gate)
        {
            if (_byIdempotencyKey.TryGetValue(key, out var existing))
            {
                if (!string.Equals(existing.Fingerprint, fingerprint, StringComparison.Ordinal))
                {
                    return new EditionReserveOutcome(
                        EditionReserveStatus.Conflict,
                        $"Idempotency-Key '{key}' was already bound to a different edition serial or payload.",
                        null,
                        null);
                }

                return existing.Outcome with
                {
                    Status = EditionReserveStatus.IdempotentReplay,
                    Message = $"Idempotent replay: {existing.Outcome.Slot!.SerialCode} remains locked under {existing.Outcome.CertificateId}."
                };
            }

            var current = _slots[command.SerialNumber];
            if (string.Equals(current.Status, "reserved", StringComparison.OrdinalIgnoreCase))
            {
                return new EditionReserveOutcome(
                    EditionReserveStatus.Conflict,
                    $"Serial {current.SerialCode} is already locked in the Milanese Vault ({current.LockId}).",
                    null,
                    current);
            }

            var bom = AtelierBespokeEngine.ComputeBomAndWeight(command.Config);
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{command.SerialNumber}|{key}")));
            var lockId = $"MVL-2026-{command.SerialNumber:00}{hash[..4]}";
            var certId = $"CERT-{current.SerialCode.Replace('/', '-')}-{hash[..4]}";
            var parts = name.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var masked = parts.Length > 1 ? $"{parts[0][0]}. {parts[^1]} · Private Client" : $"{name} · Private Client";

            var locked = new NumberedEditionSlot(
                SerialNumber: command.SerialNumber,
                SerialCode: current.SerialCode,
                Status: "reserved",
                LockId: lockId,
                ClientMask: masked,
                FrameMaterialId: command.Config.FrameMaterialId,
                LensOpticId: command.Config.LensOpticId,
                ReservedAtUtc: DateTimeOffset.UtcNow,
                Currency: command.Currency.Trim().ToUpperInvariant(),
                GrandTotalUsd: bom.TotalUsd);

            _slots[command.SerialNumber] = locked;
            var created = new EditionReserveOutcome(
                EditionReserveStatus.Created,
                $"Serial {locked.SerialCode} locked for {name} ({certId}).",
                certId,
                locked);
            _byIdempotencyKey[key] = (fingerprint, created);
            return created;
        }
    }
}
