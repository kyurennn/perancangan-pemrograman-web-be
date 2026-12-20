// src/ai/interfaces/parsed-task.interface.ts
import type { Priority } from '@prisma/client';

export interface ParsedTask {
  title: string;
  description?: string;
  dueDate?: string;
  priority: Priority;
}
