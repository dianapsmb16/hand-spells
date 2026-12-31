const SPELLS = {
  frost: "Add frost and drifting snow around the person, with cool blue magical light.",
  stone: "Make the person look like a weathered stone statue, including their clothes.",
  watercolor: "Repaint the whole photo as a soft storybook watercolor.",
  bimbo: "Turn this into a female portrait. Try to accentuise the feminine features of the new portrait. Adjust bodily figure to fit excessive feminine features. Try to keep as many recognizeable facial features as possible across versions. Keep the background. Generate with wavy blonde locks, pink/white sorority style clothing, and pink makeup. Give the resulting image a distant, ditzy expression, with the mouth hanging open a bit. If in view, ensure the character has a C-G cup bust."
};
const RULES = "Keep the same face and pose.";
// Pages allowed to call this Worker. Add your hosted game's origin here.
const ORIGINS = ["http://localhost:8000","https://dianapsmb16.github.io","https://dianapsmb16.github.io/hand-spells"];

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!ORIGINS.includes(origin)) return new Response("Forbidden", { status: 403 });
    const headers = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Content-Type" };
    const reply = (body, status = 200) => Response.json(body, { status, headers });
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST") return reply({ error: "POST only" }, 405);

    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (!(await env.LIMITER.limit({ key: ip })).success) return reply({ error: "Too many casts. Wait a minute." }, 429);

    try {
      const input = await request.formData();
      const prompt = SPELLS[input.get("spell")];
      const photo = input.get("photo");
      if (!prompt || !photo || typeof photo === "string" || photo.size > 500000) return reply({ error: "Bad request" }, 400);

      const form = new FormData();
      form.append("prompt", prompt + RULES);
      form.append("input_image_0", photo, "photo.jpg");
      form.append("width", "640");
      form.append("height", "480");
      const packed = new Response(form);
      const out = await env.AI.run("@cf/black-forest-labs/flux-2-klein-4b", {
        multipart: { body: packed.body, contentType: packed.headers.get("content-type") }
      });
      return reply({ image: out.image });
    } catch (e) {
      console.log(e.message);
      return reply({ error: "The image service refused or is out of free casts for today." }, 502);
    }
  }
};
