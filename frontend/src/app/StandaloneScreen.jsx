/**
 * A minimal full-page frame for states that appear before a layout can be chosen (checking the session, access
 * denied).
 */
export function StandaloneScreen({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 md:px-6">{children}</main>
    </div>
  );
}
