using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MaisonVera.Domain.Atelier;
using Microsoft.AspNetCore.Mvc.Testing;

namespace MaisonVera.Api.Tests;

public sealed class GoldenVectorsParityTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;
    private readonly JsonDocument _vectors;

    public GoldenVectorsParityTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
        var goldenPath = FindGoldenVectorsPath();
        _vectors = JsonDocument.Parse(File.ReadAllText(goldenPath));
    }

    private static string FindGoldenVectorsPath()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var candidate = Path.Combine(dir.FullName, "tests", "golden_vectors.json");
            if (File.Exists(candidate))
            {
                return candidate;
            }
            dir = dir.Parent;
        }
        throw new FileNotFoundException("Could not locate shared tests/golden_vectors.json.");
    }

    [Fact]
    public void MultiCurrencyConversions_MatchGoldenVectorsExactly()
    {
        var arr = _vectors.RootElement.GetProperty("currencyVectors");
        Assert.True(arr.GetArrayLength() >= 6);

        foreach (var vec in arr.EnumerateArray())
        {
            var amountUsd = vec.GetProperty("amountUsd").GetDecimal();
            var currency = vec.GetProperty("currency").GetString()!;
            var expected = vec.GetProperty("expectedAmount").GetDecimal();

            var actual = AtelierBespokeEngine.ConvertFromUsd(amountUsd, currency);
            Assert.Equal(expected, actual);
        }
    }

    [Fact]
    public void AnthropometricRxVertexBomAndMass_MatchGoldenVectorsExactly()
    {
        var arr = _vectors.RootElement.GetProperty("anthropometricRxVectors");
        Assert.True(arr.GetArrayLength() >= 4);

        foreach (var vec in arr.EnumerateArray())
        {
            var inp = vec.GetProperty("input");
            var exp = vec.GetProperty("expected");

            var cfg = new BespokeConfigInput(
                FrameMaterialId: inp.GetProperty("frameMaterialId").GetString()!,
                LensOpticId: inp.GetProperty("lensOpticId").GetString()!,
                EngravingStyle: inp.GetProperty("engravingStyle").GetString()!,
                MonogramText: inp.GetProperty("monogramText").GetString()!,
                LensWidthMm: inp.GetProperty("lensWidthMm").GetDouble(),
                BridgeMm: inp.GetProperty("bridgeMm").GetDouble(),
                TempleLengthMm: inp.GetProperty("templeLengthMm").GetDouble(),
                PdMm: inp.GetProperty("pdMm").GetDouble(),
                VertexDistanceMm: inp.GetProperty("vertexDistanceMm").GetDouble(),
                OdSphereD: inp.GetProperty("odSphereD").GetDouble(),
                OdCylD: inp.GetProperty("odCylD").GetDouble(),
                OsSphereD: inp.GetProperty("osSphereD").GetDouble(),
                OsCylD: inp.GetProperty("osCylD").GetDouble(),
                RefractiveIndexId: inp.GetProperty("refractiveIndexId").GetString()!);

            var rx = AtelierBespokeEngine.ComputeAnthropometricRx(cfg);
            var bom = AtelierBespokeEngine.ComputeBomAndWeight(cfg);

            Assert.Equal(exp.GetProperty("framePdMm").GetDouble(), rx.FramePdMm);
            Assert.Equal(exp.GetProperty("decentrationPerEyeMm").GetDouble(), rx.DecentrationPerEyeMm);
            Assert.Equal(exp.GetProperty("effectiveSemiDiameterMm").GetDouble(), rx.EffectiveSemiDiameterMm);
            Assert.Equal(exp.GetProperty("odVertexCompensatedD").GetDouble(), rx.OdVertexCompensatedD);
            Assert.Equal(exp.GetProperty("osVertexCompensatedD").GetDouble(), rx.OsVertexCompensatedD);
            Assert.Equal(exp.GetProperty("centerThicknessMm").GetDouble(), rx.CenterThicknessMm);
            Assert.Equal(exp.GetProperty("edgeThicknessMm").GetDouble(), rx.EdgeThicknessMm);
            Assert.Equal(exp.GetProperty("pairLensWeightG").GetDouble(), rx.PairLensWeightG);
            Assert.Equal(exp.GetProperty("prenticePrismDelta").GetDouble(), rx.PrenticePrismDelta);
            Assert.Equal(exp.GetProperty("withinAnsiZ80").GetBoolean(), rx.WithinAnsiZ80);
            Assert.Equal(exp.GetProperty("fits4mmRim").GetBoolean(), rx.Fits4mmRim);
            Assert.Equal(exp.GetProperty("totalUsd").GetDecimal(), bom.TotalUsd);
            Assert.Equal(exp.GetProperty("totalMassGrams").GetDouble(), bom.TotalMassGrams);
        }
    }

    [Fact]
    public void SpectralTransmittanceAndMalusGlare_MatchGoldenVectorsExactly()
    {
        var arr = _vectors.RootElement.GetProperty("spectralOpticsVectors");
        Assert.True(arr.GetArrayLength() >= 7);

        foreach (var vec in arr.EnumerateArray())
        {
            var actual = AtelierBespokeEngine.ComputeLensSpectrum(
                lensOpticId: vec.GetProperty("lensOpticId").GetString()!,
                rawUvIndex: vec.GetProperty("uvIndex").GetDouble(),
                rawAnalyzerAngleDeg: vec.GetProperty("analyzerAngleDeg").GetDouble(),
                glareEnvId: vec.GetProperty("glareEnvironmentId").GetString()!);

            Assert.Equal(vec.GetProperty("expectedVltPercent").GetDouble(), actual.VltPercent);
            Assert.Equal(vec.GetProperty("expectedGlareAttenuationPercent").GetDouble(), actual.GlareAttenuationPercent);
            Assert.Equal(vec.GetProperty("expectedMalusCosSquared").GetDouble(), actual.MalusCosSquared);
            Assert.Equal(vec.GetProperty("expectedBrewsterAngleDeg").GetDouble(), actual.BrewsterAngleDeg);
            Assert.Equal(vec.GetProperty("expectedFilterCategory").GetString(), actual.FilterCategory);
            Assert.Equal(vec.GetProperty("expectedSampleCount").GetInt32(), actual.Samples.Count);
            Assert.Equal(380, actual.Samples[0].WavelengthNm);
            Assert.Equal(780, actual.Samples[^1].WavelengthNm);
        }
    }

    [Fact]
    public async Task NumberedEditionReserveEndpoint_Enforces201Created_200Replay_409Conflict()
    {
        var proto = _vectors.RootElement.GetProperty("editionSerialLockProtocol");
        var preLockedSerial = proto.GetProperty("preLockedSerial").GetInt32();
        var openSerial = proto.GetProperty("openSerial").GetInt32();

        // 0. GET /api/v1/editions lists all 50 slots
        var listResp = await _client.GetAsync("/api/v1/editions");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);

        // 1. Pre-locked serial returns 409 Conflict immediately
        var preReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editions/reserve")
        {
            Content = JsonContent.Create(new
            {
                serialNumber = preLockedSerial,
                clientName = "Contending Buyer",
                clientEmail = "contend@milano.it",
                currency = "EUR"
            })
        };
        preReq.Headers.Add("Idempotency-Key", "xunit-prelocked-key-007");
        var preResp = await _client.SendAsync(preReq);
        Assert.Equal((HttpStatusCode)proto.GetProperty("expectedConflictHttpStatus").GetInt32(), preResp.StatusCode);

        // 2. Open serial creates cleanly with 201 Created
        var createKey = $"xunit-open-{openSerial}-{Guid.NewGuid():N}";
        var createReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editions/reserve")
        {
            Content = JsonContent.Create(new
            {
                serialNumber = openSerial,
                clientName = "Truong Van Tinh",
                clientEmail = "tinh@maisonvera.it",
                currency = "EUR",
                frameMaterialId = "japanese-titanium",
                lensOpticId = "zeiss-polarized"
            })
        };
        createReq.Headers.Add("Idempotency-Key", createKey);
        var createResp = await _client.SendAsync(createReq);
        Assert.Equal((HttpStatusCode)proto.GetProperty("expectedCreatedHttpStatus").GetInt32(), createResp.StatusCode);

        // 3. Same Idempotency-Key + payload returns 200 OK Replay
        var replayReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editions/reserve")
        {
            Content = JsonContent.Create(new
            {
                serialNumber = openSerial,
                clientName = "Truong Van Tinh",
                clientEmail = "tinh@maisonvera.it",
                currency = "EUR",
                frameMaterialId = "japanese-titanium",
                lensOpticId = "zeiss-polarized"
            })
        };
        replayReq.Headers.Add("Idempotency-Key", createKey);
        var replayResp = await _client.SendAsync(replayReq);
        Assert.Equal((HttpStatusCode)proto.GetProperty("expectedReplayHttpStatus").GetInt32(), replayResp.StatusCode);

        // 4. Contending buyer attempting same openSerial with new key returns 409 Conflict
        var contendReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editions/reserve")
        {
            Content = JsonContent.Create(new
            {
                serialNumber = openSerial,
                clientName = "Rival Collector",
                clientEmail = "rival@paris.fr",
                currency = "GBP",
                frameMaterialId = "smoked-horn",
                lensOpticId = "gradient-amber"
            })
        };
        contendReq.Headers.Add("Idempotency-Key", $"xunit-rival-{Guid.NewGuid():N}");
        var contendResp = await _client.SendAsync(contendReq);
        Assert.Equal((HttpStatusCode)proto.GetProperty("expectedConflictHttpStatus").GetInt32(), contendResp.StatusCode);
    }
}
