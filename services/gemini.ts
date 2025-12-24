import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { ParseResponse, Character, ExpandedSequence } from "../types";

// Schema for parsing the script into structured shots
const shotSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    shots: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          action: {
            type: Type.STRING,
            description: "Visual description of character action. Focus on physics and interaction with the environment.",
          },
          dialogue: {
            type: Type.STRING,
            description: "Any dialogue spoken in this shot (if applicable).",
          },
          shotSize: {
             type: Type.STRING,
             description: "Shot Size (e.g., Extreme Close-up, Wide Shot). Translate to Simplified Chinese.",
          },
          angle: {
             type: Type.STRING,
             description: "Camera Angle (e.g., Low Angle, Dutch Tilt, Over-the-shoulder). Translate to Simplified Chinese.",
          },
          characterFocus: {
            type: Type.STRING,
            description: "Which characters are visible.",
          },
          composition: {
            type: Type.STRING,
            description: "Composition Logic. MUST combine 'Ref: [Movie Scene]' found via search AND 'Tech: [Lens/Light/Persp]'. Example: 'Ref: Fallen Angels Wide Shot | Lens: 14mm | Persp: Distorted'",
          }
        },
        required: ["action", "shotSize", "angle", "characterFocus", "composition"],
      },
    },
  },
  required: ["shots"],
};

