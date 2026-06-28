import { query } from '../models/database';
import { uploadToS3, getDownloadUrl, generateStorageKey, cleanupLocalFile } from './storageService';
import { convertToEpub } from './converters/epubConverter';
import { convertToTwine } from './converters/twineConverter';
import { convertToInk } from './converters/inkConverter';
import { convertToHtml } from './converters/htmlConverter';
import { convertToJson } from './converters/jsonConverter';

interface ExportJob {
  jobId: string;
  projectId: string;
  format: string;
  storyJSON: string;
  userId: string;
}

export async function processExportJob(job: ExportJob): Promise<void> {
  const { jobId, projectId, format, storyJSON } = job;

  try {
    await updateJobStatus(jobId, 'processing');

    let filePath: string;

    switch (format) {
      case 'epub':
        filePath = await convertToEpub(storyJSON, projectId);
        break;
      case 'twine':
        filePath = await convertToTwine(storyJSON, projectId);
        break;
      case 'ink':
        filePath = await convertToInk(storyJSON, projectId);
        break;
      case 'html':
        filePath = await convertToHtml(storyJSON, projectId);
        break;
      case 'json':
        filePath = await convertToJson(storyJSON, projectId);
        break;
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    await handleExportCompletion(jobId, filePath, format, projectId);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown export error';
    await handleExportError(jobId, errorMessage);
  }
}

export async function updateJobStatus(
  jobId: string,
  status: string,
  downloadUrl?: string,
  error?: string
): Promise<void> {
  const setClauses: string[] = ['status = $1', 'updated_at = NOW()'];
  const params: any[] = [status];
  let paramIndex = 2;

  if (downloadUrl !== undefined) {
    setClauses.push(`download_url = $${paramIndex}`);
    params.push(downloadUrl);
    paramIndex++;
  }

  if (error !== undefined) {
    setClauses.push(`error_message = $${paramIndex}`);
    params.push(error);
    paramIndex++;
  }

  if (status === 'completed') {
    setClauses.push(`completed_at = NOW()`);
  }

  params.push(jobId);

  await query(
    `UPDATE export_jobs SET ${setClauses.join(', ')} WHERE id = $${paramIndex}`,
    params
  );
}

export async function handleExportCompletion(
  jobId: string,
  filePath: string,
  format: string,
  projectId: string
): Promise<void> {
  try {
    const storageKey = generateStorageKey(projectId, format);
    await uploadToS3(filePath, storageKey);
    const downloadUrl = await getDownloadUrl(storageKey);

    await updateJobStatus(jobId, 'completed', downloadUrl);

    await cleanupLocalFile(filePath);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Storage upload failed';
    await handleExportError(jobId, errorMessage);
  }
}

export async function handleExportError(
  jobId: string,
  error: string
): Promise<void> {
  await updateJobStatus(jobId, 'failed', undefined, error);
}
