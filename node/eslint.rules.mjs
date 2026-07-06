// ADR-0004, the ratchet made literal: after March 29, wall-clock datetime
// construction is a build failure, not a code-review comment.
export const rules = {
  "no-restricted-syntax": [
    "error",
    {
      selector: "NewExpression[callee.name='Date'][arguments.length=0]",
      message:
        "new Date() reads the wall clock. Use Temporal with an explicit IANA zone (ADR-0004; born 2026-03-29).",
    },
    {
      selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
      message:
        "Date.now() reads the wall clock. Use Temporal with an explicit IANA zone (ADR-0004; born 2026-03-29).",
    },
    {
      selector: "MemberExpression[property.name='getTimezoneOffset']",
      message:
        "A UTC offset is not a timezone; it goes stale twice a year (ADR-0002; born 2026-03-29).",
    },
  ],
};
