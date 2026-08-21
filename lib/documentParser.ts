import * as mammoth from 'mammoth';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_FILE_BYTES = 10 * 1024 * 1024;

async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<string> {
  const document = await getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean)
        .join(' '),
    );
  }

  return pages.join('\n');
}

async function extractDocxText(arrayBuffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

export async function extractResumeText(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('文件不能超过 10 MB');
  }

  const extension = file.name.split('.').pop()?.toLowerCase();
  const arrayBuffer = await file.arrayBuffer();
  let text = '';

  if (extension === 'pdf' || file.type === 'application/pdf') {
    text = await extractPdfText(arrayBuffer);
  } else if (extension === 'docx' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    text = await extractDocxText(arrayBuffer);
  } else {
    throw new Error('仅支持 PDF 或 DOCX 文件');
  }

  if (!text.trim()) {
    throw new Error('没有从文件中提取到文本，请改用手动录入');
  }
  return text;
}
