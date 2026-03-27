import Ajv, { Schema, DefinedError } from 'ajv';
import type { Request } from 'express';

interface FieldError {
  field: string;
  error: string;
}

interface InvalidInputError {
  errors: FieldError[];
}

interface ValidationResult<T> {
  value: T;
  error: InvalidInputError | null;
}

interface RequestGenericInterface {
  params?: unknown;
  query?: unknown;
  body?: unknown;
}

const ajv = new Ajv({
  allErrors: true,
  coerceTypes: true,
  useDefaults: true,
})
  .addKeyword('kind')
  .addKeyword('modifier');

function getErrorFieldName(error: DefinedError) {
  let parts = error.instancePath.split('/');
  if (parts.length > 0 && parts[0] === '') {
    parts = parts.slice(1);
  }
  if (error.keyword === 'required') {
    parts.push(error.params.missingProperty);
  }
  return parts.join('.');
}

function validateJsonSchema<T>(input: any, schema: Schema): ValidationResult<T> {
  const valid = ajv.validate<T>(schema, input);
  if (!valid) {
    const errors = ajv.errors as DefinedError[];
    return {
      value: input,
      error: {
        errors: errors.map((error) => ({
          field: getErrorFieldName(error),
          error: error.message ?? 'invalid input',
        })),
      },
    };
  }
  return { value: input, error: null };
}

export function validateRequest<
  RequestGeneric extends RequestGenericInterface = RequestGenericInterface
>(req: Partial<Request>, schema: Schema): ValidationResult<RequestGeneric> {
  return validateJsonSchema<RequestGeneric>(req, schema);
}
