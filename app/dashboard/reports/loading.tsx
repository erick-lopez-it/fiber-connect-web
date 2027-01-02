export default function ReportsLoading() {
  return (
    <div className="space-y-3">
      <div className="fc-skeleton h-16 w-72 max-w-full rounded-[18px]" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="xl:col-span-8 fc-skeleton h-80 rounded-[22px]" />
        <div className="xl:col-span-4 fc-skeleton h-80 rounded-[22px]" />
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="xl:col-span-5 fc-skeleton h-56 rounded-[22px]" />
        <div className="xl:col-span-7 fc-skeleton h-56 rounded-[22px]" />
      </div>
    </div>
  );
}
