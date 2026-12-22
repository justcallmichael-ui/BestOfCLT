// Logos are turned off. Pages opened before the change may still ask for them,
// so answer without touching the database and let the browser remember it.
export function GET() {
  return new Response(null, { status: 404, headers: { "cache-control": "public, max-age=86400" } });
}
