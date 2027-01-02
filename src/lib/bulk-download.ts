import JSZip from 'jszip';
import { loadModuleHtml, type LearningModule } from '@/lib/modules';

type Item = Pick<LearningModule, 'slug' | 'title'>;

const safe = (s: string) => s.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '-') || 'module';

/**
 * Admin tool: downloads the given modules as one zip of HTML files.
 * The server still enforces access per module.
 */
export async function downloadAllModules(
  modules: Item[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ saved: number; failed: string[] }> {
  const zip = new JSZip();
  const failed: string[] = [];
  let saved = 0;
  let done = 0;
  for (const m of modules) {
    try {
      const html = await loadModuleHtml(m);
      zip.file(`${safe(m.slug)}-${safe(m.title)}.html`, html);
      saved++;
    } catch {
      failed.push(m.title);
    }
    onProgress?.(++done, modules.length);
  }
  if (saved === 0) return { saved, failed };
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'finlit-modules.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { saved, failed };
}
