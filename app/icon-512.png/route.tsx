import { ImageResponse } from 'next/og';
export const runtime = 'edge';
export async function GET() {
  return new ImageResponse(
    (<div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2451DC', color: 'white', fontSize: 512/2, fontWeight: 800, fontFamily: 'sans-serif' }}>M</div>),
    { width: 512, height: 512 },
  );
}
