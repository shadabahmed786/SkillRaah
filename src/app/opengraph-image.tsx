import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'SkillRaah — Your Path to Skills and Success';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const S_ROAD_PATH =
  'M27 10H16.5A6.75 6.75 0 0 0 16.5 23.5H30.5A7.25 7.25 0 0 1 30.5 38H11.5';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B1120',
          color: '#E2E8F0',
          padding: '64px 72px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <svg
            width="60"
            height="60"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={S_ROAD_PATH}
              stroke="#60A5FA"
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={S_ROAD_PATH}
              stroke="#0B1120"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeDasharray="3.2 4.2"
            />
            <circle cx="37.5" cy="10" r="4.5" fill="#2DD4BF" />
          </svg>
          <div style={{ fontSize: '42px', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex' }}>
            <span style={{ color: '#E2E8F0' }}>Skill</span>
            <span style={{ color: '#60A5FA' }}>Raah</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '920px' }}>
          <div style={{ fontSize: '64px', fontWeight: 800, lineHeight: 1.1 }}>
            Your Path to Skills and{' '}
            <span style={{ color: '#60A5FA' }}>Success.</span>
          </div>
          <div style={{ fontSize: '26px', color: '#94A3B8', lineHeight: 1.4 }}>
            Completely free learning and competency preparation platform — featuring
            NSCT Preparation across all 10 computing degree programmes.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #26334D',
            paddingTop: '24px',
            fontSize: '20px',
            color: '#94A3B8',
          }}
        >
          <span>10 Programmes • Part A MCQs • Part B Prompt Writing • Mock Exams</span>
          <span style={{ color: '#4ADE80', fontWeight: 700 }}>100% Free Forever</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
