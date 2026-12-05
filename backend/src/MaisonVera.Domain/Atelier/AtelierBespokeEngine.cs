using System.Text.RegularExpressions;
using MaisonVera.Domain.Optical;

namespace MaisonVera.Domain.Atelier;

public sealed record BespokeMaterialDef(
    string Id,
    string Code,
    string Label,
    double ChassisMassG,
    double HardwareMassG,
    double NosepadMassG,
    decimal BasePriceUsd);

public sealed record BespokeLensOpticDef(
    string Id,
    string Code,
    string Label,
    decimal SurchargeUsd,
    double BaseVltPct,
    double BaseGlareCutPct,
    double SurfaceReflectancePct);

public sealed record BespokeConfigInput(
    string FrameMaterialId,
    string LensOpticId,
    string EngravingStyle,
    string MonogramText,
    double LensWidthMm,
    double BridgeMm,
    double TempleLengthMm,
    double PdMm,
    double VertexDistanceMm,
    double OdSphereD,
    double OdCylD,
    double OsSphereD,
    double OsCylD,
    string RefractiveIndexId);

public sealed record AnthropometricRxMetrics(
    double FramePdMm,
    double DecentrationPerEyeMm,
    double EffectiveSemiDiameterMm,
    double OdVertexCompensatedD,
    double OsVertexCompensatedD,
    double CenterThicknessMm,
    double EdgeThicknessMm,
    double PairLensWeightG,
    double PrenticePrismDelta,
    bool WithinAnsiZ80,
    bool Fits4mmRim);

public sealed record BespokeBomMetrics(
    double FrameChassisMassG,
    double HardwareMassG,
    double LensPairMassG,
    double TotalMassGrams,
    decimal TotalUsd,
    decimal TotalEur,
    decimal TotalGbp,
    decimal TotalVnd,
    string BlueprintCode,
    string SanitizedMonogram);

public sealed record SpectralWavelengthSample(
    int WavelengthNm,
    double BaselineArPct,
    double TransmittancePct);

public sealed record LensSpectrumMetrics(
    string LensOpticId,
    double UvIndex,
    double AnalyzerAngleDeg,
    double BrewsterAngleDeg,
    double MalusCosSquared,
    double VltPercent,
    double GlareAttenuationPercent,
    double Uv400BlockPercent,
    double HevBlueCutPercent,
    string FilterCategory,
    IReadOnlyList<SpectralWavelengthSample> Samples);

public sealed record NumberedEditionSlot(
    int SerialNumber,
    string SerialCode,
    string Status,
    string? LockId,
    string? ClientMask,
    string? FrameMaterialId,
    string? LensOpticId,
    DateTimeOffset? ReservedAtUtc,
    string? Currency,
    decimal? GrandTotalUsd);

public sealed record ReserveEditionCommand(
    int SerialNumber,
    string ClientName,
    string ClientEmail,
    string Currency,
    string IdempotencyKey,
    BespokeConfigInput Config);

public enum EditionReserveStatus
{
    Created,
    IdempotentReplay,
    Conflict,
    ValidationFailed
}

public sealed record EditionReserveOutcome(
    EditionReserveStatus Status,
    string Message,
    string? CertificateId,
    NumberedEditionSlot? Slot);

public interface IEditionReservationStore
{
    IReadOnlyList<NumberedEditionSlot> ListSlots();
    EditionReserveOutcome TryReserve(ReserveEditionCommand command);
}

public static partial class AtelierBespokeEngine
{
    public const decimal UsdToEurRate = 0.92m;
    public const decimal UsdToGbpRate = 0.79m;
    public const decimal UsdToVndRate = 25400m;

    public static readonly IReadOnlyList<BespokeMaterialDef> Materials =
    [
        new("japanese-titanium", "TI-G5-SABAE", "Japanese Beta-Titanium", 11.2, 3.8, 1.2, 580m),
        new("mazzucchelli-tortoise", "AC-MAZZ-1849", "Mazzucchelli Tortoiseshell", 16.4, 4.6, 1.0, 620m),
        new("smoked-horn", "HRN-MIL-NAT", "Smoked Water Buffalo Horn", 14.8, 4.2, 1.0, 840m),
        new("champagne-gold", "AU-18K-PVD", "Brushed Champagne Gold", 12.6, 4.0, 1.2, 720m)
    ];

