/**
 * The implementation specification the Factory builds from.
 *
 * The Factory can assemble RECORD-KEEPING software by itself: named record types with validated fields, per-customer
 * isolation, an authenticated HTTP API and file storage. Every other requirement must be listed in `custom`; the
 * Factory reports those as not built and never marks such a product complete.
 */
export interface SpecField {
  name: string;
  type: "text" | "number" | "boolean" | "date";
  required: boolean;
}

export interface SpecEntity {
  name: string;
  /** Feature-vocabulary keys this record type delivers. */
  features: string[];
  fields: SpecField[];
}

export interface BuildSpec {
  slug: string;
  title: string;
  entities: SpecEntity[];
  /** Requirements the assembler cannot produce. */
  custom: string[];
}

const IDENT = /^[a-z][a-zA-Z0-9]{0,30}$/;

/** Everything that reaches generated source is checked here, so a specification cannot inject code. */
export function validateSpec(s: BuildSpec): string[] {
  const errors: string[] = [];
  if (!/^[a-z][a-z0-9-]{2,40}$/.test(s.slug))
    errors.push("The product slug is not valid.");
  if (!/^[A-Za-z0-9 ()'&.-]{3,80}$/.test(s.title))
    errors.push("The title has characters that are not allowed.");
  if (!s.entities.length && !s.custom.length)
    errors.push("The specification is empty.");
  const names = new Set<string>();
  for (const e of s.entities) {
    if (!IDENT.test(e.name)) errors.push(`Record type name "${e.name}" is not valid.`);
    if (names.has(e.name)) errors.push(`Record type "${e.name}" is listed twice.`);
    names.add(e.name);
    if (!e.fields.length) errors.push(`Record type "${e.name}" has no fields.`);
    if (!e.fields.some((f) => f.required))
      errors.push(`Record type "${e.name}" needs one required field.`);
    for (const f of e.fields)
      if (!IDENT.test(f.name) || f.name === "id" || f.name === "tenantId")
        errors.push(`Field name "${f.name}" is not allowed.`);
  }
  return errors;
}
