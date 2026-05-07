export default function SetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black flex flex-col">
      <main className="flex-1 flex flex-col">
        {children}
      </main>
    </div>
  );
}