    public static readonly IReadOnlyList<BespokeLensOpticDef> LensOptics =
    [
        new("zeiss-polarized", "ZS-POL-AMB", "Zeiss Polarized Amber Drive", 110m, 24.0, 99.4, 0.4),
        new("photochromic-uv", "ZS-PHOT-UV11", "Photochromic UV Adaptive", 135m, 52.0, 68.0, 0.5),
        new("blue-cut-ar", "ZS-DV-HEV420", "Blue-Cut DuraVision AR", 80m, 89.4, 38.0, 0.35),
        new("gradient-amber", "MIL-GRAD-SUN", "Gradient Amber Milano", 95m, 31.5, 86.5, 0.45)
    ];

    public static decimal ConvertFromUsd(decimal amountUsd, string currency)
    {
        return currency.Trim().ToUpperInvariant() switch
        {
            "VND" => Math.Round(amountUsd * UsdToVndRate, 0, MidpointRounding.AwayFromZero),
            "EUR" => Math.Round(amountUsd * UsdToEurRate, 2, MidpointRounding.AwayFromZero),
            "GBP" => Math.Round(amountUsd * UsdToGbpRate, 2, MidpointRounding.AwayFromZero),
            _ => Math.Round(amountUsd, 2, MidpointRounding.AwayFromZero)
        };
    }

    public static string FormatSerialCode(int serialNumber) =>
        $"MV-MIL-{Math.Clamp(serialNumber, 1, 50):00}/50";

    public static double ComputeVertexCompensatedPower(double rawPowerD, double vertexDistanceMm)
    {
        var safePower = Math.Clamp(rawPowerD, -12.0, 8.0);
        if (Math.Abs(safePower) < 1e-6) return 0.0;
        var dMeters = (Math.Clamp(vertexDistanceMm, 8.0, 20.0) - 12.0) / 1000.0;
        var denom = 1.0 - dMeters * safePower;
        if (Math.Abs(denom) < 0.25) return RoundHalfAway(safePower, 2);
        return RoundHalfAway(safePower / denom, 2);
    }

