export const c = {
  bg: '#FAF6EF',
  surface: '#FFFFFF',
  ink: '#1E2A26',
  sub: '#5F6B66',
  faint: '#8C958F',
  line: '#E6DFD3',
  primary: '#1F5C4A',
  primarySoft: '#E3EFE9',
  accent: '#D9654C',
  accentSoft: '#FBE6E0',
  sun: '#F2C14E',
  sunSoft: '#FCF1D2',
  sky: '#DCE9F5',
  lilac: '#E9E3F5',
  danger: '#B93A2B',
  dangerSoft: '#FBE4E1',
  night: '#14201C',
  nightSoft: '#22332D',
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const avatarTints = ['#CFE3D9', '#F6D9CF', '#FBE7B4', '#D5E3F3', '#E2D9F1', '#F3D6E2'];
export function tintFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return avatarTints[h % avatarTints.length];
}
