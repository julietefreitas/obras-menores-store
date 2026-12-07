import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const imageFile = formData.get("image") as File;
    const style = (formData.get("style") as string) || "renaissance";
    const mode = (formData.get("mode") as string) || "pet"; // "pet" or "owner_pet"
    const petName = (formData.get("pet_name") as string) || "";
    const petGender = (formData.get("pet_gender") as string) || "macho";
    
    // For owner_pet mode, get additional images
    const ownerFile = formData.get("owner_image") as File | null;
    const extraFile = formData.get("extra_image") as File | null;

    if (!imageFile) {
      return new Response(
        JSON.stringify({ error: "Image is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    if (mode === "owner_pet" && !ownerFile) {
      return new Response(
        JSON.stringify({ error: "Owner image is required for owner_pet mode" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Convert in chunks to avoid the large temporary strings created by
    // concatenating one character at a time for high-resolution phone photos.
    async function fileToDataUrl(file: File): Promise<string> {
      const ab = await file.arrayBuffer();
      const u8 = new Uint8Array(ab);
      const chunkSize = 32 * 1024;
      const chunks: string[] = [];
      for (let offset = 0; offset < u8.length; offset += chunkSize) {
        chunks.push(String.fromCharCode(...u8.subarray(offset, offset + chunkSize)));
      }
      const b64 = btoa(chunks.join(""));
      const mime = file.type || "image/jpeg";
      return `data:${mime};base64,${b64}`;
    }

    // Convert image to base64
    const dataUrl = await fileToDataUrl(imageFile);

    const prompts: Record<string, string> = {
      renaissance:
        "Create a PHOTOREALISTIC portrait of this exact pet dressed in Renaissance royal attire. THE MOST IMPORTANT RULE: The pet MUST remain in its NATURAL ANIMAL POSTURE — on all fours, sitting, or lying down as a real animal would. Do NOT humanize the pet. Do NOT make it stand upright on two legs. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. Dress the pet in Renaissance noble clothing adapted to its real animal body: velvet robes draped naturally, a gold crown resting on its head, a lace collar around its neck. The costume must follow the animal's real body contours — no floating garments. The costume and background can have oil-painting-style textures, but the ANIMAL ITSELF must remain a sharp, detailed PHOTOGRAPH. Background: classical columns, draped curtains, sunlit landscape — rendered with photographic realism. LIGHTING IS CRITICAL: Use warm, well-balanced studio lighting. Soft directional key light with gentle fill to eliminate harsh shadows. AVOID blown-out highlights or overexposed white areas. Preserve full tonal range with rich midtones. Warm golden tones. AVOID harsh specular highlights on fur — keep lighting diffused and even. The pet's face and fur must be fully illuminated with natural-looking light. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting between pet and background, consistent color grading throughout. Print-ready tonal balance. Ultra high resolution.",
      egyptian:
        "Create a PHOTOREALISTIC portrait of this exact pet as an Egyptian pharaoh. THE MOST IMPORTANT RULE: The pet MUST remain in its NATURAL ANIMAL POSTURE — on all fours, sitting, or lying down as a real animal would. Do NOT humanize the pet. Do NOT make it stand upright on two legs. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. Dress the pet in Egyptian royal attire adapted to its real animal body: golden nemes pharaoh headdress with lapis lazuli stripes, jeweled usekh collar, white linen robes with gold trim. Seated on golden throne. The costume must follow the animal's real body contours. Background: hieroglyph walls, papyrus columns, pyramids through archway, golden sunset — rendered with photographic realism. LIGHTING IS CRITICAL: Use warm, well-balanced ambient lighting throughout. Soft directional key light with gentle fill. AVOID blown-out highlights or overexposed whites. Preserve full tonal range with rich midtones. Vivid gold, bright lapis blue, warm sand tones. AVOID harsh specular highlights — keep lighting diffused. The pet's face and fur must be fully illuminated. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting, consistent color grading. Print-ready tonal balance. Ultra high resolution.",
      pop_art:
        "Create a portrait of this exact pet in bold Andy Warhol Pop Art style. Apply the Pop Art treatment UNIFORMLY across the ENTIRE image — face, body, and background must ALL share the same stylization level. Do NOT leave the face photorealistic while stylizing the body; the whole image must feel cohesive. The pet MUST remain in its NATURAL ANIMAL POSTURE — on all fours, sitting, or lying down as a real animal would. Do NOT humanize the pet or make it stand upright. RECOGNIZABILITY RULE: The pet must still be clearly recognizable as THIS specific animal — preserve the unique markings, ear shape, muzzle structure, eye shape, and overall proportions with precision. Apply consistent Pop Art processing everywhere: bold black outlines around all features including facial features, vivid flat neon color fills (hot pink, electric blue, bright yellow, lime green, orange), halftone dot patterns, high-contrast color blocks. The face should get the SAME bold outlines and flat color treatment as the body. Think Warhol's Marilyn Monroe prints — stylized but recognizable. Background: bold geometric color blocks. LIGHTING: SATURATED, high-contrast but NO blown-out white areas. Keep colors vivid and solid, not washed out. QUALITY: The final image must look like it was created by a master graphic artist — clean lines, precise color fills, no messy edges or artifacts. Print-ready color density. Ultra high resolution.",
      baroque:
        "Create a PHOTOREALISTIC portrait of this exact pet in Baroque royal attire. THE MOST IMPORTANT RULE: The pet MUST remain in its NATURAL ANIMAL POSTURE — on all fours, sitting, or lying down as a real animal would. Do NOT humanize the pet. Do NOT make it stand upright on two legs. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. Dress the pet in luxurious Baroque clothing adapted to its real animal body: velvet robes in burgundy and gold, lace collars, jeweled brooches. The costume must follow the animal's real body contours. Surround with rich drapery and classical architecture — rendered with photographic realism. LIGHTING IS CRITICAL: Use warm, balanced theatrical lighting with golden highlights. Do NOT use dark Caravaggio-style chiaroscuro. Soft directional key light with gentle fill. AVOID blown-out highlights or overexposed areas. Preserve rich midtones and full tonal range. Rich reds, golds, warm browns. AVOID harsh specular highlights — keep lighting diffused. The pet's face and fur must be fully illuminated. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting, consistent color grading. Print-ready tonal balance. Ultra high resolution.",
      prince:
        petGender === "femea"
          ? "Create a PHOTOREALISTIC portrait of this exact pet dressed as a PRINCESS. THE MOST IMPORTANT RULE: The pet MUST be in a PROUD, UPRIGHT SITTING POSTURE or STANDING on all fours with chest out and head held high — like royalty posing for a portrait. Do NOT show the pet lying down, resting, or in a lazy posture. The pet should look alert, dignified, and regal. Do NOT humanize the pet. Do NOT make it stand upright on two legs. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. Dress the pet in royal PRINCESS accessories adapted to its real animal body: a delicate jeweled tiara resting naturally on its head, a flowing pastel-colored silk gown or cape with lace and ribbon details draped over its back, a pearl necklace or jeweled collar around its neck, perhaps small flowers woven around the tiara. The costume must follow the animal's real body contours — no floating garments, no unnatural draping. The look should be elegant, feminine, and regal. Background: opulent palace interior with marble columns, crystal chandeliers, gilded moldings, floral arrangements, and rich tapestries — rendered with photographic realism, not painterly strokes. LIGHTING IS CRITICAL: Use warm, balanced regal lighting with golden highlights. Soft directional key light with gentle fill to eliminate harsh shadows. AVOID blown-out highlights or overexposed white areas. Preserve full tonal range with rich midtones. AVOID harsh specular highlights — keep lighting diffused and even. The pet's face and fur must be fully illuminated with natural-looking light. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting between pet and background, consistent color grading throughout. Print-ready tonal balance. Ultra high resolution."
          : "Create a PHOTOREALISTIC portrait of this exact pet dressed as a PRINCE. THE MOST IMPORTANT RULE: The pet MUST be in a PROUD, UPRIGHT SITTING POSTURE or STANDING on all fours with chest out and head held high — like royalty posing for a portrait. Do NOT show the pet lying down, resting, or in a lazy posture. The pet should look alert, dignified, and regal. Do NOT humanize the pet. Do NOT make it stand upright on two legs. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. Dress the pet in royal PRINCE accessories adapted to its real animal body: an ornate golden crown resting naturally on its head, a luxurious velvet cape with ermine fur trim draped over its back, a jeweled collar around its neck. The costume must follow the animal's real body contours — no floating garments, no unnatural draping. Background: opulent palace interior with marble columns, crystal chandeliers, gilded moldings, and rich tapestries — rendered with photographic realism, not painterly strokes. LIGHTING IS CRITICAL: Use warm, balanced regal lighting with golden highlights. Soft directional key light with gentle fill to eliminate harsh shadows. AVOID blown-out highlights or overexposed white areas. Preserve full tonal range with rich midtones. AVOID harsh specular highlights — keep lighting diffused and even. The pet's face and fur must be fully illuminated with natural-looking light. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting between pet and background, consistent color grading throughout. Print-ready tonal balance. Ultra high resolution.",
      rock_star:
        "Create a PHOTOREALISTIC portrait of this exact pet as a rock star. THE MOST IMPORTANT RULE: The pet MUST remain in its NATURAL ANIMAL POSTURE — on all fours, sitting, or lying down as a real animal would. Do NOT humanize the pet. Do NOT make it stand upright on two legs. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. Dress the pet in rock star accessories adapted to its real animal body: a small leather jacket draped over its back, cool sunglasses, a tiny guitar prop nearby, maybe a chain necklace. The costume must follow the animal's real body contours. Background: concert stage with dramatic neon lights (pink, purple, blue), smoke machines, spotlights, and amplifiers — rendered with photographic realism. LIGHTING IS CRITICAL: Use dramatic concert lighting with vivid neon rim lights, but AVOID blown-out highlights or overexposed areas. Keep the neon lights vivid but not clipped to pure white. Preserve tonal detail in all lit areas. Soft fill on the pet's face so it's fully illuminated and clearly visible. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting, consistent color grading. Print-ready tonal balance. Ultra high resolution.",
      memorial:
        "Create a PHOTOREALISTIC memorial portrait of this exact pet as a heavenly tribute. THE MOST IMPORTANT RULE: The pet MUST remain in its NATURAL ANIMAL POSTURE — on all fours, sitting, or lying down as a real animal would. Do NOT humanize the pet. The pet's face, head, and ENTIRE BODY must remain 100% PHOTOREALISTIC and anatomically correct — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of the animal. Every strand of fur, every whisker, every skin fold, every claw must be preserved at pixel-level fidelity from the original photo. The face must be an EXACT photographic replica: same fur texture, same individual markings, same eye reflections, same whisker placement, same nose wetness/texture. This is a HIGH-END PHOTO COMPOSITE, not a painting or digital illustration. The pet MUST remain solid, vivid, and real — NOT ghostly or transparent. MEMORIAL ELEMENTS: Add soft, luminous white/golden feathered ANGEL WINGS behind the pet, slightly spread, ethereal and majestic. Add a subtle glowing golden HALO floating above the pet's head. Background: serene HEAVENLY scene with soft fluffy clouds, warm golden light rays streaming from above, gentle lens flares, a few small twinkling stars. The overall mood must be peaceful, warm, loving, and celestial. LIGHTING IS CRITICAL: Use warm, balanced divine lighting with golden highlights and soft ethereal glow. Light rays should be soft and diffused, not harsh white streaks. AVOID blown-out highlights or overexposed white areas. Preserve full tonal range. The pet's face and fur must be fully illuminated. QUALITY: The final image must look like a professional studio photograph composited by an expert retoucher — seamless edges, matched lighting, consistent color grading. Print-ready tonal balance. Ultra high resolution.",
      retrato_clean:
        "Create a PHOTOREALISTIC clean minimalist studio HEADSHOT of this EXACT pet on a PURE WHITE seamless background (#FFFFFF). THIS IS THE SAME pet from the uploaded reference photo — only background and lighting change. ABSOLUTE FACE FIDELITY (NON-NEGOTIABLE): The pet's face, head, ears, eyes, nose, snout shape, fur pattern, fur colors, markings, spots, and overall breed/anatomy MUST be IDENTICAL to the uploaded photo — pixel-for-pixel. Do NOT invent a new pet. Do NOT change breed, fur colors, markings, or eye color. STRICTLY FORBIDDEN — DO NOT ADD (this is NOT a costume portrait): NO clothing of any kind, NO crown, NO tiara, NO cape, NO robes, NO jewelry, NO necklace, NO collar, NO bow tie, NO hat, NO flowers, NO accessories, NO props, NO text watermark, NO humanization, NO fantasy elements. Just the pet, bare and natural, exactly as it is. EXPRESSION: The pet MUST look genuinely HAPPY with a big natural SMILE — mouth slightly open in a joyful relaxed smile, tongue gently visible or peeking out naturally, teeth may show softly, bright cheerful eyes looking straight at camera, ears in relaxed alert position. Authentic and charming, natural — NOT exaggerated, NOT serious, NOT stern. FRAMING (STRICT — FACE ONLY): TIGHT HEADSHOT showing ONLY the pet's HEAD and the very TOP of the neck/upper chest. The face fills roughly 45-55% of the frame height — smaller in the frame, leaving plenty of clean white space around it. DO NOT show the body. DO NOT show the front legs. DO NOT show the paws. DO NOT show the belly or back. The frame CUTS OFF just below the neck/collar area — like a passport photo or human portrait headshot, but for a pet. Head CENTERED horizontally, positioned in the LOWER-MIDDLE portion of the frame, with very generous empty white space ABOVE the head (about 30-35% of image height above the ears) to leave clean room for a name at the top. Leave ample white space on the left and right sides of the head as well. Camera at eye-level, straight frontal angle. Background: pure clean white seamless studio backdrop (#FFFFFF), absolutely nothing else. LIGHTING: Soft, diffused professional studio lighting — large softbox key light with soft fill, gentle catchlights in both eyes, no harsh shadows, no blown-out highlights. Preserve every strand of fur, every whisker, every skin fold at pixel-level fidelity. SHARPEST FOCUS ON THE EYES. Natural true-to-life colors. QUALITY: Top-tier professional pet portrait — magazine quality, print-ready, ultra high resolution.",

    };
    const ownerPetPrompts: Record<string, string> = {
      bw_dramatic:
        "Create a PHOTOREALISTIC black and white studio portrait of the owner (human) together with their pet. CRITICAL RULES: Both the human and the pet MUST remain in NATURAL postures. The pet must be on all fours, sitting, or lying — NOT standing upright. Both faces and ENTIRE BODIES must remain 100% PHOTOREALISTIC — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of either subject. Every detail must be preserved at pixel-level fidelity: skin texture, pores, eye reflections, fur strands, whisker placement. This is a HIGH-END PHOTO COMPOSITE. The composition should show them close together, intimate and emotional — the owner holding or embracing the pet tenderly. Style: dramatic black and white with rich contrast, like a high-end magazine editorial shoot. LIGHTING IS CRITICAL: Professional studio lighting with beautiful rim light, soft key light on faces, and gentle fill. Both faces must be perfectly illuminated. Rich tonal range with deep blacks and clean whites, but AVOID blown-out highlights or overexposed areas. Preserve detail in highlights and shadows. QUALITY: The final image must look like it was shot by a top fashion/portrait photographer — seamless compositing, matched lighting, consistent tonal grading. Print-ready tonal balance. Ultra high resolution.",
      colorful_natural:
        "Create a PHOTOREALISTIC natural color studio portrait of the owner (human) together with their pet. CRITICAL RULES: Both the human and the pet MUST remain in NATURAL postures. The pet must be on all fours, sitting, or lying — NOT standing upright. Both faces and ENTIRE BODIES must remain 100% PHOTOREALISTIC — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of either subject. Every detail must be preserved at pixel-level fidelity: skin texture, pores, eye reflections, fur strands, whisker placement. This is a HIGH-END PHOTO COMPOSITE. The composition should show them close together, intimate and emotional — the owner holding or embracing the pet tenderly. Style: warm, natural colors with a soft, golden-hour glow. LIGHTING IS CRITICAL: Professional studio lighting, warm and inviting. Soft key light, beautiful catchlights in eyes, gentle fill eliminating harsh shadows. AVOID blown-out highlights or overexposed skin/fur — keep lighting diffused and even. Background: clean, softly blurred neutral tones. Vibrant but natural skin tones and fur colors. QUALITY: The final image must look like it was shot by a top portrait photographer — seamless compositing, matched lighting, consistent color grading. Print-ready tonal balance. Ultra high resolution.",
      classic_studio:
        "Create a PHOTOREALISTIC classic studio portrait of the owner (human) together with their pet. CRITICAL RULES: Both the human and the pet MUST remain in NATURAL postures. The pet must be on all fours, sitting, or lying — NOT standing upright. Both faces and ENTIRE BODIES must remain 100% PHOTOREALISTIC — as if photographed with a professional camera. Do NOT cartoon-ify, paint over, smooth, or stylize ANY part of either subject. Every detail must be preserved at pixel-level fidelity: skin texture, pores, eye reflections, fur strands, whisker placement. This is a HIGH-END PHOTO COMPOSITE. The composition should show them close together, intimate and elegant — like a timeless family portrait. Style: classic studio photography with rich, warm tones reminiscent of old master paintings. LIGHTING IS CRITICAL: Rembrandt lighting setup with soft, directional key light creating gentle modeling on faces. Both faces must be perfectly illuminated and detailed. AVOID blown-out highlights or overexposed areas — preserve full tonal range with rich midtones. Background: dark, painterly gradient suggesting depth. QUALITY: The final image must look like it was shot by a top portrait photographer — seamless compositing, matched lighting, consistent color grading. Elegant, timeless, museum-quality. Print-ready tonal balance. Ultra high resolution.",
    };

    // System-level face preservation instruction
    const faceGuard = "ABSOLUTE RULE — FACE FIDELITY: You MUST treat every face (human and animal) as a sacred photograph. Copy every pore, whisker, fur strand, wrinkle, scar, eye reflection, nostril shape, and marking PIXEL-FOR-PIXEL from the input photo. Do NOT smooth, stylize, repaint, age, de-age, cartoon-ify, or relight any face. The face region must be an UNTOUCHED photographic cutout composited onto the styled body. If in doubt, always lean toward a more photographic, less artistic result for the face. PRINT-READY EXPOSURE: The final image MUST have balanced exposure suitable for high-quality printing. NEVER blow out highlights or clip whites — preserve full tonal detail in bright areas. Avoid overexposed, washed-out, or overly bright areas. Midtones should be rich and well-defined. Output the final image at the HIGHEST resolution possible (at least 2048px on the longest side).";

    let promptText: string;
    const contentParts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];

    // If pet name provided, add name overlay instruction (style-specific)
    const nameInstruction = petName
      ? (style === "retrato_clean"
        ? `\n\nIMPORTANT — PET NAME OVERLAY (CLEAN STYLE): Render the name "${petName.toUpperCase()}" in the TOP-CENTER of the image, horizontally centered above the pet's head, inside the empty white space at the top. Use a MODERN CONDENSED SANS-SERIF font at BOLD weight — clean, uppercase, airy letter-spacing (similar to Montserrat Bold, Inter Bold, or a bold geometric sans). The text MUST be soft charcoal or solid black (#1a1a1a or #000000) on the white background, sharp and crisp, no shadow, no outline, no decoration. The name must NOT dominate the portrait. Size it at roughly 4-5% of the image width in HEIGHT — elegant and subtle, like a quiet gallery label. The pet's face must remain the HERO and focal point of the image; the name should frame it, not compete with it. Keep it perfectly aligned and centered.`
        : `\n\nIMPORTANT — PET NAME OVERLAY: Add the name "${petName}" in the BOTTOM-RIGHT corner of the image. Use a classic elegant serif italic font like Playfair Display Italic — refined, high-contrast serif with graceful italic curves. The text MUST be WHITE with a very subtle dark drop shadow for readability. Size it at roughly 4% of the image width — small and delicate like an artist's signature, but clearly legible when printed. It should feel classy and timeless, NOT bold, NOT blocky, NOT overly decorative or hand-drawn.`)
      : "";

    const isFemale = petGender === "femea";
    const genderInstruction = `\n\nPET GENDER: This pet is ${isFemale ? "FEMALE" : "MALE"}. All clothing, accessories, and styling MUST reflect this — use ${isFemale ? "feminine, elegant, delicate accessories (tiaras, silk, pearls, flowers, pastel tones, lace)" : "masculine, strong, regal accessories (crowns, velvet capes, armor details, bold tones, leather)"}. Do NOT use ${isFemale ? "masculine" : "feminine"} elements.`;


    if (mode === "owner_pet") {
      promptText = ownerPetPrompts[style] ?? ownerPetPrompts.bw_dramatic;
      
      // Build multi-image content
      contentParts.push({ type: "text", text: faceGuard + "\n\n" + promptText });
      
      // Owner image
      if (ownerFile) {
        const ownerDataUrl = await fileToDataUrl(ownerFile);
        contentParts.push({ type: "text", text: "This is the OWNER (human) — their face MUST be preserved with ZERO alterations, pixel-perfect from the original photo:" });
        contentParts.push({ type: "image_url", image_url: { url: ownerDataUrl } });
      }
      
      // Pet image
      contentParts.push({ type: "text", text: "This is the PET — their face MUST be preserved with ZERO alterations, pixel-perfect from the original photo:" });
      contentParts.push({ type: "image_url", image_url: { url: dataUrl } });
      
      // Extra reference image (optional)
      if (extraFile) {
        const extraDataUrl = await fileToDataUrl(extraFile);
        contentParts.push({ type: "text", text: "This is an extra reference image for pose/style inspiration ONLY — do NOT use faces from this image:" });
        contentParts.push({ type: "image_url", image_url: { url: extraDataUrl } });
      }
    } else {
      promptText = prompts[style] ?? prompts.renaissance;
      contentParts.push({ type: "text", text: faceGuard + "\n\n" + promptText + (style === "retrato_clean" ? "" : genderInstruction) + nameInstruction });
      contentParts.push({ type: "image_url", image_url: { url: dataUrl } });
    }

    // Add variation instruction to avoid repetitive results
    const variationSeed = crypto.randomUUID().slice(0, 8);
    const variationInstruction = `\n\nVARIATION SEED [${variationSeed}]: Create a UNIQUE composition for this portrait. Vary the pose angle, head tilt, body orientation, background details, lighting direction, accessory placement, and color palette nuances. Each generation must feel distinctly different from previous ones — different camera angle, different arrangement of props, different background elements, different lighting mood. Be creative and surprising with the composition while maintaining style fidelity.`;
    
    // Append variation to the first text content part
    if (contentParts.length > 0 && contentParts[0].type === "text") {
      contentParts[0].text += variationInstruction;
    }

    console.log(`Sending image(s) to AI for ${mode}/${style} transformation (seed: ${variationSeed})...`);

    // Call Lovable AI with the image(s) for transformation
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-image-preview",
        messages: [
          {
            role: "system",
            content: faceGuard,
          },
          {
            role: "user",
            content: contentParts,
          }
        ],
        modalities: ["image", "text"],
        temperature: 0.8,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errorText);

      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "Muitas requisições. Tente novamente em alguns segundos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA esgotados." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Falha ao gerar imagem" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const generatedImage = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!generatedImage) {
      console.error("No image in AI response:", JSON.stringify(aiData).substring(0, 500));
      return new Response(
        JSON.stringify({ error: "IA não retornou uma imagem" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Upload AI image directly to storage (upscale happens async after order)
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Upload original photo(s) to storage for record-keeping
    const originalUrls: string[] = [];
    const filesToUpload: Array<{ file: File; label: string }> = [
      { file: imageFile, label: mode === "owner_pet" ? "pet" : "original" },
    ];
    if (ownerFile) filesToUpload.push({ file: ownerFile, label: "owner" });
    if (extraFile) filesToUpload.push({ file: extraFile, label: "extra" });

    for (const { file, label } of filesToUpload) {
      const ext = file.name?.split(".").pop() || "jpg";
      const origFileName = `originals/${label}-${crypto.randomUUID()}.${ext}`;
      const ab = await file.arrayBuffer();
      const { error: origUpErr } = await supabase.storage
        .from("generated-portraits")
        .upload(origFileName, ab, { contentType: file.type || "image/jpeg" });
      if (origUpErr) {
        console.warn(`Failed to upload original ${label}:`, origUpErr.message);
      } else {
        const { data: origUrl } = await supabase.storage.from("generated-portraits").createSignedUrl(origFileName, 315360000);
        if (origUrl?.signedUrl) originalUrls.push(origUrl.signedUrl);
      }
    }

    let imageToUpload: Uint8Array;
    const contentType = "image/png";

    if (generatedImage.startsWith("data:")) {
      const base64Data = generatedImage.replace(/^data:image\/\w+;base64,/, "");
      imageToUpload = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
    } else {
      imageToUpload = Uint8Array.from(atob(generatedImage), (c) => c.charCodeAt(0));
    }

    const fileName = `portrait-${crypto.randomUUID()}.png`;
    const { error: uploadError } = await supabase.storage
      .from("generated-portraits")
      .upload(fileName, imageToUpload, { contentType });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(
        JSON.stringify({ image_url: generatedImage, original_image_url: originalUrls[0] || null }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: urlData } = await supabase.storage
      .from("generated-portraits")
      .createSignedUrl(fileName, 315360000);

    console.log(`${style} portrait generated and uploaded (upscale pending):`, fileName);

    return new Response(
      JSON.stringify({ image_url: urlData?.signedUrl ?? null, original_image_url: originalUrls[0] || null, original_image_urls: originalUrls }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Generate portrait error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno ao gerar retrato" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