    public static AnthropometricRxMetrics ComputeAnthropometricRx(BespokeConfigInput cfg)
    {
        var lensWidthMm = Math.Clamp(cfg.LensWidthMm, 44.0, 60.0);
        var bridgeMm = Math.Clamp(cfg.BridgeMm, 16.0, 26.0);
        var pdMm = Math.Clamp(cfg.PdMm, 54.0, 74.0);
        var vertexDistanceMm = Math.Clamp(cfg.VertexDistanceMm, 10.0, 16.0);

        var framePdMm = RoundHalfAway(lensWidthMm + bridgeMm, 1);
        var decentrationPerEyeMm = RoundHalfAway(Math.Max(0.0, (framePdMm - pdMm) / 2.0), 2);
        var effectiveSemiDiameterMm = RoundHalfAway(Math.Clamp(lensWidthMm / 2.0 + decentrationPerEyeMm * 0.45, 22.0, 33.0), 2);

        var odM2 = cfg.OdSphereD + cfg.OdCylD;
        var odRawDominant = RoundHalfAway(Math.Abs(odM2) >= Math.Abs(cfg.OdSphereD) ? odM2 : cfg.OdSphereD, 2);
        var osM2 = cfg.OsSphereD + cfg.OsCylD;
        var osRawDominant = RoundHalfAway(Math.Abs(osM2) >= Math.Abs(cfg.OsSphereD) ? osM2 : cfg.OsSphereD, 2);

        var odComp = ComputeVertexCompensatedPower(odRawDominant, vertexDistanceMm);
        var osComp = ComputeVertexCompensatedPower(osRawDominant, vertexDistanceMm);
        var peakAbsD = RoundHalfAway(Math.Max(Math.Abs(odComp), Math.Abs(osComp)), 2);

        var indexSpec = RefractiveIndexCatalog.FindByIdOrCode(cfg.RefractiveIndexId) ?? RefractiveIndexCatalog.All[2];

        static (double CenterMm, double EdgeMm, double WeightG) CalcSingle(
            double signedPower,
            RefractiveIndexSpec spec,
            double hMm)
        {
            var absP = Math.Abs(signedPower);
            var cMm = spec.MinCenterThicknessMm;
            var eMm = spec.MinCenterThicknessMm;
            if (absP >= 1e-6)
            {
                var rMm = 1000.0 * (spec.RefractiveIndex - 1.0) / absP;
                var hEff = Math.Min(hMm, rMm * 0.98);
                var sag = (rMm - Math.Sqrt(rMm * rMm - hEff * hEff)) * spec.AsphericFactor;
                if (signedPower < 0)
                {
                    cMm = RoundHalfAway(spec.MinCenterThicknessMm, 2);
                    eMm = RoundHalfAway(spec.MinCenterThicknessMm + sag, 2);
                }
                else
                {
                    eMm = RoundHalfAway(spec.MinEdgeThicknessMm, 2);
                    cMm = RoundHalfAway(spec.MinEdgeThicknessMm + sag, 2);
                }
            }

            var avgT = (cMm + eMm) / 2.0;
            var volCm3 = Math.PI * hMm * hMm * avgT / 1000.0;
            var wG = RoundHalfAway(volCm3 * spec.DensityGcm3, 1);
            return (cMm, eMm, wG);
        }

        var od = CalcSingle(odComp, indexSpec, effectiveSemiDiameterMm);
        var os = CalcSingle(osComp, indexSpec, effectiveSemiDiameterMm);

        var centerThicknessMm = Math.Max(od.CenterMm, os.CenterMm);
        var edgeThicknessMm = Math.Max(od.EdgeMm, os.EdgeMm);
        var pairLensWeightG = RoundHalfAway(od.WeightG + os.WeightG, 1);
        var fits4mmRim = edgeThicknessMm <= RefractiveIndexCatalog.TitaniumRimDepthMm + 0.05;
        var prenticePrismDelta = RoundHalfAway((decentrationPerEyeMm / 10.0) * peakAbsD, 2);
        var withinAnsiZ80 = prenticePrismDelta <= 0.67 + 1e-6;

        return new AnthropometricRxMetrics(
            FramePdMm: framePdMm,
            DecentrationPerEyeMm: decentrationPerEyeMm,
            EffectiveSemiDiameterMm: effectiveSemiDiameterMm,
            OdVertexCompensatedD: odComp,
            OsVertexCompensatedD: osComp,
            CenterThicknessMm: centerThicknessMm,
            EdgeThicknessMm: edgeThicknessMm,
            PairLensWeightG: pairLensWeightG,
            PrenticePrismDelta: prenticePrismDelta,
            WithinAnsiZ80: withinAnsiZ80,
            Fits4mmRim: fits4mmRim);
    }

