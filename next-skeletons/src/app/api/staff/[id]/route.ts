/**
 * NEXT.JS PREP: Staff [id] API Route Handler
 * Replaces: server/controllers/staffController.js (getStaffById, updateStaff, deleteStaff)
 */

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json({ message: `Staff GET ${id} — skeleton` });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json({ message: `Staff PUT ${id} — skeleton` });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json({ message: `Staff DELETE ${id} — skeleton` });
}
