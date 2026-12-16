import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/seo/generate', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(400).json({
        error:
          'Chave GEMINI_API_KEY não configurada no painel Settings > Secrets. Você ainda pode usar o gerador SEO automático local ou editar os campos manualmente.',
      });
      return;
    }

    const {
      channelName,
      characters,
      ageGroup,
      contentAngle,
      chaptersText,
      format,
    } = req.body as {
      channelName?: string;
      characters?: Array<{ name: string; mood: string; colorName: string }>;
      ageGroup?: string;
      contentAngle?: string;
      chaptersText?: string;
      format?: string;
    };

    const charList = Array.isArray(characters)
      ? characters.map((c) => `${c.name} (${c.mood}, cor ${c.colorName})`).join(', ')
      : 'Rubi, Dentinho, Limão, Bino, Laranjinha, Rosinha';

    const prompt = `Você é um especialista em YouTube Kids e SEO infantil no Brasil (em Português do Brasil).
Crie um pacote completo de SEO de alta taxa de cliques (CTR) e seguro para crianças (COPPA / Made for Kids) para um vídeo de animação 2D chamado "Cabelo Maluco" onde uma tesoura animada recorta linhas pontilhadas e solta o cabelo colorido de personagens divertidos.

Dados do episódio:
- Canal: ${channelName || 'Turma do Cabelo Maluco'}
- Formato: ${format === '9:16' ? 'YouTube Shorts (Vertical)' : 'Vídeo Horizontal 16:9'}
- Público-alvo: ${ageGroup || '2 a 7 anos'}
- Foco pedagógico/entretenimento: ${contentAngle || 'Cores, emoções e coordenação motora'}
- Personagens neste episódio: ${charList}
- Capítulos do vídeo para incluir na descrição:
${chaptersText || '00:00 Abertura'}

Regras importantes:
1. Gere 5 títulos chamativos para YouTube Kids (máximo 70 caracteres cada, com palavras-chave fortes como Cabelo Maluco, Desenho Infantil, Cores, Tesoura, Sem Enrolação).
2. Gere uma descrição otimizada e amigável para pais e crianças, incluindo os capítulos exatos fornecidos acima.
3. Gere 18 tags de busca relevantes separadas em array (soma total aproximada de 400 a 470 caracteres).
4. Gere 4 hashtags curtas (ex: #CabeloMaluco).
5. Gere 4 frases curtas de Thumbnail Hook (2 a 3 palavras em maiúsculas, super legíveis para colocar na capa).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'Você gera metadados de SEO para YouTube Kids em Português do Brasil com foco em segurança infantil, clareza para pais e alto alcance orgânico.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titles: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '5 títulos otimizados para YouTube Kids',
            },
            description: {
              type: Type.STRING,
              description: 'Descrição completa para YouTube com capítulos',
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista de tags de busca do YouTube',
            },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista de 4 hashtags começando com #',
            },
            thumbnailHooks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '4 textos curtos de impacto para thumbnail',
            },
          },
          required: ['titles', 'description', 'tags', 'hashtags', 'thumbnailHooks'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Resposta vazia do modelo Gemini.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao consultar Gemini API.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cabelo Maluco Studio rodando em http://0.0.0.0:${PORT}`);
  });
}

startServer();