    public static BespokeBomMetrics ComputeBomAndWeight(BespokeConfigInput cfg)
    {
        var mat = Materials.FirstOrDefault(m => m.Id.Equals(cfg.FrameMaterialId, StringComparison.OrdinalIgnoreCase)) ?? Materials[0];
        var lens = LensOptics.FirstOrDefault(l => l.Id.Equals(cfg.LensOpticId, StringComparison.OrdinalIgnoreCase)) ?? LensOptics[0];
        var indexSpec = RefractiveIndexCatalog.FindByIdOrCode(cfg.RefractiveIndexId) ?? RefractiveIndexCatalog.All[2];
        var rx = ComputeAnthropometricRx(cfg);

        var sizeScale =
            1.0 +
            (Math.Clamp(cfg.LensWidthMm, 44.0, 60.0) - 51.0) * 0.012 +
            (Math.Clamp(cfg.BridgeMm, 16.0, 26.0) - 20.0) * 0.008 +
            (Math.Clamp(cfg.TempleLengthMm, 134.0, 156.0) - 145.0) * 0.006;

        var frameChassisMassG = RoundHalfAway(mat.ChassisMassG * sizeScale, 1);
        var hardwareMassG = RoundHalfAway(mat.HardwareMassG + mat.NosepadMassG, 1);
        var lensPairMassG = rx.PairLensWeightG;
        var totalMassGrams = RoundHalfAway(frameChassisMassG + hardwareMassG + lensPairMassG, 1);

        var engravingUsd = cfg.EngravingStyle.Trim().ToLowerInvariant() switch
        {
            "gold-18k-inlay" => 95m,
            "micro-laser" => 45m,
            _ => 0m
        };
        var sanitizedMonogram = engravingUsd == 0m ? string.Empty : SanitizeMonogram(cfg.MonogramText);

        var totalUsd = mat.BasePriceUsd + lens.SurchargeUsd + indexSpec.SurchargeUsd + engravingUsd;
        var blueprintCode = $"{(int)Math.Round(cfg.LensWidthMm)}-{(int)Math.Round(cfg.BridgeMm)}-{(int)Math.Round(cfg.TempleLengthMm)}";

        return new BespokeBomMetrics(
            FrameChassisMassG: frameChassisMassG,
            HardwareMassG: hardwareMassG,
            LensPairMassG: lensPairMassG,
            TotalMassGrams: totalMassGrams,
            TotalUsd: totalUsd,
            TotalEur: ConvertFromUsd(totalUsd, "EUR"),
            TotalGbp: ConvertFromUsd(totalUsd, "GBP"),
            TotalVnd: ConvertFromUsd(totalUsd, "VND"),
            BlueprintCode: blueprintCode,
            SanitizedMonogram: sanitizedMonogram);
    }

