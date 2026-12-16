import { NextRequest, NextResponse } from "next/server";
import { getMemberFromRequest } from "@/lib/member-auth";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
 const user = await getMemberFromRequest(request);
 if (!user) return NextResponse.json({ message: "Vui lòng đăng nhập." }, { status: 401 });
 return NextResponse.json({ huangguoEnabled: user.experimentalHuangguoEnabled === true, adultConfirmed: user.experimentalHuangguoAdultConfirmed === true }, { headers: { "Cache-Control": "private, no-store" } });
}
export async function PATCH(request: NextRequest) {
 const user = await getMemberFromRequest(request);
 if (!user) return NextResponse.json({ message: "Vui lòng đăng nhập." }, { status: 401 });
 const body = await request.json().catch(() => ({}));
 if (typeof body.enabled !== "boolean") return NextResponse.json({ message: "Thiết lập không hợp lệ." }, { status: 400 });
 if (body.enabled && body.adultConfirmed !== true && user.experimentalHuangguoAdultConfirmed !== true) return NextResponse.json({ message: "Bạn cần xác nhận đã đủ 18 tuổi." }, { status: 400 });
 const updated = await prisma.user.update({ where: { id: user.id }, data: { experimentalHuangguoEnabled: body.enabled, ...(body.enabled ? { experimentalHuangguoAdultConfirmed: true } : {}) } });
 return NextResponse.json({ huangguoEnabled: updated.experimentalHuangguoEnabled, adultConfirmed: updated.experimentalHuangguoAdultConfirmed }, { headers: { "Cache-Control": "private, no-store" } });
}
