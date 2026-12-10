import { BadRequestException, StandardSchemaValidationPipe } from '@nestjs/common';

interface SchemaIssue {
  message: string;
  path?: ReadonlyArray<PropertyKey | { key: PropertyKey }>;
}

function describeIssue(issue: SchemaIssue): string {
  if (!issue.path?.length) return issue.message;
  const field = issue.path.map((part) => (typeof part === 'object' ? String(part.key) : String(part))).join('.');
  return `${field}: ${issue.message}`;
}

// Nest's default puts an array in `message`; the frontend shows one readable sentence instead.
export function createValidationPipe() {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues: readonly SchemaIssue[]) =>
      new BadRequestException(issues.map(describeIssue).join('. ')),
  });
}
