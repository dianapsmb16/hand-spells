const SPELLS = {
  frost: "Add frost and drifting snow around the person, with cool blue magical light.",
  stone: "Make the person look like a weathered stone statue, including their clothes.",
  watercolor: "Repaint the whole photo as a soft storybook watercolor.",
  bimbo: `Make this person into a photorealistic sorority girl. Elevate feminine features of the new girl portrait.
  
  Try to keep as many recognizeable facial features as possible across to the female photo.
  Keep the background. Give her wavy blonde locks, pink/white sorority style clothing (tank top & hot pants?), and pink makeup.
  
  Give her a ditzy expression, with the mouth hanging open a bit.
  Ensure the character has a C cup or bigger bust.`,
  mtf:`Make the person into a woman that they look like. Add a tiny bit of surprise to their expression. Add large breasts, and strain the shirt. Give them long hair. Remove any facial hair.`,
  ftm:`Make the person into a man that they look like. Add a tiny bit of surprise to their expression.`,
  tusks: `Add tusks to this person's mouth.`,
  goth:`Transform the person into a strikingly feminine, beautiful adult woman with an alluring gothic aesthetic. Give her beautifully styled black hair, soft feminine facial features, defined cheekbones, long lashes, dramatic smoky black eyeliner, dark lipstick and a delicate black choker. Add a flattering, figure-enhancing black outfit with elegant gothic details. Emphasize feminine curves, a defined waist and confident, sultry expression. Preserve recognizable facial identity while making the overall appearance unmistakably feminine.`,
  witch:`Transform the person into a gorgeous, unmistakably feminine adult witch. Give her soft feminine facial features, beautifully styled hair, elegant makeup, long lashes and subtly glossy lips. Dress her in a flattering, fitted witch outfit with a defined waist, feminine neckline and tasteful dark fantasy details. Add a distinctive pointed witch hat, with swirling violet and lavender magical light surrounding her hands and body. Create an alluring, mysterious expression and an enchanting fantasy atmosphere. Preserve recognizable facial identity.`,
  bunny:`Transform the person into a beautiful, distinctly feminine adult woman with a playful, flirty bunny-inspired aesthetic. Give her soft feminine facial features, voluminous styled hair, rosy cheeks, long curled lashes, delicate eyeliner and glossy pink lips. Add a headband with tall, fluffy white bunny ears. Dress her in a cute, flattering feminine black bunny suit with a fitted silhouette. Use a charming, confident expression and a playful pose. The finished look should be polished, attractive and unmistakably feminine, not an androgynous person wearing bunny accessories.`,
  catgirl:`Transform the person into an exceptionally pretty, unmistakably feminine adult catgirl. Give her delicate feminine facial features, a softly contoured jawline, full glossy lips, long lashes, expressive eyes and beautifully styled hair. Add fluffy cat ears, subtle drawn-on whiskers and a tiny painted cat nose. Use flattering feline-inspired eyeliner and soft blush. Dress her in a stylish, fitted catgirl-inspired outfit that accentuates a feminine waist and silhouette. Give her a playful, confident, slightly mischievous expression. Maintain photorealistic human features and recognizable identity.`,
  cowgirl:`Transform the person into a beautiful, unmistakably feminine adult cowgirl with an attractive, glamorous Western aesthetic. Give her soft feminine facial features, beautifully styled hair, flattering makeup, defined lashes and glossy lips. Add a stylish brown cowboy hat. Dress her in a flattering fitted Western outfit, such as a tied plaid shirt, denim shorts or fitted jeans, a feminine belt and cowboy boots. Emphasize a defined waist and naturally feminine silhouette. Replace the background with a sunlit desert ranch, warm golden-hour lighting and authentic Western scenery. Give her a confident, charming, slightly flirtatious expression. Preserve recognizable facial identity.`
};
const RULES = "Keep the same general pose.";
const GIRL_SPELLS = ["mtf", "bimbo", "goth", "witch", "bunny", "catgirl", "cowgirl"];
// Your rule goes between the quotes
const GIRLSPELLS = `
  Perform a complete feminine gender-presentation transformation.
  The final subject must be unmistakably an attractive adult woman,
  not an androgynous or masculine-looking person in feminine clothing.

  Transform facial presentation, hairstyle, makeup, body silhouette,
  proportions, and overall styling cohesively.
  Use naturally feminine facial contours, a softer jawline,
  feminine cheeks, flattering lips, and expressive eyes.
  Create an elegant feminine silhouette with a defined waist
  and naturally proportioned feminine curves.

  Prioritize feminine beauty and visual attractiveness.
  Preserve recognizable identity where possible, without
  allowing the original masculine presentation to dominate.
`;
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
      const extra = GIRL_SPELLS.includes(input.get("spell")) ? " " + GIRLSPELLS : "";
      form.append("prompt", prompt + extra + RULES);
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