    public static LensSpectrumMetrics ComputeLensSpectrum(
        string lensOpticId,
        double rawUvIndex,
        double rawAnalyzerAngleDeg,
        string glareEnvId = "mediterranean-ocean")
    {
        var uvIndex = RoundHalfAway(Math.Clamp(rawUvIndex, 0.0, 11.0), 1);
        var analyzerAngleDeg = RoundHalfAway(Math.Clamp(rawAnalyzerAngleDeg, 0.0, 90.0), 1);

        var (n2, arAtten, polPeak, polParallel) = glareEnvId.Trim().ToLowerInvariant() switch
        {
            "rain-night-highway" => (1.360, 64.2, 96.2, 38.0),
            "alpine-snow" => (1.310, 44.0, 98.9, 45.0),
            _ => (1.333, 48.5, 99.4, 42.0)
        };
        var brewsterDeg = DecentrationGlareCalculator.ComputeBrewsterAngleDeg(n2);
        var thetaRad = analyzerAngleDeg * Math.PI / 180.0;
        var cosTheta = Math.Cos(thetaRad);
        var malusCosSq = RoundHalfAway(cosTheta * cosTheta, 3);
        var uvActivation = Math.Pow(uvIndex / 11.0, 0.82);

        double EvalWl(int wl, string mode)
        {
            if (wl <= 390) return 0.1;
            if (wl == 400) return mode == "blue-cut-ar" ? 0.2 : 0.4;
            var uvRamp = 1.0 / (1.0 + Math.Exp(-(wl - 408.0) / 4.2));
            var baseAr = 98.4 * uvRamp;
            if (mode == "baseline-ar") return RoundHalfAway(Math.Clamp(baseAr, 0.2, 98.8), 1);
            if (mode == "blue-cut-ar")
            {
                var hev = 58.0 * Math.Exp(-Math.Pow((wl - 432.0) / 19.5, 2.0));
                var violet = 34.0 * Math.Exp(-Math.Pow((wl - 410.0) / 10.5, 2.0));
                return RoundHalfAway(Math.Clamp(baseAr - hev - violet, 0.2, 97.8), 1);
            }
            if (mode == "zeiss-polarized")
            {
                var warm = 29.0 * (1.0 / (1.0 + Math.Exp(-(wl - 540.0) / 26.0)));
                var boost = 6.5 * Math.Exp(-Math.Pow((wl - 605.0) / 44.0, 2.0));
                return RoundHalfAway(Math.Clamp((warm + boost + 3.0) * uvRamp, 0.1, 40.0), 1);
            }
            if (mode == "gradient-amber")
            {
                var warmCurve = 38.0 * (1.0 / (1.0 + Math.Exp(-(wl - 525.0) / 30.0)));
                return RoundHalfAway(Math.Clamp((warmCurve + 5.5) * uvRamp, 0.1, 48.0), 1);
            }
            var neutralScale = 0.93 + (0.14 - 0.93) * uvActivation;
            var blueDip = (12.0 + 26.0 * uvActivation) * Math.Exp(-Math.Pow((wl - 438.0) / 28.0, 2.0));
            return RoundHalfAway(Math.Clamp(baseAr * neutralScale - blueDip * 0.25, 0.1, 93.0), 1);
        }

        var normId = lensOpticId.Trim().ToLowerInvariant();
        var samples = new List<SpectralWavelengthSample>(41);
        for (var wl = 380; wl <= 780; wl += 10)
        {
            samples.Add(new SpectralWavelengthSample(wl, EvalWl(wl, "baseline-ar"), EvalWl(wl, normId)));
        }

        var uvBlock = RoundHalfAway(100.0 - samples.Where(s => s.WavelengthNm <= 400).Average(s => s.TransmittancePct), 1);
        var hevCut = RoundHalfAway(100.0 - samples.Where(s => s.WavelengthNm is >= 410 and <= 450).Average(s => s.TransmittancePct), 1);

        double vlt;
        double glareCut;
        string cat;
        if (normId == "zeiss-polarized")
        {
            var rMin = 1.0 - polPeak / 100.0;
            var rMax = 1.0 - polParallel / 100.0;
            var residual = rMin + (rMax - rMin) * malusCosSq;
            glareCut = RoundHalfAway((1.0 - residual) * 100.0, 1);
            vlt = 24.0;
            cat = "CAT 2";
        }
        else if (normId == "photochromic-uv")
        {
            vlt = RoundHalfAway(91.5 + (13.5 - 91.5) * uvActivation, 1);
            glareCut = RoundHalfAway(22.0 + (94.5 - 22.0) * uvActivation, 1);
            cat = uvIndex <= 1.5 ? "CAT 0" : uvIndex <= 4.5 ? "CAT 1" : uvIndex <= 7.5 ? "CAT 2" : "CAT 3";
        }
        else if (normId == "blue-cut-ar")
        {
            vlt = 89.4;
            glareCut = RoundHalfAway(arAtten * 0.82, 1);
            cat = "CAT 0";
        }
        else
        {
            vlt = 31.5;
            glareCut = RoundHalfAway(82.0 + 6.5 * (1.0 - malusCosSq), 1);
            cat = "CAT 2";
        }

        return new LensSpectrumMetrics(
            LensOpticId: normId,
            UvIndex: uvIndex,
            AnalyzerAngleDeg: analyzerAngleDeg,
            BrewsterAngleDeg: brewsterDeg,
            MalusCosSquared: malusCosSq,
            VltPercent: vlt,
            GlareAttenuationPercent: glareCut,
            Uv400BlockPercent: uvBlock,
            HevBlueCutPercent: hevCut,
            FilterCategory: cat,
            Samples: samples);
    }

    [GeneratedRegex("[^A-Z0-9.\\- ]", RegexOptions.Compiled)]
    private static partial Regex InvalidMonogramRegex();

    public static string SanitizeMonogram(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var clean = InvalidMonogramRegex().Replace(raw.ToUpperInvariant(), string.Empty).Trim();
        return clean.Length <= 12 ? clean : clean[..12];
    }

    private static double RoundHalfAway(double val, int decimals)
    {
        var factor = Math.Pow(10.0, decimals);
        var sign = val < 0 ? -1.0 : 1.0;
        return sign * Math.Floor(Math.Abs(val) * factor + 0.5 + 1e-12) / factor;
    }
}
