type NumberFieldOptions = {
  allowNegative?: boolean;
};

function normalizeText(value: unknown) {
  if (value === undefined || value === null) return null;

  const text = String(value).trim();
  return text ? text : null;
}

export function optionalStringField(value: unknown) {
  return normalizeText(value);
}

export function optionalPatchString(value: unknown) {
  if (value === undefined) return undefined;
  return normalizeText(value);
}

export function requiredStringField(value: unknown, field: string) {
  const text = normalizeText(value);

  if (!text) {
    throw new Error(`Invalid ${field}`);
  }

  return text;
}

export function requiredPatchString(value: unknown, field: string) {
  if (value === undefined) return undefined;
  return requiredStringField(value, field);
}

function parseNumber(value: unknown, field: string, options: NumberFieldOptions = {}) {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    throw new Error(`Invalid ${field}`);
  }

  if (!options.allowNegative && numberValue < 0) {
    throw new Error(`Invalid ${field}`);
  }

  return numberValue;
}

export function requiredNumberField(value: unknown, field: string, options?: NumberFieldOptions) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`Invalid ${field}`);
  }

  return parseNumber(value, field, options);
}

export function optionalNumberField(
  value: unknown,
  field: string,
  options?: NumberFieldOptions,
) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  return parseNumber(value, field, options);
}

export function optionalNumberFieldWithDefault(
  value: unknown,
  field: string,
  emptyValue: number,
  options?: NumberFieldOptions,
) {
  const parsedValue = optionalNumberField(value, field, options);

  return parsedValue === null ? emptyValue : parsedValue;
}

export function patchNumberField(
  value: unknown,
  field: string,
  options?: NumberFieldOptions,
) {
  if (value === undefined) {
    return undefined;
  }

  return optionalNumberField(value, field, options);
}

export function patchNumberFieldWithDefault(
  value: unknown,
  field: string,
  emptyValue: number,
  options?: NumberFieldOptions,
) {
  const parsedValue = patchNumberField(value, field, options);

  if (parsedValue === undefined) {
    return undefined;
  }

  return parsedValue === null ? emptyValue : parsedValue;
}

function parseDateValue(value: string, field: string) {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid ${field}`);
  }

  return date;
}

export function optionalDateField(value: unknown, field: string) {
  const text = normalizeText(value);

  if (!text) {
    return null;
  }

  return parseDateValue(text, field);
}

export function patchDateField(value: unknown, field: string) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === '') {
    return null;
  }

  return parseDateValue(String(value).trim(), field);
}

export function enumPatchField<T extends string>(value: unknown, allowed: readonly T[], field: string) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  const text = String(value) as T;

  if (!allowed.includes(text)) {
    throw new Error(`Invalid ${field}`);
  }

  return text;
}
