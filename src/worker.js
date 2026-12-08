// Leitet http:// und www.* auf https://deiterding-solutions.de um, alles andere sind die statischen Dateien.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isWww = url.hostname === "www.deiterding-solutions.de";
    const isHttp = url.protocol === "http:" && url.hostname.endsWith("deiterding-solutions.de");
    if (isWww || isHttp) {
      url.hostname = "deiterding-solutions.de";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
