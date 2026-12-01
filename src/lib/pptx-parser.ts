import JSZip from 'jszip';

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

export async function parsePptxData(
  data: ArrayBuffer | Uint8Array
): Promise<{
  text: string;
  slideCount: number;
}> {
  const zip = await JSZip.loadAsync(data);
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
