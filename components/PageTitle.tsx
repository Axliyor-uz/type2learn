export function PageTitle({ children, about }: { children: React.ReactNode; about?: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-4xl font-semibold tracking-tight">{children}</h1>
      {about && <p className="mt-2 max-w-[60ch] text-pretty text-paper-soft">{about}</p>}
    </div>
  );
}
