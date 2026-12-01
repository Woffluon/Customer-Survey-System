import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

const WHITE_SYMBOL_PATH =
  'M19.9 36.55 H120.89 L114.49 60.45 H45.8 V110.55 H101.06 L94.66 134.45 H45.8 V195.55 H101.17 L143.77 36.55 H186.93 L235.94 219.45 H210.07 L198.02 174.45 H132.68 L120.63 219.45 H19.9 Z M163.63 58.95 L139.09 150.55 H191.61 L167.07 58.95 Z';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const title = searchParams.get('title') || 'Müşteri Anket ve Keşif Sistemi';

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            backgroundColor: '#0A0A0A',
            color: '#F4F4F0',
            padding: '64px 80px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Top architectural bar: Mimari EA mark + Vermilion badge */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 256 256"
                width="36"
                height="36"
              >
                <path fill="#F4F4F0" fillRule="evenodd" d={WHITE_SYMBOL_PATH} />
              </svg>
              <span
                style={{
                  fontSize: '20px',
                  fontWeight: 500,
                  letterSpacing: '-0.01em',
                  color: '#F4F4F0',
                }}
              >
                Efe Arabacı
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: '#131312',
                padding: '8px 16px',
                borderRadius: '2px',
                border: '1px solid rgba(240, 240, 240, 0.16)',
              }}
            >
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '2px',
                  backgroundColor: '#C73B1C',
                }}
              />
              <span
                style={{
                  fontSize: '15px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#9A9A92',
                  fontWeight: 500,
                }}
              >
                DİJİTAL WEB STÜDYOSU
              </span>
            </div>
          </div>

          {/* Center headline */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div
              style={{
                width: '48px',
                height: '3px',
                backgroundColor: '#C73B1C',
              }}
            />
            <h1
              style={{
                fontSize: '54px',
                fontWeight: 500,
                lineHeight: 1.12,
                letterSpacing: '-0.025em',
                color: '#F4F4F0',
                margin: 0,
              }}
            >
              {title}
            </h1>
            <p
              style={{
                fontSize: '22px',
                color: '#9A9A92',
                margin: 0,
                lineHeight: 1.45,
              }}
            >
              Müşteri başlangıç keşif ve proje teslimat geri bildirim formu
            </p>
          </div>

          {/* Bottom rule */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid rgba(240, 240, 240, 0.16)',
              paddingTop: '28px',
              color: '#9A9A92',
              fontSize: '18px',
            }}
          >
            <span>anket.efearabacı.com</span>
            <span>Client Discovery &amp; Delivery</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (e: unknown) {
    const errorMsg = e instanceof Error ? e.message : 'Unknown error';
    return new Response(`Failed to generate OG image: ${errorMsg}`, { status: 500 });
  }
}
