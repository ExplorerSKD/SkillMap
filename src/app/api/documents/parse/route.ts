import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { extractText } from 'unpdf';
import { ai, GEMINI_MODEL } from '@/ai/genkit';
import { analyzeDocument } from '@/ai/flows/document-flows';

export const runtime = 'nodejs';
export const maxDuration = 60;

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractXmlTextRuns(xml: string): string {
  const matches = xml.match(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
  if (!matches) return '';
  return matches
    .map((tag) => decodeXmlEntities(tag.replace(/<[^>]+>/g, '')))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function parsePptxBuffer(buffer: Buffer): Promise<{
  text: string;
  slideCount: number;
}> {
  const zip = await JSZip.loadAsync(buffer);
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      return na - nb;
    });

  const sections: string[] = [];
  for (const slidePath of slideEntries) {
    const slideNum = slidePath.match(/slide(\d+)\.xml/i)?.[1] ?? '?';
    const xml = await zip.files[slidePath].async('string');
    const slideText = extractXmlTextRuns(xml);

    const notesPath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
    let notesText = '';
    if (zip.files[notesPath]) {
      const notesXml = await zip.files[notesPath].async('string');
      notesText = extractXmlTextRuns(notesXml);
    }

    if (slideText || notesText) {
      const combined = notesText
        ? `${slideText}\nSpeaker Notes: ${notesText}`
        : slideText;
      sections.push(`[Slide ${slideNum}]\n${combined}`);
    }
  }

  return {
    text: sections.join('\n\n'),
    slideCount: slideEntries.length,
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const rawText = formData.get('rawText');
    const titleOverride = formData.get('title');
    const file = formData.get('file');

    let fileName =
      typeof titleOverride === 'string' && titleOverride.trim()
        ? titleOverride.trim()
        : 'Study Notes.txt';
    let fileType = 'notes';
    let unitLabel = 'sections';
    let unitCount = 1;
    let extractedContent = '';

    if (typeof rawText === 'string' && rawText.trim().length > 0) {
      extractedContent = rawText.trim();
      unitCount = Math.max(1, extractedContent.split(/\n\s*\n/).length);
    } else if (file instanceof File) {
      fileName = file.name;
      const lower = file.name.toLowerCase();
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (buffer.byteLength > 20 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'File size exceeds 20 MB limit.' },
          { status: 400 }
        );
      }

      if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
        fileType = 'PDF';
        unitLabel = 'pages';
        const pdfResult = await extractText(new Uint8Array(arrayBuffer), {
          mergePages: false,
        });
        unitCount = pdfResult.totalPages || 1;
        extractedContent = (pdfResult.text ?? [])
          .map((pageText, idx) =>
            pageText.trim() ? `[Page ${idx + 1}]\n${pageText.trim()}` : ''
          )
          .filter(Boolean)
          .join('\n\n');

        // Fallback for image-scanned PDFs using Gemini multimodal PDF input
        if (extractedContent.trim().length < 40 && buffer.byteLength <= 10 * 1024 * 1024) {
          try {
            const base64 = buffer.toString('base64');
            const ocrResponse = await Promise.race([
              ai.generate({
                model: GEMINI_MODEL,
                prompt: [
                  {
                    media: {
                      url: `data:application/pdf;base64,${base64}`,
                      contentType: 'application/pdf',
                    },
                  },
                  {
                    text: 'Extract and transcribe the readable educational text and slide/page headings from this PDF cleanly.',
                  },
                ],
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('PDF OCR timed out')), 15000)
              ),
            ]);
            extractedContent = ocrResponse.text?.trim() || '';
          } catch (ocrErr) {
            console.warn('Scanned PDF OCR fallback failed:', ocrErr);
            return NextResponse.json(
              {
                error:
                  'This PDF appears to have little selectable text (scanned/image PDF) and OCR is currently busy. Please try a text-based PDF, .pptx, or paste your notes.',
              },
              { status: 400 }
            );
          }
        }
      } else if (lower.endsWith('.pptx')) {
        fileType = 'PPTX';
        unitLabel = 'slides';
        const pptx = await parsePptxBuffer(buffer);
        unitCount = pptx.slideCount || 1;
        extractedContent = pptx.text;
      } else if (lower.endsWith('.ppt')) {
        return NextResponse.json(
          {
            error:
              'Legacy binary .ppt files are not directly readable. Please save/export as .pptx or .pdf and upload again.',
          },
          { status: 400 }
        );
      } else if (
        lower.endsWith('.txt') ||
        lower.endsWith('.md') ||
        lower.endsWith('.csv') ||
        file.type.startsWith('text/')
      ) {
        fileType = lower.endsWith('.md') ? 'Markdown' : 'Text';
        unitLabel = 'sections';
        extractedContent = buffer.toString('utf-8').trim();
        unitCount = Math.max(1, extractedContent.split(/\n\s*\n/).length);
      } else {
        return NextResponse.json(
          {
            error:
              'Unsupported file format. Please upload a .pdf, .pptx, .txt, or .md file.',
          },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: 'Please upload a file or paste study notes.' },
        { status: 400 }
      );
    }

    if (!extractedContent || extractedContent.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            'Could not extract enough readable text from this document. Try another file or paste your notes directly.',
        },
        { status: 400 }
      );
    }

    const analysis = await analyzeDocument({
      fileName,
      fileType,
      content: extractedContent,
    });

    const wordCount = extractedContent.trim().split(/\s+/).length;

    return NextResponse.json({
      id: `doc-${Date.now()}`,
      fileName,
      fileType,
      unitLabel,
      unitCount,
      wordCount,
      content: extractedContent.slice(0, 40000),
      analysis,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Document parse error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to process the uploaded document.',
      },
      { status: 500 }
    );
  }
}
