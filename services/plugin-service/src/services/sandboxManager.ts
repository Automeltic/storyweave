import ivm from 'isolated-vm';

const MAX_MEMORY_MB = parseInt(process.env.PLUGIN_MAX_MEMORY_MB || '16', 10);
const TIMEOUT_MS = parseInt(process.env.PLUGIN_TIMEOUT_MS || '5000', 10);

export class SandboxError extends Error {
  public code: string;

  constructor(message: string, code: string = 'SANDBOX_ERROR') {
    super(message);
    this.name = 'SandboxError';
    this.code = code;
  }
}

export interface SandboxContext {
  [key: string]: unknown;
}

export interface SandboxResult {
  success: boolean;
  data: unknown;
  logs: string[];
  executionTimeMs: number;
}

export function createSandbox(): ivm.Isolate {
  return new ivm.Isolate({
    memoryLimit: MAX_MEMORY_MB,
  });
}

export async function executeInSandbox(
  code: string,
  context: SandboxContext = {}
): Promise<SandboxResult> {
  const logs: string[] = [];
  const startTime = Date.now();

  const isolate = createSandbox();

  try {
    const jail = await isolate.createContext();
    const jailGlobal = jail.global;

    await jailGlobal.set('global', jailGlobal.derefInto());

    const logCallback = new ivm.Callback((...args: unknown[]) => {
      logs.push(args.map(a => String(a)).join(' '));
    });
    const warnCallback = new ivm.Callback((...args: unknown[]) => {
      logs.push(`[WARN] ${args.map(a => String(a)).join(' ')}`);
    });
    const errorCallback = new ivm.Callback((...args: unknown[]) => {
      logs.push(`[ERROR] ${args.map(a => String(a)).join(' ')}`);
    });

    const consoleObj = {
      log: logCallback,
      warn: warnCallback,
      error: errorCallback,
    };

    const consoleCopy = new ivm.ExternalCopy(consoleObj).copyInto();
    await jailGlobal.set('console', consoleCopy);

    const contextCopy = new ivm.ExternalCopy(context).copyInto();
    await jailGlobal.set('__context__', contextCopy);

    const wrappedCode = `
      (function() {
        "use strict";
        const __ctx = __context__;
        ${Object.keys(context).length > 0
          ? `const { ${Object.keys(context).join(', ')} } = __ctx;`
          : ''}
        ${code}
      })()
    `;

    const script = await isolate.compileScript(wrappedCode);

    const result = await script.run(jail, {
      timeout: TIMEOUT_MS,
      release: true,
    });

    const executionTimeMs = Date.now() - startTime;

    let data: unknown = undefined;
    if (result !== undefined && result !== null) {
      if (typeof result === 'object' && typeof (result as any).copy === 'function') {
        data = await (result as any).copy();
      } else {
        data = result;
      }
    }

    return {
      success: true,
      data,
      logs,
      executionTimeMs,
    };
  } catch (err: any) {
    const executionTimeMs = Date.now() - startTime;

    if (err && err.message && err.message.includes('timeout')) {
      throw new SandboxError(
        `Plugin execution timed out after ${TIMEOUT_MS}ms`,
        'TIMEOUT'
      );
    }

    if (err && err.message && err.message.includes('memory')) {
      throw new SandboxError(
        `Plugin exceeded memory limit of ${MAX_MEMORY_MB}MB`,
        'MEMORY_LIMIT'
      );
    }

    throw new SandboxError(
      err?.message || 'Unknown sandbox execution error',
      'EXECUTION_ERROR'
    );
  } finally {
    isolate.dispose();
  }
}