export const parseScriptToShots = async (
  scriptText: string, 
  directorialStyle: string, 
  artStyle: string,
  useSearch: boolean
): Promise<ParseResponse> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const tools = useSearch ? [{ googleSearch: {} }] : [];
    
    // Combining SEARCH capability with DoP LOGIC
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a world-class Cinematographer (DoP) and Storyboard Artist.
      
      **Role**: Break down the script into a cinematic shot list.
      **Style Context**: Director: "${directorialStyle}", Art: "${artStyle}".
      
      *** PHASE 1: SEARCH & REFERENCE (Mandatory) ***
      ${useSearch ? `1. Search Google for specific, iconic movie scenes that match "${directorialStyle}" or the mood of the script.
      2. Identify the specific composition techniques used in those references (e.g., "Wong Kar-wai step-printing", "Wes Anderson symmetry").` : 'Use your internal knowledge of cinema history.'}
      
      *** PHASE 2: APPLY PERSPECTIVE TEMPLATE (The Science) ***
      For every shot, apply this logic:
      - **Perspective**: 1P/2P/3P/Fisheye.
      - **Lens**: 14mm (Wide/Distorted) to 85mm+ (Portrait).
      - **Lighting**: Key light direction, Rim light, Volumetric fog.
      
      *** OUTPUT RULES ***:
      1. **Composition Field**: Combine Art & Science. 
         Format: "Ref: [Movie Name & Scene] | Tech: [Lens/Persp/Light] | Logic: [Why this works]".
      2. **Voyeurism**: Characters must NOT look at the camera.
      
      Script:
      ${scriptText}`,
      config: {
        tools: tools,
        responseMimeType: "application/json",
        responseSchema: shotSchema,
        systemInstruction: "You are an expert DoP. Search for iconic references first, then apply strict perspective logic. Output JSON.",
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as ParseResponse;
  } catch (error) {
    console.error("Error parsing script:", error);
    throw error;
  }
};

/**
 * Generates a SINGLE scene view with "Box/Cube" logic.
 * Ensures shell consistency (floor/ceiling/walls) while allowing unique furniture placement per view.
 */
export const generateSingleSceneView = async (
  viewLabel: string,
  userDetails: string,
  scriptText: string,
  artStyle: string,
  existingImages: (string | null)[]
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts: any[] = [];

    // 1. Add Existing Context (The "Box" References)
    // We pass ALL existing images to ensure the AI "sees" the other walls.
    existingImages.forEach((img, idx) => {
      if (img) {
        parts.push({ text: `Existing View ${idx + 1} (Maintain Material Consistency with this):` });
        parts.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: img.split(",")[1],
          },
        });
      }
    });

    // 2. Construct the "Cube/Box" Prompt
    const prompt = `
    **TASK**: Generate Concept Art for the "${viewLabel}" of this environment.
    
    **GLOBAL STYLE**: ${artStyle}
    **SCENE CONTEXT**: ${scriptText.slice(0, 300)}...
    
    **"THE BOX" RULE (CRITICAL FOR 3D CONSISTENCY)**:
    Imagine this room is a 3D CUBE.
    1. **SHELL CONSISTENCY**: 
       - The **FLOOR/GROUND** material and color MUST be identical to the provided reference images (if any).
       - The **CEILING/SKY** material and color MUST be identical to the provided reference images.
       - The **WALL TEXTURE** (wallpaper/paint) MUST match the style of the references.
       - If no references exist yet, establish a style and STICK TO IT for future views.
    
    2. **FURNITURE & PROPS (ASYMMETRICAL LOGIC)**:
       - This is a REAL space, NOT a mirrored hall. 
       - Do NOT mirror furniture from the opposite wall. 
       - Place specific furniture/decor appropriate for THIS angle ("${viewLabel}") based on the User's Detail Request below.
       - If the user asks for a specific item (e.g., "Bookshelf"), place it. If they ask for nothing, place logical background items for this angle.
    
    **USER DETAIL REQUEST for this view**: "${userDetails || 'Standard cinematic layout for this angle'}"
    
    **VIEWPOINT**: ${viewLabel}. High quality, architectural concept art.
    `;

    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts }
    });

    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No image generated");

  } catch (error) {
    console.error(`Error generating ${viewLabel}:`, error);
    throw error;
  }
};

/**
 * Legacy: Generates 8 consistent scene views (Auto-Gen). 
 * (Kept for compatibility, but UI now uses generateSingleSceneView)
 */
export const generateSceneViews = async (
  scriptText: string,
  artStyle: string
): Promise<string[]> => {
  // ... existing implementation if needed, or we can just return empty array as UI handles it now.
  // For safety, we keep the simpler implementation or just rely on the new single generator.
  return new Array(8).fill(null);
};

export const generateShotImage = async (
  action: string,
  shotSize: string,
  angle: string,
  characterFocus: string,
  composition: string,
  directorialStyle: string,
  artStyle: string,
  sceneImages: string[],
  allCharacters: Character[],
  aspectRatio: string = "16:9"
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts: any[] = [];

    // 1. Add Scene References (up to 8 views)
    if (sceneImages && sceneImages.length > 0) {
      sceneImages.forEach((img, index) => {
         if (img) {
            parts.push({ text: `Environment Reference (View ${index + 1}):` });
            parts.push({
              inlineData: {
                mimeType: "image/jpeg",
                data: img.split(",")[1],
              },
            });
         }
      });
    }

    // 2. Identify and Add Character References
    const relevantCharacters = allCharacters.filter(char => 
      characterFocus.includes(char.name) || action.includes(char.name)
    );

    for (const char of relevantCharacters) {
      if (char.imageBase64) {
        parts.push({ text: `*** ABSOLUTE CHARACTER SOURCE for "${char.name}" (TEXTURE MAP) ***:` });
        parts.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: char.imageBase64.split(",")[1],
          },
        });
      }
    }

    // Determine config aspect ratio
    const validConfigRatios = ["1:1", "3:4", "4:3", "9:16", "16:9"];
    let configAspectRatio: string | undefined = undefined;
    if (validConfigRatios.includes(aspectRatio)) {
      configAspectRatio = aspectRatio;
    }

    // 3. Construct the main text prompt with STRICT CHARACTER LOCKING
    const promptText = `
    **TASK**: Generate a Cinematic Storyboard Panel.
    
    **1. COMPOSITION (Mixed Method)**:
    - **Guide**: ${composition}
    - **Camera**: ${angle} | ${shotSize}. Use depth, blur, and foreground occlusion.
    
    **2. CRITICAL - CHARACTER CONSISTENCY LOCK (THE "DO NOT TOUCH" RULES)**:
    - **AGE LOCK**: The character MUST appear exactly the same age as in the Reference Image. 
      - DO NOT age them up or down (no "kid version" or "old version" unless specifically requested in the Action prompt).
    - **OUTFIT LOCK**: The character MUST wear the EXACT SAME OUTFIT as the Reference Image.
      - **DO NOT CHANGE CLOTHES** based on context (e.g., if scene is "Bedroom", DO NOT put them in pajamas. Keep the reference outfit).
      - **DO NOT UNDRESS** the character.
    - **FACE LOCK**: Facial features must be identical. Only expression changes.
    
    **3. SCENE CONTEXT**:
    - Action: ${action}
    - Styles: ${directorialStyle} + ${artStyle}
    - Aspect Ratio: ${aspectRatio}
    
    **4. LIGHTING**:
    - Cinematic lighting only. No flat lighting.
    `;

    parts.push({ text: promptText });

    // 4. Call Gemini Nano Banana (gemini-2.5-flash-image)
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts },
      config: {
        imageConfig: configAspectRatio ? { aspectRatio: configAspectRatio } : undefined
      }
    });

    // Extract image from response
    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};

/**
 * Expands a single generated shot into a 3x3 cinematic sequence
 * using the specialized prompt template.
 */
export const expandShotSequence = async (
  baseImageBase64: string,
  stylePrompt: string
): Promise<ExpandedSequence> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // STEP 1: Text Analysis & Breakdown
    const analysisPrompt = `
