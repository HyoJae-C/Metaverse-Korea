// The escape room e2e tests play "with no server (the game's own keeper)".
// That holds by itself only where Supabase can't be reached; in CI it can, so
// the game would sign in and play on the live project: its realtime messages
// and its escape tables. Cut the page off from Supabase (HTTP and the
// realtime socket) so CI plays exactly what the test describes.
export async function noServer(page) {
  await page.route(/\.supabase\.co\//, (route) => route.abort('internetdisconnected'));
  await page.routeWebSocket(/\.supabase\.co\//, (ws) => ws.close());
}
