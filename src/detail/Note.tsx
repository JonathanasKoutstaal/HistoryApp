/**
 * A small remark from the data's `note` fields: where sources disagree, or another caveat.
 * Rendered quietly so it doesn't compete with the main text.
 */
export function Note({ children }: { children: string | undefined }) {
  if (!children) return null;
  return (
    <p className="note">
      <span className="note__label">Note:</span> {children}
    </p>
  );
}
