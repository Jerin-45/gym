export default function StorefrontLoading() {
  return (
    <div className="min-h-screen bg-white text-[#101010]">
      <div className="h-20 bg-[#101010]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="h-64 bg-[#F5F5F5] border border-[#E5E5E5] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-80 bg-[#F5F5F5] border border-[#E5E5E5] animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
