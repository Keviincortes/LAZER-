export default function Loading() {
  return (
    <div className="shell py-10">
      <div className="skeleton h-8 w-56 rounded-full" />
      <div className="mt-3 skeleton h-4 w-80 rounded-full" />
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="card overflow-hidden">
            <div className="skeleton aspect-square w-full" />
            <div className="space-y-2 p-4">
              <div className="skeleton h-2.5 w-1/3 rounded" />
              <div className="skeleton h-3.5 w-4/5 rounded" />
              <div className="skeleton h-4 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
