// The public forms, defined once.
//
// Both the browser handler in `initInteractions.js` and the API route import
// this, so "the form is valid" means the same thing on both sides. The browser
// check exists to give the visitor a fast answer; the server check is the one
// that actually decides what gets stored.

/** Collection every form submission lands in, from any GEMS property. */
export const SUBMISSIONS = 'submissions';

/** Which property a record came from. Sub-projects add their own value here. */
export const SOURCE = 'gems-website';

// Two forms on the home page. `field` is the input's `name` attribute in the
// markup (lib/content.js), `key` is what the record is stored under — so the
// Idea form's `iname`/`iemail` land in the same `name`/`email` columns as the
// Expression of Interest form and the admin inbox can list them together.
export const FORMS = {
  interest: {
    label: 'Expression of Interest',
    formId: 'gemsForm',
    successId: 'formSuccess',
    submitLabel: 'Submitted ✓',
    fields: [
      { key: 'name', field: 'name', required: true, max: 120 },
      { key: 'org', field: 'org', max: 160 },
      { key: 'title', field: 'title', max: 120 },
      { key: 'email', field: 'email', required: true, email: true, max: 254 },
      { key: 'country', field: 'country', max: 80 },
      { key: 'interest', field: 'interest', max: 120 },
      { key: 'message', field: 'message', max: 5000 },
      { key: 'updates', field: 'updates', type: 'boolean' },
      { key: 'consent', field: 'consent', type: 'boolean' },
    ],
  },
  idea: {
    label: 'Shared Idea',
    formId: 'ideaForm',
    successId: 'ideaSuccess',
    submitLabel: 'Idea Shared ✓',
    fields: [
      { key: 'name', field: 'iname', required: true, max: 120 },
      { key: 'email', field: 'iemail', required: true, email: true, max: 254 },
      { key: 'message', field: 'idea', required: true, max: 5000 },
    ],
  },
};

export const FORM_TYPES = Object.keys(FORMS);

// Deliberately loose — something@something.something. Anything stricter starts
// rejecting addresses that are perfectly real.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Trimmed, length-capped copy of just the fields this form declares. Anything
 * else in the payload is dropped rather than stored.
 */
export function normalizeSubmission(type, raw) {
  const form = FORMS[type];
  if (!form) return null;
  const out = {};
  for (const f of form.fields) {
    out[f.key] =
      f.type === 'boolean' ? Boolean(raw?.[f.key]) : clean(raw?.[f.key]).slice(0, f.max || 500);
  }
  return out;
}

/** @returns {{valid: boolean, errors: Record<string,string>}} */
export function validateSubmission(type, values) {
  const form = FORMS[type];
  if (!form) return { valid: false, errors: { type: 'Unknown form.' } };

  const errors = {};
  for (const f of form.fields) {
    if (f.required && !clean(values?.[f.key])) errors[f.key] = 'This field is required.';
    if (f.email && !errors[f.key] && !EMAIL.test(clean(values?.[f.key]))) {
      errors[f.key] = 'Enter a valid email address.';
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
