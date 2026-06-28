interface ConflictResult {
  content: any;
  lastModified: number;
  resolved: boolean;
}

interface Operation {
  type: string;
  userId: string;
  timestamp: number;
  data: any;
  version: number;
}

interface Conflict {
  operationA: Operation;
  operationB: Operation;
  reason: string;
}

export class ConflictResolver {
  resolveConflict(existingData: any, incomingData: any, lastModified: number): ConflictResult {
    const existingTime = existingData.lastModified || 0;
    const incomingTime = incomingData.lastModified || lastModified || 0;

    if (incomingTime >= existingTime) {
      return {
        content: incomingData.content !== undefined ? incomingData.content : incomingData,
        lastModified: incomingTime,
        resolved: true,
      };
    }

    return {
      content: existingData.content !== undefined ? existingData.content : existingData,
      lastModified: existingTime,
      resolved: true,
    };
  }

  mergeSceneContent(
    existingContent: any,
    incomingContent: any,
    baseContent: any
  ): any {
    if (!existingContent || !incomingContent) {
      return incomingContent || existingContent || null;
    }

    if (typeof existingContent === "string" && typeof incomingContent === "string") {
      return this.mergeTextContent(existingContent, incomingContent, baseContent || "");
    }

    if (typeof existingContent === "object" && typeof incomingContent === "object") {
      return this.mergeObjectContent(existingContent, incomingContent, baseContent || {});
    }

    return incomingContent;
  }

  private mergeTextContent(existing: string, incoming: string, base: string): string {
    if (existing === incoming) return existing;
    if (existing === base) return incoming;
    if (incoming === base) return existing;

    const existingWords = existing.split(/(\s+)/);
    const incomingWords = incoming.split(/(\s+)/);
    const baseWords = base.split(/(\s+)/);

    const result: string[] = [];
    let ei = 0, ii = 0, bi = 0;

    while (ei < existingWords.length || ii < incomingWords.length) {
      if (bi < baseWords.length) {
        const baseWord = baseWords[bi];
        const existingWord = ei < existingWords.length ? existingWords[ei] : undefined;
        const incomingWord = ii < incomingWords.length ? incomingWords[ii] : undefined;

        if (existingWord === baseWord && incomingWord === baseWord) {
          result.push(baseWord);
          ei++; ii++; bi++;
        } else if (existingWord !== baseWord && incomingWord === baseWord) {
          result.push(existingWord!);
          ei++;
        } else if (existingWord === baseWord && incomingWord !== baseWord) {
          result.push(incomingWord!);
          ii++;
        } else if (existingWord !== baseWord && incomingWord !== baseWord) {
          if (existingWord === incomingWord) {
            result.push(existingWord!);
            ei++; ii++;
          } else {
            result.push(incomingWord!);
            ii++;
          }
        } else {
          if (existingWord !== undefined) {
            result.push(existingWord);
            ei++;
          }
          if (incomingWord !== undefined) {
            result.push(incomingWord);
            ii++;
          }
          bi++;
        }
      } else {
        if (ei < existingWords.length) {
          result.push(existingWords[ei]);
          ei++;
        }
        if (ii < incomingWords.length) {
          result.push(incomingWords[ii]);
          ii++;
        }
      }
    }

    return result.join("");
  }

  private mergeObjectContent(existing: Record<string, any>, incoming: Record<string, any>, base: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = { ...existing };
    const allKeys = new Set([...Object.keys(existing), ...Object.keys(incoming)]);

    for (const key of allKeys) {
      const existingVal = existing[key];
      const incomingVal = incoming[key];
      const baseVal = base[key];

      if (existingVal === undefined) {
        result[key] = incomingVal;
      } else if (incomingVal === undefined) {
        continue;
      } else if (typeof existingVal !== typeof incomingVal) {
        result[key] = incomingVal;
      } else if (typeof existingVal === "object" && existingVal !== null && incomingVal !== null) {
        result[key] = this.mergeSceneContent(existingVal, incomingVal, baseVal);
      } else if (existingVal !== incomingVal) {
        if (baseVal === existingVal) {
          result[key] = incomingVal;
        } else if (baseVal === incomingVal) {
          continue;
        } else {
          result[key] = incomingVal;
        }
      }
    }

    return result;
  }

  detectConflicts(operations: Operation[]): Conflict[] {
    const conflicts: Conflict[] = [];
    const seen: Map<string, Operation> = new Map();

    for (const op of operations) {
      const key = `${op.type}:${op.userId}`;
      const existing = seen.get(key);
      if (existing) {
        if (existing.timestamp !== op.timestamp) {
          conflicts.push({
            operationA: existing,
            operationB: op,
            reason: `Concurrent ${op.type} operations from user ${op.userId}`,
          });
        }
      }
      seen.set(key, op);
    }

    const groupedByType = new Map<string, Operation[]>();
    for (const op of operations) {
      const arr = groupedByType.get(op.type) || [];
      arr.push(op);
      groupedByType.set(op.type, arr);
    }

    for (const [, ops] of groupedByType) {
      if (ops.length > 1) {
        for (let i = 0; i < ops.length; i++) {
          for (let j = i + 1; j < ops.length; j++) {
            if (ops[i].userId !== ops[j].userId) {
              const timeDiff = Math.abs(ops[i].timestamp - ops[j].timestamp);
              if (timeDiff < 100) {
                conflicts.push({
                  operationA: ops[i],
                  operationB: ops[j],
                  reason: `Near-simultaneous ${ops[i].type} operations from ${ops[i].userId} and ${ops[j].userId}`,
                });
              }
            }
          }
        }
      }
    }

    return conflicts;
  }

  applyOperationWithConflictResolution(operation: Operation, currentState: any): any {
    if (!currentState) return operation.data;

    const existingTime = currentState.lastModified || 0;
    const incomingTime = operation.timestamp;

    if (incomingTime >= existingTime) {
      if (operation.type === "scene-update" && operation.data) {
        return {
          ...currentState,
          ...operation.data,
          lastModified: incomingTime,
          version: operation.version,
        };
      }
      return operation.data;
    }

    return currentState;
  }
}
