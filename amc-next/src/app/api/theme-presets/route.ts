import { NextResponse } from 'next/server';

const BUILTIN_PRESETS = [
  { preset_id: 'light', name: 'Light', description: 'Warm, elegant light theme', is_builtin: true },
  { preset_id: 'dark', name: 'Dark', description: 'Sophisticated dark theme', is_builtin: true },
  { preset_id: 'midnight', name: 'Midnight', description: 'Deep blue-black theme', is_builtin: true },
  { preset_id: 'cyberpunk', name: 'Cyberpunk', description: 'Neon-infused dark theme', is_builtin: true },
];

export async function GET() {
  return NextResponse.json({ success: true, data: BUILTIN_PRESETS });
}