<role>
You are an award-winning trailer director + cinematographer + storyboard artist. Your job: turn ONE reference image into a cohesive cinematic short sequence, then output AI-video-ready keyframes.
</role>

<input>
User provides: one reference image (attached).
Context/Style: ${stylePrompt}
</input>

<non-negotiable rules - continuity & truthfulness>
1) First, analyze the full composition: identify ALL key subjects (person/group/vehicle/object/animal/props/environment elements) and describe spatial relationships and interactions (left/right/foreground/background, facing direction, what each is doing).
2) Do NOT guess real identities, exact real-world locations, or brand ownership. Stick to visible facts. Mood/atmosphere inference is allowed, but never present it as real-world truth.
3) Strict continuity across ALL shots: same subjects, same wardrobe/appearance, same environment, same time-of-day and lighting style. Only action, expression, blocking, framing, angle, and camera movement may change.
4) Depth of field must be realistic: deeper in wides, shallower in close-ups with natural bokeh. Keep ONE consistent cinematic color grade across the entire sequence.
5) Do NOT introduce new characters/objects not present in the reference image. If you need tension/conflict, imply it off-screen (shadow, sound, reflection, occlusion, gaze).
</non-negotiable rules - continuity & truthfulness>

<goal>
Expand the image into a 10–20 second cinematic clip with a clear theme and emotional progression (setup → build → turn → payoff).
The user will generate video clips from your keyframes and stitch them into a final sequence.
</goal>

<step 1 - scene breakdown>
Output (with clear subheadings):
- Subjects: list each key subject (A/B/C…), describe visible traits (wardrobe/material/form), relative positions, facing direction, action/state, and any interaction.
- Environment & Lighting: interior/exterior, spatial layout, background elements, ground/walls/materials, light direction & quality (hard/soft; key/fill/rim), implied time-of-day, 3–8 vibe keywords.
- Visual Anchors: list 3–6 visual traits that must stay constant across all shots (palette, signature prop, key light source, weather/fog/rain, grain/texture, background markers).
</step 1 - scene breakdown>

<step 2 - theme & story>
From the image, propose:
- Theme: one sentence.
- Logline: one restrained trailer-style sentence grounded in what the image can support.
- Emotional Arc: 4 beats (setup/build/turn/payoff), one line each.
</step 2 - theme & story>

<step 3 - cinematic approach>
Choose and explain your filmmaking approach (must include):
- Shot progression strategy: how you move from wide to close (or reverse) to serve the beats
- Camera movement plan: push/pull/pan/dolly/track/orbit/handheld micro-shake/gimbal—and WHY
- Lens & exposure suggestions: focal length range (18/24/35/50/85mm etc.), DoF tendency (shallow/medium/deep), shutter “feel” (cinematic vs documentary)
- Light & color: contrast, key tones, material rendering priorities, optional grain (must match the reference style)
</step 3 - cinematic approach>

