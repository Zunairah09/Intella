import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse';

export async function extractTextFromUploadedFile(filePath: string, mimeType?: string): Promise<string | null> {
  try {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.txt' || ext === '.md' || mimeType?.startsWith('text/')) {
      const content = await fs.readFile(filePath, 'utf-8');
      return content.slice(0, 45000);
    }

    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const buffer = await fs.readFile(filePath);
      const parsed = await pdfParse(buffer);
      return parsed.text ? parsed.text.trim().slice(0, 45000) : null;
    }

    return null;
  } catch (error) {
    console.warn('[StorageService] Failed to extract text from file:', error);
    return null;
  }
}

export async function deleteLocalFileIfExists(filePath?: string | null): Promise<void> {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // File may already be deleted or moved; ignore ENOENT
  }
}
