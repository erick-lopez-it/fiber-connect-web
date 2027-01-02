import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();

  return NextResponse.json(
    {
      status: "ok",
      service: "fiber-connect-web",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}
