export async function onRequestGet() {
  return new Response(JSON.stringify({ status: "healthy", gateway: "cloudflare-pages" }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*"
    }
  });
}