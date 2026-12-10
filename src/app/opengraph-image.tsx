import { ImageResponse } from 'next/og';

export const alt = 'KOPI KOMBAT: SG Arcade — 3D 1v1 Singlish Online Fighter';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px',
          background:
            'radial-gradient(circle at top right, #312e81 0%, #09061a 55%, #050311 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
          border: '6px solid #22d3ee',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(6, 182, 212, 0.18)',
              border: '2px solid #22d3ee',
              color: '#67e8f9',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            3D 1v1 ONLINE • THREE.JS WEBGPU + SUPABASE REALTIME
          </div>
          <div
            style={{
              display: 'flex',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(244, 63, 94, 0.2)',
              border: '2px solid #fb7185',
              color: '#fda4af',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            BUILDER DAY SINGAPORE
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              fontSize: '96px',
              fontWeight: 900,
              letterSpacing: '0.04em',
              color: '#fbbf24',
              lineHeight: 1.0,
            }}
          >
            KOPI KOMBAT
          </div>
          <div style={{ fontSize: '34px', color: '#e2e8f0', maxWidth: '940px' }}>
            Street-Fighter-style 3D arcade combat in a Neon Hawker Sky-Arena — with 24+ live Singlish roasts & spoken punchlines!
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '16px' }}>
            {['UNCLE KOPI', 'AH BENG BLITZ', 'MAKCIK THUNDER'].map((name) => (
              <div
                key={name}
                style={{
                  display: 'flex',
                  padding: '12px 22px',
                  borderRadius: '14px',
                  background: '#0f172a',
                  border: '2px solid #f59e0b',
                  color: '#fde68a',
                  fontSize: '22px',
                  fontWeight: 800,
                }}
              >
                {name}
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              padding: '14px 24px',
              borderRadius: '16px',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '24px',
              fontWeight: 900,
              border: '3px solid #fbbf24',
            }}
          >
            “Confirm plus chop you kena KO!”
          </div>
        </div>
      </div>
    ),
    size,
  );
}
