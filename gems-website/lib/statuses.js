// Status vocabularies, kept free of any server import.
//
// These are needed on both sides — the API routes validate against them and the
// admin pages render buttons from them. They live here rather than in
// admin-data.js because that module imports firebase-admin: a page component
// referencing a constant from it would pull the whole Admin SDK into the
// browser bundle, which fails the build on Node built-ins like `net`.

/** An enquiry's life in the inbox. */
export const STATUSES = ['new', 'read', 'archived'];

/**
 * A sponsorship order's life.
 *
 * Square's hosted checkout reports nothing back to us, so an order is recorded
 * as awaiting payment and a person confirms it against Square. The status is a
 * human's judgement, not a payment gateway's.
 */
export const ORDER_STATUSES = ['awaiting-payment', 'paid', 'cancelled'];

export const ORDER_STATUS_LABELS = {
  'awaiting-payment': 'Awaiting payment',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

/**
 * A Get Involved selection's life. The contribution itself goes straight to the
 * local organisation, so nothing here tracks money — only whether the team has
 * answered the person with the next steps.
 */
export const SELECTION_STATUSES = ['new', 'replied', 'archived'];

export const SELECTION_STATUS_LABELS = {
  new: 'New',
  replied: 'Replied',
  archived: 'Archived',
};
