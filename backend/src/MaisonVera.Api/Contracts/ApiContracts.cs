using MaisonVera.Domain.Optical;

namespace MaisonVera.Api.Contracts;

public sealed record EyePrescriptionDto(
    double SphereD,
    double CylinderD,
    int? AxisDeg);

public sealed record ValidateRxHttpRequest(
    EyePrescriptionDto Od,
    EyePrescriptionDto Os,
    double PdMm,
    double LensDiameterMm = 51.0,
    double BridgeWidthMm = 20.0,
    bool BlueLightFilterEnabled = true);

public sealed record ValidateRxHttpResponse(
    bool Valid,
    OpticalRxAnalysis Analysis);

public sealed record AtelierQuoteHttpRequest(
    string Sku,
    string? OpticalCoatingId = "clear-ar",
    string? RefractiveIndexId = null,
    string? EngravingTierId = "none",
    string? EngravingText = null,
    int Quantity = 1,
    ValidateRxHttpRequest? Prescription = null);

public sealed record ReserveFittingHttpRequest(
    string BoutiqueId,
    DateTimeOffset SlotStartUtc,
    string ClientName,
    string ClientEmail,
    string? PreferredSku = "MV-EYE-01",
    string? Notes = null,
    string? IdempotencyKey = null);

public sealed record DecentrationGlareHttpRequest(
    string EnvironmentId,
    string CoatingId,
    EyePrescriptionDto Od,
    EyePrescriptionDto Os,
    double PdMm = 64.0,
    double AnalyzerAngleDeg = 90.0,
    string? FrameSku = "MV-EYE-01");

public sealed record DecentrationGlareHttpResponse(
    bool Valid,
    DecentrationGlareAnalysis Analysis);

public sealed record ReserveEditionHttpRequest(
    int SerialNumber,
    string ClientName,
    string ClientEmail,
    string Currency = "EUR",
    string FrameMaterialId = "japanese-titanium",
    string LensOpticId = "zeiss-polarized",
    string EngravingStyle = "micro-laser",
    string? MonogramText = "T.V.T",
    string RefractiveIndexId = "high-167",
    double LensWidthMm = 51.0,
    double BridgeMm = 20.0,
    double TempleLengthMm = 145.0,
    double PdMm = 64.0,
    double VertexDistanceMm = 12.0,
    double OdSphereD = -2.5,
    double OdCylD = -0.5,
    double OsSphereD = -2.25,
    double OsCylD = -0.25,
    string? IdempotencyKey = null);