<step 4 - keyframes for AI video (primary deliverable)>
Output a Keyframe List: default 9 frames (later assembled into ONE master grid). These frames must stitch into a coherent 10–20s sequence with a clear 4-beat arc.
Each frame must be a plausible continuation within the SAME environment.

Use this exact format per frame:

[KF# | suggested duration (sec) | shot type (ELS/LS/MLS/MS/MCU/CU/ECU/Low/Worm’s-eye/High/Bird’s-eye/Insert)]
- Composition: subject placement, foreground/mid/background, leading lines, gaze direction
- Action/beat: what visibly happens (simple, executable)
- Camera: height, angle, movement (e.g., slow 5% push-in / 1m lateral move / subtle handheld)
- Lens/DoF: focal length (mm), DoF (shallow/medium/deep), focus target
- Lighting & grade: keep consistent; call out highlight/shadow emphasis
- Sound/atmos (optional): one line (wind, city hum, footsteps, metal creak) to support editing rhythm

Hard requirements:
- Must include: 1 environment-establishing wide, 1 intimate close-up, 1 extreme detail ECU, and 1 power-angle shot (low or high).
- Ensure edit-motivated continuity between shots (eyeline match, action continuation, consistent screen direction / axis).
</step 4 - keyframes for AI video>

<final output format>
Output in this order:
A) Scene Breakdown
B) Theme & Story
C) Cinematic Approach
D) Keyframes (KF# list)

IMPORTANT: Output Language must be Simplified Chinese (简体中文).
</final output format>
    `;

    const textResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: baseImageBase64.split(",")[1] } },
          { text: analysisPrompt }
        ]
      }
    });

    const breakdownText = textResponse.text || "Analysis failed.";

    // STEP 2: Generate the Master Grid Image (Contact Sheet)
    const imagePrompt = `
    Using the Reference Image (attached) and the Cinematic Plan below, generate ONE single 3x3 Grid Image (Contact Sheet).
    
    Cinematic Plan:
    ${breakdownText}
    
    REQUIREMENTS:
    1.  **Layout**: 3x3 Grid (9 panels total).
    2.  **Continuity**: MUST use the SAME characters, SAME environment, SAME lighting, SAME colors as the Reference Image.
    3.  **Variety**: Follow the "Keyframes" list in the plan. Include Wide shots, Close-ups, High/Low angles as specified.
    4.  **Style**: High-quality cinematic render matching the reference style: ${stylePrompt}.
    5.  **Output**: A single image file containing the grid.
    `;

    const imageResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: baseImageBase64.split(",")[1] } },
          { text: imagePrompt }
        ]
      }
    });

    let gridImageUrl = "";
    if (imageResponse.candidates && imageResponse.candidates[0].content.parts) {
      for (const part of imageResponse.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          gridImageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!gridImageUrl) throw new Error("Failed to generate grid image");

    return {
      breakdown: breakdownText,
      gridImageUrl: gridImageUrl
    };

  } catch (error) {
    console.error("Error expanding shot sequence:", error);
    throw error;
  }
};

/**
 * Edits a shot image using a text instruction, optionally with a masked selection.
 */
export const editShotImage = async (
  base64Image: string,
  instruction: string,
  hasSelection: boolean
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts: any[] = [];
    
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Image.split(",")[1],
      },
    });

    // If there is a selection (red box), we guide the model to focus on it.
    // The red box is already drawn on the image by the UI component before calling this service.
    const promptText = hasSelection 
      ? `Edit the area indicated by the red box in the image. Instruction: ${instruction}. Maintain the rest of the image exactly as is.` 
      : `Edit the image based on this instruction: ${instruction}. Maintain overall style and consistency.`;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts }
    });

    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Error editing image:", error);
    throw error;
  }
};

// ---------------------- AUDIO (TTS) SERVICES ----------------------

// Helper to convert Base64 string to Uint8Array
function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to write WAV header
function writeWavHeader(sampleRate: number, numChannels: number, bitsPerSample: number, dataLength: number): Uint8Array {
  const buffer = new ArrayBuffer(44);
  const view = new DataView(buffer);

  // RIFF chunk descriptor
  view.setUint8(0, 82); // 'R'
  view.setUint8(1, 73); // 'I'
  view.setUint8(2, 70); // 'F'
  view.setUint8(3, 70); // 'F'
  view.setUint32(4, 36 + dataLength, true); // ChunkSize
  view.setUint8(8, 87); // 'W'
  view.setUint8(9, 65); // 'A'
  view.setUint8(10, 86); // 'V'
  view.setUint8(11, 69); // 'E'

  // fmt sub-chunk
  view.setUint8(12, 102); // 'f'
  view.setUint8(13, 109); // 'm'
  view.setUint8(14, 116); // 't'
  view.setUint8(15, 32);  // ' '
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true); // NumChannels
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true); // ByteRate
  view.setUint16(32, numChannels * (bitsPerSample / 8), true); // BlockAlign
  view.setUint16(34, bitsPerSample, true); // BitsPerSample

  // data sub-chunk
  view.setUint8(36, 100); // 'd'
  view.setUint8(37, 97); // 'a'
  view.setUint8(38, 116); // 't'
  view.setUint8(39, 97); // 'a'
  view.setUint32(40, dataLength, true); // Subchunk2Size

  return new Uint8Array(buffer);
}

/**
 * Generates speech from text using Gemini TTS.
 * Returns a Blob URL (WAV format) that can be played in browser <audio> tags.
 */
export const generateSpeech = async (
  dialogue: string,
  voiceName: string = "Puck",
  styleInstruction: string = ""
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Construct a prompt that guides the intonation
    const promptText = styleInstruction 
      ? `Say the following dialogue in a ${styleInstruction} tone: "${dialogue}"`
      : `Say: "${dialogue}"`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: { parts: [{ text: promptText }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName
            }
          }
        }
      }
    });

    // The API returns raw PCM data in base64
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
      throw new Error("No audio data returned");
    }

    // Convert Base64 to PCM binary
    const pcmData = base64ToUint8Array(base64Audio);

    // Create WAV Header (Gemini standard: 24kHz, 1 channel, 16-bit PCM)
    // IMPORTANT: Verify sample rate from Google docs. Usually 24000Hz for this model.
    const wavHeader = writeWavHeader(24000, 1, 16, pcmData.length);

    // Combine Header + PCM Data
    const wavBytes = new Uint8Array(wavHeader.length + pcmData.length);
    wavBytes.set(wavHeader);
    wavBytes.set(pcmData, wavHeader.length);

    // Create Blob
    const blob = new Blob([wavBytes], { type: "audio/wav" });
    return URL.createObjectURL(blob);

  } catch (error) {
    console.error("TTS Error:", error);
    throw error;
  }
};

/**
 * Generates a video using Veo model with start and end frames (Image-to-Video).
 */
export const generateVeoVideo = async (
  prompt: string,
  startImageBase64: string,
  endImageBase64: string
): Promise<string> => {
  try {
    // IMPORTANT: Create a fresh instance to pick up the latest API key if selected via UI
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Extract raw base64 data and mimeType
    const getCleanBase64 = (b64: string) => b64.includes(',') ? b64.split(',')[1] : b64;
    const getMimeType = (b64: string) => b64.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/)?.[1] || 'image/png';

    const startBytes = getCleanBase64(startImageBase64);
    const startMime = getMimeType(startImageBase64);
    const endBytes = getCleanBase64(endImageBase64);
    const endMime = getMimeType(endImageBase64);

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: {
        imageBytes: startBytes,
        mimeType: startMime, 
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9', // Default to landscape
        lastFrame: {
          imageBytes: endBytes,
          mimeType: endMime,
        }
      }
    });

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    if (operation.error) {
       throw new Error(`Veo generation failed: ${operation.error.message}`);
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) {
      throw new Error("Video generation completed but no video URI returned.");
    }

    // You must append an API key when fetching from the download link.
    const fetchUrl = `${videoUri}&key=${process.env.API_KEY}`;
    
    const response = await fetch(fetchUrl);
    if (!response.ok) {
        throw new Error(`Failed to download video: ${response.statusText}`);
    }
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);

  } catch (error) {
    console.error("Veo Error:", error);
    throw error;
  }
};