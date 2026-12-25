import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '6mb' }));

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const WORLD_SYSTEM_INSTRUCTION = `You design cozy, serene 3D miniature exploration islands.
Return ONLY valid JSON matching the requested schema. No markdown fences, no prose.
Keep colors harmonious, sunlit, storybook-warm, and visually distinct. Avoid harsh neon colors.
Pick archetype from: "ruins", "cottage", or "tea_island".
Pick treeStyle from: "pine", "oak", "maple", or "sakura".
Pick timeOfDay from: "day", "golden", or "night".
Pick groundTint, accentTint, stoneTint, foliagePrimary, foliageSecondary, waterColor, skyTop, skyHorizon, and lanternColor as #RRGGBB hex strings.
Make terrainHeight between 1.2 and 3.4, hilliness between 0.35 and 0.9, islandRadius between 21 and 24, pondRadius between 4.0 and 6.2, floating between true/false, treeCount between 14 and 24, rockCount between 8 and 16, flowerCount between 18 and 34.
Give the world a poetic 2-4 word title and a calm one-sentence tagline.`;

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

app.post('/api/generate-world', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'World generator key is unavailable; using a crafted island instead.',
    });
    return;
  }

  const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 400) : '';
  const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
  const imageMime = typeof req.body?.imageMime === 'string' ? req.body.imageMime : '';

  if (!rawPrompt && !imageBase64) {
    res.status(400).json({ error: 'Provide a scene description or upload a photo.' });
    return;
  }

  if (imageBase64 && (!ALLOWED_IMAGE_MIME.has(imageMime) || imageBase64.length > 5_200_000)) {
    res.status(400).json({ error: 'Please upload a JPEG, PNG, or WebP image under 4 MB.' });
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);

  try {
    const ai = new GoogleGenAI({ apiKey });

    const parts: Array<Record<string, unknown>> = [];
    if (rawPrompt) {
      parts.push({
        type: 'text',
        text: `Design a serene miniature 3D island inspired by: "${rawPrompt}".`,
      });
    } else {
      parts.push({
        type: 'text',
        text: 'Study the palette, mood, nature, and architecture of this photo and design a serene miniature 3D exploration island inspired by it.',
      });
    }

    if (imageBase64) {
      const cleanData = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      parts.push({
        type: 'image',
        data: cleanData,
        mime_type: imageMime,
      });
    }

    const interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-helium',
        input: parts as never,
        system_instruction: WORLD_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            tagline: { type: 'string' },
            archetype: { type: 'string', enum: ['ruins', 'cottage', 'tea_island'] },
            treeStyle: { type: 'string', enum: ['pine', 'oak', 'maple', 'sakura'] },
            timeOfDay: { type: 'string', enum: ['day', 'golden', 'night'] },
            floating: { type: 'boolean' },
            groundTint: { type: 'string' },
            accentTint: { type: 'string' },
            stoneTint: { type: 'string' },
            foliagePrimary: { type: 'string' },
            foliageSecondary: { type: 'string' },
            waterColor: { type: 'string' },
            skyTop: { type: 'string' },
            skyHorizon: { type: 'string' },
            lanternColor: { type: 'string' },
            terrainHeight: { type: 'number' },
            hilliness: { type: 'number' },
            islandRadius: { type: 'number' },
            pondRadius: { type: 'number' },
            treeCount: { type: 'number' },
            rockCount: { type: 'number' },
            flowerCount: { type: 'number' },
          },
          required: [
            'title',
            'tagline',
            'archetype',
            'treeStyle',
            'timeOfDay',
            'floating',
            'groundTint',
            'accentTint',
            'stoneTint',
            'foliagePrimary',
            'foliageSecondary',
            'waterColor',
            'skyTop',
            'skyHorizon',
            'lanternColor',
          ],
        } as never,
      }),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('Generation timed out')));
      }),
    ]);

    const rawText = interaction.output_text ?? '';
    const jsonMatch =
      rawText.match(/```json\s*([\s\S]*?)\s*```/) || rawText.match(/(\{[\s\S]*\})/);
    if (!jsonMatch) {
      res.status(502).json({ error: 'Received an unexpected world blueprint.' });
      return;
    }

    const parsed = JSON.parse(jsonMatch[1]);
    res.json({ world: parsed, source: 'gemini' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'World generation failed.';
    res.status(502).json({ error: message });
  } finally {
    clearTimeout(timeoutId);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hearth Isle server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
