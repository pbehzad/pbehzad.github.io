import * as fs from 'fs/promises';
import * as path from 'path';
import { revalidatePath } from 'next/cache';
import * as github from './github-storage';

export interface StorageFile {
  content: string;
  sha?: string;
}

export interface StorageEntry {
  name: string;
  path: string;
  sha?: string;
  size: number;
  downloadUrl?: string;
  modifiedAt?: string;
}

export interface StorageAdapter {
  readFile(filePath: string): Promise<StorageFile | null>;
  writeFile(filePath: string, content: string, sha?: string): Promise<{ sha: string }>;
  writeBinaryFile(filePath: string, content: Buffer, sha?: string): Promise<{ sha: string }>;
  deleteFile(filePath: string, sha?: string): Promise<void>;
  listDirectory(filePath: string): Promise<StorageEntry[]>;
}

// Local filesystem adapter for development
const CONTENT_DIR = path.join(process.cwd(), 'content-data');

const localAdapter: StorageAdapter = {
  async readFile(filePath: string): Promise<StorageFile | null> {
    try {
      const fullPath = path.join(CONTENT_DIR, filePath);
      const content = await fs.readFile(fullPath, 'utf-8');
      return { content, sha: 'local' };
    } catch {
      return null;
    }
  },

  async writeFile(filePath: string, content: string): Promise<{ sha: string }> {
    const fullPath = path.join(CONTENT_DIR, filePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');
    return { sha: 'local' };
  },

  async writeBinaryFile(filePath: string, content: Buffer): Promise<{ sha: string }> {
    const fullPath = path.join(CONTENT_DIR, filePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content);
    return { sha: 'local' };
  },

  async deleteFile(filePath: string): Promise<void> {
    try {
      const fullPath = path.join(CONTENT_DIR, filePath);
      await fs.unlink(fullPath);
    } catch {
      // File doesn't exist, that's fine
    }
  },

  async listDirectory(filePath: string): Promise<StorageEntry[]> {
    const fullPath = path.join(CONTENT_DIR, filePath);
    try {
      const entries = await fs.readdir(fullPath, { withFileTypes: true });
      return Promise.all(
        entries
          .filter((entry) => entry.isFile())
          .map(async (entry) => {
            const entryPath = path.posix.join(filePath, entry.name);
            const stats = await fs.stat(path.join(fullPath, entry.name));
            return {
              name: entry.name,
              path: entryPath,
              sha: 'local',
              size: stats.size,
              modifiedAt: stats.mtime.toISOString(),
            };
          })
      );
    } catch {
      return [];
    }
  },
};

// GitHub API adapter for production
const githubAdapter: StorageAdapter = {
  async readFile(filePath: string): Promise<StorageFile | null> {
    const result = await github.readFile(filePath);
    if (!result) return null;
    return { content: result.content, sha: result.sha };
  },

  async writeFile(filePath: string, content: string, sha?: string): Promise<{ sha: string }> {
    return github.writeFile(filePath, content, sha);
  },

  async writeBinaryFile(filePath: string, content: Buffer, sha?: string): Promise<{ sha: string }> {
    return github.writeBinaryFile(filePath, content, sha);
  },

  async deleteFile(filePath: string, sha?: string): Promise<void> {
    if (!sha) {
      // Need to fetch sha first
      const file = await github.readFile(filePath);
      if (!file) return;
      sha = file.sha;
    }
    await github.deleteFile(filePath, sha);
  },

  async listDirectory(filePath: string): Promise<StorageEntry[]> {
    const entries = await github.listDirectory(filePath);
    return entries
      .filter((entry) => entry.type === 'file')
      .map((entry) => ({
        name: entry.name,
        path: entry.path,
        sha: entry.sha,
        size: entry.size,
        downloadUrl: entry.downloadUrl,
      }));
  },
};

/**
 * Public pages are pre-rendered and cached (each public route sets
 * `dynamic = 'force-static'` and an hourly `revalidate`). Every content write
 * marks all of them stale, so the next visit renders them from the new
 * content: saving in the admin is enough to publish a change. The hourly
 * revalidation covers edits made directly in the content repository.
 */
function refreshPublicPages() {
  revalidatePath('/', 'layout');
}

function withPublicRefresh(adapter: StorageAdapter): StorageAdapter {
  return {
    readFile: adapter.readFile,
    listDirectory: adapter.listDirectory,
    async writeFile(filePath, content, sha) {
      const result = await adapter.writeFile(filePath, content, sha);
      refreshPublicPages();
      return result;
    },
    async writeBinaryFile(filePath, content, sha) {
      const result = await adapter.writeBinaryFile(filePath, content, sha);
      refreshPublicPages();
      return result;
    },
    async deleteFile(filePath, sha) {
      await adapter.deleteFile(filePath, sha);
      refreshPublicPages();
    },
  };
}

const refreshingGithubAdapter = withPublicRefresh(githubAdapter);
const refreshingLocalAdapter = withPublicRefresh(localAdapter);

export function getStorageAdapter(): StorageAdapter {
  const storage = process.env.CONTENT_STORAGE || 'local';
  if (storage === 'github') return refreshingGithubAdapter;
  return refreshingLocalAdapter;
}
