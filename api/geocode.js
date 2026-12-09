module.exports = async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const query = typeof request.query.q === "string" ? request.query.q.trim() : "";
  if (!query || query.length > 200) {
    return response.status(400).json({ error: "A search query of 1 to 200 characters is required." });
  }

  response.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("addressdetails", "1");

  try {
    const upstream = await fetch(url, {
      headers: {
        "User-Agent": "MapapiDistance/1.0 (OpenStreetMap distance calculator)",
        "Accept-Language": "ko,en",
      },
    });

    if (!upstream.ok) {
      console.error("Nominatim returned an unsuccessful response", upstream.status);
      return response.status(503).json({ error: "Place search is temporarily unavailable." });
    }

    const places = await upstream.json();
    return response.status(200).json(places);
  } catch (error) {
    console.error("Nominatim geocoding request failed", error);
    return response.status(503).json({ error: "Place search is temporarily unavailable." });
  }
};
