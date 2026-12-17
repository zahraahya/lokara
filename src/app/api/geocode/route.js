
import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const location = (searchParams.get("q") || "").trim();

  if (location.length < 3 || location.length > 300) {
    return NextResponse.json(
      { error: "Alamat tidak valid." },
      { status: 400 }
    );
  }

  try {
    const query = `${location}, Indonesia`;

    const url = new URL(
      "https://nominatim.openstreetmap.org/search"
    );

    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "id");
    url.searchParams.set("q", query);

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "LOKARA-UMKM-Map/1.0",
        "Accept-Language": "id",
      },
      next: {
        revalidate: 86400,
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Layanan pencarian lokasi sedang tidak tersedia." },
        { status: 502 }
      );
    }

    const results = await response.json();
    const result = results?.[0];

    if (!result) {
      return NextResponse.json(
        { lat: null, lng: null },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        lat: Number(result.lat),
        lng: Number(result.lon),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (error) {
    console.error("Geocoding error:", error);

    return NextResponse.json(
      { error: "Alamat gagal diproses." },
      { status: 500 }
    );
  }
}
