import { AtelierEditionReservationTwin } from './atelierBespokeEngine';
import type {
  ApiConnectionMode,
  EditionReserveRequest,
  EditionReserveResponse,
  NumberedEditionSlot,
} from '../types/atelierWorkbench';

/**
 * Wave 11 Zero-Error Full-Stack API Client (`LIVE API | DETERMINISTIC TWIN`).
 *
 * CRITICAL GUARANTEE:
 * - Never fires blind `fetch('http://localhost:...')` on GitHub Pages or static
 *   dist previews (0 ERR_CONNECTION_REFUSED, 0 CSP connect-src violations).
 * - Activates same-origin `/api/v1/*` requests strictly when explicitly signaled
 *   via `?api=live` query param or `VITE_MAISON_API_LIVE=true` behind Docker Nginx.
 * - Executes bit-exact TypeScript Deterministic Twin synchronously otherwise,
 *   verified cross-language against .NET 10 via `tests/golden_vectors.json`.
 */
export function detectApiConnectionMode(): ApiConnectionMode {
  if (typeof window === 'undefined') {
    return 'deterministic-twin';
  }
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('api') === 'live') {
      return 'live';
    }
    if (params.get('api') === 'twin') {
      return 'deterministic-twin';
    }
    const envLive =
      typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_MAISON_API_LIVE === 'true';
    if (envLive && !window.location.hostname.endsWith('github.io')) {
      return 'live';
    }
  } catch {
    // fallback safely
  }
  return 'deterministic-twin';
}

class MaisonVeraApiClient {
  private readonly twin = new AtelierEditionReservationTwin();
  private mode: ApiConnectionMode = detectApiConnectionMode();

  public getMode(): ApiConnectionMode {
    return this.mode;
  }

  public setMode(next: ApiConnectionMode): void {
    this.mode = next;
  }

  public async fetchEditionLedger(): Promise<{
    slots: NumberedEditionSlot[];
    apiMode: ApiConnectionMode;
  }> {
    if (this.mode === 'live') {
      try {
        const res = await fetch('/api/v1/editions', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          const data = (await res.json()) as { slots?: NumberedEditionSlot[] };
          if (Array.isArray(data.slots) && data.slots.length > 0) {
            return { slots: data.slots, apiMode: 'live' };
          }
        }
      } catch {
        this.mode = 'deterministic-twin';
      }
    }
    return { slots: this.twin.listSlots(), apiMode: 'deterministic-twin' };
  }

  public async reserveEdition(req: EditionReserveRequest): Promise<EditionReserveResponse> {
    if (this.mode === 'live') {
      try {
        const res = await fetch('/api/v1/editions/reserve', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': req.idempotencyKey,
          },
          body: JSON.stringify({
            serialNumber: req.serialNumber,
            clientName: req.clientName,
            clientEmail: req.clientEmail,
            currency: req.currency,
            frameMaterialId: req.config.frameMaterialId,
            lensOpticId: req.config.lensOpticId,
            engravingStyle: req.config.engravingStyle,
            monogramText: req.config.monogramText,
            refractiveIndexId: req.config.refractiveIndexId,
            lensWidthMm: req.config.lensWidthMm,
            bridgeMm: req.config.bridgeMm,
            templeLengthMm: req.config.templeLengthMm,
            pdMm: req.config.pdMm,
            vertexDistanceMm: req.config.vertexDistanceMm,
            odSphereD: req.config.odSphereD,
            odCylD: req.config.odCylD,
            osSphereD: req.config.osSphereD,
            osCylD: req.config.osCylD,
          }),
        });

        const payload = (await res.json()) as {
          detail?: string;
          message?: string;
          certificateId?: string;
          slot?: NumberedEditionSlot;
        };

        if (res.status === 201) {
          return {
            httpStatus: 201,
            status: 'CREATED',
            message: payload.message ?? 'Edition reserved via Live .NET 10 API.',
            certificateId: payload.certificateId,
            slot: payload.slot,
            apiMode: 'live',
          };
        }
        if (res.status === 200) {
          return {
            httpStatus: 200,
            status: 'IDEMPOTENT_REPLAY',
            message: payload.message ?? 'Idempotent replay via Live .NET 10 API.',
            certificateId: payload.certificateId,
            slot: payload.slot,
            apiMode: 'live',
          };
        }
        if (res.status === 409) {
          return {
            httpStatus: 409,
            status: 'CONFLICT_409',
            message: payload.detail ?? payload.message ?? 'HTTP 409 Conflict: Edition already locked.',
            slot: payload.slot,
            apiMode: 'live',
          };
        }
        return {
          httpStatus: 400,
          status: 'VALIDATION_ERROR',
          message: payload.detail ?? payload.message ?? 'Validation error.',
          apiMode: 'live',
        };
      } catch {
        this.mode = 'deterministic-twin';
      }
    }

    return this.twin.tryReserve(req);
  }
}

export const atelierApiClient = new MaisonVeraApiClient();
